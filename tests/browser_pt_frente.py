"""Verifica o percurso do início do PT até à matéria e às tarefas."""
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
                    page=browser.new_page(viewport={"width":width,"height":844},color_scheme=scheme,reduced_motion="reduce")
                    page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"),lambda route:route.abort())
                    errors=[]
                    page.on("pageerror",lambda error:errors.append(str(error)))
                    page.goto(origin)
                    bar=page.get_by_role("navigation",name="Onde estás e o que podes fazer")
                    expect(bar.get_by_role("button",name="Modo noturno")).to_be_visible()
                    expect(page.locator(".ano-art")).to_have_count(3)
                    anos=page.get_by_role("navigation",name="Escolher o meu ano")
                    expect(anos.get_by_role("link")).to_have_count(3)
                    expect(anos.get_by_role("link",name="12.º ano")).to_be_in_viewport()
                    expect(page.locator("header.p-cab blockquote")).to_have_count(0)
                    expect(page.locator(".raiz .caderno-principal")).to_have_count(9)
                    if os.getenv("PT_EXAM_CAPTURE"):page.screenshot(path=f"/tmp/pt-frente-home-{width}.png")
                    for n in range(1,10):
                        assert page.locator(f'li[data-m="M{n}"] .caderno-principal').get_attribute("href")==f"m{n}/estudo/"
                    modulo = page.locator('li[data-m="M4"]')
                    catalogo = page.locator(".indice-cadernos > summary")
                    expect(modulo).not_to_be_visible()
                    catalogo.click()
                    modulo.locator("summary").click()
                    primeira = modulo.locator(".licoes-modulo a").first
                    destino = primeira.get_attribute("href")
                    primeira.click()
                    expect(page).to_have_url(origin + destino)
                    page.goto(origin)
                    catalogo.click()
                    study=page.locator('li[data-m="M4"] .caderno-principal')
                    study.click()
                    expect(page).to_have_url(origin+"m4/estudo/")
                    expect(bar.locator(".pt-orientacao-local")).to_have_text("M4 · Caderno de estudo")
                    page.goto(origin)
                    anos.get_by_role("link",name="11.º ano").click()
                    expect(page).to_have_url(origin+"2/")
                    obras=page.get_by_role("navigation",name="Escolher a obra ou o tema")
                    expect(obras.get_by_role("link")).to_have_count(7)
                    romeiro=obras.get_by_role("link",name=re.compile("Frei Luís de Sousa"))
                    expect(romeiro).to_be_in_viewport()
                    romeiro.click()
                    expect(page).to_have_url(origin+"m4/estudo/#u2")
                    page.go_back()
                    catalogo.click()
                    expect(page.locator(".mods .frente-estudar")).to_have_count(3)
                    page.locator('.mods [data-m="M4"] .mod-a').click()
                    expect(page).to_have_url(origin+"m4/estudo/")
                    page.go_back()
                    if page.locator(".indice-cadernos").get_attribute("open") is None:
                        catalogo.click()
                    page.locator('.mods [data-m="M4"] .frente-estudar').click()
                    expect(page).to_have_url(origin+"m4/#sumario-do-caderno")
                    units=page.get_by_role("navigation",name="Unidades do módulo")
                    expect(units.get_by_role("heading",name="Escolher uma unidade")).to_be_visible()
                    expect(page.locator("main > .topo [data-module-next]")).to_have_count(1)
                    expect(bar.get_by_role("button",name="Modo noturno")).to_be_visible()
                    bar.locator("summary").click()
                    expect(bar.get_by_role("link",name="Projetar esta página")).to_be_visible()
                    bar.locator("summary").press("Escape")
                    if os.getenv("PT_EXAM_CAPTURE"):page.screenshot(path=f"/tmp/pt-frente-modulo-{width}.png")
                    units.get_by_role("link",name=re.compile("Frei Luís de Sousa")).click()
                    expect(page).to_have_url(origin+"m4/#unidade-pedagogica-2")
                    lesson=page.locator('[data-cz-unit="2"] ol.passos a').first
                    expect(lesson).to_be_in_viewport()
                    lesson.click()
                    expect(page).to_have_url(origin+"m4/licao-m4-f28/")
                    page.go_back()
                    expect(page.locator('[data-cz-unit="2"]')).to_have_attribute("open","")
                    page.locator(".cz-recursos > summary").click()
                    page.locator('.indice-materiais a[href="./estudo/"]').click()
                    expect(page).to_have_url(origin+"m4/estudo/")
                    assert not errors, errors
                    for path in ("","1/","2/","3/",*(f"m{i}/" for i in range(1,10))):
                        page.goto(origin+path)
                        expect(bar).to_be_visible()
                        if path in ("1/","2/","3/"):
                            quantidade = 6 if path == "1/" else 7
                            expect(page.locator(".ano-unidades li > a")).to_have_count(quantidade)
                        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"),(path,width)
                    page.close()
                    print(f"Início, três anos e nove módulos a {width} px ({scheme})")
                page=browser.new_page(java_script_enabled=False, reduced_motion="reduce")
                page.goto(origin)
                modulo = page.locator('li[data-m="M4"]')
                page.locator(".indice-cadernos > summary").click()
                expect(modulo.locator('a.caderno-principal[href="m4/estudo/"]')).to_be_visible()
                modulo.locator("summary").click()
                expect(modulo.locator(".licoes-modulo a").first).to_be_visible()
                page.goto(origin+"2/")
                page.get_by_role("link",name=re.compile("Frei Luís de Sousa")).click()
                expect(page).to_have_url(origin+"m4/estudo/#u2")
                browser.close()
        finally:
            server.shutdown()


if __name__=="__main__":
    main()
