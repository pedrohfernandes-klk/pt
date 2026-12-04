#!/usr/bin/env python3
"""04/12/2026: manual contínuo, primeira fatia (relatório «PT · Relatório e briefing de intervenção», 4/12/2026).

Só ligações e escolhas; não há matéria nova. O que muda:
- capa de cada módulo (m1–m9): «Estudar a matéria» passa a ser uma escolha de primeiro nível, ao lado de
  «Começar: …» (as lições); no topo de cada unidade, ao lado de «Estudar esta unidade», entra «Ver a tarefa»;
- tarefas (as 21 páginas, incluindo os endereços já distribuídos no Teams): a barra «Onde estás» ganha
  «Estudar a matéria», que abre a secção da unidade no caderno. As páginas das tarefas são geradas e
  congeladas pelos testes, por isso a ligação entra por assets/task-90.js (que todas carregam), não por aqui;
- desenho: assets/manual-continuo.css (ligado nas capas) dá às duas portas o mesmo peso de botão e às ligações
  de cada unidade a cor e o alvo de toque do resto da capa (antes saíam com o azul do navegador); no caderno, o
  treino de resposta restrita é um cartão como as oficinas (assets/caderno-v3.css);
- treinos de resposta restrita: «Rever a matéria no PT» abria uma lição; passa a abrir a secção do caderno
  (mN/estudo/#uK) e a lição fica como «Voltar à lição». Caminho inverso: cada unidade do caderno de M1–M3
  com treino correspondente ganha, em «Treinar para o exame», a ligação ao treino exato;
- mapa: saem as contagens «N lições» do índice. Não coincidiam com as da entrada (essas vêm do registo de
  progresso e são calculadas no navegador), e um índice não precisa de as repetir.

As edições ficam em scripts/manual_continuo_20261204.json ({ficheiro: [marca, [[posição, antes, depois], …]]},
posições na versão final, LF). É a camada mais recente: caderno_modulo.undo_for_path desfá-la primeiro.

Uso:
  python3 scripts/manual_continuo_20261204.py --aplicar    aplica sobre a árvore anterior e escreve o manifesto
  python3 scripts/manual_continuo_20261204.py --verificar  confere que desfazer e refazer dá a árvore atual
  python3 scripts/manual_continuo_20261204.py --reverter   devolve os ficheiros ao estado anterior (reversão)
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFESTO = ROOT / 'scripts/manual_continuo_20261204.json'
MARCA = ' data-manual-continuo=""'
RESTRITA = 'exame/resposta-restrita/index.html'


def _body(texto):
    m = re.search(r'<body(?=[\s>])', texto)
    if not m:
        raise ValueError('sem <body>')
    return (m.end(), '', MARCA)


def _capa(n, texto):
    ed = [_body(texto)]
    m = re.search(r'(<div class="module-entry"><a class="cz-button primary"[^>]*>.*?</a>)', texto, re.S)
    if not m:
        raise ValueError(f'M{n}: entrada do módulo em falta')
    ed.append((m.end(), '', '<a class="cz-button estudar-materia" href="./estudo/">Estudar a matéria</a>'))
    head = texto.index('</head>')
    ed.append((head, '', '<link rel="stylesheet" href="../assets/manual-continuo.css?v=20261204">'))
    seccoes = [s.start() for s in re.finditer(r'<h2[^>]*id="unidade-pedagogica-\d"', texto)]
    for k, inicio in enumerate(seccoes, 1):
        fim = seccoes[k] if k < len(seccoes) else len(texto)
        bloco = texto[inicio:fim]
        p = re.search(rf'<p class="estudo-unidade"><a href="\./estudo/#u{k}">Estudar esta unidade</a>', bloco)
        t = re.search(r'href="(\.\./tarefas/m\d-u\d[^"/]*/)"', bloco)
        if not p or not t:
            raise ValueError(f'M{n}: unidade {k} sem estudo ou sem tarefa')
        ed.append((inicio + p.end(), '', f'<a href="{t[1]}">Ver a tarefa</a>'))
    return ed



def _unidade_da_licao(rel):
    corpo = (ROOT / rel / 'index.html').read_text(encoding='utf-8')
    return re.search(r'data-unit-number="(\d)"', corpo)[1]


def _unidade_da_leitura(modulo, rota):
    capa = (ROOT / modulo / 'index.html').read_text(encoding='utf-8')
    pos = capa.index(f'href="./{rota}/"')
    return re.findall(r'id="unidade-pedagogica-(\d)"', capa[:pos])[-1]


def treinos(texto):
    """[(id, título, módulo, unidade, posição do «Rever a matéria», texto antigo)] pela ordem da página."""
    out = []
    for s in re.finditer(r'<section class="pt-revisao-treino" id="([a-z-]+)"', texto):
        fim = texto.find('</section>', s.end())
        bloco = texto[s.start():fim]
        titulo = re.sub(r'<[^>]+>', '', re.search(r'<h2 id="[a-z-]+-titulo">(.*?)</h2>', bloco, re.S)[1])
        voltar = re.search(r'<p class="voltar">.*?</p>', bloco, re.S)
        leitura = re.search(r'href="\.\./\.\./(m\d)/([a-z0-9-]+)/"', voltar[0])
        rever = re.search(r'<a href="\.\./\.\./(m\d)/((?:licao-[a-z0-9-]+)/)?">Rever a matéria no PT</a>', voltar[0])
        modulo = leitura[1]
        unidade = (_unidade_da_licao(f'{modulo}/{rever[2].rstrip("/")}') if rever[2]
                   else _unidade_da_leitura(modulo, leitura[2]))
        out.append((s[1], ' '.join(titulo.split()), modulo, unidade,
                    s.start() + voltar.start() + rever.start(), rever[0]))
    return out


def _restrita(texto):
    ed = [_body(texto)]
    for _id, _t, modulo, unidade, pos, antigo in treinos(texto):
        licao = re.search(r'href="([^"]+)"', antigo)[1]
        novo = (f'<a href="../../{modulo}/estudo/#u{unidade}">Rever a matéria no caderno</a>'
                + ('' if licao.endswith(f'/{modulo}/') else f' · <a href="{licao}">Abrir a lição</a>'))
        ed.append((pos, antigo, novo))
    return ed


def _estudo(modulo, texto, lista):
    ed = [_body(texto)]
    for k in sorted({u for _i, _t, m, u, *_ in lista if m == modulo}):
        unidade = re.search(rf'<section[^>]*class="unit" id="u{k}"', texto)
        sec = texto.find('<section class="oficinas-origem">', unidade.end())
        fim = texto.find('</section>', sec)
        links = ''.join(f'<li><a href="../../exame/resposta-restrita/#{i}">{t}</a></li>'
                        for i, t, m, u, *_ in lista if m == modulo and u == k)
        ed.append((fim, '', '<aside class="treino-restrita" aria-label="Treino de resposta restrita">'
                            '<p><b>Resposta restrita</b> Aplica o que estudaste a um texto novo. Escreve, '
                            f'depois revê a resposta com a grelha.</p><ul>{links}</ul></aside>'))
    return ed


def _mapa(texto):
    ed = [_body(texto)]
    for m in re.finditer(r'<small class="map-count">\d+ lições</small>', texto):
        ed.append((m.start(), m[0], ''))
    return ed


def planear(textos):
    lista = treinos(textos[RESTRITA])
    plano = {f'm{n}/index.html': (lambda t, n=n: _capa(n, t)) for n in range(1, 10)}
    plano[RESTRITA] = _restrita
    for mod in sorted({m for _i, _t, m, *_ in lista}):
        plano[f'{mod}/estudo/index.html'] = lambda t, mod=mod: _estudo(mod, t, lista)
    plano['mapa/index.html'] = _mapa
    return plano


def aplicar_edicoes(texto, edicoes):
    partes, fim, desvio, finais = [], 0, 0, []
    for pos, antes, depois in sorted(edicoes, key=lambda e: e[0]):
        if pos < fim or not texto.startswith(antes, pos):
            raise ValueError(f'edição sobreposta ou divergente na posição {pos}')
        partes += [texto[fim:pos], depois]
        finais.append([pos + desvio, antes, depois])
        desvio += len(depois) - len(antes)
        fim = pos + len(antes)
    partes.append(texto[fim:])
    return ''.join(partes), finais


def _manifesto():
    return json.loads(MANIFESTO.read_text(encoding='utf-8')) if MANIFESTO.exists() else {}


def reverter(rel, texto, manifesto=None):
    registo = (manifesto or _manifesto()).get(str(rel))
    if not registo or registo[0] not in texto:
        return texto
    texto = texto.replace('\r\n', '\n')
    for pos, antes, depois in reversed(registo[1]):
        if not texto.startswith(depois, pos):
            raise ValueError(f'{rel}: edição inesperada na posição {pos}')
        texto = texto[:pos] + antes + texto[pos + len(depois):]
    return texto


def _escrever(rel, texto):
    # Conserva as quebras de linha do ficheiro (alguns índices e cadernos estão em CRLF).
    crlf = b'\r\n' in (ROOT / rel).read_bytes()
    (ROOT / rel).write_bytes((texto.replace('\n', '\r\n') if crlf else texto).encode('utf-8'))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument('--aplicar', action='store_true')
    g.add_argument('--verificar', action='store_true')
    g.add_argument('--reverter', action='store_true')
    a = ap.parse_args()
    manifesto = _manifesto()
    atuais = {str(p.relative_to(ROOT)): p.read_text(encoding='utf-8')
              for p in [ROOT / RESTRITA, *ROOT.glob('m[1-9]/index.html'), *ROOT.glob('m[1-9]/estudo/index.html'),
                        ROOT / 'mapa/index.html']}
    base = {rel: reverter(rel, t, manifesto) for rel, t in atuais.items()}
    if a.reverter:
        for rel in manifesto:
            if base[rel] != atuais[rel]:
                _escrever(rel, base[rel])
        return
    novo, resultado = {}, {}
    for rel, fn in planear(base).items():
        resultado[rel], finais = aplicar_edicoes(base[rel], fn(base[rel]))
        novo[rel] = [MARCA.strip(), finais]
        if reverter(rel, resultado[rel], novo) != base[rel]:
            raise SystemExit(f'{rel}: a reversão não devolve a base')
    if a.verificar:
        erros = [rel for rel in resultado if resultado[rel] != atuais[rel]] + ([] if novo == manifesto else ['manifesto'])
        if erros:
            raise SystemExit('Por aplicar: ' + ', '.join(erros))
        print(f'{len(resultado)} ficheiros conferidos')
        return
    for rel, texto in resultado.items():
        _escrever(rel, texto)
    MANIFESTO.write_text(json.dumps(novo, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(resultado)} ficheiros; {sum(len(v[1]) for v in novo.values())} edições')


if __name__ == '__main__':
    sys.exit(main())
