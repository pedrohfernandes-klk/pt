"""Gera a entrada nas duas passagens e as ligações dos três anos."""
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
    return ('<section class="pv-entrada" id="quem-fala" aria-labelledby="pv-pergunta">' +
            f'<h2 id="pv-pergunta">{PERGUNTA}</h2><p class="pv-convite">Lê as duas passagens. ' +
            'Em cada uma, procura a palavra que te diz a quem se fala.</p>' +
            '<div class="pv-duas">' + cartao(1, "") + cartao(3, "") + '</div>' +
            '<details class="pv-conferir"><summary>Comparar as duas vozes</summary><p>' + ANOS[1][4] +
            ' ' + ANOS[3][4] + '</p><p>Que acontece quando o destinatário nomeado e o público que ouve são diferentes? ' +
            '<a href="m4/estudo/#m4-u1-situacao">Investigar no sermão de Vieira, no 11.º ano</a>.</p></details></section>')


def sem_vozes(html):
    html = MARCA.sub(lambda m: LEAD if m.group(1) == "entrada" else "", html)
    return re.sub(r' data-pt-paleta="(?:inicio|10|11|12)"', "", html, count=1)


def run(verificar):
    for ano, caminho in enumerate(["index.html","1/index.html","2/index.html","3/index.html"]):
        p = SITE / caminho
        anterior = p.read_bytes().decode("utf-8")
        # A entrada inicial substitui a frase genérica anterior. Repor só este encaixe na regeneração.
        s = sem_vozes(anterior)
        s = re.sub(r"<html([^>]*)>", lambda m: f'<html{m[1]} data-pt-paleta="{ano + 9 if ano else "inicio"}">', s, count=1)
        raiz = "../" if ano else ""
        estilo = recursos(raiz)
        if not ano:
            estilo += '<style>.pt-lapis,.pt-desenho{display:none!important}</style>'
        s = s.replace('</head>', bloco("estilo", estilo) + '</head>', 1)
        if not ano:
            if s.count(LEAD) != 1:
                raise ValueError("Não foi encontrada a entrada da página inicial")
            s = s.replace(LEAD, bloco("entrada", inicio()), 1)
            indice='<a href="atlas/">Atlas Lusófono</a>'
            if indice in s:
                s=s.replace(indice,bloco("glossario",'<a href="glossario/">Glossário</a>')+indice,1)
        else:
            alvo = re.search(r'<header class="p-cab">.*?</header>', s, re.S)
            if not alvo:
                raise ValueError(f"O ano {ano + 9} não tem capa")
            exemplificacoes = {1:"Quem faz a pergunta nesta cantiga?",2:"Quem ouve um sermão dirigido aos peixes?",3:"Quem cabe na palavra «nossa»?"}
            imagem = ('<aside class="pv-ano-cena" aria-label="Começar por uma passagem">' +
                      f'<h2>{exemplificacoes[ano]}</h2>' + cartao(ano, "../", True) +
                      '<a class="pv-voltar" href="../#quem-fala">Comparar com outra voz</a></aside>')
            s = s[:alvo.end()-9] + bloco("cena", imagem) + s[alvo.end()-9:]
        if s != anterior:
            if verificar:
                raise SystemExit(f"É preciso gerar {caminho}")
            p.write_bytes(s.encode("utf-8"))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--verificar", action="store_true")
    run(cli.parse_args().verificar)
