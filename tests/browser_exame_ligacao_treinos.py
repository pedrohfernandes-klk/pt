"""Verifica o percurso até ao diagnóstico, aos treinos e à prova, em dois temas e larguras."""
from functools import partial
from http.server import ThreadingHTTPServer
import argparse
import threading

from playwright.sync_api import sync_playwright
from browser_m1_and_inventory import ROOT, QuietHandler


def verificar(page, host):
    erros = []
    page.on('pageerror', lambda erro: erros.append(str(erro)))
    page.goto(f'{host}/exame/')
    iniciar = page.get_by_role('link', name='Começar pelas três perguntas')
    iniciar.wait_for()
    assert page.locator('main h1').inner_text() == 'Por onde começo?'
    assert page.locator('.session-card').count() == 0
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    iniciar.focus()
    page.keyboard.press('Enter')
    page.locator('.pe-diagnostico').wait_for()
    perguntas = page.locator('.pe-pergunta details')
    assert perguntas.count() == 3
    assert page.locator('.pe-pergunta details[open]').count() == 0
    perguntas.nth(1).locator('summary').click()
    perguntas.nth(1).get_by_role('link', name='Trabalhar conectores e relações de sentido').click()
    page.locator('.pe-apoio summary').click()
    assert page.locator('.pe-apoio a[href*="desafios-de-gramatica"]').is_visible()
    page.get_by_role('link', name='Escolher outra sessão').first.click()
    page.wait_for_selector('.session-card')
    assert page.locator('.session-card').count() == 27
    page.locator('#search').fill('Cesário')
    assert page.locator('.session-card').count() == 1
    page.locator('.pt-orientacao').get_by_role('link', name='Percurso', exact=True).click()
    treino = page.get_by_role('link', name='Fazer um treino específico')
    treino.focus()
    assert treino.evaluate('a => a.matches(":focus")')
    page.keyboard.press('Enter')
    page.get_by_role('heading', level=1, name='Oito treinos de exame').wait_for()
    assert page.locator('.cartao-p').count() == 8
    page.locator('.pt-orientacao').get_by_role('link', name='Percurso', exact=True).click()
    page.get_by_role('link', name='Resolver uma prova em cartões').click()
    page.get_by_role('heading', level=1, name='Provas em cartões').wait_for()
    assert not erros, erros


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url')
    args = ap.parse_args()
    server = None
    if args.url:
        host = args.url.rstrip('/')
    else:
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        host = f'http://127.0.0.1:{server.server_port}'
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for largura in (360, 900):
                for tema in ('light', 'dark'):
                    ctx = browser.new_context(viewport={'width': largura, 'height': 900}, color_scheme=tema)
                    verificar(ctx.new_page(), host)
                    ctx.close()
            browser.close()
    finally:
        if server:
            server.shutdown()


if __name__ == '__main__':
    main()
