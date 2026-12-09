"""Questões de treino a partir da primeira passagem efetivamente lida em cada unidade."""
import json
from html import escape
from pathlib import Path

PASTA = Path(__file__).resolve().parent


def ler(nome):
    return json.loads((PASTA / nome).read_text(encoding="utf-8"))


PERGUNTAS = ler("perguntas_exame_unidades.json")
BREVES = ler("estudo_breve.json")
OFICINAS = ler("oficinas_textuais.json")
INTRODUCOES = {}
for ano in (10, 11, 12):
    INTRODUCOES.update(ler(f"introducoes/ano-{ano}.json"))


def recursos(prefixo):
    base = escape(prefixo, quote=True) + "assets/"
    return (f'<link rel="stylesheet" href="{base}pergunta-exame-unidade.css">'
            f'<script defer src="{base}pergunta-exame-unidade.js"></script>')


def unidade(chave, projetado=False):
    d = PERGUNTAS[chave]
    i = INTRODUCOES[chave]
    oficina = OFICINAS[chave]
    if d["base"] == "oficina":
        enunciado, criterios, modelo = oficina["enunciado"], oficina["criterios"], oficina["modelo"]
    else:
        enunciado, modelo = d["enunciado"], d["modelo"]
        criterios = d.get("criterios") or BREVES[chave]["criterios"]
    linhas = "<br>".join(escape(linha) for linha in i["texto"].splitlines())
    pontos = "".join("<li>"+escape(c)+"</li>" for c in criterios)
    if projetado:
        sufixo = "pergunta-projecao"
        gate = "Terminámos a discussão"
        conclusao = ""
    else:
        sufixo = "pergunta-exame"
        gate = "Já formulei a minha resposta"
        conclusao = ('<button type="button" class="peu-concluir" data-peu-concluir hidden>'
                     'Marcar a minha resposta como concluída</button>')
    ref = escape(i["paginas"])
    if d.get("ligacao"):
        ref += " " + escape(d["ligacao"])
    ident = f"{chave}-{sufixo}"
    return (
        f'<section class="peu" id="{ident}" data-pergunta-exame="{chave}" '
        f'data-peu-sala="{str(projetado).lower()}" aria-labelledby="{ident}-titulo">'
        '<p class="peu-tipo">Pergunta de treino de exame</p>'
        f'<h4 id="{ident}-titulo">{escape(d["titulo"])}</h4>'
        '<p class="peu-contexto">'+escape(d["contexto"])+'</p>'
        '<figure><blockquote>'+linhas+'</blockquote><figcaption>'+escape(i["autor"])+'</figcaption></figure>'
        '<p class="peu-enunciado">'+escape(enunciado)+'</p>'
        '<details class="peu-discussao"><summary>'+gate+'</summary>'
        '<details class="peu-criterios"><summary>Revelar critérios de treino</summary><ul>'+pontos+'</ul>'
        '<details class="peu-modelo"><summary>Comparar com uma resposta possível</summary><p>'
        +escape(modelo)+'</p></details>'+conclusao+'</details></details>'
        '<details class="peu-fonte"><summary>Referência de estudo</summary><p>'+ref+'</p></details></section>'
    )
