"""Gera as aulas a partir das passagens e dos quadros publicados nos cadernos."""
import argparse
import json
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MARK = re.compile(r'<!-- aula-caderno -->.*?<!-- /aula-caderno -->', re.S)
FASES = [('texto', 'Texto'), ('esquema', 'Esquema'), ('quadro', 'Quadro'), ('leitura', 'Interpretação')]


def inserir(fragmento):
    return '<!-- aula-caderno -->' + fragmento + '<!-- /aula-caderno -->'


def encontrar(expressao, texto):
    resultado = re.search(expressao, texto, re.S)
    if not resultado:
        raise ValueError(f'Elemento do caderno em falta: {expressao}')
    return resultado[1]


def esquema(dados):
    tag = 'ol' if dados['forma'] == 'sequencia' else 'ul'
    partes = ''.join(
        f'<li><strong>{escape(titulo)}</strong><p>{escape(frase)}</p></li>'
        for titulo, frase in dados['partes']
    )
    return f'<{tag} class="esquema-aula {dados["forma"]}">{partes}</{tag}>'


def desenvolver(dados, aprofundar):
    return (f'<p class="comentario-aula">{escape(dados["comentario"])}</p>'
            f'{aprofundar}<details class="atividade-aula"><summary>Discutir com a turma</summary>'
            f'<p>{escape(dados["pergunta"])}</p><details><summary>Ver uma leitura possível</summary>'
            f'<p>{escape(dados["resposta"])}</p></details></details>')


