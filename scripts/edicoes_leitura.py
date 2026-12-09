"""Gera o leitor de quatro obras a partir de transcrições identificadas nas páginas.
Uso: python scripts/edicoes_leitura.py pasta-com-maias.xml-perdicao.xml-mensagem.xml-lusiadas.txt
"""
from html import escape as h
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'obras' / 'ler'
NS = '{http://www.tei-c.org/ns/1.0}'
CC = '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'
BOOKS = {
 'ines': ('Farsa de Inês Pereira','Gil Vicente','m2','u1','ines','A ação corre sem divisão em atos. As entradas das personagens servem de pontos de acesso à leitura integral.'),
 'sermao': ('Sermão de Santo António aos Peixes','Padre António Vieira','m4','u1','sermao','Os seis capítulos permitem acompanhar a construção do argumento, desde a pergunta sobre o sal até à despedida dos peixes.'),
 'antero': ('Os Sonetos Completos', 'Antero de Quental', 'm6', 'u1', 'antero', 'Os sonetos da edição de 1886 distribuem-se por cinco períodos. Num mesmo soneto, experimenta confrontar a imagem de abertura com a direção que lhe dá o último terceto.'),
 'cesario': ('O Livro de Cesário Verde', 'Cesário Verde', 'm6', 'u2', 'cesario', 'Lê os poemas na sequência da edição póstuma organizada por Silva Pinto. Na segunda parte encontra-se «O Sentimento dum Ocidental», das Ave-Marias às Horas Mortas.'),
 'maias': ('Os Maias', 'Eça de Queirós', 'm5', 'u2', 'maias', 'Os dois volumes da edição conservam a sua numeração de capítulos. No Ramalhete, começa pelas coisas que permaneceram e pelas que alguém tentou mudar.'),
 'perdicao': ('Amor de Perdição', 'Camilo Castelo Branco', 'm5', 'u1', 'amor-perdicao', 'Segue a passagem dos registos de prisão às cartas. Repara em quem tem acesso ao que lê e no que os destinatários só vêm a saber tarde de mais.'),
 'mensagem': ('Mensagem', 'Fernando Pessoa', 'm7', 'u3', 'mensagem', 'As três partes do livro dão posições diferentes ao leitor. Experimenta ler o primeiro e o último poema de cada parte antes de regressar aos que ficam entre eles.'),
 'lusiadas': ('Os Lusíadas', 'Luís de Camões', 'm3', 'u2', 'lusiadas', 'Os dez cantos podem ler-se por ordem ou a partir de uma estância. A numeração recomeça em cada canto. Procura quem toma a palavra quando a ação da viagem se interrompe.')
}

def text(el):
    return ' '.join(''.join(el.itertext()).split())

def tag(el):
    return el.tag.rsplit('}', 1)[-1]

def inline(el):
    result = h(el.text or '')
    for child in el:
        t = tag(child)
        content = inline(child)
        if t == 'hi':
            content = '<i>' + content + '</i>'
        elif t == 'ref':
            target = child.get('target', '')
            if target.startswith('#'):
                content = f'<a href="notas.html{h(target)}">{content or "nota"}</a>'
        result += content + h(child.tail or '')
    return result

def xml_body(file):
    root = ET.parse(file).getroot()
    return root.find(NS+'text')

def novels(key, file):
    work = xml_body(file)
    pages = []
    chapters = work.find(NS+'body').findall(NS+'div')
    volume = 0
    for pos, part in enumerate(chapters):
        head = part.find(NS+'head')
        label = text(head)
        if label == 'I':
            volume += 1
        title = ('Volume ' + ('I' if volume == 1 else 'II') + ' · Capítulo ' + label) if label != 'PREFACIO.' else 'Prefácio'
        if key == 'perdicao' and label != 'PREFACIO.':
            # A edição divide os vinte capítulos em duas séries de dez.
            title = f'Capítulo {pos} · {label} na edição'
        body = ''.join(f'<p id="p{i}">{inline(n)}</p>' for i,n in enumerate(part.findall(NS+'p'),1))
        pages.append((f'cap-{pos+1:02}.html',title,body))
    front = work.find(NS+'front')
    if front is not None:
        prelim = ''.join('<p>'+inline(p)+'</p>' for d in front for p in d.findall(NS+'p'))
        if prelim:
            pages.insert(0,('abertura.html','Abertura da edição',prelim))
    back = work.find(NS+'back')
    if back is not None:
        notes = ''.join(f'<section id="{h(n.get("{http://www.w3.org/XML/1998/namespace}id",""))}">'+''.join('<p>'+inline(p)+'</p>' for p in n.findall(NS+'p'))+'</section>' for n in back.iter(NS+'note'))
        if notes:
            pages.append(('notas.html','Notas da edição',notes))
    if len(chapters) != (18 if key == 'maias' else 21):
        raise ValueError(f'Capítulos incompletos em {key}')
    return pages

