"""Monta o exemplo comentado e a leitura autónoma de um segundo excerto."""

import json
from html import escape
from pathlib import Path


FONTES = Path(__file__).with_name("introducoes")
EXEMPLOS = json.loads((FONTES / "transferencia.json").read_text(encoding="utf-8"))
INTRODUCOES = {}
for fonte in sorted(FONTES.glob("ano-*.json")):
    INTRODUCOES.update(json.loads(fonte.read_text(encoding="utf-8")))


def recursos(prefixo):
    assets = escape(prefixo, quote=True) + "assets/"
    return (
        f'<link rel="stylesheet" href="{assets}exemplo-transferencia.css">'
        f'<script defer src="{assets}exemplo-transferencia.js"></script>'
    )


def texto(valor):
    return escape(valor, quote=False).replace("\n", "<br>")


def passagem(corpo, autor, fonte):
    return (
        f'<figure class="tf-passagem"><blockquote>{corpo}</blockquote>'
        f'<figcaption>{texto(autor)} <span>{texto(fonte)}</span></figcaption></figure>'
    )


def unidade(chave):
    if chave not in EXEMPLOS:
        return ""
    dados = EXEMPLOS[chave]
    abertura = INTRODUCOES[chave]
    trecho = abertura["texto"]
    marca = dados["indicio"]
    if trecho.count(marca) != 1:
        raise ValueError(f"{chave}: o indício deve ocorrer exatamente uma vez no primeiro excerto.")
    antes, depois = trecho.split(marca)
    realce = texto(antes) + "<mark>" + texto(marca) + "</mark>" + texto(depois)
    primeiro = passagem(realce, abertura["autor"], dados.get("fonteInicial", abertura["paginas"]))
    segundo = passagem(texto(dados["segundo"]), dados["autor"], dados["paginas"])
    criterios = "".join(f"<li>{texto(item)}</li>" for item in dados["criterios"])
    ident = escape(chave, quote=True) + "-transferencia"
    return (
        f'<section class="pt-transferencia" id="{ident}" aria-labelledby="{ident}-titulo" '
        f'data-tf-unidade="{escape(chave, quote=True)}">'
        f'<h4 id="{ident}-titulo">{texto(dados["titulo"])}</h4>'
        '<details class="tf-modelo" open><summary>Acompanha a primeira leitura</summary>'
        f'{primeiro}<dl class="tf-raciocinio">'
        f'<div><dt>Indício no texto</dt><dd>«{texto(marca)}»</dd></div>'
        f'<div><dt>O que se pode deduzir</dt><dd>{texto(dados["inferencia"])}</dd></div>'
        f'<div><dt>Como se justifica</dt><dd>{texto(dados["justificacao"])}</dd></div>'
        '</dl></details>'
        '<div class="tf-autonomia"><h5>Experimenta noutro excerto</h5>'
        f'<p>{texto(dados["contexto"])}</p>{segundo}'
        '<p class="tf-instrucao">Escreve no papel ou nas notas do telemóvel.</p>'
        f'<p class="tf-tarefa">{texto(dados["tarefa"])}</p>'
        f'<details class="tf-pista"><summary>Queres uma pista?</summary><p>{texto(dados["pista"])}</p></details>'
        '<details class="tf-conferencia"><summary>Conferir a minha resposta</summary>'
        f'<ul>{criterios}</ul><h6>Uma resposta possível</h6><p>{texto(dados["modelo"])}</p>'
        '<button type="button" class="tf-concluir" hidden>Já escrevi e conferi</button>'
        '<span class="tf-estado" role="status"></span>'
        f'<a class="tf-seguir" href="#{escape(chave.split("-")[1], quote=True)}-praticar">'
        'Continuar para a prática</a></details></div></section>'
    )
