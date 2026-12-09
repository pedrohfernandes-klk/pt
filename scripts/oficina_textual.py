"""Composição da mesma oficina no caderno individual e na aula projetada."""
import json
from html import escape
from pathlib import Path

from caderno_cartoes import citar


OFICINAS = json.loads(Path(__file__).with_name('oficinas_textuais.json').read_text(encoding='utf-8'))


def texto(frase):
    return citar(escape(frase))


# A última fala fixa o convite à escrita no ponto preciso da leitura.
CENAS_FARSA = {
    'm2-u1': 'Eu cuido que não estou bem...',
    'm2-u2': 'Mui bem vai isso assi...)',
}


def escrita_da_cena(codigo, projetada=False):
    dados = OFICINAS[codigo]
    unidade = codigo.split('-')[1]
    proposta = dados['materia']['aplicar'] if codigo == 'm2-u1' else dados['enunciado']
    if not projetada:
        return (f'<details class="escrita-da-cena" id="escrita-{codigo}">'
                '<summary>Escrever a partir desta cena</summary>'
                f'<p>{texto(proposta)}</p>'
                f'<a href="../../../m2/estudo/aula/#{unidade}-escrita-cena">Projetar esta proposta</a></details>')
    falas = ''.join('<p>' + '<br>'.join(escape(linha) for linha in bloco) + '</p>'
                    for bloco in dados['excertos'])
    return (f'<section class="vista-aula lp-vista" id="{unidade}-escrita-cena" '
            f'data-base="{unidade}-oficina" data-unidade="{unidade}" '
            f'data-regresso="{unidade}-oficina-de-leitura" data-designacao="Escrever a partir desta cena">'
            '<p class="origem-aula">Gil Vicente · <cite>Farsa de Inês Pereira</cite></p>'
            f'<h2 tabindex="-1">{escape(dados["titulo"])}</h2>'
            f'<section class="lp-cartao"><h3>Proposta de escrita</h3><p>{texto(proposta)}</p></section>'
            f'<section class="lp-cartao"><h3>Na peça</h3><blockquote>{falas}</blockquote></section>'
            f'<p class="lp-volta"><a href="../../../obras/ler/ines/peca.html#escrita-{codigo}">'
            'Voltar à passagem da peça</a></p></section>')


def diagrama(d, uid):
    ordem = 'ol' if d['tipo'] == 'sequencia' else 'ul'
    tipo = {'comparacao': 'Comparação', 'sequencia': 'Sequência',
            'convergencia': 'Convergência de indícios'}[d['tipo']]
    partes = ''.join(f'<li><strong>{texto(rotulo)}</strong><p>{texto(prova)}</p></li>'
                     for rotulo, prova in d['partes'])
    return (f'<details class="oficina-diagrama" id="{uid}-diagrama"><summary>'
            f'<span>Esquema · {tipo}</span><strong>{escape(d["titulo"])}</strong></summary>'
            f'<div class="figura-logica {escape(d["tipo"])}"><{ordem}>{partes}</{ordem}>'
            f'<p class="relacao-logica">{texto(d["relacao"])}</p>'
            f'<p class="conclusao-logica">{texto(d["conclusao"])}</p></div>'
            f'<p class="erro-logico"><strong>Armadilha de leitura</strong> {texto(d["erro"])}</p></details>')


def imagem(d, raiz, uid, unidade):
    src = escape(raiz + d.get('miniatura', d['imagem']), quote=True)
    grande = escape(raiz + d.get('ampliada', d['imagem']), quote=True)
    return (f'<figure class="oficina-imagem" id="{uid}" data-anotar-unidade="{escape(unidade, quote=True)}"><a data-ampliar-leitura href="{grande}" '
            f'aria-label="Ampliar imagem: {escape(d["alt"], quote=True)}">'
            f'<img src="{src}" width="{d["largura"]}" height="{d["altura"]}" loading="lazy" decoding="async" alt="{escape(d["alt"], quote=True)}">'
            '<span aria-hidden="true">Ampliar</span></a>'
            f'<figcaption><p>{texto(d["legenda"])}</p><p class="pergunta-documento">{texto(d["observar"])}</p>'
            f'<small>{escape(d["credito"])} · {escape(d["licenca"])} · '
            f'<a href="{escape(d["fonte"], quote=True)}">Ver o original</a></small></figcaption></figure>')


