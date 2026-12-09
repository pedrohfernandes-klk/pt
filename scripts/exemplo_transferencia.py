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
        f'<script defer src="{assets}exemplo-transferencia.js?v=2"></script>'
    )


def texto(valor):
    return escape(valor, quote=False).replace("\n", "<br>")


def passagem(corpo, autor, fonte):
    return (
        f'<figure class="tf-passagem"><blockquote>{corpo}</blockquote>'
        f'<figcaption>{texto(autor)} <span>{texto(fonte)}</span></figcaption></figure>'
    )


PRATICAS = {
    "m1-u1": "Comparar o pedido às ondas de Codax com o convite às amigas de Airas Nunes",
    "m1-u2": "Rever um resumo da multidão na Crónica de D. João I",
    "m2-u1": "Imaginar outro desfecho para a Farsa de Inês Pereira",
    "m2-u2": "Encenar de outro modo o aparte na Farsa de Inês Pereira",
    "m3-u1": "Escolher uma interpretação da felicidade no soneto de Camões",
    "m3-u2": "Escolher o tom de leitura da palavra «exemplos» em Os Lusíadas",
    "m4-u1": "Responder ao ouvinte do sermão de Vieira a partir da imagem da terra",
    "m4-u2": "Escrever uma legenda sobre Maria em Frei Luís de Sousa",
    "m4-u3": "Redigir uma emenda à regra da assembleia sobre telemóveis",
    "m5-u1": "Escrever duas legendas para o registo de Simão em Amor de Perdição",
    "m5-u2": "Explicar dois planos da fachada do Ramalhete em Os Maias",
    "m6-u1": "Corrigir a ilustração do cavaleiro no soneto de Antero",
    "m6-u2": "Aplicar o olhar de Cesário a uma fotografia de uma oficina à noite",
    "m7-u1": "Rever uma afirmação sobre a felicidade da ceifeira de Pessoa",
    "m7-u2": "Comparar o rio em Caeiro e em Ricardo Reis",
    "m7-u3": "Comparar o dever de quem fica com o fim de «O Infante»",
    "m8-u1": "Comparar a transmissão da memória nos poemas de Amaral e Sena",
    "m8-u2": "Distinguir as três idades de George numa proposta de filmagem",
    "m9-u1": "Escrever uma legenda sobre os construtores da passarola",
    "m9-u2": "Justificar a crítica à vaidade no episódio de Francisco em Memorial do Convento",
}


def proxima_pratica(chave, classe="pt-passo-seguinte"):
    uid = chave.split("-")[1]
    return (f'<a class="{classe}" href="#{uid}-escrita">'
            f'<span>Passo seguinte</span> {texto(PRATICAS[chave])}</a>')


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
    outra = dados.get("aplicacaoPrincipal", dados)
    segundo = passagem(texto(outra["segundo"]), outra["autor"], outra["paginas"])
    criterios = "".join(f"<li>{texto(item)}</li>" for item in outra["criterios"])
    aprofundar = ""
    if "aplicacaoPrincipal" in dados:
        aprofundar = ('<details class="tf-outro-texto"><summary>Comparar também com Fernão Lopes</summary>'
                      f'<p>{texto(dados["contexto"])}</p>' + passagem(texto(dados["segundo"]), dados["autor"], dados["paginas"]) +
                      f'<p>{texto(dados["tarefa"])}</p><details><summary>Conferir a comparação</summary>'
                      f'<p>{texto(dados["modelo"])}</p></details></details>')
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
        f'<div class="tf-autonomia" id="{escape(chave, quote=True)}-segundo-excerto"><h5>Experimenta noutro excerto</h5>'
        f'<p>{texto(outra["contexto"])}</p>{segundo}'
        '<p class="tf-instrucao">Escreve no papel ou nas notas do telemóvel.</p>'
        f'<p class="tf-tarefa">{texto(outra["tarefa"])}</p>'
        f'<details class="tf-pista"><summary>Queres uma pista?</summary><p>{texto(outra["pista"])}</p></details>'
        '<details class="tf-conferencia"><summary>Conferir a minha resposta</summary>'
        f'<ul>{criterios}</ul><h6>Uma resposta possível</h6><p>{texto(outra["modelo"])}</p>'
        '<button type="button" class="tf-concluir" hidden>Já escrevi e conferi</button>'
        '<span class="tf-estado" role="status"></span>'
        + proxima_pratica(chave, "tf-seguir pt-passo-seguinte") + '</details></div>' + aprofundar + '</section>'
    )
