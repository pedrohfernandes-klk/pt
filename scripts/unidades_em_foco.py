"""Materiais partilhados pelo caderno, pela projeção e pela síntese A4."""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FOCOS = json.loads((ROOT / 'scripts/unidades_em_foco.json').read_text(encoding='utf-8'))


def passagem(texto):
    versos = '<br>'.join(escape(v) for v in texto['linhas'])
    return (f'<figure class="excerto-foco"><blockquote>{versos}</blockquote>'
            f'<figcaption><strong>{escape(texto["autor"])}</strong> · {escape(texto["obra"])}</figcaption></figure>')


def indicio(par):
    termo, leitura = map(escape, par)
    return f'<div class="indicio-foco"><strong>{termo}</strong><p>{leitura}</p></div>'


def lado_a_lado(d):
    fontes = ''.join(f'<li><a href="{escape(t["url"], quote=True)}">{escape(t["autor"])} · {escape(t["obra"])}</a></li>'
                     for t in d['textos'])
    if len(d['textos']) == 1:
        linhas = passagem(d['textos'][0]) + '<div>' + ''.join(indicio(p) for p in d['quadro']) + '</div>'
    else:
        if len(d['textos']) != len(d['quadro']):
            raise ValueError(f'Correspondência incompleta em {d["tema"]}')
        linhas = ''.join(passagem(t) + indicio(p) for t, p in zip(d['textos'], d['quadro']))
    return (f'<div class="par-texto-quadro">{linhas}</div><details class="fontes-foco">'
            f'<summary>Notas e textos de origem</summary><p>{escape(d["glosa"])}</p><ul>{fontes}</ul></details>')


def oficina(d):
    passos = ''.join(f'<li><strong>{escape(t)}</strong><p>{escape(p)}</p></li>' for t, p in d['passos'])
    return (f'<p class="pergunta-foco">{escape(d["problema"])}</p>'
            '<div class="rascunho-foco"><h4>Primeira tentativa</h4>'
            f'<blockquote>{escape(d["rascunho"])}</blockquote><p>{escape(d["diagnostico"])}</p></div>'
            '<h4>Como desenvolver a resposta</h4>'
            f'<ol class="passos-escrita">{passos}</ol>'
            f'<details><summary>Ler uma resposta possível</summary><p>{escape(d["modelo"])}</p></details>'
            f'<p class="revisao-foco"><strong>Ao reler o que escreveste</strong> {escape(d["revisao"])}</p>'
            f'<details><summary>Experimentar no papel</summary><p>{escape(d["transferencia"])}</p></details>'
            f'<details><summary>Testar a interpretação</summary><p>{escape(d["contraprova"])}</p></details>')


def nome_pdf(modulo, uid):
    return f'sintese-{modulo}-{uid}.pdf'


def atalhos_foco(d, modulo, uid):
    return (f'<nav class="retomar-foco" aria-label="Rever a aula sobre {escape(d["breve"])}">'
            f'<strong>{escape(d["breve"])}</strong><div><a href="#{uid}-texto-da-aula">Rever texto e esquema</a>'
            f'<a href="#{uid}-resposta-escrita">Construir uma resposta</a>'
            f'<a href="{nome_pdf(modulo, uid)}" download>Síntese para anotar (PDF)</a></div></nav>')


def rever(d, modulo, uid):
    return (f'<section class="rever-aula" id="{uid}-texto-da-aula"><header><p>Texto e esquema da aula</p>'
            f'<h3>{escape(d["titulo"])}</h3></header>{lado_a_lado(d)}'
            f'<div class="foco-acoes"><a href="#{uid}-resposta-escrita">Do excerto à resposta</a>'
            f'<a href="aula/#{uid}-texto">Projetar esta leitura</a></div></section>')


def escrever(d, modulo, uid):
    return (f'<section class="oficina-foco" id="{uid}-resposta-escrita"><h3>Do excerto à resposta</h3>'
            f'{oficina(d)}<div class="foco-acoes"><a href="#{uid}-texto-da-aula">Voltar ao texto e ao esquema</a>'
            f'<a href="{nome_pdf(modulo, uid)}" download>Descarregar a síntese para anotar (PDF)</a></div></section>')
