"""Cria cartões de leitura em passagens escolhidas dos nove cadernos."""
import argparse
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# A numeração identifica o parágrafo original, a partir de 1.
CARDS = {
    'm1-u1': {3: ('texto', 'Ouve o que regressa')},
    'm1-u2': {4: ('ideia', 'Como se constrói uma personagem coletiva')},
    'm2-u1': {3: ('texto', 'Do provérbio à ação')},
    'm2-u2': {3: ('ideia', 'De quem se fala e com quem se fala')},
    'm3-u1': {3: ('texto', 'Uma hipótese, não uma certeza')},
    'm3-u2': {3: ('ideia', 'Porque pode o elogio soar a censura?')},
    'm4-u1': {2: ('ideia', 'A passagem de que parte o sermão')},
    'm4-u2': {3: ('ideia', 'Distinguir a fala da didascália')},
    'm4-u3': {3: ('ideia', 'Conceder não é abandonar a tese')},
    'm5-u1': {2: ('texto', 'Duas vozes na mesma página')},
    'm5-u2': {3: ('ideia', 'O presente da narrativa e o recuo no tempo')},
    'm6-u1': {3: ('texto', 'Como o soneto ganha voz')},
    'm6-u2': {3: ('texto', 'A mulher canta, o sujeito interpreta')},
    'm7-u1': {2: ('texto', 'De «ela» a «tu»'), 3: ('ideia', 'O paradoxo da dor de pensar')},
    'm7-u2': {3: ('texto', 'Reis e Campos perante o que veem')},
    'm7-u3': {3: ('texto', 'Uma espada e uma bênção')},
    'm8-u1': {2: ('texto', 'Uma cozinha que parece uma escavação')},
    'm8-u2': {3: ('texto', 'Três nomes, três momentos da vida')},
    'm9-u1': {2: ('texto', 'Quem torna a construção possível?')},
    'm9-u2': {2: ('ideia', 'O tempo da ação e o tempo do relato')},
}
LABELS = {'texto': 'No texto', 'ideia': 'Ideia-chave'}
WRAP = re.compile(
    r'<!-- cartao-leitura:inicio --><div[^>]*><p class="cartao-leitura-tipo">[^<]*</p>'
    r'<h4[^>]*>[^<]*</h4>(<p>.*?</p>)</div><!-- cartao-leitura:fim -->',
    re.S,
)


def aplicar(text, number):
    text = WRAP.sub(r'\1', text)
    units = set()

    def material(match):
        unit = match['unit']
        cards = CARDS[f'm{number}-{unit}']
        units.add(unit)
        n = 0

        def paragraph(p):
            nonlocal n
            n += 1
            if n not in cards:
                return p[0]
            role,title = cards[n]
            id_ = f'cartao-{unit}-{n}'
            return ('<!-- cartao-leitura:inicio -->'
                    f'<div class="cartao-leitura cartao-leitura--{role}" role="group" aria-labelledby="{id_}">'
                    f'<p class="cartao-leitura-tipo">{LABELS[role]}</p>'
                    f'<h4 id="{id_}">{escape(title)}</h4>{p[0]}</div><!-- cartao-leitura:fim -->')

        # As células dos quadros mantêm-se fora da seleção dos parágrafos de leitura.
        body = match['body']
        pos = body.find('<table')
        head,tail = (body,'') if pos < 0 else (body[:pos],body[pos:])
        head = re.sub(r'<p>.*?</p>', paragraph, head, flags=re.S)
        if n < max(cards):
            raise ValueError(f'M{number}-{unit}: o parágrafo previsto já não está na matéria')
        return match['start']+head+tail+'</section>'

    text = re.sub(r'(?P<start><section aria-labelledby="estudar-(?P<unit>u\d+)" class="materia">)(?P<body>.*?)</section>',
                  material, text, flags=re.S)
    if len(units) != sum(key.startswith(f'm{number}-') for key in CARDS):
        raise ValueError(f'M{number}: procura de matéria incompleta')
    return re.sub(r'materia-caderno\.css\?v=[^"\s]+','materia-caderno.css?v=20261204-cartoes',text)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verificar', action='store_true')
    args = parser.parse_args()
    for number in range(1,10):
        path = ROOT / f'm{number}/estudo/index.html'
        source = path.read_bytes().decode('utf-8')
        output = aplicar(source, number)
        if args.verificar:
            if output != source:
                raise SystemExit(f'M{number}: cartões por atualizar')
        elif output != source:
            path.write_bytes(output.encode('utf-8'))
