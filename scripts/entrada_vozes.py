"""Gera a entrada por ano e a comparação literária de consulta facultativa."""
import argparse
import re
from pathlib import Path
from html import escape
from situacao_leitura import recursos

SITE = Path(__file__).resolve().parents[1]
MARCA = re.compile(r"<!-- percurso-vozes:([\w-]+) -->.*?<!-- /percurso-vozes -->", re.S)
PERGUNTA = "O que muda quando sabemos quem fala e a quem se dirige?"
ANOS = {
    1: ("10", "m1-u1", "Ondas do mar de Vigo,<br>se vistes meu amigo?", "Martim Codax", "Uma jovem pergunta às ondas pelo amigo. A palavra «vistes» dá às ondas o lugar de quem pode responder.", "Ler a cantiga"),
    2: ("11", "m4-u1", "Olhai, peixes, lá do mar para a terra.", "Padre António Vieira", "Os peixes são chamados pelo nome. Quem está a ouvir o sermão e pode mudar de conduta?", "Seguir a voz de Vieira"),
    3: ("12", "m7-u3", "Pai, foste cavaleiro.<br>Hoje a vigília é nossa.", "Fernando Pessoa", "O poema dirige-se a D. Afonso Henriques. A palavra «nossa» inclui na vigília uma comunidade que fala no presente.", "Ler o poema"),
}
LEAD = '<p class="pt-entry-lead">Ler com atenção. Relacionar ideias. Experimentar outras vozes.</p>'


def bloco(nome, html):
    return f"<!-- percurso-vozes:{nome} -->" + html + "<!-- /percurso-vozes -->"


def cartao(numero, raiz, ano=False):
    etiqueta, chave, excerto, autor, explicacao, acao = ANOS[numero]
    modulo, unidade = chave.split("-")
    href = f"{raiz}{modulo}/estudo/#{chave}-situacao"
    prova = (f'<p class="pv-observar">{escape(explicacao)}</p>' if numero == 2 and ano else "")
    return (f'<article class="pv-passagem pv-ano-{etiqueta}"><p class="pv-autor" data-credito-editorial>{autor} · {etiqueta}.º ano</p>' +
            f'<blockquote>{excerto}</blockquote>{prova}<a href="{href}">{acao}<span aria-hidden="true"> →</span></a></article>')


def inicio():
    anos = ''.join(f'<a href="{n}/" data-ano="{n + 9}">{n + 9}.º ano</a>' for n in ANOS)
    return ('<nav class="capa-anos" aria-labelledby="capa-anos-titulo">'
            '<h2 id="capa-anos-titulo">Escolher o meu ano</h2>'
            f'<div class="capa-anos-links">{anos}</div></nav>'
            '<a class="capa-exame" href="exame/">Preparação para o exame <span aria-hidden="true">→</span></a>')


def comparacao():
    return ('<details class="capa-comparar"><summary>Comparar vozes dos três anos</summary>'
            '<section class="pv-entrada" id="quem-fala" aria-labelledby="pv-pergunta">' +
            f'<h2 id="pv-pergunta">{PERGUNTA}</h2><p class="pv-convite">Lê as duas passagens. ' +
            'Em cada uma, procura a palavra que te diz a quem se fala.</p>' +
            '<div class="pv-duas">' + cartao(1, "") + cartao(3, "") + '</div>' +
            '<details class="pv-conferir"><summary>Comparar as duas vozes</summary><p>' + ANOS[1][4] +
            ' ' + ANOS[3][4] + '</p><p>Que acontece quando o destinatário nomeado e o público que ouve são diferentes? ' +
            '<a href="m4/estudo/#m4-u1-situacao">Investigar no sermão de Vieira, no 11.º ano</a>.</p></details></section></details>')


def sem_vozes(html):
    html = html.replace('assets/projection-launcher.js?v=capa-20261209', 'assets/projection-launcher.js?v=20261019.4', 1)
    html = MARCA.sub(lambda m: LEAD if m.group(1) == "entrada" else "", html)
    html = html.replace('<!-- conselho-dos-cadernos -->', ' Abre o caderno do módulo que estás a estudar.', 1)
    return re.sub(r' data-pt-paleta="(?:inicio|10|11|12)"', "", html, count=1)


def run(verificar):
    for ano, caminho in enumerate(["index.html","1/index.html","2/index.html","3/index.html"]):
        p = SITE / caminho
        anterior = p.read_bytes().decode("utf-8")
        # A entrada inicial substitui a frase genérica anterior. Repor só este encaixe na regeneração.
        estilo_anterior = re.search(r'<!-- percurso-vozes:estilo -->.*?<!-- /percurso-vozes -->', anterior, re.S)
        s = sem_vozes(anterior.replace(estilo_anterior[0], '<!-- lugar-do-estilo-dos-anos -->', 1) if estilo_anterior else anterior)
        s = re.sub(r"<html([^>]*)>", lambda m: f'<html{m[1]} data-pt-paleta="{ano + 9 if ano else "inicio"}">', s, count=1)
        raiz = "../" if ano else ""
        estilo = recursos(raiz)
        estilo += '<style>.pt-lapis,.pt-desenho{display:none!important}</style>'
        if estilo_anterior:
            s = s.replace('<!-- lugar-do-estilo-dos-anos -->', bloco("estilo", estilo), 1)
        else:
            s = s.replace('</head>', bloco("estilo", estilo) + '</head>', 1)
        if not ano:
            if s.count(LEAD) != 1:
                raise ValueError("Não foi encontrada a entrada da página inicial")
            s = s.replace(LEAD, bloco("entrada", inicio()), 1)
            s = s.replace('assets/projection-launcher.js?v=20261019.4', 'assets/projection-launcher.js?v=capa-20261209', 1)
            consulta = '<nav class="consulta-pt"'
            if s.count(consulta) != 1:
                raise ValueError("Não foi encontrada a área de consulta da capa")
            s = s.replace(consulta, bloco("comparacao", comparacao()) + consulta, 1)
            indice='<a href="atlas/">Atlas Lusófono</a>'
            if indice in s:
                s=s.replace(indice,bloco("glossario",'<a href="glossario/">Glossário</a>')+indice,1)
        else:
            s = s.replace(' Abre o caderno do módulo que estás a estudar.</p>', '<!-- conselho-dos-cadernos --></p>', 1)
            exemplificacoes = {1:"Quem faz a pergunta nesta cantiga?",2:"Quem ouve um sermão dirigido aos peixes?",3:"Quem cabe na palavra «nossa»?"}
            imagem = (f'<details class="pv-ano-cena"><summary>Ler uma passagem de {ANOS[ano][3]}</summary>' +
                      f'<h2>{exemplificacoes[ano]}</h2>' + cartao(ano, "../", True) +
                      '<a class="pv-voltar" href="../#quem-fala">Comparar com outra voz</a></details>')
            # A primeira decisão no ano é a obra a estudar. A amostra de leitura
            # fica junto das outras consultas e continua acessível sem JavaScript.
            consultas = '<div class="extras-l">'
            if s.count(consultas) != 1:
                raise ValueError(f"O ano {ano + 9} não tem área de consulta")
            s = s.replace(consultas, consultas + bloco("cena", imagem), 1)
        if s != anterior:
            if verificar:
                raise SystemExit(f"É preciso gerar {caminho}")
            p.write_bytes(s.encode("utf-8"))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--verificar", action="store_true")
    run(cli.parse_args().verificar)
