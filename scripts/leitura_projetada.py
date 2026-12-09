"""Vistas públicas de leitura. As fontes são as transcrições do site e o caderno."""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def dados(nome):
    return json.loads((ROOT / 'scripts' / nome).read_text(encoding='utf-8'))


UNIDADES = {chave: item for ano in (10, 11, 12)
            for chave, item in dados(f'introducoes/ano-{ano}.json').items() if '-u' in chave}
RELACOES = dados('introducoes/relacoes.json')
PASSAGENS = dados('projecao_passagens.json')
LEITURAS = dados('introducoes/leituras.json')


def texto(frase):
    return '<br>'.join(escape(linha) for linha in frase.splitlines())


def acesos(uid):
    return (f'<details class="lp-atalhos"><summary>Ferramentas de leitura</summary><nav aria-label="Ler com a turma">'
            f'<a href="#{uid}-focar">Focar uma passagem</a><a href="#{uid}-comparar">Comparar duas passagens</a>'
            f'<a href="#{uid}-pergunta">Pergunta de exame</a>'
            '</nav></details>')


def vista(chave, modo, titulo, conteudo, destino, rotulo):
    uid = chave.split('-')[1]
    return (f'<section class="vista-aula lp-vista" id="{uid}-{modo}" data-base="{uid}-texto" data-unidade="{uid}" '
            f'data-regresso="{uid}-{destino}" data-designacao="{escape(rotulo)}" data-leitura-projetada>'
            f'<h2 tabindex="-1">{texto(titulo)}</h2>{conteudo}'
            f'<p class="lp-volta"><a href="#{uid}-texto">Voltar ao texto da unidade</a></p></section>')


def comparar(chave):
    relacao = next(r for r in RELACOES if chave in r['unidades'])
    indice = relacao['unidades'].index(chave)
    colunas = []
    for posicao, j in enumerate((indice, 1-indice), 1):
        outra = relacao['unidades'][j]
        u = UNIDADES[outra]
        artigo = ('<article class="lp-coluna">'
                  f'<h3>Passagem {posicao}</h3><figure><blockquote data-voz-passagem>{texto(u["texto"])}</blockquote>'
                  f'<figcaption>{texto(u["autor"])}</figcaption></figure>'
                  f'<details><summary>Pista para a passagem {posicao}</summary><p>{texto(relacao["observacoes"][j])}</p></details></article>')
        if posicao == 2:
            artigo = ('<details class="lp-segunda"><summary><span class="lp-abrir">Pôr as duas passagens lado a lado</span>'
                      '<span class="lp-fechar">Ocultar a segunda passagem</span></summary>' + artigo + '</details>')
        colunas.append(artigo)
    uid = chave.split('-')[1]
    conteudo = ('<div class="lp-duas">' + ''.join(colunas) + '</div>'
               '<div class="lp-discussao">'
               f'<details><summary>Mostrar a pergunta preparada</summary><p>{texto(relacao["pergunta"])}</p></details>'
               '<details data-pergunta-docente hidden><summary>Colocar a minha pergunta</summary>'
               f'<label for="{uid}-questao-docente">Pergunta para projetar nesta comparação</label>'
               f'<textarea id="{uid}-questao-docente" maxlength="850" rows="2" autocomplete="off" spellcheck="false"></textarea>'
               '<button type="button" data-publicar-pergunta>Mostrar à turma</button>'
               '<p class="lp-pergunta-mostrada" hidden></p>'
               '<button type="button" data-apagar-pergunta hidden>Apagar pergunta</button></details>'
               f'<details><summary>Uma comparação possível</summary><p>{texto(relacao["resposta"])}</p></details></div>'
               f'<p class="lp-fonte"><a href="#{uid}-pergunta">Pergunta de exame sobre a primeira passagem</a></p>')
    return vista(chave, 'comparar', relacao['titulo'], conteudo, 'dialogo', 'Comparar passagens')


