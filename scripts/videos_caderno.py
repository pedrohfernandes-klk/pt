"""Fontes audiovisuais e percursos de observação para estudo e projeção."""
import json
from html import escape
from pathlib import Path

VIDEOS = json.loads(Path(__file__).with_name('videos_unidades.json').read_text(encoding='utf-8'))


def recursos_video(prefixo, modulo):
    assets = prefixo + 'assets/'
    scripts = ['pt-lessons/leitura-rtp.js?v=2', 'video-caderno.js']
    if any('youtube' in filme for chave, filmes in VIDEOS.items()
           if chave.startswith(modulo + '-') for filme in filmes):
        scripts.append('pt-lessons/video-youtube.js')
    return (f'<link rel="stylesheet" href="{assets}video-caderno.css">'
            + ''.join(f'<script defer src="{assets}{script}"></script>' for script in scripts))


def ficha(filme, varias, por_autor=False):
    dados = {chave: escape(valor) for chave, valor in filme.items()}
    titulo = dados['titulo']
    if 'youtube' in dados:
        leitor = (f'<div class="yt" data-yt="{dados["youtube"]}" data-titulo="{titulo}">'
                  '<button class="yt-abrir" type="button" data-yt-abrir>Reproduzir vídeo</button></div>')
    elif 'rtp' in dados:
        leitor = (f'<div data-rtp-leitura data-rtp-src="{dados["rtp"]}" data-rtp-title="{titulo}">'
                  '<button type="button" data-rtp-load>Reproduzir vídeo</button></div>')
    else:
        leitor = ''
    nome_fonte = 'Abrir na fonte original' if leitor else 'Abrir a gravação · ' + dados['origem']
    nova_aba = ' target="_blank" rel="noopener noreferrer"'
    fonte = (f'<a href="{dados["pagina"]}"{nova_aba}>{nome_fonte}'
             f'<span class="so-leitor-video"> · {titulo} (novo separador)</span></a>')
    if '/poesia-em-lgp/' in dados['pagina']:
        fonte += f' · <a href="https://www.youtube.com/watch?v={dados["youtube"]}"{nova_aba}>Ver no YouTube<span class="so-leitor-video"> (novo separador)</span></a>'
    h = 'h5' if por_autor else 'h4'
    h_tarefa = 'h6' if por_autor else 'h5'
    cabecalho = f'<{h} class="pergunta-video">{dados["pergunta"]}</{h}>'
    topo = f'<summary>{cabecalho}</summary>' if varias else cabecalho
    tag = 'details' if varias else 'article'
    return (
        f'<{tag} class="ficha-video">{topo}'
        f'<p class="credito-video"><cite>{titulo}</cite> · {dados["credito"]}</p>'
        f'<p><strong>Antes de ver</strong> {dados["antes"]}</p>'
        f'<p><strong>Enquanto vês</strong> {dados["observar"]}</p>{leitor}'
        f'<p class="fonte-video">{fonte}</p>'
        f'<div class="resposta-video"><{h_tarefa}>Volta ao texto</{h_tarefa}><p>{dados["tarefa"]}</p>'
        f'<details><summary>Conferir uma leitura possível</summary><p>{dados["leitura"]}</p></details></div>'
        f'</{tag}>'
    )


def ver_e_ouvir(codigo, projetada=False):
    uid = codigo.split('-')[1]
    filmes = VIDEOS[codigo]
    autores = list(dict.fromkeys(filme['autor'] for filme in filmes if 'autor' in filme))
    if autores:
        fichas = ''.join(
            '<section class="video-autor"><h4>' + escape(autor) + '</h4>' +
            ''.join(ficha(filme, True, por_autor=True) for filme in filmes if filme['autor'] == autor) + '</section>'
            for autor in autores)
    else:
        fichas = ''.join(ficha(filme, len(filmes) > 1) for filme in filmes)
    if projetada:
        return f'<div class="video-caderno">{fichas}</div>'
    return (f'<section class="video-caderno" id="{uid}-videos">'
            f'<header><h3>Ver e ouvir</h3><a href="aula/#{uid}-video">Projetar vídeo</a></header>'
            f'{fichas}</section>')
