"""Monta a passagem literária e as notas de leitura por expressão."""

import json
from html import escape
from pathlib import Path


FONTES = Path(__file__).with_name("introducoes") / "lentes.json"
LENTES = json.loads(FONTES.read_text(encoding="utf-8"))
ETAPAS = (
    ("significado", "Significado"),
    ("efeito", "Efeito no texto"),
    ("leitura", "Volta a ler"),
)


def recursos(prefixo):
    assets = escape(prefixo, quote=True) + "assets/"
    return (
        f'<link rel="stylesheet" href="{assets}lentes-leitura.css">'
        f'<script defer src="{assets}lentes-leitura.js"></script>'
    )


def linhas(texto):
    return escape(texto, quote=False).replace("\n", "<br>")


def excerto(chave, dados):
    passagem = dados.get("texto", "")
    if not passagem:
        return ""
    notas = LENTES.get(chave)
    corpo = linhas(passagem)
    painel = ""
    if notas:
        termo = notas["termo"]
        if passagem.count(termo) != 1:
            raise ValueError(f"{chave}: a expressão {termo!r} deve ocorrer uma única vez.")
        antes, depois = passagem.split(termo, 1)
        palavra = linhas(termo)
        ident = "lente-" + escape(chave, quote=True)
        corpo = (
            linhas(antes) + f'<a class="pt-lente-termo" href="#{ident}-inicio" '
            f'aria-controls="{ident}" title="Explorar esta expressão">{palavra}</a>' +
            linhas(depois)
        )
        significado, efeito, leitura = (
            linhas(notas[campo]) for campo, _ in ETAPAS
        )
        painel = (
            f'<details class="pt-lente" id="{ident}"><summary>Explorar «{palavra}»</summary>'
            f'<div class="pt-lente-notas"><div id="{ident}-inicio" tabindex="-1">'
            f'<h5>Significado</h5><p>{significado}</p></div>'
            f'<details><summary>Efeito no texto</summary><p>{efeito}</p></details>'
            f'<details><summary>Volta a ler</summary><p>{leitura}</p></details></div></details>'
        )
    autor = dados.get("autor", "")
    legenda = f"<figcaption>{linhas(autor)}</figcaption>" if autor else ""
    return (
        '<figure class="pt-intro-excerto"><blockquote>' + corpo +
        "</blockquote>" + legenda + "</figure>" + painel
    )
