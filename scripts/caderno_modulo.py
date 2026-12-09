"""Constrói a capa de cada caderno a partir do índice e do percurso do módulo."""

import argparse
import json
import re
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "scripts/cadernos_modulos.json").read_text(encoding="utf-8"))
START = "<!--sumario-do-caderno-->"
END = "<!--fim-do-sumario-->"
TOOLS_END = "<!--fim-dos-recursos-->"
CLOSE = "</div></details></section>"
BACK = '<a class="caderno-voltar" href="#sumario-do-caderno">Voltar ao sumário</a>'
SHORTCUT = '<a class="caderno-sumario-link" href="#sumario-do-caderno">Ver o sumário</a>'
SCOPE = 'Segue as lições por ordem ou escolhe uma unidade no sumário. Podes retomar o percurso neste dispositivo.'
AREAS = {
    3: 'Duas unidades com lições, dois exercícios longos e duas aulas de tarefa.',
    5: 'Onze lições em duas unidades, com dois exercícios longos.',
    6: 'Onze lições em duas unidades, com dois exercícios longos.',
    8: 'Dez lições em duas unidades, com dois exercícios longos.',
    9: 'Dez lições em duas unidades, com dois exercícios longos.',
}
INDEX = r'<nav(?=[^>]*class="unit-index")[^>]*>.*?</nav>'
TOOLS = r'<details class="cz-recursos">.*?</div></details>'


def guided(unit, resources):
    links = ''.join(
        '<li><a href="./{}/" data-tipo="{}">{}</a></li>'.format(
            escape(r['rota'], quote=True), r['tipo'], escape(r['titulo']))
        for r in resources
    )
    return (f'<nav class="leitura-complementar" aria-label="Aprofundar a unidade {unit}">'
            f'<p>Aprofundar</p><ul><li><a href="./estudo/#u{unit}">Estudar a matéria e fazer o Apagão</a></li>{links}</ul></nav>')


def exam(number):
    info = DATA[f'm{number}']['exame']
    items = ''.join(f'<li><a href="../exame/#{key}">{escape(label)}</a></li>'
                    for key, label in info['sessions'])
    year = ''
    if 'year' in info:
        level, url, title = info['year']
        year = f'<p class="exame-fim-ano">No fim do {level} ano · <a href="{url}">{escape(title)}</a></p>'
    if number < 9:
        title = escape(DATA[f'm{number + 1}']['titulo'])
        next_link = f'<a href="../m{number + 1}/">Caderno seguinte · Módulo {number + 1} · {title}</a>'
    else:
        next_link = '<a href="../3/">Voltar aos cadernos do 12.º ano</a>'
    return ('<!--fecho-do-caderno--><aside class="exame-modulo" aria-labelledby="exame-modulo-titulo">'
            '<h2 id="exame-modulo-titulo">Praticar para o exame</h2>'
            f'<p>{escape(info["prompt"])}</p><ul>{items}</ul>{year}</aside>'
            f'<nav class="caderno-seguinte" aria-label="Continuar depois do módulo">{next_link}</nav>'
            '<!--fim-do-fecho-->')


def labels(text, number, reverse=False):
    year = (number - 1) // 3 + 1
    count = len(DATA[f'm{number}']['unidades'])
    old_scope = AREAS.get(number, f'{count} unidades. Cada uma encerra com uma aula de tarefa de 90\xa0minutos, com consulta.')
    old_note = 'As lições mantêm a ordem. Cada unidade termina na sua aula de tarefa, '
    old_note += 'e as duas linhas finais fazem parte da entrega.' if number == 9 else 'com as duas linhas finais.'
    separator = ' ' if number == 6 else '\xa0'
    year_link = f'<a href="https://pedrohfernandes-klk.github.io/pt/{year}/">'
    pairs = [
        (f'{year_link}{year}.º{separator}ano</a>', f'{year_link}{year + 9}.º\xa0ano</a>'),
        (f'<span>{old_note}</span>',
         '<span>' + old_note.removeprefix('As lições mantêm a ordem. ') +
         ' As propostas de aprofundamento e o treino de exame são opcionais.</span>'),
        ('cartaz-indice-comum.css?v=20261107', 'cartaz-indice-comum.css?v=20261202'),
        ('cartaz-indice-comum.js?v=20261106', 'cartaz-indice-comum.js?v=20261202'),
        ('<title>Percurso do módulo ', '<title>Caderno do módulo '),
        ('data-cz-indice="20261106">', f'data-cz-indice="20261106" data-caderno-modulo="{number}">'),
        (f'<div class="marca">Português, {year}.º\xa0ano, percurso do módulo</div>',
         f'<div class="marca">Caderno do módulo {number} · {year + 9}.º\xa0ano</div>'),
        (f'<p class="lead mod-ambito">{old_scope}</p>', f'<p class="lead mod-ambito">{SCOPE}</p>'),
    ]
    if number == 8:
        # Conservar a redação de cada época ao reconstruir os índices arquivados.
        for old in ('conto de 400 a 500 palavras em que as três façam falta',
                    '400 a 500 palavras; 120 a 150 é a resposta de desenvolvimento'):
            pairs.append((old, old.replace('500', '600', 1)))
    for before, after in pairs:
        old, new = (after, before) if reverse else (before, after)
        if text.count(old) != 1:
            raise ValueError(f'M{number}: falta o ponto de integração {old[:65]}')
        text = text.replace(old, new)
    return text


