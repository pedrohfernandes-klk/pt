"""O aluno estuda sem cronómetro. Na projeção há um único relógio autónomo."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://relogio.test'
PAGE = '''<!doctype html><html lang="pt-PT"><head><meta charset="utf-8">
<script defer src="/assets/relogio.js"></script>
<script defer src="/assets/tempo-projecao.js"></script></head><body>
<main><div class="task-relogio" data-relogio data-max="60"></div>
<label>Resposta <textarea></textarea></label></main></body></html>'''


def serve(route):
    path = urlsplit(route.request.url).path
    if path.startswith('/assets/'):
        return route.fulfill(path=ROOT / path[1:])
    route.fulfill(content_type='text/html', body=PAGE)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'))
    page = browser.new_page()
    page.route(ORIGIN + '/**', serve)
    page.clock.install(time=1_000_000_000_000)
    page.goto(ORIGIN + '/tarefas/m1-u1/')
    expect(page.locator('.relogio-mostrador,.relogio-principal,.pt-tempo-atalho')).to_have_count(0)
    page.get_by_role('textbox').fill('Rascunho do aluno')
    expect(page.get_by_role('textbox')).to_have_value('Rascunho do aluno')

    page.goto(ORIGIN + '/tarefas/m1-u1/?projetar=1')
    expect(page.locator('.relogio-mostrador,.relogio-principal')).to_have_count(0)
    trigger = page.locator('.pt-tempo-atalho')
    expect(trigger).to_have_count(1)
    trigger.click()
    clock = page.get_by_role('dialog', name='Tempo de trabalho')
    counter = clock.get_by_role('timer')
    expect(counter).to_have_attribute('aria-live', 'off')
    expect(counter).to_have_text('05:00')
    clock.get_by_role('button', name='3 min', exact=True).click()
    expect(counter).to_have_text('03:00')
    clock.get_by_role('button', name='Outra').click()
    duration = clock.locator('form input')
    duration.nth(0).fill('0')
    duration.nth(1).fill('12')
    clock.get_by_role('button', name='Aplicar').click()
    expect(counter).to_have_text('00:12')
    clock.get_by_role('button', name='Iniciar', exact=True).click()
    page.clock.run_for(3100)
    expect(clock.get_by_role('status')).to_have_text('Últimos segundos')
    clock.get_by_role('button', name='Pausa', exact=True).click()
    paused = counter.inner_text()
    page.clock.run_for(3000)
    expect(counter).to_have_text(paused)
    clock.get_by_role('button', name='Voltar à aula').click()
    expect(trigger).to_be_focused()
    expect(trigger.locator('strong')).to_have_text(paused)
    page.reload()
    trigger.click()
    expect(counter).to_have_text(paused)
    clock.get_by_role('button', name='Retomar').click()
    page.clock.run_for(12500)
    expect(counter).to_have_text('00:00')
    expect(clock.get_by_role('status')).to_have_text('Tempo terminado')
    clock.get_by_role('button', name='Iniciar de novo').click()
    clock.get_by_role('button', name='Recomeçar').click()
    expect(counter).to_have_text('00:12')
    page.keyboard.press('Escape')
    expect(clock).not_to_be_visible()
    page.goto(ORIGIN + '/tarefas/m1-u1/')
    expect(page.locator('.pt-tempo-atalho,.pt-tempo-digitos,.relogio-mostrador')).to_have_count(0)
    browser.close()

print('PASS estudo sem cronómetro; projeção com duração, pausa, retoma, reinício e fim')