def focar(chave):
    u = UNIDADES[chave]
    if chave in PASSAGENS:
        p = PASSAGENS[chave]
        obra = p['obra']
        endereco = p['endereco']
        partes = [(p['forma'] + ' ' + str(i + p.get('primeira', 1)), trecho, True)
                  for i, trecho in enumerate(p['partes'])]
        titulo = 'Leitura por ' + {'Estrofe':'estrofes', 'Estância':'estâncias',
                                    'Momento':'momentos', 'Parágrafo':'parágrafos'}[p['forma']]
        link = 'Ler na edição do site'
    else:
        obra = u['autor']
        endereco = 'obras/ler/' + LEITURAS[chave][0]
        titulo = 'Do excerto à interpretação'
        partes = [('Excerto da obra', u['texto'], True)] + [
            (f'Comentário de estudo · parágrafo {i}', paragrafo, False)
            for i, paragrafo in enumerate(u['paragrafos'], 1)]
        link = 'Abrir a leitura acompanhada'
    cartoes = []
    for nome, corpo, original in partes:
        tag = 'blockquote' if original else 'p'
        atributo = ' data-voz-passagem' if original else ''
        cartoes.append(f'<section class="lp-cartao"><h3>{texto(nome)}</h3><{tag}{atributo}>{texto(corpo)}</{tag}></section>')
    conteudo = (f'<p class="lp-obra">{texto(obra)}</p><div data-foco-passagens>'
                '<div class="lp-comandos" hidden role="group" aria-label="Escolher passagem">'
                '<button type="button" data-anterior>← Anterior</button>'
                '<span role="status" aria-atomic="true"></span><button type="button" data-seguinte>Seguinte →</button>'
                '<button type="button" data-conjunto aria-pressed="false">Ver em sequência</button></div>'
                + ''.join(cartoes) + '</div>'
                f'<p class="lp-fonte"><a href="#{chave.split("-")[1]}-pergunta">Discutir uma pergunta de exame sobre o excerto da unidade</a></p>'
                f'<p class="lp-fonte"><a href="../../../{escape(endereco)}">{link}</a></p>')
    return vista(chave, 'focar', titulo, conteudo, 'introducao', 'Focar a leitura')


def opcoes_central():
    rotulos = {
        'm1-u1':'Martim Codax · A espera', 'm1-u2':'Fernão Lopes · A multidão',
        'm2-u1':'Gil Vicente · A chegada de Pêro', 'm2-u2':'Gil Vicente · O Escudeiro e o Moço',
        'm3-u1':'Camões · O soneto', 'm3-u2':'Camões · A viagem',
        'm4-u1':'Vieira · O sal da terra', 'm4-u2':'Garrett · A cena em palco',
        'm4-u3':'Vieira · A palavra do pregador', 'm5-u1':'Camilo · O destino de Simão',
        'm5-u2':'Eça · O consultório de Carlos', 'm6-u1':'Antero · A Razão', 'm6-u2':'Cesário · A cidade',
        'm7-u1':'Pessoa · O fingimento', 'm7-u2':'Caeiro · Aprender a olhar', 'm7-u3':'Pessoa · Mensagem',
        'm8-u1':'Eugénio de Andrade · A sílaba', 'm8-u2':'Maria Judite de Carvalho · George',
        'm9-u1':'Saramago · O convite de Blimunda', 'm9-u2':'Saramago · Os nomes dos trabalhadores'}
    assert rotulos.keys() == UNIDADES.keys()
    return ''.join(f'<optgroup label="{ano}.º ano · Módulo {m}">' +
                   ''.join(f'<option value="{chave}">{texto(rotulos[chave])}</option>' for chave in rotulos if chave.startswith(f'm{m}-')) +
                   '</optgroup>' for m in range(1,10) for ano in [10+(m-1)//3])


def menu_central():
    return ('<dialog id="ferramentas-leitura" aria-labelledby="ferramentas-leitura-titulo">'
            '<div class="lp-cabecalho"><h2 id="ferramentas-leitura-titulo">Leitura com a turma</h2>'
            '<form method="dialog"><button type="submit">Fechar</button></form></div>'
            '<label for="lp-unidade">Unidade a projetar</label><select id="lp-unidade">' + opcoes_central() + '</select>'
            '<nav class="lp-acoes" aria-label="Leitura da unidade escolhida">'
            '<a href="../m1/estudo/aula/#u1-focar" data-modo="focar">Focar uma passagem</a>'
            '<a href="../m1/estudo/aula/#u1-comparar" data-modo="comparar">Comparar duas passagens</a></nav>'
            '<div class="lp-biblioteca"><h3>Leitura integral</h3>'
            '<button type="button" id="lp-obra-aberta" hidden>Ler a obra aberta em cartões</button>'
            '<a href="../obras/ler/" id="lp-catalogo">Escolher obra e capítulo</a></div>'
            '</dialog>')


if __name__ == '__main__':
    import re
    path = ROOT / 'projetar/index.html'
    base = path.read_bytes().decode()
    base = re.sub(r'<!-- menu-leitura -->.*?<!-- /menu-leitura -->', '', base, flags=re.S)
    def bloco(conteudo):
        return '<!-- menu-leitura -->' + conteudo + '<!-- /menu-leitura -->'
    base = base.replace('</head>', bloco('<link rel="stylesheet" href="../assets/projecao-menu.css">'
                        '<script defer src="../assets/projecao-menu.js"></script>') + '</head>', 1)
    base = base.replace('<div class="projection-text-size"', bloco('<button type="button" id="lp-abrir" '
                        'aria-haspopup="dialog" aria-controls="ferramentas-leitura" hidden>Leitura</button>')
                        + '<div class="projection-text-size"', 1)
    base = base.replace('</body>', bloco(menu_central()) + '</body>', 1)
    base = re.sub(r'projection\.js\?v=[^"]+', 'projection.js?v=20261209-leitura', base)
    path.write_bytes(base.encode())
