"""Verifica a navegação nos nove cadernos com e sem JavaScript em Chromium."""

import json
import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from browser_cadernos_percurso import Pages, ROOT


class ServidorDeTeste(ThreadingHTTPServer):
    # O Chromium pede em paralelo os recursos comuns a todos os módulos.
    request_queue_size = 128


ASSUNTOS = [
    "Literatura medieval", "Teatro vicentino", "Lírica e épica camonianas",
    "Literatura barroca e romântica", "Narrativa do século XIX", "Poesia Realista",
    "Lírica pessoana", "Poesia e conto do século XX", "Romance Saramaguiano",
]


def texto(elemento):
    return " ".join(elemento.text_content().split())


def verificar(page, origin, plano, sessoes, com_js):
    numero = plano["module"]
    caminho = f"/pt/m{numero}/"
    url = origin + caminho
    page.goto(url, wait_until="domcontentloaded")
    main = page.locator("main")
    topo = main.locator("header.topo")
    expect(topo.locator(".marca")).to_contain_text(f"Lições e tarefas · Módulo {numero}")
    caderno = topo.get_by_role("link", name="Abrir caderno", exact=False)
    expect(caderno).to_have_count(1)
    assert urlsplit(caderno.evaluate("a => a.href")).path == caminho + "estudo/"
    assert texto(topo.locator("h1")).casefold() == ASSUNTOS[numero - 1].casefold(), url

    sumario = main.locator("nav.unit-index#sumario-do-caderno")
    expect(sumario).to_be_visible()
    assert sumario.evaluate("""s => {
        const depois = elemento => s.compareDocumentPosition(elemento) & Node.DOCUMENT_POSITION_FOLLOWING;
        return Boolean(depois(document.querySelector('main > details.cz-recursos')) &&
                       depois(document.querySelector('section.unidade-pedagogica')));
    }"""), f"Sumário depois dos recursos ou das unidades em {url}"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), url
    primeira_licao = plano["units"][0]["lessons"][0]
    acao = topo.locator("a[data-module-next]")
    expect(acao).to_be_visible()
    assert urlsplit(acao.evaluate("a => a.href")).path == caminho + f"licao-{primeira_licao}/"
    topo.locator('a[href="#sumario-do-caderno"]').click()
    expect(page).to_have_url(url + "#sumario-do-caderno")

    itens = sumario.locator(":scope > ol > li")
    expect(itens).to_have_count(len(plano["units"]))
    for indice, unidade in enumerate(plano["units"]):
        item = itens.nth(indice)
        ancora = f"#unidade-pedagogica-{unidade['number']}"
        escolha = item.locator(f'a[href="{ancora}"]')
        expect(escolha).to_contain_text(unidade["title"])
        # A ativação por teclado deve abrir a unidade e permitir regressar ao índice.
        escolha.focus()
        page.keyboard.press("Enter")
        expect(page).to_have_url(url + ancora)
        titulo = main.locator(ancora)
        assert texto(titulo) == unidade["title"]
        dobra = titulo.locator("xpath=ancestor::details[1]")
        assert dobra.evaluate("d => d.open"), (url, ancora)
        if com_js:
            page.wait_for_function(
                """id => { const t = document.querySelector(id);
                    return t === document.activeElement ||
                        t.closest('summary').contains(document.activeElement); }""",
                arg=ancora,
            )
        secao = main.locator(f'section.unidade-pedagogica[aria-labelledby="{ancora[1:]}"]')
        estudar = secao.get_by_role("link", name="Estudar esta unidade", exact=True)
        expect(estudar).to_be_visible()
        destino_unidade = estudar.evaluate("a => a.href")
        assert destino_unidade == url + f"estudo/#u{unidade['number']}", destino_unidade

        leituras = secao.locator("details.oficinas-unidade")
        abrir = leituras.locator("summary")
        expect(abrir).to_have_text("Leituras de aprofundamento")
        abrir.focus()
        page.keyboard.press("Enter")
        expect(leituras).to_have_attribute("open", "")
        aprofundar = leituras.get_by_role("link")
        assert aprofundar.count() >= 1, (url, ancora)
        for link in aprofundar.all():
            expect(link).to_be_visible()
            assert link.get_attribute("data-tipo") in {"apoio", "leitura"}, (url, texto(link))
            endereco = urlsplit(link.evaluate("a => a.href"))
            assert endereco.path.startswith("/pt/") and texto(link)
            destino = ROOT / endereco.path.removeprefix("/pt/")
            assert (destino / "index.html" if destino.is_dir() else destino).is_file(), endereco.path

        regresso = secao.get_by_role("link", name="Voltar ao sumário", exact=True)
        regresso.click()
        expect(page).to_have_url(url + "#sumario-do-caderno")

    exame = main.locator(".exame-modulo")
    expect(exame).to_be_visible()
    destinos = exame.locator("ul a").evaluate_all(
        "links => links.map(a => a.pathname + a.hash)"
    )
    esperados = ["/pt/exame/#" + s["id"] for s in sessoes if s["module"] == f"M{numero}"]
    assert destinos == esperados, (numero, destinos, esperados)
    fim_ano = exame.locator(".exame-fim-ano a")
    ciclos = {3: "/pt/exame/resposta-restrita/", 6: "/pt/exame/#s23", 9: "/pt/exame/provas/"}
    if numero in ciclos:
        assert fim_ano.evaluate("a => a.pathname + a.hash") == ciclos[numero]
    else:
        expect(fim_ano).to_have_count(0)
    proximo = f"/pt/m{numero + 1}/" if numero < 9 else "/pt/3/"
    fim = main.locator("a").evaluate_all(
        """(as, path) => as.filter(a => new URL(a.href).pathname === path &&
            (document.querySelector('main > figure.doc').compareDocumentPosition(a)
                & Node.DOCUMENT_POSITION_FOLLOWING)).map(a => a.getAttribute('href'))""",
        proximo,
    )
    assert len(fim) == 1, (url, proximo, fim)
    main.locator(f'a[href="{fim[0]}"]').last.click()
    assert urlsplit(page.url).path == proximo
    expect(page.locator("main h1").first).to_be_visible()


def executar():
    planos = json.loads((ROOT / "docs/pedagogia/percursos-unidades-20261020.json").read_text())
    sessoes = json.loads((ROOT / "assets/exame/sessoes.json").read_text())["sessions"]
    with ServidorDeTeste(("127.0.0.1", 0), partial(Pages, directory=ROOT)) as servidor:
        Thread(target=servidor.serve_forever, daemon=True).start()
        try:
            origin = f"http://127.0.0.1:{servidor.server_port}"
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_PATH"))
                for com_js, largura in [(False, 320), (True, 390), (True, 1280)]:
                    contexto = browser.new_context(java_script_enabled=com_js,
                                                   viewport={"width": largura, "height": 760})
                    contexto.route(re.compile(r"^https?://(?!127\.0\.0\.1:)"), lambda r: r.abort())
                    page = contexto.new_page()
                    for plano in planos:
                        verificar(page, origin, plano, sessoes, com_js)
                    contexto.close()
                    print(f"9 cadernos a {largura} px, JavaScript {'ligado' if com_js else 'desligado'}")
                browser.close()
        finally:
            servidor.shutdown()


if __name__ == "__main__":
    executar()
