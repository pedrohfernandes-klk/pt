"""Instala a entrada comum no início, nos índices de ano e nos módulos."""
import argparse
from html import escape, unescape
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MARK = r'<!-- pt-frente:inicio -->.*?<!-- pt-frente:fim -->'
CHOICES = r'<!-- pt-escolhas:inicio -->.*?<!-- pt-escolhas:fim -->'


ANTIGO = '<h2 class="titulo-cadernos" id="cadernos-de-modulo">Cadernos de módulo</h2>'
TITULO = ANTIGO.replace('Cadernos de módulo', 'Cadernos e lições')
EXAME = '<a class="site-map-link" href="exame/">Preparação de exame</a>'
PORTAS = '<nav class="portas-curso" aria-label="Navegação do curso">'
MARCA_INDICE = r'<!-- indice-do-ano -->.*?<!-- /indice-do-ano -->'

# Um título reconhecível e um pormenor que permite distinguir unidades da mesma obra.
LEITURAS = {
    1: [
        ("Cantigas medievais", "Cantigas de amigo, de amor e de escárnio"),
        ("Crónica de D. João I", "Fernão Lopes · A multidão de Lisboa"),
    ],
    2: [
        ("Farsa de Inês Pereira", "Gil Vicente · As escolhas de Inês"),
        ("Farsa de Inês Pereira", "Gil Vicente · Representar a cena do Escudeiro e do Moço"),
    ],
    3: [
        ("Poesia lírica de Camões", "Sonetos e redondilhas"),
        ("Os Lusíadas", "Luís de Camões · A viagem e as reflexões do poeta"),
    ],
    4: [
        ("Sermão de Santo António aos Peixes", "Padre António Vieira · A argumentação do pregador"),
        ("Frei Luís de Sousa", "Almeida Garrett · O regresso do Romeiro"),
        ("O abrigo", "Debater as regras de um grupo e defender uma proposta"),
    ],
    5: [
        ("Amor de Perdição", "Camilo Castelo Branco · A história de Simão e Teresa"),
        ("Os Maias", "Eça de Queirós · A família e a sociedade"),
    ],
    6: [
        ("Antero de Quental", "O ideal e a desilusão nos sonetos"),
        ("Cesário Verde", "A cidade em «O Sentimento dum Ocidental»"),
    ],
    7: [
        ("Fernando Pessoa", "A poesia do ortónimo"),
        ("Os heterónimos de Pessoa", "Alberto Caeiro, Ricardo Reis e Álvaro de Campos"),
        ("Mensagem", "Fernando Pessoa · Portugal em verso"),
    ],
    8: [
        ("Poesia contemporânea", "Jorge de Sena, Eugénio de Andrade e Ana Luísa Amaral"),
        ("«George»", "Maria Judite de Carvalho · Um conto em três idades"),
    ],
    9: [
        ("Memorial do Convento", "José Saramago · Baltasar, Blimunda e a corte"),
        ("Memorial do Convento", "José Saramago · O narrador e os trabalhadores de Mafra"),
    ],
}


def marca_indice(conteudo):
    return '<!-- indice-do-ano -->' + conteudo + '<!-- /indice-do-ano -->'


def indice_facultativo(html, alvo, rotulo):
    fim = '<div class="hoje">'
    if html.count(alvo) != 1 or html.count(fim) != 1:
        raise ValueError(f'Índice em falta: {rotulo}')
    inicio = marca_indice(f'<details class="indice-cadernos"><summary>{rotulo}</summary>')
    html = html.replace(alvo, inicio + alvo, 1)
    return html.replace(fim, marca_indice('</details>') + fim, 1)


