"""Gera as aulas a partir das passagens e dos quadros publicados nos cadernos."""
import argparse
import json
import re
from html import escape, unescape
from pathlib import Path

from caderno_cartoes import citar
from oficina_textual import CENAS_FARSA, OFICINAS as OFICINAS_TEXTUAIS, compor, escrita_da_cena
from unidades_em_foco import FOCOS, atalhos_foco, escrever, lado_a_lado, oficina, rever
from videos_caderno import recursos_video, ver_e_ouvir
from mapas_leitura import documento as documento_mapa, projecao as mapa_projetado, recursos as recursos_mapa
from situacao_leitura import render as situar, recursos as recursos_situacao
from romeiro_cena import render as cena_romeiro, recursos as recursos_romeiro
from leitura_voz import recursos as recursos_voz
import leitura_projetada
from pergunta_exame_unidade import unidade as questao_de_exame, recursos as recursos_questao

ROOT = Path(__file__).resolve().parents[1]
MARK = re.compile(r'<!-- aula-caderno -->.*?<!-- /aula-caderno -->', re.S)
FASES = [('texto', 'Texto'), ('esquema', 'Esquema'), ('quadro', 'Quadro'),
         ('leitura', 'Interpretação'), ('video', 'Vídeo'), ('oficina', 'Oficina de escrita')]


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
        f'<li><strong>{escape(titulo)}</strong><p>{citar(escape(frase))}</p></li>'
        for titulo, frase in dados['partes']
    )
    return f'<{tag} class="esquema-aula {dados["forma"]}">{partes}</{tag}>'


def comentar(dados):
    texto = escape(dados['comentario'])
    destaque = escape(dados['destaque'])
    if texto.count(destaque) != 1:
        raise ValueError(f'Destaque ambíguo ou em falta: {destaque}')
    return citar(texto.replace(destaque, f'<strong>{destaque}</strong>', 1))


def desenvolver(dados, aprofundar):
    return (f'<p class="comentario-aula">{comentar(dados)}</p>'
            f'{aprofundar}<details class="atividade-aula"><summary>Discutir com a turma</summary>'
            f'<p>{citar(escape(dados["pergunta"]))}</p><details><summary>Ver uma leitura possível</summary>'
            f'<p>{citar(escape(dados["resposta"]))}</p></details></details>')


OFICINAS = json.loads((ROOT / 'scripts/oficinas_de_leitura.json').read_text(encoding='utf-8'))
INTRODUCOES = {
    chave: unidade for ano in (10, 11, 12)
    for chave, unidade in json.loads((ROOT / f'scripts/introducoes/ano-{ano}.json').read_text(encoding='utf-8')).items()
    if '-u' in chave
}


def texto_simples(html):
    return ' '.join(unescape(re.sub(r'<[^>]+>', ' ', html)).strip(' «»').split())


def entrada_projetada(codigo, titulo_anterior, leitura, comentario, foco):
    dados = INTRODUCOES[codigo]
    texto = '<br>'.join(escape(linha) for linha in dados['texto'].splitlines())
    figura = (f'<figure class="excerto-abertura"><blockquote data-voz-passagem>{texto}</blockquote>'
              f'<figcaption>{escape(dados["autor"])}</figcaption></figure>')
    acesso = ''
    if codigo == 'm4-u2':
        acesso = '<p class="atalho-cena"><a href="#u2-romeiro">Representar a chegada do Romeiro</a></p>'
    comparar = ''
    if codigo in {'m1-u1', 'm4-u1', 'm7-u3'}:
        comparar = ('<p class="ligacao-transversal"><a href="../../../#quem-fala" target="_blank" rel="noopener">'
                    'Comparar Codax, Pessoa e Vieira <span>(novo separador)</span></a></p>')
    situacao = situar(codigo, projetado=True)
    if foco:
        anterior = lado_a_lado(foco).replace('<blockquote>', '<blockquote data-voz-passagem>')
    else:
        trecho = encontrar(r'<blockquote[^>]*>(.*?)</blockquote>', leitura)
        anterior = '' if texto_simples(trecho) == texto_simples(texto) else leitura.replace('<blockquote', '<blockquote data-voz-passagem', 1)
        anterior += f'<p>{comentario}</p>'
    return (escape(dados['titulo']), acesso + figura + leitura_projetada.acesos(codigo.split('-')[1]) + situacao +
            f'<details class="nota-aula apoio-texto"><summary>{titulo_anterior}</summary>{anterior}</details>' + comparar)