def construir(numero, original, dados):
    modulo = f'm{numero}'
    ano = 10 + (numero - 1) // 3
    simbolo = ['Aa', '“ ”', '≠'][ano - 10]
    texto = MARK.sub('', original)
    titulo = encontrar(r'<h1>(.*?)</h1>', texto)
    estilo = '<link rel="stylesheet" href="../../assets/aula-caderno.css?v=1">'
    texto = texto.replace('</head>', inserir(estilo) + '</head>', 1)
    marca = inserir(f'<span class="marca-caderno" aria-hidden="true">{simbolo}</span>')
    texto = texto.replace('</p><h1>', marca + '</p><h1>', 1)
    abertura = ('<div class="porta-aula"><a class="botao-aula" href="aula/#u1-texto">Projetar aula</a>'
                '<span>Texto, esquema e leitura comentada para acompanhar a explicação.</span></div>')
    texto = texto.replace('</header>', inserir(abertura) + '</header>', 1)
    opcoes, atalhos, paineis = [], [], []
    unidades = re.split(r'(?=<section aria-labelledby="t\d+" class="unit" id="u\d+">)', texto)
    for i, unidade in enumerate(unidades[1:], 1):
        uid = f'u{i}'
        d = dados[f'{modulo}-{uid}']
        tema = encontrar(r'<p class="meta">M\d+ · Unidade \d+ · (.*?)</p>', unidade)
        pergunta = encontrar(r'<h2 id="t\d+">(.*?)</h2>', unidade)
        fonte = encontrar(r'<div class="passagem">(<figure>.*?</figure>)', unidade)
        comentario = encontrar(r'<p class="comentario-texto">(.*?)</p>', unidade)
        tabela = encontrar(r'(<table class="quadro-leitura quadro-materia">.*?</table>)', unidade)
        cartoes = re.findall(r'<!-- cartao-leitura:inicio -->.*?<h4[^>]*>(.*?)</h4>(<p>.*?</p>)</div><!-- cartao-leitura:fim -->', unidade, re.S)
        if not cartoes:
            raise ValueError(f'Falta a leitura de aprofundamento em {modulo}-{uid}')
        aprofundar = ''.join(f'<details class="nota-aula"><summary>Aprofundar · {nome}</summary>{p}</details>'
                             for nome, p in cartoes)
        quadro = esquema(d)
        acesso = f'<a class="aula-unidade" href="aula/#{uid}-texto">Projetar esta unidade</a>'
        unidade = unidade.replace(f'<h2 id="t{i}">{pergunta}</h2>', f'<h2 id="t{i}">{pergunta}</h2>' + inserir(acesso), 1)
        normal = (f'<section class="quadro-da-aula" id="{uid}-quadro-aula"><h3>{escape(d["titulo"])}</h3>{quadro}'
                  f'<details><summary>{escape(d["conclusao"])}</summary><p>{escape(d["comentario"])}</p></details>'
                  f'<a class="aula-unidade" href="aula/#{uid}-esquema">Projetar este esquema</a></section>')
        unidade = unidade.replace('<section aria-labelledby="estudar-', inserir(normal) + '<section aria-labelledby="estudar-', 1)
        unidades[i] = unidade
        atalhos.append(f'<a href="#{uid}-texto">Unidade {i} · {tema}</a>')
        opcoes.append(f'<option value="{uid}">Unidade {i} · {tema}</option>')
        vistas = [
            (pergunta, fonte + f'<details class="nota-aula"><summary>Comentar a passagem</summary><p>{comentario}</p></details>'),
            (escape(d['titulo']), quadro),
            (encontrar(r'<h3 id="estudar-u\d+">(.*?)</h3>', unidade), tabela),
            (escape(d['conclusao']), desenvolver(d, aprofundar)),
        ]
        for (chave, _), (titulo_vista, corpo) in zip(FASES, vistas):
            paineis.append(f'<section class="vista-aula" id="{uid}-{chave}" data-unidade="{uid}">'
                           f'<p class="origem-aula">Unidade {i} · {tema}</p>'
                           f'<h2 tabindex="-1">{titulo_vista}</h2>{corpo}</section>')
    if len(opcoes) != sum(k.startswith(modulo + '-') for k in dados):
        raise ValueError(f'Unidades em falta no {modulo}')
    fases = ''.join(f'<a href="#u1-{chave}" data-fase="{chave}">{rotulo}</a>' for chave, rotulo in FASES)
    aula = f'''<!doctype html>
<html lang="pt-PT" data-appearance-site="pt">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{titulo} · Aula projetada · M{numero}</title>
<link rel="stylesheet" href="../../../assets/appearance.css">
<link rel="stylesheet" href="../../../assets/aula-caderno.css?v=1">
<script defer src="../../../assets/appearance.js?v=20261025-universal-1"></script>
<script defer src="../../../assets/aula-caderno.js?v=1"></script></head>
<body class="aula-projetada" data-module="{modulo}">
<header class="barra-aula"><div><a class="marca-aula" href="../../../" aria-label="Português · Página inicial">PT</a>
<div class="identidade-aula"><p>{ano}.º ano · M{numero}</p><h1>{titulo}</h1></div></div>
<nav aria-label="Opções de projeção"><span data-appearance-control></span>
<button type="button" id="ampliar-aula" hidden>Ecrã inteiro</button><a id="sair-aula" href="../#u1-ler">Voltar ao caderno</a></nav></header>
<main class="palco-aula">
<div class="escolha-aula"><span class="marca-ano" aria-hidden="true">{simbolo}</span>
<label for="unidade-aula">Aula projetada</label><select id="unidade-aula">{''.join(opcoes)}</select></div>
<noscript><nav class="indice-sem-js" aria-label="Unidades da aula">{''.join(atalhos)}</nav></noscript>
<div class="roteiro-aula"><nav class="fases-aula" aria-label="Momentos da aula">{fases}</nav>
<nav class="passos-aula" aria-label="Avançar na aula" hidden><button type="button" id="anterior-aula">← Anterior</button>
<span id="posicao-aula" aria-live="polite"></span><button type="button" id="seguinte-aula">Seguinte →</button></nav></div>
{''.join(paineis)}
</main></body></html>
'''
    return ''.join(unidades), aula


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verificar', action='store_true')
    args = parser.parse_args()
    dados = json.loads((ROOT / 'scripts/aulas_cadernos.json').read_text(encoding='utf-8'))
    for numero in range(1, 10):
        path = ROOT / f'm{numero}/estudo/index.html'
        normal, aula = construir(numero, path.read_bytes().decode(), dados)
        for destino, conteudo in [(path, normal), (path.parent / 'aula/index.html', aula)]:
            if destino.exists() and destino.read_bytes() == conteudo.encode():
                continue
            if args.verificar:
                raise SystemExit(f'Atualizar {destino.relative_to(ROOT)}')
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_bytes(conteudo.encode())


if __name__ == '__main__':
    main()
