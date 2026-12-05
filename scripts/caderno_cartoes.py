"""Cria cartões de leitura em passagens escolhidas dos nove cadernos."""
import argparse
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# A numeração identifica o parágrafo original, a partir de 1.
CARDS = {
    'm1-u1': {3: ('texto', 'Ouve o que regressa', 'refrão', 'paralelismo', '../licao-m1-f19/')},
    'm1-u2': {4: ('ideia', 'Como se constrói uma personagem coletiva', 'personagem coletiva', 'percurso da informação', '../licao-m1-f20/')},
    'm2-u1': {3: ('texto', 'Do provérbio à ação', 'sublinha os verbos', 'provérbio', '../licao-m2-f01/')},
    'm2-u2': {3: ('ideia', 'De quem se fala e com quem se fala', 'referente', 'destinatário da confidência', '../licao-m2-f10/')},
    'm3-u1': {3: ('texto', 'Uma hipótese, não uma certeza', 'uma hipótese', 'julgar o passado', '../../obras/ler/camoes/sonetos-14.html#texto-167')},
    'm3-u2': {3: ('ideia', 'Porque pode o elogio soar a censura?', 'aparente louvor', 'ironia', '../licao-m3-f17/')},
    'm4-u1': {2: ('ideia', 'A passagem de que parte o sermão', 'conceito predicável', 'comparação dos pregadores com o sal', '../licao-m4-f02/')},
    'm4-u2': {3: ('ideia', 'Distinguir a fala da didascália', 'texto principal', 'didascálias', '../licao-m4-f20/')},
    'm4-u3': {3: ('ideia', 'Conceder não é abandonar a tese', 'parte válida de uma objeção', 'resposta argumentativa', '../licao-m4-f27/')},
    'm5-u1': {2: ('texto', 'Duas vozes na mesma página', 'duas vozes', 'registo', '../licao-m5-f02/')},
    'm5-u2': {3: ('ideia', 'O presente da narrativa e o recuo no tempo', 'presente de referência', 'analepse', '../licao-m5-f10/')},
    'm6-u1': {3: ('texto', 'Como o soneto ganha voz', 'apóstrofe', 'palavras dirigidas às portas', '../licao-m6-f01/')},
    'm6-u2': {3: ('texto', 'A mulher canta, o sujeito interpreta', 'perceção do som', 'poesia de observação', '../licao-m6-f08/')},
    'm7-u1': {2: ('texto', 'De «ela» a «tu»', 'mudança dos pronomes', 'descrição num apelo', '../licao-m7-f13/'), 3: ('ideia', 'O paradoxo da dor de pensar', 'dois desejos', 'paradoxo', '../licao-m7-f13/')},
    'm7-u2': {3: ('texto', 'Reis e Campos perante o que veem', 'disciplina para viver essa brevidade', 'Tabacaria', '../licao-m7-f36/')},
    'm7-u3': {3: ('texto', 'Uma espada e uma bênção', 'quiasmo', 'proteção espiritual', '../../obras/ler/mensagem/parte-1.html#poema-7')},
    'm8-u1': {2: ('texto', 'Uma cozinha que parece uma escavação', 'desproporção entre os termos', 'louça das Caldas', '../licao-m8-f14/')},
    'm8-u2': {3: ('texto', 'Três nomes, três momentos da vida', 'formas do nome', 'três imagens', '../licao-m8-f08/')},
    'm9-u1': {2: ('texto', 'Quem torna a construção possível?', 'cadeia de tarefas', 'vontade régia', '../licao-m9-f01/')},
    'm9-u2': {2: ('ideia', 'O tempo da ação e o tempo do relato', 'ritmo narrativo', 'morte de Francisco Marques', '../licao-m9-f05/')},
}
LABELS = {'texto': 'No texto', 'ideia': 'Ideia-chave'}
WRAP = re.compile(
    r'<!-- cartao-leitura:inicio --><div[^>]*><p class="cartao-leitura-tipo">[^<]*</p>'
    r'<h4[^>]*>[^<]*</h4>(<p>.*?</p>)</div><!-- cartao-leitura:fim -->',
    re.S,
)


def citar(html):
    return re.sub(r'«([^«»<>]+)»', r'«<em class="citacao-leitura">\1</em>»', html)


def retirar_marcas(html):
    for tag, classe in [('a', 'ligacao-leitura'), ('strong', 'conceito-leitura'), ('em', 'citacao-leitura')]:
        html = re.sub(fr'<{tag} class="{classe}"[^>]*>(.*?)</{tag}>', r'\1', html, flags=re.S)
    return html


def marcar_cartao(paragrafo, conceito, rotulo, href):
    # O texto original continua a determinar a posição de cada cartão.
    html = retirar_marcas(paragrafo)
    for trecho in (conceito, rotulo):
        if trecho not in html:
            raise ValueError(f'Trecho editorial em falta: {trecho}')
    html = citar(html)
    html = html.replace(conceito, f'<strong class="conceito-leitura">{conceito}</strong>', 1)
    return html.replace(rotulo, f'<a class="ligacao-leitura" href="{href}">{rotulo}</a>', 1)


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
            role, title, conceito, rotulo, href = cards[n]
            corpo = marcar_cartao(p[0], conceito, rotulo, href)
            id_ = f'cartao-{unit}-{n}'
            return ('<!-- cartao-leitura:inicio -->'
                    f'<div class="cartao-leitura cartao-leitura--{role}" role="group" aria-labelledby="{id_}">'
                    f'<p class="cartao-leitura-tipo">{LABELS[role]}</p>'
                    f'<h4 id="{id_}">{escape(title)}</h4>{corpo}</div><!-- cartao-leitura:fim -->')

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
