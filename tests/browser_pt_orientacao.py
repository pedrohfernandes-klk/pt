"""Verifica a orientação de estudo, prática e exame nas páginas públicas do PT."""
import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_cadernos_percurso import Pages, ROOT


def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Pages, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/pt/"
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
                for width, scheme in ((320, "dark"), (390, "light"), (1280, "light")):
                    page = browser.new_page(viewport={"width": width, "height": 844}, color_scheme=scheme)
                    page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"), lambda route: route.abort())
                    errors = []
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    page.goto(origin + "m4/estudo/#u2-praticar")
                    bar = page.get_by_role("navigation", name="Onde estás e o que podes fazer")
                    location = bar.locator(".pt-orientacao-local")
                    expect(location).to_have_text("M4 · Unidade 2")
                    expect(bar.get_by_role("link", name="Unidades", exact=True)).to_have_attribute("href", "#sumario")
                    chooser = page.get_by_role("navigation", name="Nesta prática")
                    chooser.get_by_role("link", name="Escrita").click()
                    expect(page).to_have_url(origin + "m4/estudo/#u2-escrita")
                    expect(bar.get_by_role("link", name="Escrever", exact=True)).to_have_attribute("aria-current", "location")
                    chooser.get_by_role("link", name="Apagão").click()
                    expect(location).to_have_text("M4 · Unidade 2")
                    expect(chooser.get_by_role("link", name="Apagão")).to_have_attribute("href", "#u2-apagao")
                    assert bar.evaluate("el => el.getBoundingClientRect().top") >= -1
                    quiz = page.locator("#u2-apagao")
                    quiz.get_by_role("button", name="Começar Apagão").click()
                    quiz.get_by_role("textbox").fill("pausa")
                    quiz.get_by_role("textbox").press("Enter")
                    expect(quiz.locator("[data-prompt] mark")).to_have_text("Pausa")
                    if os.getenv("PT_EXAM_CAPTURE"):
                        page.screenshot(path=f"/tmp/pt-unificado-game-{width}.png")
                    bar.locator("summary").click()
                    bar.get_by_role("link", name="Treinos de exame deste módulo").click()
                    page.get_by_role("link", name="Ler o reconhecimento em Frei Luís de Sousa").click()
                    expect(page).to_have_url(re.compile(r"/exame/\?caderno=m4#s07$"))
                    expect(location).to_have_text("Sessão 07 · Aquecer")
                    page.locator('.phase-nav a[data-fase="ler"]').click()
                    expect(location).to_have_text("Sessão 07 · Ler")
                    expect(bar.get_by_role("link", name="Percurso de exame")).to_have_attribute("href",origin+"exame/?caderno=m4#inicio")
                    expect(page.locator('.phase-nav a[data-fase="ler"]')).to_have_attribute("aria-current","step")
                    expect(page).to_have_url(re.compile(r"#s07/ler$"))
                    if os.getenv("PT_EXAM_CAPTURE"):
                        page.screenshot(path=f"/tmp/pt-unificado-exame-{width}.png")
                    bar.get_by_role("link", name="Caderno M4").click()
                    expect(page).to_have_url(origin+"m4/estudo/#exame")
                    bar.locator("summary").click()
                    expect(bar.get_by_role("link", name="Descarregar o PDF")).to_be_visible()
                    bar.locator("summary").press("Escape")
                    expect(bar.locator("details")).not_to_have_attribute("open", "")
                    for path,title in (
                        ("exame/treinos/escrita/", "Treinos de exame"),
                        ("exame/provas/2026-2f/grupo-i/", "Provas de exame"),
                        ("exame/aquecimentos/s07/", "Sessão 07 · Aquecimento"),
                        ("exame/laboratorio/", "Laboratório de respostas"),
                        ("apoios/apagao/", "Apagão · Conceitos-chave"),
                    ):
                        page.goto(origin + path)
                        expect(location).to_have_text(title)
                        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), path
                    page.goto(origin + "exame/?projetar=1#s07/ler")
                    expect(page.locator(".pt-orientacao")).to_be_hidden()
                    expect(page.locator(".phase-content")).to_be_visible()
                    assert not errors, errors
                    page.close()
                    print(f"Orientação validada a {width} px ({scheme})")
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
