"""Monta os textos de entrada nos índices e cadernos. Mantém o HTML legível sem JS."""
import argparse
import json
import re
import unicodedata
from html import escape
from pathlib import Path
import mapas_leitura
import estudo_breve
import lentes_leitura
import situacao_leitura
import leitura_voz
import romeiro_cena
import retomar_estudo
import desafios_competencia
import exemplo_transferencia
import leituras_complementares
import pergunta_exame_unidade
import bairro_leitura

SITE = Path(__file__).resolve().parents[1]
FONTES = SITE / "scripts" / "introducoes"
RELACOES = json.loads((FONTES / "relacoes.json").read_text(encoding="utf-8"))
LEITURAS = json.loads((FONTES / "leituras.json").read_text(encoding="utf-8"))
GUIA_PDF = {1:18, 2:17, 3:17, 4:25, 5:17, 6:17, 7:25, 8:16, 9:17}
MARCA = re.compile(r"<!-- inicio-introducao:[\w-]+ -->.*?<!-- fim-introducao -->", re.S)


def bloco(nome, html):
    return f"<!-- inicio-introducao:{nome} -->{html}<!-- fim-introducao -->"


def texto(frase):
    seguro = escape(frase.strip(), quote=False)
    return re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", seguro)


def paragrafo(frase):
    return "<p>" + texto(frase) + "</p>"


def fonte(dados):
    valor = dados.get("paginas", "")
    if isinstance(valor, list):
        valor = ", ".join(str(item) for item in valor)
    return '<p class="pt-intro-fonte">' + texto(valor) + "</p>" if valor else ""


def leitura(dados, chave=None):
    passagem = lentes_leitura.excerto(chave, dados)
    if chave:
        # Os endereços de «situar a passagem» começam nos versos usados nas perguntas.
        situar = situacao_leitura.render(chave).replace(f' id="{chave}-situacao"', "", 1)
        passagem = f'<div class="pt-leitura-situada" id="{chave}-situacao">{passagem}{situar}</div>'
    continuar = ""
    if chave:
        tema = ("Comparar a voz de Codax com a de Airas Nunes" if chave == "m1-u1" else
                "Trabalhar o exemplo «" + exemplo_transferencia.EXEMPLOS[chave]["titulo"] + "»")
        destino = chave + ("-segundo-excerto" if chave == "m1-u1" else "-transferencia")
        continuar = f'<a class="pt-passo-seguinte" href="#{destino}"><span>Passo seguinte</span> {texto(tema)}</a>'
    notas = "".join(paragrafo(x) for x in dados.get("aprofundar", []) if isinstance(x,str))
    return (passagem + paragrafo(dados["observacao"]) + notas +
            '<div class="pt-intro-questao"><h4>Experimenta responder</h4>' + paragrafo(dados["pergunta"]) +
            '<details><summary>Conferir uma resposta possível</summary>' + paragrafo(dados["resposta"]) +
            continuar + "</details></div>" + fonte(dados))


def abertura(dados):
    return ('<section class="pt-intro pt-intro-modulo" aria-labelledby="por-onde-comecar"><h2 id="por-onde-comecar">' +
            texto(dados["titulo"]) + "</h2>" + paragrafo(dados["paragrafos"][0]) +
            '<details><summary>Ler a introdução ao módulo</summary><div class="pt-intro-detalhe">' +
            "".join(paragrafo(p) for p in dados["paragrafos"][1:]) + leitura(dados) + "</div></details></section>")


