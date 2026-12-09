"""Entradas de leitura por voz, destinatário e situação de enunciação."""
import json
from html import escape
from pathlib import Path

FONTES = Path(__file__).with_name("introducoes")
SITUACOES = json.loads((FONTES / "situacoes.json").read_text(encoding="utf-8"))
PERGUNTAS = (("voz", "Quem fala?"), ("destinatario", "A quem?"), ("situacao", "Em que situação?"))


def recursos(prefixo):
    return f'<link rel="stylesheet" href="{escape(prefixo, quote=True)}assets/vozes-curso.css">'


def render(chave, projetado=False):
    dados = SITUACOES[chave]
    identificador = chave + ("-situacao-aula" if projetado else "-situacao")
    notas = "".join(
        f'<details><summary>{rotulo}</summary><p>{escape(dados[campo])}</p></details>'
        for campo, rotulo in PERGUNTAS
    )
    prova = (f'<p><q>{escape(dados["prova"])}</q></p><p>{escape(dados["pergunta"])}</p>')
    desafio = ('<details class="pt-situar-prova"><summary>Testar a interpretação no texto</summary>' + prova + '</details>' if projetado else '<div class="pt-situar-prova"><h5>Volta às palavras do texto</h5>' + prova + '</div>')
    return (
        f'<section class="pt-situar" id="{identificador}" aria-labelledby="{identificador}-titulo">'
        f'<h4 id="{identificador}-titulo">Situar a passagem</h4>'
        '<p class="pt-situar-partida">Experimenta responder a cada pergunta antes de a abrires.</p>'
        f'<div class="pt-situar-perguntas">{notas}</div>'
        f'{desafio}</section>'
    )