def unidades_do_ano(ano):
    linhas = []
    for modulo in range(3 * ano - 2, 3 * ano + 1):
        caderno = (ROOT / f'm{modulo}/estudo/index.html').read_text(encoding='utf-8')
        ids = re.findall(r'<section\b[^>]*\bid="(u\d+)"', caderno)
        if ids != [f'u{i}' for i in range(1, len(LEITURAS[modulo]) + 1)]:
            raise ValueError(f'As obras do ano e as unidades do módulo {modulo} divergem.')
        for id_unidade, (titulo, pista) in zip(ids, LEITURAS[modulo]):
            linhas.append(f'<li><a href="../m{modulo}/estudo/#{id_unidade}">'
                          f'<strong>{escape(titulo)}</strong><small>{escape(pista)}</small>'
                          '<span aria-hidden="true">→</span></a></li>')
    return ('<nav class="ano-unidades" aria-labelledby="ano-unidades-titulo">'
            '<h2 id="ano-unidades-titulo">Escolher a obra ou o tema</h2>'
            f'<ul>{"".join(linhas)}</ul></nav>')


def licoes_do_ano(html):
    def inserir(cartao):
        numero = cartao['numero']
        rotulo = f'Lições e tarefas do módulo {numero}'
        ligacao = (f'<a class="frente-estudar" href="../m{numero}/#sumario-do-caderno" '
                   f'aria-label="{rotulo}"><strong>Lições e tarefas</strong></a>')
        return cartao[0] + marca_indice(ligacao)

    return re.sub(r'<a class="mod-a" href="\.\./m(?P<numero>[1-9])/estudo/">.*?</a>', inserir, html, flags=re.S)


def sem_frente(text):
    text = re.sub(MARCA_INDICE, '', text, flags=re.S)
    text = text.replace(TITULO, ANTIGO, 1)
    text = text.replace('<!-- atalho-exame-na-capa -->', EXAME, 1)
    text = text.replace('class="mobile-jump" hidden', 'class="mobile-jump"', 1)
    text = re.sub(r'(<li data-m="M[1-9]"><a) class="caderno-principal" href="(m[1-9]/)estudo/"', r'\1 href="\2"', text)
    text = re.sub(r'(<a class="mod-a" href="\.\./m[1-9]/)estudo/"', r'\1"', text)
    text = re.sub(CHOICES, '', text, flags=re.S)
    return re.sub(MARK, '', text, count=1, flags=re.S)


def pages():
    yield ROOT / 'index.html'
    yield from sorted(ROOT.glob('[1-3]/index.html'))
    yield from sorted(ROOT.glob('m[1-9]/index.html'))


def escolhas_inicio(html):
    html = html.replace(ANTIGO, TITULO, 1)
    dados = json.loads(re.search(r'window\.EPI_ANOS=(\{.*?\});\(function', html).group(1))
    percurso = {m['m']: {l['url'] for l in m['licoes']} for m in dados['mods']}
    guia = ('<!-- pt-escolhas:inicio --><p class="guia-escolha">'
            'Abre um caderno para estudar pela ordem das unidades.</p>'
            '<nav class="leituras-inicio" aria-label="Leitura das obras"><a href="obras/ler/">Ler as obras</a></nav><!-- pt-escolhas:fim -->')
    html = html.replace('<nav class="mobile-jump"', guia + '<nav class="mobile-jump" hidden', 1)
    html = html.replace(PORTAS + EXAME, PORTAS + '<!-- atalho-exame-na-capa -->', 1)

    def inserir(match):
        codigo = match[1]
        pasta = codigo.lower()
        caderno = (ROOT / pasta / 'estudo/index.html').read_text(encoding='utf-8')
        grupos = []
        titulos = re.findall(r'<p class="meta">M[1-9] · Unidade \d+ · ([^<]+)</p>', caderno)
        for numero, lista in enumerate(re.findall(
            r'<summary>Lições desta unidade</summary>\s*<ul class="lessons">(.*?)</ul>',
            caderno, re.S
        ), 1):
            links = []
            for rota, titulo in re.findall(r'<a href="\.\./(licao-[\w-]+/)">[^<]*? · (.*?)</a>', lista):
                nome = escape(unescape(re.sub(r'<[^>]+>', '', titulo)))
                href = f'{pasta}/{rota}'
                extra = '<small>Complemento do caderno</small>' if href not in percurso[codigo] else ''
                links.append(f'<li><a href="{href}"><span>{nome}{extra}</span></a></li>')
            if len(links) != lista.count('data-lesson=') or not links:
                raise ValueError(f'Lista de lições incompleta em {codigo}, unidade {numero}')
            unidade = f'Unidade {numero}'
            if numero <= len(titulos):
                unidade += ' · ' + escape(unescape(titulos[numero - 1]))
            grupos.append(f'<p>{unidade}</p><ol>{"".join(links)}</ol>')
        if not grupos:
            raise ValueError(f'Sem lições em {codigo}')
        principal = match[0].replace(f'<a href="{pasta}/">', f'<a class="caderno-principal" href="{pasta}/estudo/">', 1)
        return (principal + '<!-- pt-escolhas:inicio --><div class="escolhas-modulo">'
                f'<details><summary>Escolher lição<span class="p-sr"> do {codigo}</span></summary>'
                f'<div class="licoes-modulo">{"".join(grupos)}'
                f'<a href="{pasta}/#sumario-do-caderno">Ver lições e tarefas do módulo</a></div></details></div><!-- pt-escolhas:fim -->')

    resultado, total = re.subn(r'<li data-m="(M[1-9])"><a [^>]+>.*?</a>(?=</li>)', inserir, html, flags=re.S)
    if total != 9:
        raise ValueError(f'Esperavam-se nove módulos na página inicial, encontrados {total}')
    return resultado


