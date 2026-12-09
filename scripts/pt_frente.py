"""Instala a entrada comum no início, nos índices de ano e nos módulos."""
import argparse
from html import escape, unescape
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MARK = r'<!-- pt-frente:inicio -->.*?<!-- pt-frente:fim -->'
CHOICES = r'<!-- pt-escolhas:inicio -->.*?<!-- pt-escolhas:fim -->'


ANTIGO = '<h2 class="titulo-cadernos" id="cadernos-de-modulo">Cadernos de módulo</h2>'
TITULO = ANTIGO.replace('Cadernos de módulo', 'Cadernos e lições')
EXAME = '<a class="site-map-link" href="exame/">Preparação de exame</a>'
PORTAS = '<nav class="portas-curso" aria-label="Navegação do curso">'


def sem_frente(text):
    text = text.replace(TITULO, ANTIGO, 1)
    text = text.replace('<!-- atalho-exame-na-capa -->', EXAME, 1)
    text = text.replace('class="mobile-jump" hidden', 'class="mobile-jump"', 1)
    text = re.sub(r'(<li data-m="M[1-9]"><a) class="caderno-principal" href="(m[1-9]/)estudo/"', r'\1 href="\2"', text)
    text = re.sub(r'(<a class="mod-a" href="\.\./m[1-9]/)estudo/"', r'\1"', text)
    text = re.sub(CHOICES, '', text, flags=re.S)
    return re.sub(MARK, '', text, count=1, flags=re.S)


def pages():
    yield ROOT / 'index.html'
    yield from sorted(ROOT.glob('[1-3]/index.html'))
    yield from sorted(ROOT.glob('m[1-9]/index.html'))


def escolhas_inicio(html):
    html = html.replace(ANTIGO, TITULO, 1)
    dados = json.loads(re.search(r'window\.EPI_ANOS=(\{.*?\});\(function', html).group(1))
    percurso = {m['m']: {l['url'] for l in m['licoes']} for m in dados['mods']}
    guia = ('<!-- pt-escolhas:inicio --><p class="guia-escolha">'
            'Abre um caderno para estudar pela ordem das unidades.</p>'
            '<nav class="leituras-inicio" aria-label="Leitura das obras"><a href="obras/ler/">Ler as obras</a></nav><!-- pt-escolhas:fim -->')
    html = html.replace('<nav class="mobile-jump"', guia + '<nav class="mobile-jump" hidden', 1)
    html = html.replace(PORTAS + EXAME, PORTAS + '<!-- atalho-exame-na-capa -->', 1)

    def inserir(match):
        codigo = match[1]
        pasta = codigo.lower()
        caderno = (ROOT / pasta / 'estudo/index.html').read_text(encoding='utf-8')
        grupos = []
        titulos = re.findall(r'<p class="meta">M[1-9] · Unidade \d+ · ([^<]+)</p>', caderno)
        for numero, lista in enumerate(re.findall(
            r'<summary>Lições desta unidade</summary>\s*<ul class="lessons">(.*?)</ul>',
            caderno, re.S
        ), 1):
            links = []
            for rota, titulo in re.findall(r'<a href="\.\./(licao-[\w-]+/)">[^<]*? · (.*?)</a>', lista):
                nome = escape(unescape(re.sub(r'<[^>]+>', '', titulo)))
                href = f'{pasta}/{rota}'
                extra = '<small>Complemento do caderno</small>' if href not in percurso[codigo] else ''
                links.append(f'<li><a href="{href}"><span>{nome}{extra}</span></a></li>')
            if len(links) != lista.count('data-lesson=') or not links:
                raise ValueError(f'Lista de lições incompleta em {codigo}, unidade {numero}')
            unidade = f'Unidade {numero}'
            if numero <= len(titulos):
                unidade += ' · ' + escape(unescape(titulos[numero - 1]))
            grupos.append(f'<p>{unidade}</p><ol>{"".join(links)}</ol>')
        if not grupos:
            raise ValueError(f'Sem lições em {codigo}')
        principal = match[0].replace(f'<a href="{pasta}/">', f'<a class="caderno-principal" href="{pasta}/estudo/">', 1)
        return (principal + '<!-- pt-escolhas:inicio --><div class="escolhas-modulo">'
                f'<details><summary>Escolher lição<span class="p-sr"> do {codigo}</span></summary>'
                f'<div class="licoes-modulo">{"".join(grupos)}'
                f'<a href="{pasta}/#sumario-do-caderno">Ver lições e tarefas do módulo</a></div></details></div><!-- pt-escolhas:fim -->')

    resultado, total = re.subn(r'<li data-m="(M[1-9])"><a [^>]+>.*?</a>(?=</li>)', inserir, html, flags=re.S)
    if total != 9:
        raise ValueError(f'Esperavam-se nove módulos na página inicial, encontrados {total}')
    return resultado