def mensagem(file):
    root=ET.parse(file).getroot()
    text_reg=root.find(f'{NS}text[@type="orig"]')
    poems=text_reg.findall('.//'+NS+'div[@type="poem"]')
    if len(poems)!=44: raise ValueError('Esperavam-se os 44 poemas de Mensagem')
    pages=[]
    def render(n):
        k=tag(n)
        if k in ('head','ab'): return '<h3>'+inline(n)+'</h3>'
        if k=='lg': return '<p class="estrofe">'+'<br>'.join(inline(l) for l in n.findall(NS+'l'))+'</p>'
        if k=='l': return '<p>'+inline(n)+'</p>'
        if k=='pb': return ''
        return ''.join(render(c) for c in n)
    for i,part in enumerate(text_reg.find(NS+'body').findall(NS+'div'),1):
        title=' · '.join(text(hd) for hd in part.findall(NS+'head'))
        # Um fragmento identificável para cada poema na sequência do livro.
        for j,poem in enumerate(part.findall('.//'+NS+'div[@type="poem"]'),1):
            poem.set('data-j',str(j))
        def section(n):
            if n.get('type')=='poem': return '<section id="poema-'+n.get('data-j')+'">'+render(n)+'</section>'
            if tag(n)=='div': return ''.join(section(c) for c in n)
            return render(n)
        ix=''.join(f'<li><a href="#poema-{p.get("data-j")}">{h(text(p.findall(NS+"head")[-1]))}</a></li>' for p in part.findall('.//'+NS+'div[@type="poem"]') if p.findall(NS+'head'))
        pages.append((f'parte-{i}.html',title,'<details><summary>Poemas desta parte</summary><ol>'+ix+'</ol></details>'+''.join(section(c) for c in part if tag(c)!='head')))
    return pages

def lusiadas(file):
    pieces = re.split(r'^Canto ([^\n]+)\s*$',file.read_text(encoding='utf-8-sig'),flags=re.M)
    pages=[]
    for i,(name,body) in enumerate(zip(pieces[1::2],pieces[2::2]),1):
        lines=re.split(r'^\s*(\d+)\s*$',body,flags=re.M)
        parts=[]
        for n,linestr in zip(lines[1::2],lines[2::2]):
            verses=[h(x.strip()) for x in linestr.splitlines() if x.strip()]
            headings = {'Informações. A Ilha de Moçambique.', '--Morte de Inês de Castro', 'Fala do Samorim ao Gama'}
            verses = [v for v in verses if v not in headings]
            if i==7 and n=='15' and len(verses)==7:
                verses.insert(6, 'Onde vêm semear de Cristo a lei,')
            if i==3 and len(parts)==20 and n=='22':
                n='21'
            if int(n)!=len(parts)+1 or len(verses)!=8: raise ValueError(f'Canto {i}, estância {n}, {len(verses)} versos')
            parts.append(f'<p class="estrofe" id="e{n}"><a class="numero" href="#e{n}" aria-label="Estância {n}">{n}</a>'+'<br>'.join(verses)+'</p>')
        pages.append((f'canto-{i}.html','Canto '+name.strip(),''.join(parts)))
    if len(pages)!=10 or sum(s.count('class="estrofe"') for _,__,s in pages)!=1102: raise ValueError('Os dez cantos devem reunir 1102 estâncias')
    return pages


def sermao(file):
    full=file.read_text(encoding='utf-8')
    parts=re.split(r'^([IV]+)\s*$',full,flags=re.M)
    if parts[1::2]!=['I','II','III','IV','V','VI']: raise ValueError('Faltam capítulos do sermão')
    pages=[]
    for i,(number,body) in enumerate(zip(parts[1::2],parts[2::2]),1):
        paragraphs=body.strip().splitlines()
        intro='<p class="fonte">'+h(parts[0].strip()).replace('\n','<br>')+'</p>' if i==1 else ''
        content=''.join(f'<p id="p{j}">{h(line)}</p>' for j,line in enumerate((v for v in paragraphs if v.strip()),1))
        pages.append((f'cap-{i}.html','Capítulo '+number,intro+content))
    return pages

