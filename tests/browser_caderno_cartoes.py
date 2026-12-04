"""Verifica prosa justificada e cartões de leitura com texto sempre acessível."""
import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_cadernos_percurso import Pages, ROOT

WIDTHS = ((320, 'dark'),(390,'light'),(640,'dark'),(1280,'light'))


def main():
    with ThreadingHTTPServer(("127.0.0.1",0),partial(Pages,directory=ROOT)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        origin=f"http://127.0.0.1:{server.server_port}/pt/"
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
                for width,scheme in WIDTHS:
                    page=browser.new_page(viewport={"width":width,"height":920},color_scheme=scheme,reduced_motion="reduce")
                    page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"),lambda r:r.abort())
                    count=0
                    for module in range(1,10):
                        url=f"{origin}m{module}/estudo/"
                        page.goto(url)
                        for unit in range(1,page.locator("section.unit").count()+1):
                            page.goto(f"{url}#estudar-u{unit}")
                            material=page.locator(f"#u{unit} .materia")
                            intro=material.locator(":scope > p").first
                            expect(intro).to_be_visible()
                            expect(intro).to_have_css("text-align","justify")
                            cards=material.locator(".cartao-leitura")
                            expect(cards).to_have_count(2 if (module,unit)==(7,1) else 1)
                            count+=cards.count()
                            assert not material.evaluate("""el => [...el.querySelectorAll('p')].some(p =>
                                p.scrollWidth > p.clientWidth + 1
                            )"""),(width,module,unit)
                            for card in cards.all():
                                expect(card.get_by_role("heading",level=4)).to_be_visible()
                                expect(card.locator(":scope > p").last).to_have_css("text-align","justify")
                                expect(card.locator(".cartao-leitura-tipo")).to_have_css("text-align","start")
                            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (width,module,unit)
                            if os.getenv("PT_EXAM_CAPTURE") and (module,unit)==(7,1) and width in (390,640):
                                material.screenshot(path=f"/tmp/pt-cartoes-ceifeira-{width}.png")
                    assert count==21
                    page.goto(origin+"m7/estudo/#u1-exemplo")
                    expect(page.locator("#u1 .exemplo-lido ol li").first).to_be_visible()
                    expect(page.locator("#u1 .etapas-nav a").first).not_to_have_css("text-align","justify")
                    page.emulate_media(media="print")
                    expect(page.locator("#u1 .materia .cartao-leitura").first).to_be_visible()
                    page.close()
                    print(f"{count} cartões e prosa justificada a {width}px ({scheme})")
                page=browser.new_page(java_script_enabled=False)
                page.goto(origin+"m7/estudo/#cartao-u1-3")
                expect(page.get_by_role("heading",name="O paradoxo da dor de pensar")).to_be_visible()
                browser.close()
        finally:
            server.shutdown()


if __name__=="__main__":
    main()
