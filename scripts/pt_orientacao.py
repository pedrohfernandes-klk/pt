"""Instala a folha de navegação comum nas páginas de estudo, treino e exame."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MARK = r'<!-- pt-orientacao:inicio -->.*?<!-- pt-orientacao:fim -->'


def sem_orientacao(text):
    return re.sub(MARK, '', text, count=1, flags=re.S)


def pages():
    yield from sorted(ROOT.glob('m[1-9]/estudo/index.html'))
    yield ROOT / 'apoios/apagao/index.html'
    for page in sorted((ROOT / 'exame').rglob('index.html')):
        yield page


def aplicar(path, html):
    prefix = '../' * len(path.parent.relative_to(ROOT).parts)
    html = sem_orientacao(html)
    block = ('<!-- pt-orientacao:inicio -->'
             f'<link rel="stylesheet" href="{prefix}assets/pt-orientacao.css?v=1">'
             f'<script defer src="{prefix}assets/pt-orientacao.js?v=1"></script>'
             '<!-- pt-orientacao:fim -->')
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
                raise SystemExit(f'Orientação desatualizada em {path.relative_to(ROOT)}')
        elif output != original:
            path.write_bytes(output.encode('utf-8'))