def apply(text, numero):
    from percurso_essencial import transformar
    if f' data-caderno-modulo="{numero}"' in text:
        return transformar(f'm{numero}/index.html', text)
    data = DATA[f'm{numero}']
    text = labels(text, numero)
    text = re.sub(r'(<div class="module-entry">.*?</a>)', r'\g<1>' + SHORTCUT, text, count=1)
    group = re.search(rf'({TOOLS})(\s*)({INDEX})', text, re.S)
    if not group:
        raise ValueError(f'M{numero}: sumário ou recursos em falta')
    tools, space, index = group.groups()
    index = index.replace('class="unit-index"', 'class="unit-index" id="sumario-do-caderno" tabindex="-1"')
    index = index.replace('<p>Neste módulo</p>', '<h2>Sumário do caderno</h2>')
    unit_iter = iter(enumerate(data['unidades'], 1))
    def add_links(match):
        unit, links = next(unit_iter)
        return match[1] + guided(unit, links) + '</li>'
    index, count = re.subn(r'(<li><a[^>]*>.*?</a>)</li>', add_links, index, flags=re.S)
    if count != len(data['unidades']) or text.count(CLOSE) != count:
        raise ValueError(f'M{numero}: a estrutura das unidades mudou')
    text = text[:group.start()] + START + index + END + space + tools + TOOLS_END + text[group.end():]
    headers = iter(range(1, count + 1))
    def add_study(match):
        unit = next(headers)
        links = (f'<p class="estudo-unidade"><a href="./estudo/#u{unit}">Estudar esta unidade</a> · '
                 f'<a href="./estudo/PT-M{numero}-estudo.pdf" download>Descarregar o PDF do módulo</a></p>')
        return match[1] + links + '</header>'
    text = re.sub(r'(<header class="grupo-topo">.*?)</header>', add_study, text, flags=re.S)
    text = text.replace(CLOSE, BACK + CLOSE)
    text, count = re.subn(r'(<figure class="doc">.*?</figure>)', lambda m: m[0] + exam(numero),
                          text, count=1, flags=re.S)
    if count != 1:
        raise ValueError(f'M{numero}: fim das unidades em falta')
    return transformar(f'm{numero}/index.html', text)


def undo(text, numero):
    from percurso_essencial import transformar
    if f' data-caderno-modulo="{numero}"' not in text:
        return text
    text = transformar(f'm{numero}/index.html', text, reverter=True)
    text = re.sub(r'<!--fecho-do-caderno-->.*?<!--fim-do-fecho-->', '', text, count=1, flags=re.S)
    text = re.sub(r'<p class="estudo-unidade">.*?</p>', '', text, flags=re.S)
    text = text.replace(BACK + CLOSE, CLOSE).replace(SHORTCUT, '')
    group = re.search(rf'{START}(.*?){END}(\s*)({TOOLS}){TOOLS_END}', text, re.S)
    if not group:
        raise ValueError(f'M{numero}: limites do sumário em falta')
    index, space, tools = group.groups()
    index = re.sub(r'<nav class="leitura-complementar".*?</nav>', '', index, flags=re.S)
    index = index.replace('<h2>Sumário do caderno</h2>', '<p>Neste módulo</p>')
    index = index.replace(' id="sumario-do-caderno" tabindex="-1"', '')
    text = text[:group.start()] + tools + space + index + text[group.end():]
    return labels(text, numero, reverse=True)


def reverter_entradas_da_aula(rel, text):
    if str(rel) == 'exame/provas/index.html' and '<!--arquivo-aulas:inicio-->' in text:
        before = (ROOT / 'scripts/provas/aviso_arquivo_2025.txt').read_text(encoding='utf-8').rstrip('\n')
        text = re.sub(r'<!--arquivo-aulas:inicio-->.*?<!--arquivo-aulas:fim-->', lambda _: before, text, count=1, flags=re.S)
        text = re.sub(r'<!--arquivo-anos:inicio-->.*?<!--arquivo-anos:fim-->', '', text, count=1, flags=re.S)
    # Reconstitui apenas as entradas da aula e do leitor acrescentadas a páginas históricas.
    if str(rel).startswith(('obras/', 'exame/')):
        portas = portas_sala_leitura()
        if str(rel) in portas:
            anterior, atual = portas[str(rel)]
            if atual in text:
                if text.count(atual) != 1:
                    raise ValueError(f'{rel}: entrada de leitura ambígua')
                text = text.replace(atual, anterior, 1)
    if str(rel).startswith('exame/treinos/'):
        text = re.sub(r'<p class="entrada-aula-treino"><a class="btn aula-treino".*?</a></p>|<a class="btn aula-treino".*?</a>', '', text, flags=re.S)
    return text


