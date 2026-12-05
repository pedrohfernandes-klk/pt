"""Índice ilustrado das oficinas e dos documentos das três séries."""
from html import escape
from pathlib import Path

from oficina_textual import OFICINAS

RAIZ = Path(__file__).resolve().parents[1]


def construir():
    anos = []
    for ano in (10, 11, 12):
        linhas = []
        fotos = []
        for codigo, d in OFICINAS.items():
            mod, uid = codigo.split('-')
            numero = int(mod[1:])
            if 10 + (numero - 1) // 3 != ano:
                continue
            caderno = f'../../{mod}/estudo/#{uid}'
            documentos = (f'<a href="{caderno}-documentos">Ver documentos</a>'
                          if d['imagens'] else '')
            linhas.append(f'<li><div><span class="codigo-oficina">{codigo.upper().replace("-", " · ")}</span>'
                          f'<a class="titulo-oficina" href="{caderno}-oficina-de-leitura">{escape(d["titulo"])}</a>'
                          f'<span>{escape(d["autor"])}</span></div><div class="rotas-oficina">'
                          f'<a href="{caderno}-diagrama">Ler esquema</a>{documentos}</div></li>')
            fotos.extend(d['imagens'])
        figura = ''
        if fotos:
            doc = fotos[0]
            src = '../../' + escape(doc.get('miniatura', doc['imagem']), quote=True)
            grande = '../../' + escape(doc.get('ampliada', doc['imagem']), quote=True)
            figura = (f'<figure><a href="{grande}" data-ampliar-leitura aria-label="Ampliar documento">'
                      f'<img src="{src}" alt="{escape(doc["alt"], quote=True)}" loading="lazy"></a>'
                      f'<figcaption>{escape(doc["legenda"])} '
                      f'<a href="{escape(doc["fonte"], quote=True)}">{escape(doc["credito"])}</a> '
                      f'· {escape(doc["licenca"])}.</figcaption></figure>')
        anos.append(f'<section class="colecao-visual" id="ano-{ano}"><header><h2>{ano}.º ano</h2>{figura}</header>'
                    f'<ul>{"".join(linhas)}</ul></section>')
    return '''<!doctype html>
<html lang="pt-PT" data-appearance-site="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Esquemas e documentos · Português</title>
<link rel="stylesheet" href="../../assets/appearance.css"><link rel="stylesheet" href="../../assets/sala-leitura.css?v=1">
<link rel="stylesheet" href="indice.css"><script defer src="../../assets/appearance.js"></script></head>
<body class="sala"><a class="salto" href="#texto">Ir para os esquemas e documentos</a>
<header class="barra"><a class="marca" href="../../" aria-label="Português · Página inicial">PT</a>
<a href="../ler/">Ler as obras</a><a href="../../exame/">Preparar o exame</a><span data-appearance-control></span></header>
<main id="texto" class="arquivo-visual"><header class="cabeca-visual"><p class="rubrica">Oficinas de Português</p>
<h1>Esquemas e documentos</h1><p>Escolhe uma passagem para discutir, abre o esquema de leitura ou amplia um documento para o observar.</p>
<nav aria-label="Escolher ano"><a href="#ano-10">10.º ano</a><a href="#ano-11">11.º ano</a><a href="#ano-12">12.º ano</a></nav></header>''' + ''.join(anos) + '</main></body></html>\n'


if __name__ == '__main__':
    (RAIZ / 'obras/percursos/index.html').write_bytes(construir().encode())
