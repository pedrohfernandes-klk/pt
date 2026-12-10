"""Verifica o sumário, as três etapas e as ligações às oficinas dos cadernos."""

import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_cadernos_percurso import Pages, ROOT


class ServidorDeTeste(ThreadingHTTPServer):
    request_queue_size = 128


def main():
    with ServidorDeTeste(("127.0.0.1", 0), partial(Pages, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/pt/"
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
                for width, scheme in ((320, "light"), (390, "dark"), (1280, "light")):
                    page = browser.new_page(viewport={"width": width, "height": 844}, color_scheme=scheme)
                    page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"), lambda route: route.abort())
                    errors = []
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    for number in range(1, 10):
                        url = f"{origin}m{number}/estudo/"
                        page.goto(url, wait_until="domcontentloaded")
                        page.locator(".caderno-por-unidade").wait_for(state="attached")
                        ano = 10 + (number - 1) // 3
                        expect(page.get_by_role("link", name=f"Voltar ao {ano}.º ano")).to_be_visible()
                        expect(page.locator("main > .unit").first).to_be_hidden()
                        links = page.locator('#sumario > ul a[href^="#u"]')
                        assert links.count() == (3 if number in (4, 7) else 2), url
                        for link in links.all():
                            excerto = link.get_attribute("href")
                            assert re.fullmatch(r"#u[1-3]-excerto", excerto), excerto
                            unit = excerto.removesuffix("-excerto")
                            expect(link.locator("strong")).to_be_visible()
                            expect(link.locator(".entrada-pergunta")).to_be_visible()
                            link.focus()
                            link.press("Enter")
                            expect(page).to_have_url(url + excerto)
                            expect(page.locator(f"{excerto} .pt-intro-excerto blockquote")).to_be_in_viewport()
                            expect(page.locator(f"{excerto} .caderno-titulo-leitura")).to_have_text(link.locator("strong").inner_text())
                            barra = page.locator(".pt-orientacao-acoes")
                            expect(barra.get_by_role("link", name="Ler", exact=True)).to_have_attribute("href", excerto)
                            barra.get_by_role("link", name="Exemplo", exact=True).click()
                            expect(page).to_have_url(f"{url}#m{number}-{unit[1:]}-transferencia")
                            barra.get_by_role("link", name="Escrever", exact=True).click()
                            expect(page).to_have_url(f"{url}{unit}-escrita")
                            step = page.locator(f'{unit} .etapas-nav a[href="{unit}-praticar"]')
                            step.click()
                            expect(page.locator(f"{unit}-praticar")).to_be_focused()
                            expect(step).to_have_attribute("aria-current", "location")
                            expect(page.locator(f"{unit}-ler")).to_be_hidden()
                            expect(page.locator(f"{unit}-praticar .pratica-guia")).to_be_visible()
                            assert page.locator(f"{unit}-praticar").evaluate(
                                """e => e.querySelector('.treino-autonomo').compareDocumentPosition(
                                  e.querySelector('.oficinas-origem')) & Node.DOCUMENT_POSITION_FOLLOWING"""
                            ), url + unit
                            page.goto(f"{url}{unit}-dge")
                            expect(page.locator(f"{unit}-dge")).to_have_attribute("open", "")
                            page.locator(f"{unit} .voltar-unidades").click()
                            expect(link).to_be_in_viewport()
                        page.wait_for_function("document.documentElement.scrollWidth <= innerWidth + 1")
                        assert not errors, (url, errors)
                    exam = origin + "exame/#s07/ler"
                    page.goto(exam)
                    support = page.locator(".pe-apoio")
                    support.locator("summary").click()
                    support.get_by_role("link", name="A notícia que Telmo já não deseja").click()
                    expect(page).to_have_url(re.compile(r"m4/estudo/\?sessao=s07%2Fler#u2-livro$"))
                    back = page.get_by_role("link", name="Voltar à sessão de exame")
                    expect(back).to_have_count(1)
                    back.click()
                    expect(page).to_have_url(exam)
                    expect(page.locator("body")).to_have_attribute("data-fase", "ler")
                    assert not errors, errors
                    if os.getenv("PT_CADERNO_CAPTURE"):
                        page.goto(f"{origin}m4/estudo/")
                        page.screenshot(path=f"/tmp/pt-caderno-{width}.png")
                    page.close()
                    print(f"9 cadernos a {width} px ({scheme})")
                page = browser.new_page(java_script_enabled=False)
                page.goto(f"{origin}m4/estudo/#u2-dge")
                expect(page.locator("#u2-dge summary").first).to_be_visible()
                expect(page.locator("#u2-ler")).to_be_visible()
                page.close()
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
