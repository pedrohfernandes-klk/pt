"""Entradas estáticas do percurso. As ligações são utilizáveis sem JavaScript."""
import json
import re
from html import escape
from pathlib import Path

UNIDADES = json.loads(Path(__file__).with_name("retomar_unidades.json").read_text(encoding="utf-8"))
ETAPAS = (
    ("ler", "Ler o excerto", "{u}-excerto"),
    ("exemplos", "Trabalhar o exemplo", "{codigo}-transferencia"),
    ("pratica", "Responder com uma prova", "{codigo}-estudo-breve"),
    ("desafios", "Resolver o desafio", "{codigo}-desafios"),
)


def recursos(prefixo):
    base = escape(prefixo, quote=True) + "assets/"
    catalogo = json.dumps(UNIDADES, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    versao = "?v=2" if prefixo == "../../" else ""
    return (f'<link rel="stylesheet" href="{base}retomar-estudo.css">'
            f'<script type="application/json" data-retoma-catalogo>{catalogo}</script>'
            f'<script defer src="{base}retomar-estudo.js{versao}"></script>')


def inicio():
    return '<section class="retoma-estudo retoma-inicio" data-retoma-inicio aria-label="Retomar o estudo" hidden></section>'


def unidade(chave):
    _, u = chave.split("-")
    passos = "".join(
        f'<li data-retoma-passo="{tipo}"><a href="#{destino.format(codigo=chave,u=u)}">{nome}</a>'
        '<span class="retoma-marca"></span></li>'
        for tipo, nome, destino in ETAPAS
    )
    return (f'<section class="retoma-estudo retoma-unidade" data-retoma-unidade="{chave}" '
            f'aria-labelledby="{chave}-retoma-titulo"><h4 id="{chave}-retoma-titulo">Percurso da unidade</h4>'
            f'<ol class="retoma-passos">{passos}</ol><p class="retoma-registo" hidden></p>'
            f'<a class="retoma-seguinte" href="#{u}-excerto">Começar pelo excerto</a></section>')


INICIO_ANTIGO = '(function(){"use strict";var D=window.EPI_ANOS;if(!D)return;'
INICIO_COLETIVO = ('(function(){"use strict";var D=window.EPI_ANOS;'
                   'if(!D||new URLSearchParams(location.search).get("projetar")==="1"||'
                   'document.body.matches(".projected,.aula-projetada,[data-mode=projection]")||'
                   'document.documentElement.matches(".projected,[data-mode=projection]"))return;')


def sem_retoma_inicio(html):
    html = re.sub(r"<!-- inicio-retoma-(?:recursos|inicio) -->.*?<!-- fim-retoma -->", "", html, flags=re.S)
    return html.replace(INICIO_COLETIVO, INICIO_ANTIGO, 1)


def aplicar_inicio():
    pagina = Path(__file__).resolve().parents[1] / "index.html"
    original = pagina.read_bytes().decode("utf-8")
    html = sem_retoma_inicio(original)
    if html.count("</head>") != 1 or html.count('<p class="guia-escolha') != 1:
        raise ValueError("Não foi possível identificar a entrada do site.")
    html = html.replace("</head>", "<!-- inicio-retoma-recursos -->"+recursos("")+"<!-- fim-retoma --></head>")
    # A retoma precede o índice facultativo, mesmo quando esse índice está fechado.
    ancora = '<!-- indice-do-ano -->' if '<details class="indice-cadernos">' in html else '<p class="guia-escolha'
    html = html.replace(ancora, "<!-- inicio-retoma-inicio -->"+inicio()+"<!-- fim-retoma -->"+ancora, 1)
    html = html.replace(INICIO_ANTIGO, INICIO_COLETIVO, 1)
    if html != original:
        pagina.write_bytes(html.encode("utf-8"))


if __name__ == "__main__":
    aplicar_inicio()
