"""Gera o índice de menções e a página de consulta a partir das seis famílias."""
import json
import re
import unicodedata
from html import escape
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
FAMILIAS = ('Géneros, formas e movimentos','Poesia e versificação','Narrativa, epopeia e teatro',
            'Linguagem figurada e estratégias de argumentação','Gramática da frase e da palavra',
            'Coesão, enunciação e usos do discurso')
DT = ('Dicionário Terminológico · Direção-Geral da Educação','https://dt.dge.mec.pt/')
EDTL = ('E-Dicionário de Termos Literários · Universidade NOVA de Lisboa','https://edtl.fcsh.unl.pt/')
CODAX = ('Ler as cantigas de Martim Codax · NOVA FCSH','https://cantigas.fcsh.unl.pt/cantigasautor.asp?cdaut=92')
CANTIGAS = ('Guia das cantigas medievais · NOVA FCSH','https://cantigas.fcsh.unl.pt/sobreascantigas.asp')

FORMAS = {
    'cantiga de amigo':'cantigas de amigo', 'cantiga de amor':'cantigas de amor',
    'romance histórico':'romances históricos', 'sermão':'sermões', 'arte poética':'artes poéticas',
    'cantiga de mestria':'cantigas de mestria', 'fingimento poético':'fingimentos poéticos',
    'heterónimo':'heterónimos|heterónima|heterónimas', 'ortónimo':'ortónimos|ortónima|ortónimas',
    'leixa-pren':'leixa-pren|leixa pren', 'redondilha maior':'redondilhas maiores',
    'redondilha menor':'redondilhas menores', 'refrão':'refrões|refrães',
    'sujeito poético':'sujeitos poéticos|sujeito lírico|sujeitos líricos|eu lírico',
    'caracterização direta':'caracterizações diretas', 'caracterização indireta':'caracterizações indiretas',
    'descrição':'descrições', 'espaço social':'espaços sociais', 'in medias res':'in medias res',
    'invocação':'invocações','ironia dramática':'ironias dramáticas','narração':'narrações',
    'narrador':'narradores|narradora|narradoras', 'personagem coletiva':'personagens coletivas',
    'personagem principal':'personagens principais','plano mitológico':'planos mitológicos',
    'proposição':'proposições', 'reconhecimento':'reconhecimentos|anagnórise|anagnórises',
    'ritmo narrativo':'ritmos narrativos','tempo da história':'tempos da história',
    'alusão':'alusões','anáfora retórica':'anáforas retóricas', 'comparação':'comparações',
    'conceito predicável':'conceitos predicáveis','enumeração':'enumerações','gradação':'gradações',
    'interrogação retórica':'interrogações retóricas|pergunta retórica|perguntas retóricas',
    'objeção':'objeções','peroração':'perorações','personificação':'personificações','refutação':'refutações',
    'campo lexical':'campos lexicais','complemento agente da passiva':'complementos agentes da passiva',
    'complemento direto':'complementos diretos','complemento indireto':'complementos indiretos',
    'complemento oblíquo':'complementos oblíquos','composição':'composições','conjunção':'conjunções',
    'modificador do grupo verbal':'modificadores do grupo verbal', 'modificador do nome':'modificadores do nome',
    'oração completiva':'orações completivas|oração subordinada substantiva completiva|orações subordinadas substantivas completivas',
    'oração coordenada':'orações coordenadas','oração relativa':'orações relativas',
    'oração subordinada':'orações subordinadas','predicativo do sujeito':'predicativos do sujeito',
    'prefixação':'prefixações','pretérito imperfeito':'pretéritos imperfeitos','pretérito perfeito':'pretéritos perfeitos',
    'pronome relativo':'pronomes relativos','sufixação':'sufixações',
    'anáfora gramatical':'anáforas gramaticais','apreciação crítica':'apreciações críticas',
    'ato de fala':'atos de fala|acto de fala|actos de fala','coesão textual':'coesão textual',
    'conector':'conectores|conector discursivo|conectores discursivos','deixis':'deixis|dêixis',
    'discurso direto':'discursos diretos','discurso indireto':'discursos indiretos',
    'discurso indireto livre':'discursos indiretos livres','exposição':'exposições',
    'modalidade apreciativa':'modalidades apreciativas','modalidade deôntica':'modalidades deônticas',
    'modalidade epistémica':'modalidades epistémicas','texto de opinião':'textos de opinião',
    'valor aspetual':'valores aspetuais'
}


def identificador(nome):
    s = unicodedata.normalize('NFKD',nome.casefold()).encode('ascii','ignore').decode()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')


def formas(nome):
    valores = FORMAS.get(nome,nome+'s').split('|')
    return [v for v in dict.fromkeys(valores) if v != nome]