def indice_licoes(html, numero):
    """O índice de lições e o caderno têm endereços e nomes distintos."""
    titulo = f'Caderno do módulo {numero}'
    html = html.replace('<title>' + titulo + ': ', '<title>Lições e tarefas · ')
    html = html.replace('<div class="marca">' + titulo + ' · ', f'<div class="marca">Lições e tarefas · Módulo {numero} · ')
    html = html.replace('<h2>Sumário do caderno</h2>', '<h2>Lições e tarefas por unidade</h2>')
    html = html.replace('href="#sumario-do-caderno">Ver o sumário</a>', 'href="#sumario-do-caderno">Escolher uma unidade</a>')
    abertura = '<div class="module-entry"><a class="cz-button primary" data-module-next'
    if abertura in html:
        html = html.replace(abertura, '<div class="module-entry"><a class="cz-button primary" href="./estudo/">Abrir caderno</a><a class="caderno-sumario-link" data-module-next', 1)
    sumario = re.search(r'<nav\b[^>]*\bclass="unit-index"[^>]*>.*?</nav>', html, re.S)
    if not sumario:
        raise ValueError(f'Sumário em falta no módulo {numero}')
    unidades = json.loads(re.search(r'<script[^>]* id="epi-unidades-pedagogicas"[^>]*>(.*?)</script>', html, re.S)[1])

    def rotular_unidade(match):
        ordem = int(match[2]) - 1
        obra = LEITURAS[numero][ordem][0]
        nome = unidades[ordem]['title']
        return match[1] + '<span>' + escape(obra) + '</span><small>' + escape(nome) + '</small>'

    rotulado, total = re.subn(
        r'(<a href="#unidade-pedagogica-(\d+)"><b>\d+</b>)<span>.*?</span><small>.*?</small>',
        rotular_unidade, sumario[0], flags=re.S)
    if total != len(unidades):
        raise ValueError(f'Esperavam-se {len(unidades)} unidades no módulo {numero}')
    html = html.replace(sumario[0], rotulado, 1)
    html = re.sub(
        r'<span class="cz-fold-k">Unidade (\d+)(?: · [^<]*)?</span>',
        lambda m: f'<span class="cz-fold-k">Unidade {m[1]} · {escape(LEITURAS[numero][int(m[1]) - 1][0])}</span>',
        html)
    if 'class="indice-licao-seguinte"' in html:
        return html

    # O primeiro destino pertence à lista de lições. O caderno serve de consulta.
    entrada = re.search(
        r'(<p class="lead mod-pergunta">.*?</p>)\s*(<!-- inicio-introducao:modulo -->.*?<!-- fim-introducao -->)?'
        r'<div class="module-opening"><div class="module-entry">(.*?)</div></div>', html, re.S)
    if not entrada:
        raise ValueError(f'Entrada de lições em falta no módulo {numero}')
    acoes = re.findall(r'<a\b[^>]*>.*?</a>', entrada[3], re.S)
    seguinte, = (a for a in acoes if ' data-module-next' in a)
    materiais = [a for a in acoes if 'href="./estudo/' in a]
    principal = '<div class="indice-licao-seguinte">' + seguinte + '</div>'
    html = html.replace(entrada[0], principal, 1)
    html = html.replace('<summary>Recursos do módulo</summary><div class="mod-sec">',
                        '<summary>Caderno e recursos do módulo</summary><div class="mod-sec">'
                        '<nav class="indice-materiais" aria-label="Caderno de estudo">'
                        + ''.join(materiais) + '</nav>', 1)
    contexto = (entrada[1] + (entrada[2] or '') +
                '<div class="module-opening"><a class="caderno-voltar" href="#sumario-do-caderno">'
                'Voltar à escolha de unidade</a></div>')
    html = html.replace('</details><!--fim-dos-recursos-->', contexto + '</details><!--fim-dos-recursos-->', 1)
    html = html.replace('<h2>Lições e tarefas por unidade</h2>', '<h2>Escolher uma unidade</h2>', 1)
    html = re.sub(r'(<header class="grupo-topo">.*?</header>)',
                  r'<details class="indice-apoio-unidade"><summary>Introdução e leituras da unidade</summary>\1</details>',
                  html, flags=re.S)
    return html