def ines(file):
    from oficina_textual import CENAS_FARSA, escrita_da_cena

    full=file.read_text(encoding='utf-8')
    first='FARSA OU AUTO DE INÊS PEREIRA'
    notice, text=full.split(first,1)
    original=first+text
    markers=['Finge-se que Inês Pereira','Vem a Mãe, e não','Chega Pêro Marques aonde elas','Vem o Escudeiro, com seu Moço','Entra o Moço com uma carta','Vem Lionor Vaz com Pêro','Vem um Ermitão a pedir esmola']
    labels=['Inês em casa','Entra a mãe','A chegada de Pêro Marques','O Escudeiro e o Moço','A carta de Arzila','O regresso de Pêro Marques','O Ermitão']
    positions={v:i+1 for i,v in enumerate(markers)}
    ix='<details><summary>Ir para uma entrada em cena</summary><ol>'+''.join(f'<li><a href="#entrada-{i}">{h(l)}</a></li>' for i,l in enumerate(labels,1))+'</ol></details>'
    blocks=[]
    for line in original.splitlines(keepends=True):
        markup=h(line)
        for marker,i in positions.items():
            if line.startswith(marker): markup=f'<span id="entrada-{i}">'+markup+'</span>'
        blocks.append(markup)
        for codigo, ultima_fala in CENAS_FARSA.items():
            if line.strip().endswith(ultima_fala):
                blocks.append(escrita_da_cena(codigo))
    if sum(f'id="entrada-{i}"' in ''.join(blocks) for i in positions.values())!=7: raise ValueError('Entradas da farsa em falta')
    return [('peca.html','Texto da peça',ix+'<div style="white-space:pre-wrap">'+''.join(blocks)+'</div><details><summary>Ficha da transcrição original</summary><div style="white-space:pre-wrap">'+h(notice)+'</div></details>')]

def colecao(key, file):
    source = file.read_text(encoding='utf-8-sig')
    ending = 'INDICE' if key == 'antero' else 'NOTAS'
    source = source.split('\n' + ending + '\n', 1)[0]
    pattern = r'^\*?(18\d\d--18\d\d)\*?\s*$' if key == 'antero' else r'^(CRISE ROMANESCA|NATURAES)\s*$'
    groups = list(re.finditer(pattern, source, re.M))
    if len(groups) != (5 if key == 'antero' else 2):
        raise ValueError(f'Divisões inesperadas em {key}')
    pages = []
    for i, group in enumerate(groups, 1):
        segment = source[group.end():groups[i].start() if i<len(groups) else len(source)].strip()
        if key == 'cesario' and i == 1:
            segment = re.sub(r'\n\s*II\s*$','',segment)
        rendered, titles = [], []
        for paragraph in re.split(r'\n\s*\n', segment):
            verses = paragraph.strip().splitlines()
            title = verses[0] if len(verses) == 1 else ''
            if title and len(title)<65 and not title.endswith((',', '.', ':', '!', '?', ';')) and (title.isupper() or key=='antero'):
                anchor = f't{len(titles)+1}'
                titles.append((anchor,title))
                rendered.append(f'<h3 id="{anchor}">{h(title)}</h3>')
            else:
                rendered.append('<p class="estrofe">'+'<br>'.join(h(v).replace('_','') for v in verses)+'</p>')
        label = group.group(1).replace('--','–')
        ix = '<details><summary>Procurar nesta parte</summary><ul>'+''.join(f'<li><a href="#{ref}">{h(t)}</a></li>' for ref,t in titles)+'</ul></details>'
        pages.append((f'parte-{i}.html',label,ix+''.join(rendered)))
    return pages