def reverter_percurso_exame(rel, text):
    """Recupera os ficheiros de preparação de exame tal como figuram nos lotes anteriores."""
    from exame_dezembro import reverter_edicoes_de_dezembro
    text = reverter_edicoes_de_dezembro(rel, text)
    from pt_orientacao import sem_orientacao
    text = sem_orientacao(reverter_entradas_da_aula(rel, text))
    edicoes = json.loads((ROOT / 'scripts/percurso_exame_edicoes.json').read_text(encoding='utf-8'))
    if rel not in edicoes:
        return text
    marcador, trocas = edicoes[rel]
    if marcador not in text:
        return text
    text = text.replace('\r\n', '\n')
    for pos, anterior, atual in reversed(trocas):
        if not text.startswith(atual, pos):
            raise ValueError(f'{rel}: edição inesperada na posição {pos}')
        text = text[:pos] + anterior + text[pos + len(atual):]
    return text


from functools import lru_cache


@lru_cache(maxsize=1)
def portas_sala_leitura():
    return json.loads((ROOT / 'scripts/portas_sala_leitura.json').read_text(encoding='utf-8'))


def undo_for_path(rel, text):
    from camada_sem_contagem import repor_para_auditoria
    text = repor_para_auditoria(str(rel), text)
    if str(rel) == 'assets/exame/app.js':
        pares = json.loads((ROOT / 'tests/fixtures/exame-sem-relogio.json').read_text(encoding='utf-8'))
        if all(text.count(atual) == 1 for atual, _ in pares):
            for atual, anterior in reversed(pares):
                text = text.replace(atual, anterior, 1)
    if str(rel) in ('m7/m7-fingidor-maquina/index.html', 'm7/olhar-pessoa/index.html'):
        dados = json.loads((ROOT / 'scripts/pessoa_edicoes_20261205.json').read_text(encoding='utf-8'))
        trocas = dados[str(rel)]
        if any(atual in text for atual, _, _ in trocas):
            for atual, anterior, total in trocas:
                if text.count(atual) != total:
                    raise ValueError(f'{rel}: edição de Pessoa divergente')
                text = text.replace(atual, anterior)
    if str(rel) == 'mapa/index.html':
        from indice_portugues import mapa_anterior
        return mapa_anterior(text)
    # Repor a redação contemporânea de cada lote antes de conferir os seus SHA.
    if str(rel) == 'm3/licao-m3-f02/index.html':
        text = text.replace('Quem canta: o Poeta. Quem é celebrado: os «barões assinalados» e os reis',
                            'Quem fala: os «barões assinalados» e os Reis', 1)
        text = text.replace('Quem surge visto de fora: a «gente remota»',
                            'Quem cala: as «terras viciosas», a «gente remota»', 1)
    text = reverter_entradas_da_aula(rel, text)
    from pt_frente import sem_frente
    text = sem_frente(text)
    from pt_orientacao import sem_orientacao
    text = sem_orientacao(text)
    if str(rel) in ('assets/exame/app.js', 'exame/index.html', 'exame/provas/index.html',
                    'exame/treinos/index.html', 'exame/laboratorio/index.html', 'scripts/provas/dados/seccao.json'):
        return reverter_percurso_exame(str(rel), text)
    if str(rel) == 'assets/cartaz-indice-comum.js':
        from percurso_essencial import transformar
        return transformar(rel, text, reverter=True)
    if str(rel) == 'm8/guia-da-tarefa-m8/index.html':
        for current in ('Um conto de 400 a 600 palavras, com título',
                        '400 a 600 palavras, sem erros, sem explicar o fim'):
            text = text.replace(current, current.replace('600', '500', 1))
        return text
    if str(rel).endswith('-ramos/index.html'):
        from ramos_historicos import reverter_ramos
        return reverter_ramos(str(rel), text)
    match = re.fullmatch(r'm([1-9])/index\.html', str(rel))
    if match:
        from entrada_vozes import sem_vozes
        from introducoes_estudo import MARCA as INTRODUCOES
        return undo(sem_vozes(INTRODUCOES.sub('', text)), int(match[1]))
    if str(rel) in ('index.html', '1/index.html', '2/index.html', '3/index.html'):
        from cadernos_entradas import reverter_entrada
        return reverter_entrada(str(rel), text)
    return text


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--historico', metavar='CAMINHO')
    parser.add_argument('--aplicar', action='store_true')
    args = parser.parse_args()
    if args.historico:
        path = ROOT / args.historico
        sys.stdout.write(undo_for_path(args.historico, path.read_text(encoding='utf-8')))
    else:
        for i in range(1, 10):
            path = ROOT / f'm{i}/index.html'
            source = path.read_text(encoding='utf-8')
            historical = undo(source, i)
            result = apply(historical, i)
            if undo(result, i) != historical:
                raise ValueError(f'M{i}: diferença na reconstituição do índice')
            if args.aplicar:
                path.write_text(result, encoding='utf-8')
            elif result != source:
                raise SystemExit(f'M{i}: executar novamente com --aplicar')
