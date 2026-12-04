"""Instala a entrada comum no início, nos índices de ano e nos módulos."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MARK = r'<!-- pt-frente:inicio -->.*?<!-- pt-frente:fim -->'


def sem_frente(text):
    return re.sub(MARK, '', text, count=1, flags=re.S)


def pages():
    yield ROOT / 'index.html'
    yield from sorted(ROOT.glob('[1-3]/index.html'))
    yield from sorted(ROOT.glob('m[1-9]/index.html'))


def aplicar(path, html):
    prefix = '../' * len(path.parent.relative_to(ROOT).parts)
    html = sem_frente(html)
    block = ('<!-- pt-frente:inicio -->'
             f'<link rel="stylesheet" href="{prefix}assets/pt-orientacao.css?v=2">'
             f'<link rel="stylesheet" href="{prefix}assets/pt-frente.css?v=1">'
             f'<script defer src="{prefix}assets/pt-orientacao.js?v=3"></script>'
             f'<script defer src="{prefix}assets/pt-frente.js?v=1"></script>'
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
