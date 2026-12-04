"""Verifica as três entradas do caderno e os cinco desafios por unidade."""

import json
import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_cadernos_percurso import Pages, ROOT

DATA = json.loads((ROOT / "scripts/caderno_apagao_dados.json").read_text())


def run_unit(page, origin, number, unit, data, try_wrong):
    url = f"{origin}m{number}/estudo/"
    page.goto(url)
    intents = page.locator(".caderno-intencoes")
    expect(intents.get_by_role("link", name="Estudar")).to_be_visible()
    intents.get_by_role("link", name="Preparar o exame").click()
    expect(page).to_have_url(url + "#exame")
    intents.get_by_role("link", name="Praticar").click()
    practice = page.locator("#pratica")
    expect(practice).to_have_attribute("open", "")
    practice.locator(f'a[href="#{unit}-apagao"]').click()
    expect(page).to_have_url(url + f"#{unit}-apagao")
    quiz = page.locator(f"#{unit}-apagao")
    quiz.get_by_role("button", name="Começar Apagão").click()
    answer = quiz.get_by_role("button", name="Verificar resposta")
    next_ = quiz.locator(".apagao-continuar")
    hint = quiz.locator(".apagao-ajuda")
    solution = quiz.get_by_role("button", name="Ver solução")
    term_list = quiz.locator("[data-cloze] b").all_text_contents()
    for i, kind in enumerate(("Escrever", "Escolher", "Escrever", "Ordenar", "Escrever"), 1):
        expect(quiz.locator("[data-step]")).to_have_text(f"Desafio {i} de 5 · {kind}")
        expect(solution).to_be_hidden()
        if kind == "Escrever":
            field = quiz.locator("[data-prompt]").get_by_role("textbox", name="Expressão em falta")
            expect(field).to_be_visible()
            assert quiz.locator(".apagao-campo input").count() == 0
            if try_wrong and i == 1:
                field.fill("não é isto")
                field.press("Enter")
                expect(hint).to_contain_text("Tenta outra vez.")
                expect(field).to_be_focused()
                expect(field).to_have_attribute("aria-invalid", "true")
                expect(solution).to_be_hidden()
                expect(next_).to_be_hidden()
            if try_wrong and i == 3:
                for wrong in ("primeiro erro", "segundo erro"):
                    field.fill(wrong)
                    field.press("Enter")
                expect(solution).to_be_visible()
                solution.click()
                expect(quiz.locator("[data-feedback]")).to_contain_text("Solução.")
                expect(quiz.locator("[data-prompt] mark")).to_have_text(term_list[1])
                next_.click()
                continue
            field.fill(term_list[(i-1)//2])
            field.press("Enter")
            expect(quiz.locator("[data-prompt] mark")).to_have_text(term_list[(i-1)//2])
            expect(field).to_have_count(0)
        elif kind == "Escolher":
            choices = data["cards"][0]["items"]
            if try_wrong:
                quiz.get_by_role("radio", name=choices[1], exact=True).check()
                answer.click()
                expect(hint).to_contain_text(data["cards"][0]["hint"])
                expect(solution).to_be_hidden()
            quiz.get_by_role("radio", name=choices[0], exact=True).check()
            answer.click()
            expect(quiz.locator(".apagao-opcao-certa")).to_have_text(choices[0])
        else:
            steps = data["cards"][1]["items"]
            expect(answer).to_be_disabled()
            if try_wrong:
                for step in reversed(steps):
                    quiz.get_by_role("button", name=step, exact=True).click()
                answer.click()
                expect(hint).to_contain_text(data["cards"][1]["hint"])
                expect(solution).to_be_hidden()
                quiz.get_by_role("button", name="Limpar sequência").click()
            for step in steps:
                quiz.get_by_role("button", name=step, exact=True).click()
            answer.click()
            assert quiz.locator('.apagao-ordem-certa li').all_text_contents() == steps
        expect(quiz.locator("[data-feedback]")).to_contain_text("Certo")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        next_.click()
    expect(quiz.locator("[data-feedback]")).to_contain_text("4 de 5" if try_wrong else "5 de 5")
    page.goto(url + f"#{unit}-exemplo")
    expect(page.locator(f"#{unit}-exemplo .caderno-exemplo-extra h3")).to_have_text(data["title"])


def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Pages, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/pt/"
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
                page = browser.new_page(viewport={"width": 390, "height": 844})
                page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"), lambda route: route.abort())
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                for key, data in DATA.items():
                    module, unit = key.split("-")
                    run_unit(page, origin, int(module[1:]), unit, data, key in ("m1-u1", "m4-u2"))
                assert not errors, errors
                print(f"{len(DATA)} unidades e 100 desafios verificados")
                page.close()
                for width, scheme in ((320, "dark"), (1280, "light")):
                    page = browser.new_page(viewport={"width": width, "height": 844}, color_scheme=scheme)
                    run_unit(page, origin, 7, "u2", DATA["m7-u2"], True)
                    page.goto(f"{origin}m7/estudo/#u2-apagao")
                    page.get_by_role("button", name="Projetar Apagão").click()
                    dialog = page.get_by_role("dialog")
                    expect(dialog.locator("[data-step]")).to_be_visible()
                    if dialog.locator("[data-prompt] input").count():
                        dialog.locator("[data-prompt] input").fill("Uma expressão longa para confirmar que a frase não sai do ecrã.")
                        assert dialog.locator("[data-prompt]").evaluate("el => el.scrollWidth <= el.clientWidth + 1")
                        expect(dialog.locator("[data-prompt] input")).to_be_in_viewport()
                    page.keyboard.press("Escape")
                    expect(page.get_by_role("dialog")).to_have_count(0)
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
                    page.close()
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
