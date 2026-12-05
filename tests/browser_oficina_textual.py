"""Percurso de escrita, revisão e projeção de uma oficina do caderno."""
import os
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

from browser_indice_pt import BASE, serve


def verificar(page):
    caderno = BASE + 'm1/estudo/'
    ancora = '#u1-oficina-de-leitura'
    page.route('**/*', serve)
    page.goto(caderno + '#u1')
    page.locator('#u1 a.aula-unidade[href="' + ancora + '"]').press('Enter')
    oficina = page.locator(ancora + ' .oficina-textual')
    expect(oficina.locator('blockquote')).to_be_visible()
    expect(oficina.locator('.oficina-revisao')).not_to_have_attribute('open', '')
    rascunho = oficina.locator('[data-rascunho]')
    rascunho.locator('summary').press('Enter')
    resposta = rascunho.get_by_role('textbox', name='A tua resposta')
    resposta.fill('Ao regressar, o refrão prolonga a espera.')
    page.reload()
    rascunho.locator('summary').press('Enter')
    expect(resposta).to_have_value('Ao regressar, o refrão prolonga a espera.')
    oficina.locator('.oficina-revisao > summary').press('Enter')
    expect(oficina.locator('.oficina-revisao li').first).to_be_visible()
    page.emulate_media(media='print')
    expect(oficina.locator('blockquote')).to_be_visible()
    enunciado = oficina.locator('.oficina-trabalho > p').nth(1)
    expect(enunciado).to_be_visible()
    rgb = enunciado.evaluate('el => getComputedStyle(el).color.match(/[\\d.]+/g).map(Number)')
    canais = [v / 255 for v in rgb[:3]]
    r, g, b = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in canais]
    assert 1.05 / (.2126 * r + .7152 * g + .0722 * b + .05) >= 4.5, (rgb, 'papel branco')
    expect(rascunho).to_be_hidden()
    page.emulate_media(media='screen')

    oficina.get_by_role('link', name='Projetar esta oficina').press('Enter')
    painel = page.locator('#u1-oficina')
    expect(page.locator('.aula-ativa .vista-aula:visible')).to_have_count(1)
    expect(painel.locator('blockquote')).to_be_visible()
    expect(page.locator('textarea')).to_have_count(0)
    page.keyboard.press('ArrowLeft')
    expect(page.locator('#u1-leitura')).to_be_visible()
    page.keyboard.press('ArrowRight')
    expect(painel).to_be_visible()
    page.locator('#sair-aula').press('Enter')
    expect(page).to_have_url(caderno + ancora)
    expect(oficina).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')

    parametro = quote('/pt/m1/estudo/' + ancora, safe='')
    page.goto(BASE + 'projetar/?pagina=' + parametro)
    enquadrado = page.frame_locator('#lesson-frame').locator(ancora)
    expect(enquadrado.locator('blockquote').first).to_be_visible()
    expect(enquadrado.locator('[data-rascunho]')).to_be_hidden()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'))
        for largura, tema in [(320, 'dark'), (1280, 'light')]:
            page = browser.new_page(viewport={'width': largura, 'height': 850}, color_scheme=tema)
            verificar(page)
            page.close()
        browser.close()
