"""Verifica as novas entradas, a paleta manual e as vistas de projeção do PT."""

import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_cadernos_percurso import Pages, ROOT

CONTRAST = """([fg,bg]) => {
  const values = [fg,bg].map(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim())
    .map(h => h.length === 4 ? '#' + h.slice(1).split('').map(v=>v+v).join('') : h);
  const lum = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)
    .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((acc,v,i)=>acc+v*[.2126,.7152,.0722][i],0);
  const c=values.map(lum).sort((a,b)=>a-b);
  return (c[1]+.05)/(c[0]+.05);
}"""


def shot(page, name, width):
    if os.getenv("PT_EXAM_CAPTURE"):
        page.screenshot(path=f"/tmp/pt-modos-{name}-{width}.png")


def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Pages, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/pt/"
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
                for width,height in ((320,640),(390,844),(1280,720)):
                    page=browser.new_page(viewport={"width":width,"height":height},color_scheme="light",reduced_motion="reduce")
                    page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"), lambda route: route.abort())
                    errors=[]
                    page.on("pageerror",lambda error: errors.append(str(error)))
                    page.goto(origin+"m4/estudo/")
                    bar=page.locator(".pt-orientacao")
                    theme=bar.get_by_role("button",name="Modo noturno")
                    expect(theme).to_be_in_viewport()
                    expect(page.get_by_role("navigation",name="O que queres fazer?")).to_be_in_viewport()
                    shot(page,"entrada",width)
                    for current in ("light","dark"):
                        expect(page.locator("html")).to_have_attribute("data-theme",current)
                        for colors in (("--pt-tinta","--pt-papel"),("--pt-verde","--pt-papel"),("--pt-pista","--pt-pista-fundo"),
                                       ("--pt-tinta","--pt-editorial"),("--pt-em-verde","--pt-verde")):
                            assert page.evaluate(CONTRAST,list(colors)) >= 4.5, (current,colors)
                        if current=="light": theme.click()
                    shot(page,"noite",width)
                    page.goto(origin+"exame/#inicio")
                    expect(page.locator("html")).to_have_attribute("data-theme","dark")
                    start=page.get_by_role("link",name="Começar pelas três perguntas")
                    expect(start).to_be_in_viewport()
                    assert page.locator(".pe-acao").evaluate("a => Boolean(a.nextElementSibling?.matches('.pe-rota'))")
                    shot(page,"exame",width)
                    page.goto(origin+"exame/?caderno=m4#s07/ler")
                    proj=bar.get_by_role("link",name="Projetar",exact=True)
                    proj.click()
                    expect(page).to_have_url(re.compile(r"projetar=1#s07/ler$"))
                    controls=page.get_by_role("navigation",name="Controlos da projeção")
                    expect(controls).to_be_visible()
                    expect(bar).to_be_hidden()
                    expect(page.locator(".phase-content")).to_be_visible()
                    expect(page.locator(".tool-links")).to_be_hidden()
                    expect(page.locator(".relogio-mostrador")).to_have_count(0)
                    page.locator(".pt-tempo-atalho").click()
                    clock=page.locator(".pt-tempo-digitos")
                    expect(clock).to_be_visible()
                    assert clock.evaluate("""el => {
                        const r = document.createRange();
                        r.selectNodeContents(el);
                        return r.getBoundingClientRect().right <= el.getBoundingClientRect().right + 1;
                    }"""), "O tempo tem de caber no relógio."

                    page.locator(".pt-tempo-voltar").click()
                    controls.get_by_role("button",name="Modo noturno").click()
                    expect(page.locator("html")).to_have_attribute("data-theme","light")
                    if width==1280:
                        assert page.locator(".phase-content").evaluate("e => parseFloat(getComputedStyle(e).fontSize)") >= 24
                    shot(page,"projecao",width)
                    controls.get_by_role("link",name="Sair da projeção").click()
                    expect(page).to_have_url(origin+"exame/?caderno=m4#s07/ler")
                    page.goto(origin+"m4/estudo/#u2-apagao")
                    project=page.get_by_role("button",name="Projetar Apagão")
                    project.click()
                    dialog=page.get_by_role("dialog")
                    expect(dialog.get_by_text("Em projeção · Apagão")).to_be_visible()
                    dialog.get_by_role("button",name="Modo noturno").click()
                    expect(page.locator("html")).to_have_attribute("data-theme","dark")
                    field=dialog.get_by_role("textbox",name="Expressão em falta")
                    field.fill("pausa")
                    field.press("Enter")
                    expect(dialog.locator("[data-prompt] mark")).to_have_text("Pausa")
                    shot(page,"apagao-sala",width)
                    page.keyboard.press("Escape")
                    expect(dialog).to_have_count(0)
                    expect(project).to_be_focused()
                    expect(bar.get_by_role("button",name="Modo noturno")).to_be_visible()
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
                    assert not errors, errors
                    page.close()
                    print(f"Entradas, tema e projeção a {width}×{height}")
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
