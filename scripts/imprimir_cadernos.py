"""Reconstrói os nove PDFs de estudo e as quatro fichas a partir do HTML do site."""
import argparse
import json
import os
import shutil
import tempfile
import unicodedata
from pathlib import Path
from urllib.parse import unquote, urlsplit

import pymupdf
from playwright.sync_api import sync_playwright


SITE = Path(__file__).resolve().parents[1]
PUBLICO = 'https://pedrohfernandes-klk.github.io/pt/'
MODULOS = {f'm{n}': (f'm{n}/estudo', f'PT-M{n}-estudo.pdf', unidades)
           for n, unidades in enumerate([2, 2, 2, 3, 2, 2, 3, 2, 2], 1)}
FICHAS = {
    'eca': ('m5/eca-vozes-e-projetos', 3),
    'garrett': ('m5/garrett-conversa-com-o-leitor', 3),
    'herculano': ('m5/herculano-a-abobada', 3),
    'mensagem': ('m7/mensagem-mar-e-porvir', 2),
}
EDICOES = {**MODULOS, **{nome: (pasta, pasta.split('/')[-1] + '.pdf', unidades)
                          for nome, (pasta, unidades) in FICHAS.items()}}


def normalizar(texto):
    # O compositor pode hifenizar palavras ou criar ligaturas ao mudar de linha.
    return ''.join(c for c in unicodedata.normalize('NFKD', texto).casefold() if c.isalnum())


def conferir_pdf(caminho, dados, unidades):
    with pymupdf.open(caminho) as pdf:
        paginas = [normalizar(pg.get_text(clip=pymupdf.Rect(0, 0, pg.rect.width, pg.rect.height - 34)))
                   for pg in pdf]
        texto = ''.join(paginas)
        if len(paginas) < unidades or any(not p for p in paginas):
            raise ValueError(f'{caminho.name}: documento incompleto ou página em branco.')
        for trecho in [dados['titulo'], 'Respostas comentadas', *dados['criterios']]:
            if normalizar(trecho) not in texto:
                raise ValueError(f'{caminho.name}: texto ausente na impressão: {trecho[:90]}')
        links = [link for pg in pdf for link in pg.get_links()]
        if not any(link['kind'] in (pymupdf.LINK_GOTO, pymupdf.LINK_NAMED) for link in links):
            raise ValueError(f'{caminho.name}: o sumário impresso perdeu as ligações internas.')
        if not any(link.get('uri', '').startswith(PUBLICO) for link in links):
            raise ValueError(f'{caminho.name}: falta a ligação à leitura no site.')
        return len(paginas), len(links)


def imprimir(browser, codigo, site, destino):
    pasta, nome, unidades = EDICOES[codigo]
    falhas = set()
    def servir(route):
        url = route.request.url
        if route.request.resource_type == 'script':
            # A página contém o conteúdo completo antes das interações do navegador.
            route.fulfill(content_type='application/javascript', body='')
            return
        if not url.startswith(PUBLICO):
            route.abort()
            return
        relativo = unquote(urlsplit(url).path[len('/pt/'):])
        recurso = (site / relativo).resolve()
        if not recurso.is_relative_to(site):
            route.abort()
            return
        if recurso.is_dir():
            recurso = recurso / 'index.html'
        if recurso.is_file():
            route.fulfill(path=recurso)
        else:
            falhas.add(relativo)
            route.fulfill(status=404, body='')

    contexto = browser.new_context(locale='pt-PT', color_scheme='light')
    try:
        pagina = contexto.new_page()
        pagina.route('**/*', servir)
        pagina.emulate_media(media='print')
        pagina.goto(PUBLICO + pasta + '/', wait_until='load')
        pagina.add_style_tag(path=SITE / 'assets/cadernos-papel.css')
        preparar = (SITE / 'scripts/preparar_caderno_papel.js').read_text(encoding='utf-8')
        dados = pagina.evaluate(preparar, {'numeroUnidades': unidades, 'modulo': codigo in MODULOS,
                                          'vinheta': f'../../assets/vinhetas/{codigo}.webp' if codigo in MODULOS else None,
                                          'prosa': codigo in ('eca', 'garrett', 'herculano')})
        if codigo in MODULOS:
            oficinas = json.loads((site / 'scripts/oficinas_textuais.json').read_text(encoding='utf-8'))
            for i in range(unidades):
                oficina = oficinas[f'{codigo}-u{i + 1}']
                figuras = pagina.locator(f'#u{i + 1}-documentos .oficina-imagem')
                if figuras.count() != len(oficina['imagens']):
                    raise ValueError(f'{codigo}-u{i + 1}: os documentos do caderno requerem regeneração.')
                dados['criterios'].extend(oficina['materia'].values())
        problemas = pagina.evaluate('''async () => {
          await document.fonts.ready;
          const imagens = [...document.querySelectorAll('main img')];
          await Promise.all(imagens.map(i => i.decode().catch(() => {})));
          return imagens.filter(i => !i.naturalWidth).map(i => i.getAttribute('src'));
        }''')
        if falhas or problemas:
            raise FileNotFoundError(f'{pasta}: recursos em falta: {sorted(falhas | set(problemas))}')
        alvo = destino / pasta / nome
        alvo.parent.mkdir(parents=True, exist_ok=True)
        pagina.pdf(path=alvo, format='A4', prefer_css_page_size=True, print_background=True,
                   tagged=True, outline=True)
        paginas, links = conferir_pdf(alvo, dados, unidades)
        print(f'{codigo}: {paginas} páginas · {links} ligações · {alvo.stat().st_size:,} bytes', flush=True)
        return alvo.relative_to(destino)
    finally:
        contexto.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('edicoes', nargs='*', metavar='EDIÇÃO',
                        help=' '.join(EDICOES) + ' (por omissão, todas)')
    parser.add_argument('--site', type=Path, default=SITE, help='raiz do site com as fontes HTML e recursos')
    parser.add_argument('--output-dir', type=Path, help='raiz de saída, com a mesma estrutura (por omissão, --site)')
    args = parser.parse_args()
    codigos = list(dict.fromkeys(args.edicoes or EDICOES))
    for codigo in codigos:
        if codigo not in EDICOES:
            parser.error('Edição desconhecida: ' + codigo)
    site = args.site.resolve()
    saida = (args.output_dir or site).resolve()
    with tempfile.TemporaryDirectory() as temporario, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'))
        try:
            prontas = [imprimir(browser, codigo, site, Path(temporario)) for codigo in codigos]
        finally:
            browser.close()
        # Nenhum PDF existente é substituído até todas as edições pedidas passarem.
        for relativo in prontas:
            alvo = saida / relativo
            alvo.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(dir=alvo.parent, delete=False) as ficheiro:
                copia = Path(ficheiro.name)
            try:
                shutil.copyfile(Path(temporario) / relativo, copia)
                os.replace(copia, alvo)
            finally:
                copia.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