def oficina(unidade_id, estudos):
    if not estudos:
        return ""
    html = '<div class="pt-intro-oficina"><h4>Estudar com exemplos</h4>'
    for estudo in estudos:
        titulo = estudo["titulo"]
        simples = unicodedata.normalize("NFKD", titulo).encode("ascii", "ignore").decode()
        fragmento = unidade_id + "-" + re.sub(r"[^a-z0-9]+", "-", simples.lower()).strip("-")
        obra = estudo.get("obra")
        ligacao = ""
        if obra:
            ligacao = ('<a data-bifurcar-leitura href="../../obras/ler/' + escape(obra["url"], quote=True) +
                       '">' + texto(obra["rotulo"]) + '</a>')
        paginas = str(estudo["paginas"])
        if re.fullmatch(r"\d+(?:\s*[-–—,e]\s*\d+)*", paginas):
            paginas = "Livro de apoio ao exame, " + ("p. " if paginas.isdigit() else "pp. ") + paginas + "."
        html += (f'<details class="pt-estudo-texto" id="{fragmento}"><summary>' + texto(titulo) + "</summary>" +
                 "".join(paragrafo(p) for p in estudo["paragrafos"]) +
                 "<h5>Aplica ao texto</h5>" + paragrafo(estudo["tarefa"]) +
                 "<details><summary>Comparar o raciocínio</summary>" + paragrafo(estudo["resposta"]) +
                 exemplo_transferencia.proxima_pratica(unidade_id) + "</details>" + fonte({"paginas": paginas}) + '<div class="pt-estudo-fontes">' + ligacao +
                 f'<a class="pt-estudo-endereco" href="#{fragmento}">Ligação a este estudo</a></div></details>')
    return html + "</div>"


def dialogo(item, entradas):
    ligacao = next(r for r in RELACOES if item in r["unidades"])
    outra = next(k for k in ligacao["unidades"] if k != item)
    m, u = outra.split("-")
    colunas = ""
    for k, observacao in zip(ligacao["unidades"], ligacao["observacoes"]):
        trecho = entradas[k]
        colunas += ('<div><blockquote>' + "<br>".join(texto(x) for x in trecho["texto"].splitlines()) +
                    '</blockquote><p class="pt-intro-fonte">' + texto(trecho["autor"]) + "</p>" +
                    paragrafo(observacao) + "</div>")
    return ('<details class="pt-intro-dialogo" id="' + item.split("-")[1] +
            '-dialogo"><summary><span>Comparar duas leituras</span> ' + texto(ligacao["titulo"]) +
            '</summary><div class="pt-intro-par">' + colunas + '</div>' + paragrafo(ligacao["pergunta"]) +
            '<details><summary>Conferir a comparação</summary>' + paragrafo(ligacao["resposta"]) +
            f'</details><a class="pt-intro-outra" href="../../{m}/estudo/#{u}-introducao">' +
            f'Explorar a outra passagem · Módulo {m[1:]}, unidade {u[1:]}</a> ' +
            '<a class="pt-intro-outra" href="../../obras/percursos/#em-dialogo">Ver as outras comparações</a></details>')


def unidade(modulo, numero, entradas, estudos):
    chave = f"u{numero}"
    item = f"m{modulo}-{chave}"
    dados = entradas[item]
    endereco, rotulo = LEITURAS[item]
    return (f'<section class="pt-intro pt-intro-unidade" id="{chave}-introducao" aria-labelledby="{chave}-titulo-intro">' +
            f'<h3 id="{chave}-titulo-intro">' + texto(dados["titulo"]) + "</h3>" + retomar_estudo.unidade(item) +
            '<nav class="pt-intro-atalhos" aria-label="Explorar a passagem">' +
            f'<a href="#{chave}-excerto">Excerto</a><a href="#{item}-situacao">Situar a voz</a><a href="#{chave}-mapa">Esquema</a>' +
            ('<a href="#romeiro-cena-estudo">Seguir a cena do Romeiro</a>' if item == 'm4-u2' else '') +
            f'<a href="#{chave}-dialogo">Comparação</a><a href="#{item}-estudo-breve">Prática breve</a></nav>' +
            '<div class="pt-intro-colunas"><div class="pt-intro-corpo">' +
            "".join(paragrafo(p) for p in dados["paragrafos"]) +
            f'</div><div class="pt-intro-leitura" id="{chave}-excerto">' + leitura(dados, item) + bairro_leitura.unidade(item) + "</div></div>" +
            (romeiro_cena.render() if item == 'm4-u2' else '') + estudo_breve.unidade(item, dados) + f'<div id="{chave}-mapa">' + mapas_leitura.unidade(item) + '</div>' +
            pergunta_exame_unidade.unidade(item) + dialogo(item, entradas) + oficina(item, estudos) + leituras_complementares.unidade(item, "../../") +
            '<nav class="pt-intro-ligacoes" aria-label="Continuar o estudo">' +
            f'<a href="../../obras/ler/{endereco}">{texto(rotulo)}</a>' +
            f'<a href="#{chave}-praticar">Ir para a prática</a></nav></section>')