def aplicar(path, html):
    prefix = '../' * len(path.parent.relative_to(ROOT).parts)
    recursos = re.search(MARK, html, re.S)
    if recursos:
        html = html.replace(recursos[0], '<!-- lugar-dos-recursos-da-frente -->', 1)
    retoma = re.search(r'<!-- inicio-retoma-inicio -->.*?<!-- fim-retoma -->', html, re.S)
    if retoma:
        html = html.replace(retoma[0], '', 1)
    html = sem_frente(html)
    modulo = re.fullmatch(r'm([1-9])', path.parent.name)
    if modulo:
        html = indice_licoes(html, int(modulo[1]))
    if not prefix:
        html = escolhas_inicio(html)
        abertura = '<div class="pt-entry-heading">'
        html = indice_facultativo(html, abertura, 'Consultar os cadernos e as lições dos três anos')
        if retoma:
            html = html.replace('<!-- indice-do-ano -->', retoma[0] + '<!-- indice-do-ano -->', 1)
    elif path.parent.name in {'1', '2', '3'}:
        html = re.sub(r'(<a class="mod-a" href="\.\./m[1-9]/)"', r'\1estudo/"', html)
        html = licoes_do_ano(html)
        html = indice_facultativo(html, ANTIGO, 'Abrir um caderno completo ou escolher uma lição')
        html = html.replace('<!-- indice-do-ano -->', marca_indice(unidades_do_ano(int(path.parent.name))) + '<!-- indice-do-ano -->', 1)
    estilo = 'pt-frente' if prefix else 'pt-inicio'
    script_frente = f'<script defer src="{prefix}assets/pt-frente.js?v=3"></script>' if prefix else ''
    block = ('<!-- pt-frente:inicio -->'
             f'<link rel="stylesheet" href="{prefix}assets/pt-orientacao.css?v=3">'
             f'<link rel="stylesheet" href="{prefix}assets/{estilo}.css?v=3">'
             f'<script defer src="{prefix}assets/pt-orientacao.js?v=5"></script>'
             f'{script_frente}'
             '<!-- pt-frente:fim -->')
    if '</head>' not in html:
        raise ValueError(f'Sem cabeçalho em {path}')
    if recursos:
        return html.replace('<!-- lugar-dos-recursos-da-frente -->', block, 1)
    return html.replace('</head>', block + '</head>', 1)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verificar', action='store_true')
    args = parser.parse_args()
    for path in pages():
        original = path.read_bytes().decode('utf-8')
        output = aplicar(path, original)
        if args.verificar:
            if output != original:
                raise SystemExit(f'Entrada desatualizada em {path.relative_to(ROOT)}')
        elif output != original:
            path.write_bytes(output.encode('utf-8'))
