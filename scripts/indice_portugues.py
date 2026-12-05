"""Reconstrói o índice de pesquisa do PT a partir dos percursos e das obras publicados."""
import json
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import re

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://pedrohfernandes-klk.github.io/pt/'


AUTORES = {
    'm1-u1':'Airas Nunes Martim Codax Mendinho D. Dinis cantigas trovadorescas', 'm1-u2':'Fernão Lopes Crónica de D. João I',
    'm2-u1':'Gil Vicente Farsa de Inês Pereira', 'm2-u2':'Gil Vicente Farsa de Inês Pereira',
    'm3-u1':'Luís de Camões Rimas lírica', 'm3-u2':'Luís de Camões Os Lusíadas',
    'm4-u1':'Padre António Vieira Sermão de Santo António aos Peixes', 'm4-u2':'Almeida Garrett Frei Luís de Sousa',
    'm5-u1':'Camilo Castelo Branco Amor de Perdição', 'm5-u2':'Eça de Queirós Os Maias',
    'm6-u1':'Antero de Quental sonetos', 'm6-u2':'Cesário Verde poesia',
    'm7-u1':'Fernando Pessoa ortónimo', 'm7-u2':'Fernando Pessoa Alberto Caeiro Ricardo Reis Álvaro de Campos',
    'm7-u3':'Fernando Pessoa Mensagem', 'm8-u1':'Jorge de Sena Eugénio de Andrade Ana Luísa Amaral',
    'm8-u2':'Maria Judite de Carvalho George', 'm9-u1':'José Saramago Memorial do Convento',
    'm9-u2':'José Saramago Memorial do Convento'
}


def pagina(path):
    from bs4 import BeautifulSoup
    return BeautifulSoup((ROOT / path).read_bytes(), 'html.parser', from_encoding='utf-8')


def texto(node):
    return ' '.join(node.stripped_strings) if node else ''


def completar_licoes(fichas, inicio):
    """Inclui as lições do índice do curso que ainda não constem das capas de módulo."""
    for bloco in inicio.select('.ano-c[data-ano] li[data-m]'):
        ano = bloco.find_parent(attrs={'data-ano': True})['data-ano']
        modulo = bloco['data-m']
        for lista in bloco.select('.licoes-modulo ol'):
            unidade = texto(lista.find_previous_sibling('p'))
            numero = re.match(r'Unidade\s+(\d+)\b', unidade)
            if not numero:
                continue
            grupo = f'{ano}.º ano · {modulo} · U{numero[1]}'
            for a in lista.select('a[href]'):
                caminho = a['href']
                codigo = re.fullmatch(r'm[1-9]/licao-(m[1-9]-f\d+)/', caminho)
                if caminho in fichas or not codigo:
                    continue
                for nota in a.select('small'):
                    nota.decompose()
                fichas[caminho] = [texto(a), caminho, grupo, f'{codigo[1].upper()} {unidade}']


def mapa_anterior(text):
    """Recupera o mapa anterior ao índice para conferir as edições de novembro."""
    if '<!-- indice-unidades -->' not in text:
        return text
    text = re.sub(r'<!-- indice-unidades -->.*?<!-- /indice-unidades -->', '', text, flags=re.S)
    text = text.replace('<section data-pesquisa-indice aria-label="Pesquisar no PT"></section>', '')
    text = text.replace('Abre o teu ano e escolhe a unidade para chegar à matéria, às lições e às tarefas.',
                        'Escolhe uma área e abre os seus conjuntos. Cada ligação leva a um percurso ou recurso.')
    for ano in range(10, 13):
        text = text.replace(f'>{ano}.º\xa0ano</a>', f'>{ano-9}.º\xa0ano</a>')
    contagens = [12,10,12,16,11,11,17,10,10]
    return re.sub(r'(M([1-9]):[^<]+<small class="map-count">)\d+ lições',
                  lambda m: f'{m[1]}{contagens[int(m[2])-1]} lições', text)


