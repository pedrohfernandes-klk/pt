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


def sem_frente(text):
    text = text.replace(TITULO, ANTIGO, 1)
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
            '<strong>Abre o caderno</strong> para ler a obra e seguir a matéria pela ordem das unidades. '
            '<strong>Escolhe uma lição</strong> para ir diretamente à explicação e aos exercícios dessa aula.</p><nav class="leituras-inicio" aria-label="Leitura e projeção"><a href="obras/ler/">Ler as obras</a><a href="exame/aula/">Projetar uma aula de exame</a></nav><!-- pt-escolhas:fim -->')
    html = html.replace('<nav class="mobile-jump"', guia + '<nav class="mobile-jump"', 1)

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
        return (match[0] + '<!-- pt-escolhas:inicio --><div class="escolhas-modulo">'
                f'<a class="abrir-caderno" href="{pasta}/estudo/" aria-label="Abrir caderno do {codigo}">Abrir caderno</a>'
                f'<details><summary>Escolher lição<span class="p-sr"> do {codigo}</span></summary>'
                f'<div class="licoes-modulo">{"".join(grupos)}</div></details></div><!-- pt-escolhas:fim -->')

    resultado, total = re.subn(r'<li data-m="(M[1-9])"><a [^>]+>.*?</a>(?=</li>)', inserir, html, flags=re.S)
    if total != 9:
        raise ValueError(f'Esperavam-se nove módulos na página inicial, encontrados {total}')
    return resultado


def aplicar(path, html):
    prefix = '../' * len(path.parent.relative_to(ROOT).parts)
    html = sem_frente(html)
    if not prefix:
        html = escolhas_inicio(html)
    estilo = 'pt-frente' if prefix else 'pt-inicio'
    script_frente = f'<script defer src="{prefix}assets/pt-frente.js?v=1"></script>' if prefix else ''
    block = ('<!-- pt-frente:inicio -->'
             f'<link rel="stylesheet" href="{prefix}assets/pt-orientacao.css?v=2">'
             f'<link rel="stylesheet" href="{prefix}assets/{estilo}.css?v=1">'
             f'<script defer src="{prefix}assets/pt-orientacao.js?v=3"></script>'
             f'{script_frente}'
             '<!-- pt-frente:fim -->')
    if '</head>' not in html:
        raise ValueError(f'Sem cabeçalho em {path}')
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