def oficina_unidade(codigo, prefixo):
    titulo, pergunta, explicacao, exemplo, sessao = map(escape, OFICINAS[codigo])
    return (f'<details class="nota-aula"><summary>{titulo}</summary>'
            f'<h4>{pergunta}</h4><p>{explicacao}</p>'
            f'<details><summary>Ler uma resposta comentada</summary><p>{exemplo}</p></details>'
            f'<p><a href="{prefixo}exame/aula/?sessao={sessao}">Aprofundar na aula de exame</a></p></details>')


def construir(numero, original, dados):
    modulo = f'm{numero}'
    ano = 10 + (numero - 1) // 3
    simbolo = ['Aa', '“ ”', '≠'][ano - 10]
    texto = MARK.sub('', original)
    titulo = encontrar(r'<h1>(.*?)</h1>', texto)
    estilo = '<link rel="stylesheet" href="../../assets/aula-caderno.css?v=2">'
    estilo += ('<link rel="stylesheet" href="../../assets/oficina-textual.css">'
               '<script defer src="../../assets/oficina-textual.js"></script>')
    focos = {uid: foco for chave, foco in FOCOS.items()
             for mod, uid in [chave.split('-')] if mod == modulo}
    if focos:
        estilo += '<link rel="stylesheet" href="../../assets/unidades-em-foco.css?v=1">'
        entradas = ''.join(atalhos_foco(foco, modulo, uid) for uid, foco in focos.items())
        alvo = '<!-- fim-pratica --></nav>'
        if alvo not in texto:
            raise ValueError(f'Sumário em falta no {modulo}')
        texto = texto.replace(alvo, '<!-- fim-pratica -->' + inserir(entradas) + '</nav>', 1)
    leitor = '<script defer src="../../assets/leitura-unidade.js?v=1"></script>'
    texto = texto.replace('</head>', inserir(estilo + leitor + recursos_video('../../', modulo)) + '</head>', 1)
    marca = inserir(f'<span class="marca-caderno" aria-hidden="true">{simbolo}</span>')
    texto = texto.replace('</p><h1>', marca + '</p><h1>', 1)
    abertura = ('<div class="porta-aula"><a class="botao-aula" href="aula/#u1-texto">Projetar aula</a>'
                '<span>Texto, esquema e leitura comentada para acompanhar a explicação.</span></div>')
    texto = texto.replace('</header>', inserir(abertura) + '</header>', 1)
    opcoes, atalhos, paineis = [], [], []
    unidades = re.split(r'(?=<section aria-labelledby="t\d+" class="unit" id="u\d+">)', texto)
    for i, unidade in enumerate(unidades[1:], 1):
        uid = f'u{i}'
        codigo = f'{modulo}-{uid}'
        titulo_oficina = escape(OFICINAS_TEXTUAIS[codigo]['titulo'])
        d = dados[f'{modulo}-{uid}']
        tema = encontrar(r'<p class="meta">M\d+ · Unidade \d+ · (.*?)</p>', unidade)
        if codigo == 'm4-u2':
            tema = 'A chegada do Romeiro'
        pergunta = encontrar(r'<h2 id="t\d+">(.*?)</h2>', unidade)
        fonte = encontrar(r'<div class="passagem">(<figure>.*?</figure>)', unidade)
        comentario = encontrar(r'<p class="comentario-texto">(.*?)</p>', unidade)
        tabela = encontrar(r'(<table class="quadro-leitura quadro-materia">.*?</table>)', unidade)
        cartoes = re.findall(r'<!-- cartao-leitura:inicio -->.*?<h4[^>]*>(.*?)</h4>(<p>.*?</p>)</div><!-- cartao-leitura:fim -->', unidade, re.S)
        if not cartoes:
            raise ValueError(f'Falta a leitura de aprofundamento em {modulo}-{uid}')
        # A aula projetada fica um nível abaixo da página do caderno.
        cartoes = [(nome, p.replace('class="ligacao-leitura" href="', 'class="ligacao-leitura" href="../'))
                   for nome, p in cartoes]
        aprofundar = ''.join(f'<details class="nota-aula"><summary>Aprofundar · {nome}</summary>{p}</details>'
                             for nome, p in cartoes)
        quadro = esquema(d)
        acesso = f'<a class="aula-unidade" href="aula/#{uid}-texto">Projetar esta unidade</a>'
        acesso += (f'<a class="aula-unidade" href="../../obras/ler/#{modulo}-{uid}">Ler as obras desta unidade</a>')
        acesso += f'<a class="aula-unidade" href="#{uid}-oficina-de-leitura">Oficina de escrita</a>'
        acesso += f'<a class="aula-unidade" href="#{uid}-videos">Ver e ouvir</a>'
        unidade = unidade.replace(f'<h2 id="t{i}">{pergunta}</h2>', f'<h2 id="t{i}">{pergunta}</h2>' + inserir(acesso), 1)
        normal = (f'<section class="quadro-da-aula" id="{uid}-quadro-aula"><h3>{escape(d["titulo"])}</h3>{quadro}'
                  f'<details><summary>{escape(d["conclusao"])}</summary><p>{comentar(d)}</p></details>'
                  f'<a class="aula-unidade" href="aula/#{uid}-esquema">Projetar este esquema</a></section>')
        unidade = unidade.replace('<section aria-labelledby="estudar-', inserir(normal + ver_e_ouvir(codigo)) + '<section aria-labelledby="estudar-', 1)
        escrita = f'data-etapa="exemplo" id="{uid}-exemplo">'
        estudo = (f'<section class="quadro-da-aula oficina-da-unidade" id="{uid}-oficina-de-leitura">'
                  f'<h3>{titulo_oficina}</h3>' + compor(codigo)
                  + oficina_unidade(codigo, '../../') + '</section>')
        foco = focos.get(uid)
        componentes = inserir(estudo)
        if foco:
            ler = f'data-etapa="ler" id="{uid}-ler">'
            if ler not in unidade:
                raise ValueError(f'Etapas em falta em {modulo}-{uid}')
            unidade = unidade.replace(ler, ler + inserir(rever(foco, modulo, uid)), 1)
            componentes = inserir(escrever(foco, modulo, uid)) + componentes
        # A atividade de transferência abre esta etapa nas edições que já a incluem.
        etapa = re.search(re.escape(escrita) +
                          rf'(?:<!-- inicio-introducao:transferencia-{i} -->.*?<!-- fim-introducao -->)?',
                          unidade, re.S)
        if not etapa:
            raise ValueError(f'Etapa de exemplo em falta em {codigo}')
        unidade = unidade[:etapa.end()] + componentes + unidade[etapa.end():]
        unidades[i] = unidade
        atalhos.append(f'<a href="#{uid}-texto">Unidade {i} · {tema}</a>')
        opcoes.append(f'<option value="{uid}">Unidade {i} · {tema}</option>')
        vistas = [
            entrada_projetada(codigo, escape(foco['titulo']) if foco else pergunta, fonte, comentario, foco),
            ('Mapa de leitura', mapa_projetado(codigo) +
             f'<details class="nota-aula"><summary>{escape(d["titulo"])}</summary>{quadro}</details>'),
            (encontrar(r'<h3 id="estudar-u\d+">(.*?)</h3>', unidade), tabela),
            (escape(d['conclusao']), desenvolver(d, aprofundar)),
        ]
        if foco:
            vistas[3] = (escape(d['conclusao']), vistas[3][1] +
                          '<details class="escrita-projetada"><summary>Do excerto à resposta</summary>' +
                          oficina(foco) + '</details>')
        vistas[3] = (vistas[3][0], vistas[3][1] + oficina_unidade(f'{modulo}-{uid}', '../../../'))
        vistas.append(('Ver e ouvir', ver_e_ouvir(codigo, projetada=True)))
        vistas.append((titulo_oficina, compor(codigo, projetada=True)))
        link_obra = (f'<p><a class="aula-unidade" href="../../../obras/ler/#{modulo}-{uid}">'
                     'Ler a obra com a turma</a></p>')
        fonte_projetavel = re.search(r'<!-- fonte-projetavel -->(.*?)<!-- /fonte-projetavel -->', unidade, re.S)
        documento = ''
        if fonte_projetavel:
            documento = fonte_projetavel[1].replace('href="../../', 'href="../../../')
            documento = documento.replace("url('../../", "url('../../../")
        vistas[0] = (vistas[0][0], vistas[0][1] + documento + link_obra)
        for (chave, _), (titulo_vista, corpo) in zip(FASES, vistas):
            regresso = f' data-regresso="{uid}-resposta-escrita"' if foco and chave == 'leitura' else ''
            if chave == 'texto':
                regresso = f' data-regresso="{codigo}-situacao"'
            elif chave == 'oficina':
                regresso = f' data-regresso="{uid}-oficina-de-leitura"'
            elif chave == 'video':
                regresso = f' data-regresso="{uid}-videos"'
            elif chave == 'esquema':
                regresso = f' data-regresso="mapa-{codigo}-estudo"'
            paineis.append(f'<section class="vista-aula" id="{uid}-{chave}" data-unidade="{uid}"{regresso}>'
                           f'<p class="origem-aula">Unidade {i} · {tema}</p>'
                           f'<h2 tabindex="-1">{titulo_vista}</h2>{corpo}</section>')
            if chave == 'texto':
                paineis.extend((leitura_projetada.focar(codigo), leitura_projetada.comparar(codigo)))
                pergunta_sala = questao_de_exame(codigo, projetado=True).replace(
                    '<h4 id=', '<h2 tabindex="-1" id=', 1).replace('</h4>', '</h2>', 1)
                paineis.append(f'<section class="vista-aula lp-vista" id="{uid}-pergunta" data-base="{uid}-texto" '
                               f'data-unidade="{uid}" data-regresso="{codigo}-pergunta-exame" '
                               'data-designacao="Pergunta de exame" data-leitura-projetada>' + pergunta_sala +
                               f'<p class="lp-volta"><a href="#{uid}-texto">Voltar ao texto da unidade</a></p></section>')
            if chave == 'oficina' and codigo in CENAS_FARSA:
                paineis.append(escrita_da_cena(codigo, projetada=True))
            if codigo == 'm4-u2' and chave == 'texto':
                observacao = documento_mapa(codigo, '../../../', tarefa=(
                    'Compara os nomes da família com a designação «O Romeiro». '
                    'Indica o que a página de 1844 permite saber sobre ele antes de começar o diálogo.'))
                paineis.append('<section class="vista-aula vista-cena" id="u2-romeiro" data-base="u2-texto" '
                               'data-unidade="u2" data-regresso="romeiro-cena-estudo">'
                               + cena_romeiro(projetado=True) + '<div class="mapa-leitura documento-em-cena">' + observacao + '</div>' +
                               '<p><a class="aula-unidade" href="#u2-texto">Voltar à leitura da unidade</a></p></section>')
    if len(opcoes) != sum(k.startswith(modulo + '-') for k in dados):
        raise ValueError(f'Unidades em falta no {modulo}')
    fases = ''.join(f'<a href="#u1-{chave}" data-fase="{chave}">{rotulo}</a>' for chave, rotulo in FASES)
    estilo_foco = '<link rel="stylesheet" href="../../../assets/unidades-em-foco.css?v=1">' if focos else ''
    estilo_documento = ('<link rel="stylesheet" href="../../../assets/lupa-documental.css">'
                        if '<!-- fonte-projetavel -->' in texto else '')
    aula = f'''<!doctype html>
<html lang="pt-PT" data-appearance-site="pt">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{titulo} · Aula projetada · M{numero}</title>
<link rel="stylesheet" href="../../../assets/appearance.css">
<link rel="stylesheet" href="../../../assets/aula-caderno.css?v=5"><link rel="stylesheet" href="../../../assets/projecao-leitura.css">{estilo_foco}{recursos_mapa('../../../')}{recursos_situacao('../../../')}{recursos_voz('../../../')}{recursos_romeiro('../../../') if numero == 4 else ''}
<link rel="stylesheet" href="../../../assets/oficina-textual.css">
<script defer src="../../../assets/appearance.js?v=20261025-universal-1"></script>
<script defer src="../../../assets/leitura-unidade.js?v=1"></script>
<script defer src="../../../assets/aula-caderno.js?v=6"></script><script defer src="../../../assets/projecao-leitura.js"></script>{recursos_questao('../../../')}{estilo_documento}{recursos_video('../../../', modulo)}</head>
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