def construir():
    fichas = {}
    def entrada(titulo, url, grupo, termos=''):
        url = url.removeprefix(BASE)
        if urlsplit(url).netloc or url.startswith('/'):
            return
        if url not in fichas:
            fichas[url] = [titulo, url, grupo, termos]
        elif termos and termos not in fichas[url][3]:
            fichas[url][3] += ' ' + termos

    for titulo, url, termos in [
        ('Preparação de exame', 'exame/', 'exame nacional português diagnóstico'),
        ('Provas e critérios de classificação', 'exame/provas/', 'IAVE exames nacionais correção'),
        ('Treinos de exame', 'exame/treinos/', 'escrita gramática leitura'),
        ('Laboratório de respostas', 'exame/laboratorio/', 'resposta restrita'),
        ('Apagão', 'apoios/apagao/', 'jogo lacunas conceitos'),
        ('Cinco letras', 'apoios/cinco-letras/', 'jogo palavra wordle'),
        ('Forca literária', 'apoios/forca/', 'jogo palavras'),
        ('Sala de Corte', 'apoios/sala-de-corte/', 'oficina escrita'),
        ('Ler as obras', 'obras/ler/', 'biblioteca textos integrais autores'),
        ('Esquemas e documentos', 'obras/percursos/', 'imagens manuscritos diagramas oficinas de escrita'),
        ('Verbos de comando', 'exame/verbos-de-comando/', 'exame enunciado explicar justificar comparar'),
        ('Guias das obras', 'obras/', 'literatura interpretação'),
        ('Aulas de Português', 'aula/', 'projetar'),
        ('Aulas de exame', 'exame/aula/', 'projetar exame')]:
        entrada(titulo, url, 'Português', termos)

    for numero in range(1, 10):
        mod = f'm{numero}'
        ano = f'{10+(numero-1)//3}.º ano'
        doc = pagina(f'{mod}/index.html')
        nome = texto(doc.h1)
        entrada(nome, f'{mod}/', f'{ano} · M{numero}', 'módulo aulas tarefas')
        entrada('Caderno de estudo · ' + nome, f'{mod}/estudo/', f'{ano} · M{numero}', 'estudar matéria')
        for unidade in doc.select('[data-cz-unit]'):
            uid = unidade['data-cz-unit']
            rotulo = f'{ano} · M{numero} · U{uid}'
            tema = texto(unidade.select_one('summary h2'))
            entrada(tema, f'{mod}/estudo/#u{uid}-ler', rotulo, 'estudar '+nome+' '+AUTORES.get(f'{mod}-u{uid}', ''))
            for a in unidade.select('a.cz-row, .oficinas-unidade a[data-tipo]'):
                titulo = texto(a.select_one('.t')) or texto(a)
                url = urljoin(BASE + mod + '/', a['href'])
                codigo = a.parent.get('data-passo', '').upper()
                entrada(titulo, url, rotulo, ' '.join([codigo, tema, texto(a.select_one('.f'))]))

    oficinas = json.loads((ROOT/'scripts/oficinas_textuais.json').read_text(encoding='utf-8'))
    for codigo, d in oficinas.items():
        mod, uid = codigo.split('-')
        destino = f'{mod}/estudo/#{uid}'
        grupo = 'Oficina · ' + codigo.upper().replace('-', ' · ')
        entrada(d['titulo'], destino+'-oficina-de-leitura', grupo, d['autor']+' '+d['obra']+' escrita')
        entrada(d['diagrama']['titulo'], destino+'-diagrama', grupo, d['autor']+' esquema diagrama')
        for i, imagem in enumerate(d['imagens'], 1):
            entrada(imagem['legenda'], destino+f'-imagem-{i}', grupo, imagem['credito']+' imagem documento')

    for u in pagina('obras/ler/index.html').select('.colecao section[id]'):
        for a in u.select('.links-obra a[href]'):
            entrada(texto(a), urljoin(BASE+'obras/ler/', a['href']),
                    'Obras · ' + u['id'].upper().replace('-', ' · '), texto(u.h3))

    sessoes = json.loads((ROOT/'assets/exame/sessoes.json').read_text(encoding='utf-8'))
    for s in sessoes['sessions']:
        entrada(s['title'], 'exame/#'+s['id']+'/aquecer', 'Exame · '+s['module'],
                ' '.join([s['id'], s['focus'], s['source'].get('author',''), *s['tags']]))
    completar_licoes(fichas, pagina('index.html'))
    return list(fichas.values())


if __name__ == '__main__':
    (ROOT/'assets/indice-pt.json').write_text(
        json.dumps(construir(), ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