def credit(key):
    if key=='ines':
        return 'Transcrição do Projecto Vercial, distribuída pela Biblioteca Virtual do Estudante Brasileiro da Universidade de São Paulo para fins educacionais. Mantêm-se o texto e a ficha da transcrição. <a href="https://github.com/marianaossilva/gender_pipeline/blob/d88e0e0913412d70b4e5f28e2da3dfe32164bfdd/data/corpora/17th/1819.txt">Consultar o ficheiro de origem</a>. <a href="https://gilvicente.eu/autos/textos/Auto_de_Ines_Pereira.html">Confrontar outra edição da peça</a>.'
    if key=='sermao':
        return 'Texto de Vieira em seis capítulos, conforme a <a href="https://github.com/hpacheco/progii/blob/9636167e010c4d13ab29a150d0db426011da11c0/2022/scripts/projeto1/dados/sermao.txt">transcrição usada no projeto de Programação II</a>. <a href="https://pt.wikisource.org/wiki/Serm%C3%A3o_de_Santo_Ant%C3%B3nio_(1654)">Consultar a edição na Wikisource</a>.'
    if key in ("antero","cesario"):
        id_ = "20142" if key=="antero" else "8698"
        return f'Texto poético da edição histórica transcrita para o <a href="https://www.gutenberg.org/ebooks/{id_}">Project Gutenberg, n.º {id_}</a>, a partir de exemplares da Biblioteca Nacional de Portugal. Conservam-se a grafia, os versos e a ordem da edição. A apresentação em HTML reúne a poesia e remete o prefácio, o índice editorial e as notas para a edição de origem.'
    if key in ('maias','perdicao'):
        book='POR0005_EcaQue_Maias' if key=='maias' else 'POR0010_CamCB_Perdicao'
        return f'<a href="https://github.com/COST-ELTeC/ELTeC-por/blob/master/level1/{book}.xml">Edição ELTeC-por</a>. Codificação de Diana Santos, a partir da transcrição do Project Gutenberg. {CC}. Conversão do TEI para HTML e divisão em páginas. Conserva-se a grafia da edição.'
    if key=='mensagem':
        return f'<a href="https://www.pessoadigital.pt/">Edição Digital de Fernando Pessoa</a> (IELT e CCeH). Transcrição e codificação de Jorge Uribe e Maria José Galeano. Texto na grafia original da edição, convertido de TEI para HTML. {CC}. <a href="https://github.com/cceh/pessoa-corpus/blob/main/app/data/pub/Pessoa_Mensagem.xml">Consultar a transcrição e os créditos completos</a>.'
    return '<a href="https://github.com/Insper/CD20-1/blob/master/aula07/textos/lusiadas_texto.txt">Transcrição de Os Lusíadas no repositório de ensino do Insper</a>. Texto reorganizado por canto e estância. Três intertítulos foram separados dos versos e corrigiu-se a duplicação do número 22 no canto III. O verso 7 da estância VII, 15, omisso na transcrição, foi restituído em grafia atual pelo <a href="https://darwin-online.org.uk/converted/pdf/1878_Aubertin_Lusiads_Camoens_A7075.pdf#page=408">texto português da edição de J. J. Aubertin (1878)</a>. <a href="https://www.gutenberg.org/ebooks/3333">Consultar outra edição no Project Gutenberg</a>.'

def generate(key,pages):
    title,author,module,unit,guide,intro=BOOKS[key]
    folder=OUT/key
    folder.mkdir(parents=True,exist_ok=True)
    links='<ol class="lista-obras">'+''.join(f'<li><a href="{p}">{h(t)}</a></li>' for p,t,_ in pages)+'</ol>'
    all_pages=[('index.html',title,'<p>'+h(intro)+'</p>'+links)]+pages
    for i,(filename,section,content) in enumerate(all_pages):
        choices=[]
        if i>1: choices.append(f'<a rel="prev" href="{all_pages[i-1][0]}">Anterior</a>')
        if i: choices.append('<a href="./">Índice da obra</a>')
        if i+1<len(all_pages): choices.append(f'<a rel="next" href="{all_pages[i+1][0]}">'+('Começar a ler' if not i else 'Seguinte')+'</a>')
        nav='<nav class="navega-livro" aria-label="Navegar na obra">'+''.join(choices)+'</nav>'
        lead=author if not i else author+' · '+title
        html=f'''<!doctype html><html lang="pt-PT" data-appearance-site="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{h(section)} · {h(title)} · Português</title><link rel="stylesheet" href="../../../assets/appearance.css"><link rel="stylesheet" href="../../../assets/sala-leitura.css?v=1"><script defer src="../../../assets/appearance.js"></script></head><body class="sala"><a class="salto" href="#texto">Ir para o texto</a><header class="barra"><a class="marca" href="../../../">PT</a><a href="../">Ler as obras</a><a href="../../../{module}/estudo/#{unit}">Caderno da unidade</a><span data-appearance-control></span></header><main><article class="pagina-livro"><p class="rubrica">{h(lead)}</p><h1>{h(section)}</h1>{nav}<div id="texto" class="texto-obra">{content}</div>{nav}<details><summary>Sobre esta edição</summary><p>{credit(key)}</p></details><p><a href="../../{guide}/">Estudar a obra</a></p></article></main></body></html>'''
        (folder/filename).write_text(html,encoding='utf-8')

if __name__=='__main__':
    source=Path(sys.argv[1])
    for key in BOOKS:
        if key=='ines': pages=ines(source/'ines.txt')
        elif key=='sermao': pages=sermao(source/'sermao.txt')
        elif key in ('cesario','antero'): pages=colecao(key,source/(key+'.txt'))
        elif key=='mensagem': pages=mensagem(source/'mensagem.xml')
        elif key=='lusiadas': pages=lusiadas(source/'lusiadas.txt')
        else: pages=novels(key,source/(key+'.xml'))
        generate(key,pages)
        print(key,len(pages))