def fontes(i, nome):
    if nome in ('cantiga de amigo','refrão','paralelismo','leixa-pren'): return (CODAX,CANTIGAS)
    if nome in ('cantiga de amor','cantiga de mestria'): return (CANTIGAS,EDTL)
    return (DT,) if i >= 4 else (EDTL,)


def limpar(texto):
    return escape(texto,quote=True)


def gerar():
    familias = [json.loads((SITE/f'assets/definicoes/{i}.json').read_text(encoding='utf-8-sig')) for i in range(len(FAMILIAS))]
    nomes = {x['termo'] for familia in familias for x in familia}
    indice = []
    listas,capitulos = [],[]
    for i,(nome_familia,familia) in enumerate(zip(FAMILIAS,familias)):
        termos,artigos = [],[]
        for item in familia:
            nome = item['termo']
            ident = identificador(nome)
            apelidos = formas(nome)
            indice.append(dict(id=ident,nome=nome,aliases=apelidos))
            termos.append(f'<li><a href="#{ident}" data-ali="{limpar(" ".join(apelidos))}">{limpar(nome)}</a></li>')
            passos = ''.join(f'<li>{limpar(t)}</li>' for t in item['esquema'])
            if len(item['esquema'])!=3 or not all(t in nomes for t in item['ver']):
                raise ValueError(f'Esquema ou remissão inválida em {nome}: {item["ver"]}')
            ver=''.join(f'<li><a href="#{identificador(t)}">{limpar(t)}</a></li>' for t in item['ver'])
            consulta=''.join(f'<li><a href="{limpar(end)}">{limpar(titulo)}</a></li>' for titulo,end in fontes(i,nome))
            artigos.append(f'<article class="pt-verbete" id="{ident}" data-familia="{limpar(nome_familia)}">'
                    f'<h2 tabindex="-1">{limpar(nome)}</h2><p class="pt-verbete-definicao">{limpar(item["definicao"])}</p>'
                    f'<h3>Exemplo</h3><p class="pt-verbete-exemplo">{limpar(item["exemplo"])}</p>'
                    f'<h3>Como se relacionam as ideias</h3><ol class="pt-verbete-esquema">{passos}</ol>'
                    f'<h3>Ver também</h3><ul class="pt-verbete-ver">{ver}</ul>'
                    f'<h3>Consulta complementar</h3><ul class="pt-verbete-fontes">{consulta}</ul></article>')
        listas.append(f'<details class="gl-grupo"><summary>{limpar(nome_familia)}</summary><ul>{"".join(termos)}</ul></details>')
        capitulos.append(f'<section class="gl-familia" aria-label="{limpar(nome_familia)}">{"".join(artigos)}</section>')
    variantes={}
    for entrada in indice:
        for termo in [entrada['nome'],*entrada['aliases']]:
            key=identificador(termo)
            if key in variantes and variantes[key]!=entrada['id']: raise ValueError('Variante ambígua: '+termo)
            variantes[key]=entrada['id']
    if len(nomes)!=140 or len({e['id'] for e in indice})!=140: raise ValueError('Inventário de 140 conceitos incompleto.')
    pagina='''<!doctype html><html lang="pt-PT" data-appearance-site="pt"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Glossário de Português · Literatura e língua</title><link rel="stylesheet" href="../assets/appearance.css">
<link rel="stylesheet" href="../assets/consulta-contexto.css"><link rel="stylesheet" href="../assets/glossario.css">
<script defer src="../assets/appearance.js"></script><script defer src="../assets/glossario.js"></script></head><body class="gl-pagina">
<a href="#gl-indice" class="gl-salto">Ir para o índice de conceitos</a>
<header class="gl-barra"><a class="gl-marca" href="../" aria-label="Português · Página inicial">PT</a>
<nav aria-label="Português"><a href="../obras/ler/">Obras</a><a href="../exame/">Exame</a><a href="../atlas/">Atlas</a><span data-appearance-control></span></nav></header>
<main><header class="gl-capa"><h1>Glossário de Português</h1><p>Literatura, gramática e discurso. Escolhe um conceito para ler a explicação, seguir um exemplo e descobrir termos relacionados.</p></header>
<div class="gl-grelha"><aside id="gl-indice"><h2>Índice de conceitos</h2><div class="gl-pesquisa" hidden>
<label for="gl-filtro">Procurar um conceito</label><input id="gl-filtro" type="search" autocomplete="off" placeholder="Por exemplo, refrão"><p id="gl-estado" role="status"></p></div>
<nav aria-label="Conceitos por família">'''+''.join(listas)+'''</nav></aside><div id="gl-leitura">'''+''.join(capitulos)+'''</div></div></main></body></html>
'''
    pasta=SITE/'glossario';pasta.mkdir(exist_ok=True)
    (pasta/'index.html').write_bytes(pagina.encode())
    (SITE/'assets/glossario-indice.json').write_bytes((json.dumps(indice,ensure_ascii=False,indent=2)+'\n').encode())


if __name__=='__main__':
    gerar()
