"""Verifica, num navegador, os percursos índice → caderno → lição → caderno.

Executar com python tests/browser_cadernos_percurso.py. CHROME_PATH permite
escolher o executável de Chromium instalado.
"""

import os
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]


class Pages(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path(path.removeprefix("/pt"))

    def log_message(self, *args):
        pass


def verificar_quadro(page):
    sintese = page.locator("details[data-sintese] li")
    total = sintese.count()
    assert total == 3, page.url
    abrir = page.get_by_role("button", name="Quadro-síntese")
    abrir.click()
    quadro = page.get_by_role("dialog")
    ideias = quadro.locator("li:visible")
    assert ideias.all_text_contents() == sintese.all_text_contents(), page.url
    quadro.get_by_role("button", name="Tapar as ideias").click()
    assert ideias.count() == 0, page.url
    for numero in range(1, total + 1):
        quadro.get_by_role("button", name=f"Revelar ideia {numero} de {total}").click()
        assert ideias.count() == numero, page.url
    page.keyboard.press("Escape")
    assert not quadro.is_visible() and abrir.evaluate("b => document.activeElement === b")


def verificar(page, origin):
    leituras = set()
    ligacoes = set()
    for modulo in range(1, 8):
        page.goto(f"{origin}/pt/m{modulo}/")
        destinos = page.locator("nav.leitura-complementar a[data-tipo=leitura]").evaluate_all(
            "(links) => links.map(a => a.href)"
        )
        assert destinos, f"M{modulo} sem cadernos no índice"
        for caderno in destinos:
            assert caderno not in leituras, f"Caderno repetido no índice: {caderno}"
            leituras.add(caderno)
            page.goto(caderno)
            if page.locator("main.folha").count():
                verificar_quadro(page)
            licoes = page.locator('header a[href*="licao-"]').evaluate_all(
                "(links) => [...new Set(links.map(a => a.href))]"
            )
            assert licoes, f"O cabeçalho não indica a lição de {caderno}"
            for licao in licoes:
                page.goto(licao)
                menu = page.locator("[data-c-painel] nav")
                regresso = menu.locator("a[data-caderno]").evaluate_all(
                    "(links) => links.map(a => a.href)"
                )
                assert regresso.count(caderno) == 1, (licao, caderno, regresso)
                ligacoes.add((licao, caderno))

    # Estas lições abrem uma passagem precisa de uma leitura que começa noutra lição.
    for codigo, leitura, secao in (
        ("m4-f04", "vieira-ouvir-o-argumento", "cidade"),
        ("m4-f26", "garrett-o-silencio-de-manuel", "espera"),
    ):
        licao = f"{origin}/pt/m4/licao-{codigo}/"
        page.goto(licao)
        page.get_by_role("button", name="Menu", exact=True).click()
        page.locator(f'[data-c-painel] a[data-caderno="{leitura}"]').click()
        assert page.url == f"{origin}/pt/m4/{leitura}/#{secao}"
        passagem = page.locator(f"section#{secao}")
        passagem.locator("summary").first.click()
        assert passagem.locator("details").first.evaluate("d => d.open")
        passagem.locator(f'a[href="../licao-{codigo}/"]').click()
        assert page.url == licao

    sessoes = set()
    for modulo in range(1, 10):
        page.goto(f"{origin}/pt/m{modulo}/")
        area = page.locator("aside.exame-modulo")
        assert area.count() == 1, f"M{modulo} sem proposta de exame"
        links = area.locator('a[href*="#s"]').evaluate_all("(items) => items.map(a => a.href)")
        assert links, f"M{modulo} sem ligação a uma sessão"
        sessoes.update(links)
    for url in sorted(sessoes):
        page.goto(url)
        numero = int(re.match(r"s(\d+)", urlsplit(url).fragment)[1])
        page.locator(".session-heading").filter(has_text=f"Sessão {numero:02d}").wait_for()

    for ano, destinos in enumerate((
        ["../exame/resposta-restrita/"],
        ["../exame/#s23/escrever"],
        ["../exame/#s26/escrever", "../exame/provas/"],
    ), start=1):
        page.goto(f"{origin}/pt/{ano}/")
        area = page.locator("#exame-fim-de-ano")
        area.wait_for()
        assert area.locator("a").evaluate_all(
            "(links) => links.map(a => a.getAttribute('href'))"
        ) == destinos, f"Ligações de fecho do ano {ano}"

    print(f"{len(leituras)} cadernos, {len(ligacoes)} ligações de regresso e "
          f"{len(sessoes)} destinos de sessão verificados, com os três fechos de ano.")


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Pages, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
                page = browser.new_page(viewport={"width": 390, "height": 844})
                page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"), lambda route: route.abort())
                verificar(page, f"http://127.0.0.1:{server.server_port}")
                browser.close()
        finally:
            server.shutdown()