def inserir(s, anterior, nome, html):
    if s.count(anterior) != 1:
        raise ValueError(f"{nome}: esperava uma ocorrência de {anterior!r}")
    return s.replace(anterior, bloco(nome, html) + anterior)


def gerar(modulo, dados, estudos, caderno, antes):
    s = MARCA.sub("", antes)
    s = re.sub(r' data-pt-paleta="(?:10|11|12)"', "", s, count=1)
    s = re.sub(r'<html([^>]*)>', lambda m: f'<html{m[1]} data-pt-paleta="{10+(modulo-1)//3}">', s, count=1)
    if caderno:
        s = re.sub(r'assets/caderno-v3\.js\?v=[234](?=")', 'assets/caderno-v3.js?v=5', s)
        s = re.sub(r'assets/pt-orientacao\.js\?v=[234](?=")', 'assets/pt-orientacao.js?v=5', s)
        s = s.replace('id="sumario"><h2>Sumário</h2>', 'id="sumario"><h2>Escolher uma unidade</h2>')
        inicio_panorama = '<ul><li><a href="#panorama">'
        if inicio_panorama in s:
            inicio = s.index(inicio_panorama) + len('<ul>')
            fim = s.index('</li>', inicio) + len('</li>')
            fim_unidades = s.index('</ul>', fim)
            s = s[:inicio] + s[fim:fim_unidades] + s[inicio:fim] + s[fim_unidades:]
        s = s.replace('<span class="entrada-tipo">Unidade 1</span>',
                      '<span class="entrada-tipo"><span class="caderno-arranque">Começar · </span>Unidade 1</span>', 1)
        # A primeira leitura do módulo é visível antes dos controlos, também sem JavaScript.
        introducao = re.search(r'<!-- fim-intencoes -->(<p>.*?</p>)', s, re.S)
        if introducao:
            par = introducao[1]
            s = s[:introducao.start(1)] + s[introducao.end(1):]
            s = s.replace('</h1>', '</h1>' + par, 1)
        if modulo == 1:
            s = s.replace('Primeiro ouve-se uma jovem a chamar as amigas. Depois, uma cidade inteira desata a correr. Lê as duas passagens em voz alta e procura, em cada uma, a palavra que põe o grupo em movimento.',
                          'Uma jovem pede notícias às ondas. Outra convida as amigas a dançar. Na crónica de Fernão Lopes, uma voz põe uma cidade em movimento. Descobre em cada passagem quem fala e o que as suas palavras fazem acontecer.', 1)
        s = re.sub(r'<a href="#(u\d+)"><span class="entrada-tipo">Unidade',
                   r'<a href="#\1-excerto"><span class="entrada-tipo">Unidade', s)
    raiz = "../../" if caderno else "../"
    css = "introducoes-estudo.css?v=3" if caderno else "introducoes-estudo.css"
    estilo = f'<link rel="stylesheet" href="{raiz}assets/{css}">' + (pergunta_exame_unidade.recursos(raiz) if caderno else "")
    alvo = '<!-- aula-caderno --><link' if caderno else "</head>"
    s = inserir(s, alvo, "estilo", estilo + situacao_leitura.recursos(raiz) + (exemplo_transferencia.recursos(raiz) + retomar_estudo.recursos(raiz) + desafios_competencia.recursos(raiz) + mapas_leitura.recursos(raiz) + estudo_breve.recursos(raiz) + lentes_leitura.recursos(raiz) + leitura_voz.recursos(raiz) + (romeiro_cena.recursos(raiz) if modulo == 4 else '') +
                f'<script defer src="{raiz}assets/introducoes-estudo.js"></script>' if caderno else ""))
    chave = f"m{modulo}"
    if caderno:
        # A introdução por extenso já está no índice do módulo. O caderno abre pela matéria.
        html = ('<nav class="pt-intro-remissao" aria-label="Introdução e edição em papel">' +
                '<a href="../#por-onde-comecar">Introdução ao módulo</a>' +
                ('<a href="../escrita-em-serie/">A escolha · escrita em série</a>' if modulo == 2 else '') +
                f'<a href="PT-M{modulo}-estudo.pdf#page={GUIA_PDF[modulo]}">Abrir o guia de estudo em PDF</a></nav>')
        s = inserir(s, "<!-- inicio-intencoes -->", "remissao", html)
    else:
        s = inserir(s, '<div class="module-opening">', "modulo", abertura(dados[chave]))
    for n in range(1, 4):
        item = chave + f"-u{n}"
        if item not in dados:
            continue
        if caderno:
            indicador = f'<nav aria-label="Etapas da unidade {n}"'
            leitura_unidade = unidade(modulo, n, dados, estudos.get(item, []))
            nome = re.search(fr'<a href="#u{n}-excerto"><span class="entrada-tipo">[^<]*(?:<span[^>]*>[^<]*</span>[^<]*)?</span><span class="entrada-texto"><strong>([^<]+)</strong>', s)
            if not nome:
                raise ValueError(f"{item}: título da unidade em falta no sumário")
            cabecalho = f'<h4 class="caderno-titulo-leitura">{nome[1]}</h4>'
            entrada = f'<div class="pt-intro-leitura" id="u{n}-excerto">'
            s = inserir(s, indicador, f"unidade-{n}", leitura_unidade.replace(entrada, entrada + cabecalho, 1))
            pratica = f'<div class="etapa-caderno" data-etapa="praticar" id="u{n}-praticar">'
            if s.count(pratica) != 1:
                raise ValueError(f"{item}: etapa de prática em falta")
            s = s.replace(pratica, pratica + bloco(f"desafios-{n}", desafios_competencia.unidade(item)), 1)
            exemplo = f'<div class="etapa-caderno" data-etapa="exemplo" id="u{n}-exemplo">'
            if s.count(exemplo) != 1:
                raise ValueError(f"{item}: etapa de exemplo em falta")
            s = s.replace(exemplo, exemplo + bloco(f"transferencia-{n}", exemplo_transferencia.unidade(item)), 1)
        else:
            indicador = f'<p class="estudo-unidade"><a href="./estudo/#u{n}">'
            resumo = ('<div class="pt-intro-resumo">' + paragrafo(dados[item]["paragrafos"][0]) +
                      f'<a href="./estudo/#{item}-situacao">Situar quem fala no primeiro excerto</a></div>')
            s = inserir(s, indicador, f"resumo-{n}", resumo)
    return s


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verificar", action="store_true")
    parser.add_argument("--modulos", nargs="+", type=int, default=list(range(1, 10)))
    args = parser.parse_args()
    dados = {}
    for f in sorted(FONTES.glob("ano-*.json")):
        dados.update(json.loads(f.read_text(encoding="utf-8")))
    extras = FONTES / "exemplos.json"
    estudos = json.loads(extras.read_text(encoding="utf-8")) if extras.exists() else {}
    for f in sorted(FONTES.glob("laboratorio-*.json")):
        for item, exercicios in json.loads(f.read_text(encoding="utf-8")).items():
            estudos.setdefault(item, []).extend(exercicios)
    for numero in args.modulos:
        for caderno in (False, True):
            pasta = SITE / f"m{numero}"
            destino = (pasta / "estudo" if caderno else pasta) / "index.html"
            original = destino.read_bytes().decode("utf-8")
            novo = gerar(numero, dados, estudos, caderno, original)
            if novo != original:
                if args.verificar:
                    raise SystemExit(f"É preciso gerar {destino.relative_to(SITE)}")
                destino.write_bytes(novo.encode("utf-8"))


if __name__ == "__main__":
    main()
