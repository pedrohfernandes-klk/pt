"""Práticas curtas de leitura que funcionam também em papel e sem JavaScript."""
import json
from html import escape
from pathlib import Path
from urllib.parse import quote


ATIVIDADES = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf-8"))


def recursos(prefixo):
    base = escape(prefixo, quote=True) + "assets/"
    return (f'<link rel="stylesheet" href="{base}estudo-breve.css">'
            f'<script defer src="{base}estudo-breve.js"></script>')


def unidade(chave, dados_da_intro):
    atividade = ATIVIDADES[chave]
    texto = dados_da_intro["texto"].strip()
    autor = dados_da_intro["autor"].strip()
    titulo = atividade["titulo"]
    pergunta = atividade["pergunta"]
    paginas = dados_da_intro["paginas"]
    if isinstance(paginas, list):
        paginas = " · ".join(paginas)
    identificador = escape(chave, quote=True)
    passagem = "<br>".join(escape(linha) for linha in texto.splitlines())
    criterios = "".join("<li>" + escape(item) + "</li>" for item in atividade["criterios"])
    enunciado = f"{titulo}\n\n{texto}\n{autor}\n\n{pergunta}\n\n{paginas}"
    ficheiro = "data:text/plain;charset=utf-8," + quote(enunciado, safe="")
    return (
        f'<details class="pt-breve" data-breve id="{identificador}-estudo-breve">'
        '<summary><span>Prática breve</span><strong>' + escape(titulo) + '</strong></summary>'
        '<div class="pt-breve-corpo">'
        '<figure class="pt-breve-excerto"><blockquote>' + passagem + '</blockquote>'
        '<figcaption>' + escape(autor) + '</figcaption></figure>'
        '<p class="pt-breve-pergunta">' + escape(pergunta) + '</p>'
        '<p class="pt-breve-suporte">Regista a tua resposta no papel ou nas notas do telemóvel.</p>'
        '<div class="pt-breve-acoes">'
        '<button type="button" data-breve-copiar hidden>Copiar para as notas</button>'
        '<button type="button" data-breve-imprimir hidden>Imprimir atividade</button>'
        f'<a download="portugues-{identificador}-estudo.txt" href="{ficheiro}">'
        'Guardar enunciado (.txt)</a></div>'
        '<p class="pt-breve-estado" role="status" aria-live="polite"></p>'
        '<details class="pt-breve-ajuda"><summary>Quero uma pista</summary><p>'
        + escape(atividade["pista"]) + '</p></details>'
        '<details class="pt-breve-ajuda"><summary>Conferir a minha resposta</summary>'
        '<ul>' + criterios + '</ul></details>'
        '<p class="pt-breve-fonte">' + escape(paginas) + '</p>'
        '</div></details>'
    )
