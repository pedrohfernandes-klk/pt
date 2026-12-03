"""Verifica os quadros de leitura, os diagramas e o quadro-síntese em Chromium."""

import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_cadernos_percurso import Pages, ROOT, verificar_quadro


# A legenda identifica o material que o aluno encontra na leitura de cada obra.
GUIOES = (
    ("m1/ouvir-nao-basta", None, "Segue a rua no capítulo 11"),
    ("m3/quem-merece-ser-cantado", "Seis passagens", None),
    ("m4/vieira-a-remora-e-os-pegadores", "Função e exemplo de cada capítulo", None),
    ("m4/garrett-da-janela-a-capela", "Dois momentos", "O que a família viveu"),
    ("m5/garrett-ceu-de-papel", None, "Quem conta a quem"),
    ("m5/camilo-antes-do-primeiro-capitulo", "Do assento da cadeia", None),
    ("m5/eca-o-tempo-do-ramalhete", "Três medidas do tempo", None),
)


def verificar_visuais(page, legenda_quadro, legenda_diagrama):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), page.url
    if legenda_quadro:
        tabela = page.locator("main div.quadro-leitura table").filter(
            has=page.locator("caption", has_text=legenda_quadro)
        )
        expect(tabela).to_have_count(1)
        colunas = tabela.locator('thead th[scope="col"]').count()
        linhas = tabela.locator("tbody tr").all()
        assert colunas >= 2 and len(linhas) >= 2, page.url
        for linha in linhas:
            expect(linha.locator('th[scope="row"]')).to_have_count(1)
            expect(linha.locator("td")).to_have_count(colunas - 1)
        verificar_conteudo(tabela, "caption, tbody th, tbody td")
        if page.evaluate("matchMedia('screen and (max-width: 390px)').matches"):
            titulo = linhas[0].locator("th").bounding_box()["width"]
            largura = tabela.bounding_box()["width"]
            if colunas == 3:
                # O episódio ocupa a faixa superior, as duas interpretações ficam abaixo.
                assert titulo >= largura * .95, page.url
                expect(linhas[0].locator(".rotulo-coluna").first).to_be_visible()
            else:
                assert titulo >= largura * .30, page.url

    if legenda_diagrama:
        diagrama = page.locator("main figure.diagrama-leitura").filter(
            has=page.locator("figcaption", has_text=legenda_diagrama)
        )
        expect(diagrama).to_have_count(1)
        assert diagrama.locator("ol > li").count() >= 2, page.url
        verificar_conteudo(diagrama, "figcaption, ol > li")


def verificar_conteudo(visual, seletor):
    # Mede também as células e os passos. Ocultar ou cortar o material com CSS
    # pode fazer a página caber no ecrã mantendo parte do texto inacessível.
    for elemento in visual.locator(seletor).all():
        expect(elemento).to_be_visible()
        problema = elemento.evaluate("""el => {
            const r = el.getBoundingClientRect();
            const intervalo = document.createRange();
            intervalo.selectNodeContents(el);
            const texto = intervalo.getBoundingClientRect();
            return !el.textContent.trim() || r.width < 1 || r.height < 1 ||
                Math.min(r.left, texto.left) < -1 ||
                Math.max(r.right, texto.right) > document.documentElement.clientWidth + 1 ||
                el.scrollWidth > el.clientWidth + 1;
        }""")
        assert not problema, (visual.page.url, elemento.inner_text())


def executar():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Pages, directory=ROOT)) as servidor:
        Thread(target=servidor.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
                origem = f"http://127.0.0.1:{servidor.server_port}/pt/"
                for largura in (320, 390, 1280):
                    page = browser.new_page(viewport={"width": largura, "height": 844})
                    page.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"), lambda rota: rota.abort())
                    for rota, tabela, diagrama in GUIOES:
                        page.goto(origem + rota + "/")
                        verificar_visuais(page, tabela, diagrama)
                        if page.locator("main.folha").count():
                            verificar_quadro(page)
                            abrir = page.get_by_role("button", name="Quadro-síntese", exact=True)
                            abrir.focus()
                            page.keyboard.press("Enter")
                            expect(page.get_by_role("dialog")).to_be_visible()
                        page.emulate_media(media="print")
                        verificar_visuais(page, tabela, diagrama)
                        expect(page.locator("dialog:visible")).to_have_count(0)
                        page.emulate_media(media="screen")
                    page.close()
                    print(f"{len(GUIOES)} guiões a {largura} px, no ecrã e em impressão.")
                browser.close()
        finally:
            servidor.shutdown()


if __name__ == "__main__":
    executar()
