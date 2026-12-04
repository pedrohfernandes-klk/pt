"""Insere as entradas, os exemplos e o banco adicional nos cadernos publicados."""

import argparse
import json
import re
from html import escape, unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads(Path(__file__).with_name('caderno_apagao_dados.json').read_text(encoding='utf-8'))

ENTRY = (
    '<!-- inicio-intencoes --><nav class="caderno-intencoes" aria-label="O que queres fazer?">'
    '<a href="#sumario"><strong>Estudar</strong><span>Matéria e exemplos</span></a>'
    '<a href="#pratica"><strong>Praticar</strong><span>Apagão e exercícios</span></a>'
    '<a href="#exame"><strong>Preparar o exame</strong><span>Treinos deste módulo</span></a>'
    '</nav><!-- fim-intencoes -->'
)


def inject(text, number):
    # Os blocos gerados podem ser atualizados sem reescrever a matéria anterior.
    text = re.sub(r'<!-- inicio-(intencoes|pratica|exemplo|banco) -->.*?<!-- fim-\1 -->', '', text, flags=re.S)
    text, count = re.subn(r'(<header class="cover">.*?</h1>)', lambda m: m[1]+ENTRY, text, count=1, flags=re.S)
    assert count == 1, number
    choices = re.findall(r'<a href="#(u\d+)">\s*<span class="entrada-tipo">[^<]+</span><span class="entrada-texto"><strong>(.*?)</strong>', text, flags=re.S)
    assert len(choices) == (3 if number in (4, 7) else 2), number
    choices_html = ''.join(
        f'<li><a href="#{unit}-apagao">{escape(unescape(topic))}</a></li>'
        for unit, topic in choices
    )
    practice = (
        '<!-- inicio-pratica --><details class="caderno-escolha-pratica" id="pratica">'
        '<summary>Escolher um Apagão</summary>'
        '<p>Escolhe uma unidade. Vais escrever, escolher e ordenar.</p>'
        f'<ul>{choices_html}</ul></details><!-- fim-pratica -->'
    )
    text, count = re.subn(r'(<nav[^>]*id="sumario">.*?)(</nav>)', lambda m: m[1]+practice+m[2], text, count=1, flags=re.S)
    assert count == 1, number

    def unit(match):
        part, unit_id = match[0], match[1]
        data = DATA[f'm{number}-{unit_id}']
        example = ('<!-- inicio-exemplo --><section class="caderno-exemplo-extra">'
                   f'<p class="meta">Outro exemplo</p><h3>{escape(data["title"])}</h3>'
                   f'<p>{escape(data["idea"])}</p><p><strong>Repara.</strong> {escape(data["example"])}</p>'
                   '</section><!-- fim-exemplo -->')
        part, k = re.subn(r'(<section class="exemplo-lido">.*?</section>)', lambda m: m[1]+example, part, count=1, flags=re.S)
        assert k == 1, (number, unit_id)
        code = json.dumps({'cards':data['cards'],'writeHints':data['write_hints']},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
        bank = ('<!-- inicio-banco --><script type="application/json" data-apagao-extra>' + code +
                '</script><!-- fim-banco -->')
        part = re.sub(r'(<div class="quiz"(?: id="u\d+-apagao")?>)', f'<div class="quiz" id="{unit_id}-apagao">'+bank, part, count=1)
        part = part.replace(
            '<p>Lê a frase com uma palavra tapada. Diz o que falta antes de levantares a faixa. Se hesitares, guarda essa palavra para a próxima ronda.</p>',
            '<p>Cinco desafios sobre esta unidade. Escreve, escolhe e ordena.</p>',
            1,
        )
        return part

    text, count = re.subn(r'<section aria-labelledby="t\d+" class="unit" id="(u\d+)">.*?(?=<section aria-labelledby="t\d+" class="unit"|<section class="answers|<footer)', unit, text, flags=re.S)
    assert count == len(choices), (number, count)
    text = re.sub(r'estudo-unidades\.js\?v=[^"\s]+', 'estudo-unidades.js?v=20261204-lacuna', text)
    return re.sub(r'caderno-v3\.css\?v=[^"\s]+', 'caderno-v3.css?v=4', text)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verificar', action='store_true')
    args = parser.parse_args()
    for module in range(1,10):
        path = ROOT / f'm{module}/estudo/index.html'
        text = path.read_bytes().decode('utf-8')
        new = inject(text, module)
        if args.verificar:
            if new != text:
                raise SystemExit(f'M{module}: é preciso reconstruir o caderno.')
        elif new != text:
            path.write_bytes(new.encode('utf-8'))