def compor(codigo, projetada=False):
    dados = OFICINAS[codigo]
    modulo, unidade = codigo.split('-')
    raiz = '../../../' if projetada else '../../'
    if dados['forma'] == 'prosa':
        blocos = ''.join(f'<p>{escape(paragrafo)}</p>' for bloco in dados['excertos']
                         for paragrafo in bloco)
    else:
        blocos = ''.join('<p>' + '<br>'.join(escape(linha) for linha in bloco) + '</p>'
                         for bloco in dados['excertos'])
    criterios = ''.join(f'<li>{texto(item)}</li>' for item in dados['criterios'])
    sessao = escape(dados['sessao'], quote=True)
    identificador = f'rascunho-{codigo}'
    rascunho = '' if projetada else (
        f'<details class="oficina-rascunho" data-rascunho="{codigo}" hidden>'
        f'<summary>Escrever no caderno digital</summary><label for="{identificador}">A tua resposta</label>'
        f'<textarea id="{identificador}" rows="5"></textarea><small aria-live="polite"></small></details>')
    consulta = (f'<a href="{raiz}obras/ler/#{codigo}">Ler mais nesta unidade</a>'
                f'<a href="{raiz}exame/#{sessao}/escrever">Praticar na sessão de exame</a>')
    if not projetada:
        consulta = f'<a href="aula/#{unidade}-oficina">Projetar esta oficina</a>' + consulta
    pdf = f'{raiz}{modulo}/estudo/oficina-{codigo}.pdf'
    consulta += f'<a href="{pdf}" download>Ficha para escrever no papel (PDF)</a>'
    materia = dados.get('materia')
    consolidar = referencia = ''
    if materia:
        consolidar = (f'<h5>{texto(materia["conceito"])}</h5><p>{texto(materia["explicacao"])}</p>'
                      f'<p>{texto(materia["contraste"])}</p><p><strong>Experimenta.</strong> {texto(materia["aplicar"])}</p>')
        referencia = f'<p>{texto(materia["paginas"])}</p>'
    figuras = ''.join(imagem(doc, raiz, f'{unidade}-imagem-{i}', codigo) for i, doc in enumerate(dados['imagens'], 1))
    documentos = (f'<details class="oficina-documentos" id="{unidade}-documentos">'
                  f'<summary>Observar {"o documento" if len(dados["imagens"]) == 1 else "os documentos"}</summary>'
                  f'{figuras}</details>') if figuras else ''
    return (
        '<div class="oficina-textual"><div class="oficina-colunas"><div class="oficina-pagina">'
        f'<figure><figcaption><strong>{escape(dados["autor"])}</strong><cite>{escape(dados["obra"])}</cite>'
        f'</figcaption><blockquote class="excerto-{dados["forma"]}">{blocos}</blockquote></figure>'
        f'<details><summary>Nota de leitura</summary><p>{texto(dados["nota"])}</p>{consolidar}</details>'
        f'<details class="oficina-fontes"><summary>Referências de leitura</summary><p>{texto(dados["manual"])}</p>{referencia}'
        f'<a href="{escape(dados["fonte"], quote=True)}">Consultar a referência do texto</a></details></div>'
        '<div class="oficina-trabalho"><h4>Discutir</h4>'
        f'<p>{texto(dados["discussao"])}</p><h4>Escrever</h4><p>{texto(dados["enunciado"])}</p>'
        f'<details><summary>Ver uma pista</summary><p>{texto(dados["pista"])}</p></details>{rascunho}'
        f'<details class="oficina-revisao"><summary>Rever a resposta</summary><ul>{criterios}</ul>'
        f'<details><summary>Comparar com uma resposta possível</summary><p>{texto(dados["modelo"])}</p>'
        '</details></details></div></div>'
        + diagrama(dados['diagrama'], unidade) + documentos +
        f'<nav class="oficina-ligacoes" aria-label="Continuar a oficina">{consulta}</nav></div>')
