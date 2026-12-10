"""Verifica o percurso até ao diagnóstico, aos treinos e à prova, em dois temas e larguras."""
from functools import partial
from http.server import ThreadingHTTPServer
import argparse
import json
import threading

from playwright.sync_api import sync_playwright
from browser_m1_and_inventory import ROOT, QuietHandler
from browser_provas_cartoes import responder


def verificar(page, host):
    erros = []
    page.on('pageerror', lambda erro: erros.append(str(erro)))
    page.goto(f'{host}/exame/')
    page.get_by_role('link', name='Começar pelas cantigas').wait_for()
    # A pesquisa é ativada após a montagem da entrada interativa.
    page.locator('.ex-busca:not([hidden])').wait_for(state='attached')
    alternativas = page.locator('.ex-opcao')
    assert alternativas.count() == 3
    assert alternativas.evaluate_all('grupos => grupos.every(grupo => !grupo.open)')
    page.get_by_text('Escolher a obra ou o exercício', exact=True).click()
    campo = page.get_by_label('Procurar matéria', exact=True)
    campo.fill('camoes')
    assert page.locator('#ex-resultados a').count() >= 1
    campo.fill('')
    assert not page.locator('#ex-resultados').is_visible()
    assert page.locator('.session-card').count() == 0
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.get_by_text('Escolher pela dificuldade', exact=True).click()
    citacao = page.get_by_role('link', name='Escolher uma citação')
    assert citacao.is_visible() and not campo.is_visible()
    page.get_by_text('Provas oficiais e outros materiais', exact=True).click()
    iniciar = page.get_by_role('link', name='Fazer um diagnóstico')
    assert alternativas.evaluate_all('grupos => grupos.filter(grupo => grupo.open).length') == 1
    assert iniciar.is_visible() and not citacao.is_visible()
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
    page.get_by_role('link', name='Mudar de exercício', exact=True).click()
    page.wait_for_selector('.session-card')
    assert page.locator('.session-card').count() == 27
    page.locator('#search').fill('Cesário')
    assert page.locator('.session-card').count() == 1
    page.get_by_role('link', name='Voltar ao percurso', exact=True).click()
    page.get_by_text('Provas oficiais e outros materiais', exact=True).click()
    treino = page.get_by_role('link', name='Todos os treinos')
    treino.focus()
    assert treino.evaluate('a => a.matches(":focus")')
    page.keyboard.press('Enter')
    page.get_by_role('heading', level=1, name='Oito treinos de exame').wait_for()
    assert page.locator('.cartao-p').count() == 8
    page.locator('.pt-orientacao').get_by_role('link', name='Percurso de exame', exact=True).click()
    page.get_by_text('Provas oficiais e outros materiais', exact=True).click()
    page.get_by_role('link', name='Provas oficiais e critérios', exact=True).click()
    page.get_by_role('heading', level=1, name='Provas em cartões').wait_for()
    # Um endereço partilhado e uma retoma devem situar o aluno na mesma tarefa.
    page.goto(f'{host}/exame/#s11/escrever')
    page.locator('.phase-nav [data-fase="escrever"][aria-current="step"]').wait_for()
    assert page.locator('.phase-nav a').all_text_contents() == ['Ler', 'Escrever', 'Corrigir']
    assert 'Passo 2 de 3' in page.locator('.session-heading').text_content()
    page.get_by_role('link', name='Conferir a resposta').click()
    page.get_by_role('button', name='Ver critérios', exact=True).wait_for()
    page.goto(f'{host}/exame/')
    bloco = page.locator('.ex-inicio-pratica')
    retoma = bloco.get_by_role('link', name='Continuar a correção')
    retoma.wait_for()
    assert retoma.get_attribute('href') == '#s11/corrigir'
    assert 'Cesário' in bloco.locator('h2').inner_text()
    assert bloco.get_by_role('link', name='Projetar este exercício').get_attribute('href').endswith('?projetar=1#s11/corrigir')
    retoma.click()
    page.get_by_role('link', name='Concluir a revisão').click()
    page.get_by_role('link', name='Próximo exercício').wait_for()
    seguinte = page.locator('.phase-content a.button.primary')
    assert seguinte.count() == 1
    assert seguinte.get_attribute('href') == '#s12/ler'
    assert not erros, erros


def verificar_aquecimentos(browser, host):
    """Abre os 27 baralhos e completa um estudo individual e uma projeção."""
    for projetado, largura in ((False, 390), (True, 1280)):
        ctx = browser.new_context(viewport={"width": largura, "height": 844}, reduced_motion="reduce")
        page = ctx.new_page()
        erros = []
        page.on("pageerror", lambda erro: erros.append(str(erro)))
        sessoes = ["s12"] if projetado else [f"s{n:02}" for n in range(1, 28)]
        for sid in sessoes:
            consulta = "?projetar=1" if projetado else ""
            page.goto(f"{host}/exame/aquecimentos/{sid}/{consulta}", wait_until="domcontentloaded")
            page.locator("#baralho .cartao").first.wait_for()
            banco = json.loads(page.locator("#exame-aquecimento-dados").text_content())
            assert banco["sessao"] == sid
            if sid != ("s12" if projetado else "s07"):
                continue
            for indice, cartao in enumerate(banco["cartoes"]):
                if not projetado:
                    responder(page, indice, cartao, sid)
                elif cartao["t"] == "ler":
                    page.locator("[data-c-acoes] [data-seguinte]").click()
                else:
                    page.get_by_role("button", name="Mostrar resposta", exact=True).click()
                    page.locator("[data-c-folha] [data-seguinte]").click()
            page.locator("#baralho .cartao.fim").wait_for()
            chave = "aquecimento-exame-" + sid
            estado = page.evaluate("k => JSON.parse(localStorage.getItem(k))", chave)
            if projetado:
                assert estado is None
            else:
                assert estado["lida"] and estado["total"] == estado["certas"] == 12
            voltar = page.locator("[data-ao-percurso]")
            assert voltar.get_attribute("href").endswith(consulta + "#" + sid + "/aquecer")
            page.locator("[data-licao-seguinte]").click()
            page.wait_for_url(f"{host}/exame/{consulta}#{sid}/ler")
            page.locator(".phase-content").wait_for()
        assert not erros, erros
        ctx.close()
    print("27 aquecimentos abertos; resposta, projeção e regresso à leitura verificados.")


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
            verificar_aquecimentos(browser, host)
            browser.close()
    finally:
        if server:
            server.shutdown()


if __name__ == '__main__':
    main()