def indice_licoes(html, numero):
    """O índice de lições e o caderno têm endereços e nomes distintos."""
    titulo = f'Caderno do módulo {numero}'
    html = html.replace('<title>' + titulo + ': ', '<title>Lições e tarefas · ')
    html = html.replace('<div class="marca">' + titulo + ' · ', f'<div class="marca">Lições e tarefas · Módulo {numero} · ')
    html = html.replace('<h2>Sumário do caderno</h2>', '<h2>Lições e tarefas por unidade</h2>')
    html = html.replace('href="#sumario-do-caderno">Ver o sumário</a>', 'href="#sumario-do-caderno">Escolher uma unidade</a>')
    abertura = '<div class="module-entry"><a class="cz-button primary" data-module-next'
    if abertura in html:
        html = html.replace(abertura, '<div class="module-entry"><a class="cz-button primary" href="./estudo/">Abrir caderno</a><a class="caderno-sumario-link" data-module-next', 1)
    return html


def aplicar(path, html):
    prefix = '../' * len(path.parent.relative_to(ROOT).parts)
    recursos = re.search(MARK, html, re.S)
    if recursos:
        html = html.replace(recursos[0], '<!-- lugar-dos-recursos-da-frente -->', 1)
    retoma = re.search(r'<!-- inicio-retoma-inicio -->.*?<!-- fim-retoma -->', html, re.S)
    if retoma:
        html = html.replace(retoma[0], '', 1)
    html = sem_frente(html)
    modulo = re.fullmatch(r'm([1-9])', path.parent.name)
    if modulo:
        html = indice_licoes(html, int(modulo[1]))
    if not prefix:
        html = escolhas_inicio(html)
        if retoma:
            html = html.replace('<p class="guia-escolha">', retoma[0] + '<p class="guia-escolha">', 1)
    elif path.parent.name in {'1', '2', '3'}:
        html = re.sub(r'(<a class="mod-a" href="\.\./m[1-9]/)"', r'\1estudo/"', html)
    estilo = 'pt-frente' if prefix else 'pt-inicio'
    script_frente = f'<script defer src="{prefix}assets/pt-frente.js?v=2"></script>' if prefix else ''
    block = ('<!-- pt-frente:inicio -->'
             f'<link rel="stylesheet" href="{prefix}assets/pt-orientacao.css?v=2">'
             f'<link rel="stylesheet" href="{prefix}assets/{estilo}.css?v=2">'
             f'<script defer src="{prefix}assets/pt-orientacao.js?v=4"></script>'
             f'{script_frente}'
             '<!-- pt-frente:fim -->')
    if '</head>' not in html:
        raise ValueError(f'Sem cabeçalho em {path}')
    if recursos:
        return html.replace('<!-- lugar-dos-recursos-da-frente -->', block, 1)
    return html.replace('</head>', block + '</head>', 1)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verificar', action='store_true')
    args = parser.parse_args()
    for path in pages():
        original = path.read_bytes().decode('utf-8')
        output = aplicar(path, original)
        if args.verificar:
            if output != original:
                raise SystemExit(f'Entrada desatualizada em {path.relative_to(ROOT)}')
        elif output != original:
            path.write_bytes(output.encode('utf-8'))
