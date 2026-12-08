"""Monta os textos de entrada nos índices e cadernos. Mantém o HTML legível sem JS."""
import argparse
import json
import re
from html import escape
from pathlib import Path
import mapas_leitura
import estudo_breve

SITE = Path(__file__).resolve().parents[1]
FONTES = SITE / "scripts" / "introducoes"
RELACOES = json.loads((FONTES / "relacoes.json").read_text(encoding="utf-8"))
LEITURAS = json.loads((FONTES / "leituras.json").read_text(encoding="utf-8"))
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


def leitura(dados):
    citacao = dados.get("texto", "")
    passagem = ""
    if citacao:
        linhas = citacao.splitlines()
        passagem = ('<figure class="pt-intro-excerto"><blockquote>' +
                    "<br>".join(texto(linha) for linha in linhas) + "</blockquote>" +
                    ("<figcaption>" + texto(dados["autor"]) + "</figcaption>" if dados.get("autor") else "") +
                    "</figure>")
    notas = "".join(paragrafo(x) for x in dados.get("aprofundar", []) if isinstance(x,str))
    return (passagem + paragrafo(dados["observacao"]) + notas +
            '<div class="pt-intro-questao"><h4>Experimenta responder</h4>' + paragrafo(dados["pergunta"]) +
            '<details><summary>Conferir uma resposta possível</summary>' + paragrafo(dados["resposta"]) +
            "</details></div>" + fonte(dados))


def abertura(dados):
    return ('<section class="pt-intro pt-intro-modulo" aria-labelledby="por-onde-comecar"><h2 id="por-onde-comecar">' +
            texto(dados["titulo"]) + "</h2>" + paragrafo(dados["paragrafos"][0]) +
            '<details><summary>Ler a introdução ao módulo</summary><div class="pt-intro-detalhe">' +
            "".join(paragrafo(p) for p in dados["paragrafos"][1:]) + leitura(dados) + "</div></details></section>")


def oficina(estudos):
    if not estudos:
        return ""
    html = '<div class="pt-intro-oficina"><h4>Estudar com exemplos</h4>'
    for estudo in estudos:
        html += ("<details><summary>" + texto(estudo["titulo"]) + "</summary>" +
                 "".join(paragrafo(p) for p in estudo["paragrafos"]) +
                 "<h5>Aplica ao texto</h5>" + paragrafo(estudo["tarefa"]) +
                 "<details><summary>Comparar o raciocínio</summary>" + paragrafo(estudo["resposta"]) +
                 "</details>" + fonte(estudo) + "</details>")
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
            f'<h3 id="{chave}-titulo-intro">' + texto(dados["titulo"]) + "</h3>" +
            '<nav class="pt-intro-atalhos" aria-label="Explorar a passagem">' +
            f'<a href="#{chave}-excerto">Excerto</a><a href="#{chave}-mapa">Esquema</a>' +
            f'<a href="#{chave}-dialogo">Comparação</a><a href="#{item}-estudo-breve">Prática breve</a></nav>' +
            '<div class="pt-intro-colunas"><div class="pt-intro-corpo">' +
            "".join(paragrafo(p) for p in dados["paragrafos"]) +
            f'</div><div class="pt-intro-leitura" id="{chave}-excerto">' + leitura(dados) + "</div></div>" +
            estudo_breve.unidade(item, dados) + f'<div id="{chave}-mapa">' + mapas_leitura.unidade(item) + '</div>' +
            dialogo(item, entradas) + oficina(estudos) +
            '<nav class="pt-intro-ligacoes" aria-label="Continuar o estudo">' +
            f'<a href="../../obras/ler/{endereco}">{texto(rotulo)}</a>' +
            f'<a href="#{chave}-praticar">Ir para a prática</a></nav></section>')


def inserir(s, anterior, nome, html):
    if s.count(anterior) != 1:
        raise ValueError(f"{nome}: esperava uma ocorrência de {anterior!r}")
    return s.replace(anterior, bloco(nome, html) + anterior)


def gerar(modulo, dados, estudos, caderno, antes):
    s = MARCA.sub("", antes)
    if caderno:
        s = s.replace('assets/caderno-v3.js?v=2', 'assets/caderno-v3.js?v=3')
    raiz = "../../" if caderno else "../"
    estilo = '<link rel="stylesheet" href="' + raiz + 'assets/introducoes-estudo.css">'
    alvo = '<!-- aula-caderno --><link' if caderno else "</head>"
    s = inserir(s, alvo, "estilo", estilo + (mapas_leitura.recursos(raiz) + estudo_breve.recursos(raiz) +
                f'<script defer src="{raiz}assets/introducoes-estudo.js"></script>' if caderno else ""))
    chave = f"m{modulo}"
    if caderno:
        # A introdução por extenso já está no índice do módulo. O caderno abre pela matéria.
        html = ('<p class="pt-intro-remissao"><a href="../#por-onde-comecar">Introdução ao módulo</a></p>')
        s = inserir(s, "<!-- inicio-intencoes -->", "remissao", html)
    else:
        s = inserir(s, '<div class="module-opening">', "modulo", abertura(dados[chave]))
    for n in range(1, 4):
        item = chave + f"-u{n}"
        if item not in dados:
            continue
        if caderno:
            indicador = f'<nav aria-label="Etapas da unidade {n}"'
            s = inserir(s, indicador, f"unidade-{n}", unidade(modulo, n, dados, estudos.get(item, [])))
        else:
            indicador = f'<p class="estudo-unidade"><a href="./estudo/#u{n}">'
            resumo = ('<div class="pt-intro-resumo">' + paragrafo(dados[item]["paragrafos"][0]) +
                      f'<a href="./estudo/#u{n}-introducao">Ler a introdução e trabalhar o excerto</a></div>')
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
