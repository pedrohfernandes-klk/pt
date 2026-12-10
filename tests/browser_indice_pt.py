"""Verifica o índice e a leitura nos percursos de aluno, nos dois temas."""
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

SITE = Path(__file__).resolve().parents[1]
BASE = 'http://portugues.test/pt/'


def serve(route):
    address = route.request.url
    if not address.startswith(BASE):
        return route.abort()
    path = SITE / unquote(urlsplit(address).path[4:])
    if path.is_dir():
        path = path / 'index.html'
    if path.is_file():
        route.fulfill(path=path)
    else:
        route.fulfill(status=404, body='')


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'))
        for width, theme in [(320,'dark'), (1280,'light')]:
            page = browser.new_page(viewport={'width':width,'height':860}, color_scheme=theme)
            page.route('**/*', serve)
            page.goto(BASE+'m4/licao-m4-f26/')
            brand=page.locator('.casca-topo .c-marca').first
            expect(brand).to_have_attribute('href',BASE+'m4/estudo/#u2')
            page.get_by_role('link', name='Abrir o índice de Português').click()
            dialog = page.get_by_role('dialog', name='Índice de Português')
            expect(dialog.get_by_role('link', name='11.º ano')).to_have_attribute('href',BASE+'2/')
            expect(dialog.get_by_role('link', name='Ler uma obra')).not_to_be_visible()
            dialog.get_by_role('searchbox').fill('frei luis')
            result=dialog.locator('.pt-indice-resultados a').first
            expect(result).to_have_attribute('href',BASE+'m4/estudo/#u2-excerto')
            dialog.get_by_role('button',name='Unidades',exact=True).click()
            expect(result).to_have_attribute('href',BASE+'m4/estudo/#u2-excerto')
            result.click()
            expect(page.locator('#u2-excerto')).to_be_visible()
            for path in ['', '1/', 'm1/', 'm1/estudo/#estudar-u1', 'm1/licao-m1-f19/', 'exame/',
                         'tarefas/m4-u2/', 'apoios/cinco-letras/', 'obras/ler/', 'm1/estudo/aula/#u1-leitura']:
                page.goto(BASE+path)
                trigger = page.get_by_role('link', name='Abrir o índice de Português')
                expect(trigger).to_be_visible()
                assert trigger.evaluate("""el => {
                    const buttons=[el,...el.parentElement.querySelectorAll('button')];
                    return buttons.every(item=>{
                        const r=item.getBoundingClientRect();
                        return r.width && item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                    });
                }"""), (path,width)
                trigger.click(timeout=4500)
                dialog = page.get_by_role('dialog', name='Índice de Português')
                expect(dialog).to_be_visible()
                search = dialog.get_by_role('searchbox')
                expect(search).to_be_focused()
                search.fill('M4-F02')
                first = dialog.locator('.pt-indice-resultados a').first
                expect(first).to_have_attribute('href',BASE+'m4/licao-m4-f02/')
                search.fill('paralelismo')
                expect(first).to_be_visible()
                assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth+1'), path
                search.press('Escape')
                expect(dialog).not_to_be_visible()
                expect(trigger).to_be_focused()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (path,width)
            page.goto(BASE+'m1/')
            page.get_by_role('link', name='Abrir o índice de Português').click()
            dialog = page.get_by_role('dialog', name='Índice de Português')
            dialog.get_by_text('Nesta página', exact=True).click()
            origin = page.evaluate('window.scrollY')
            dialog.get_by_role('button', name='Praticar para o exame').click()
            expect(dialog).not_to_be_visible()
            expect(page.locator('#exame-modulo-titulo')).to_be_focused()
            expect(page).to_have_url(BASE+'m1/')
            page.get_by_role('link', name='Abrir o índice de Português').click()
            dialog.get_by_role('button', name='Voltar ao ponto anterior nesta página').click()
            expect(dialog).not_to_be_visible()
            assert abs(page.evaluate('window.scrollY') - origin) < 2

            page.goto(BASE+'m1/estudo/aula/#u1-leitura')
            card = page.locator('#u1-leitura .pt-oficinas-aula details').first
            card.locator('summary').click()
            expect(card.locator('p').first).to_have_css('text-align','justify')
            assert card.locator('p em, p i').count()
            assert card.locator('p a').count()
            page.evaluate("""() => {
                const note=document.createElement('p');
                note.id='nota-teste';
                document.querySelector('#u1-leitura').append(note);
                note.textContent='Observa o refrão.';
            }""")
            dynamic = page.locator('#nota-teste')
            expect(dynamic).to_have_css('text-align','justify')
            expect(dynamic.locator('[data-pt-leitura="refrão"]')).to_have_count(1)
            dynamic.evaluate("el=>el.textContent='Lê «bailemos».'")
            expect(dynamic.locator('em')).to_have_text('«bailemos»')
            page.goto(BASE+'mapa/')
            search = page.get_by_role('searchbox')
            search.fill('heteronimos')
            expect(page.locator('.pt-indice-resultados a').first).to_be_visible()
            search.fill('xxyyqqkk')
            expect(page.get_by_role('status').filter(has_text='Sem resultados')).to_be_visible()
            search.fill('M1-F19')
            page.locator('.pt-indice-resultados a').first.click()
            expect(page).to_have_url(BASE+'m1/licao-m1-f19/')
            page.goto(BASE+'m1/estudo/#estudar-u1')
            sample = page.locator('#u1 .materia > p.pt-prosa').nth(1)
            expect(sample).to_have_css('text-align','justify')
            expect(sample.locator('a[data-pt-leitura="cantiga de amigo"]')).to_have_attribute('href',BASE+'glossario/#cantiga-de-amigo')
            assert not page.locator('blockquote [data-pt-leitura]').count()
            page.goto(BASE+'m1/estudo/#u1-praticar')
            lesson=page.locator('#u1-praticar .lessons a[href*="licao-m1-f19"]')
            section=lesson.locator('xpath=ancestor::details[1]')
            if not section.evaluate('el=>el.open'):
                section.locator('summary').first.click()
            lesson.click()
            expect(page).to_have_url(BASE+'m1/licao-m1-f19/')
            expect(page.locator('.casca-topo .c-marca').first).to_have_attribute('href',BASE+'m1/estudo/#u1-praticar')
            page.get_by_role('link', name='Abrir o índice de Português').click()
            back = dialog.get_by_role('link',name='Regressar ao caderno M1 · Unidade 1')
            expect(back).to_have_attribute('href',BASE+'m1/estudo/#u1-praticar')
            back.click()
            expect(page).to_have_url(BASE+'m1/estudo/#u1-praticar')
            print(f'Índice, pesquisa, regresso e leitura: {width}px · {theme}',flush=True)
            page.close()
        browser.close()


if __name__ == '__main__':
    main()
