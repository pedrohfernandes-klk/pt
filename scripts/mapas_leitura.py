"""Compor mapas de leitura em HTML sem depender de JavaScript."""
import json
from html import escape
from pathlib import Path

PASTA = Path(__file__).resolve().parent
MAPAS = json.loads((PASTA / "mapas_unidades.json").read_text(encoding="utf-8"))
DOCUMENTOS = json.loads((PASTA / "mapas_documentos.json").read_text(encoding="utf-8"))


def recursos(prefixo):
    base = escape(prefixo, quote=True) + "assets/"
    return (f'<link rel="stylesheet" href="{base}mapas-leitura.css">'
            f'<script defer src="{base}anotar-imagem.js"></script>')


def documento(chave, prefixo, tarefa=None):
    if chave not in DOCUMENTOS:
        return ""
    d = DOCUMENTOS[chave]
    return (
        '<details class="ml-documento"><summary>' + escape(d["titulo"]) + '</summary>'
        '<figure data-anotar-unidade="' + escape(chave, quote=True) + '"><a data-ampliar-leitura href="' + prefixo + escape(d["ampliada"]) +
        '" aria-label="Ampliar documento: ' + escape(d["alt"]) + '">'
        '<img src="' + prefixo + escape(d["previa"]) + '" alt="' + escape(d["alt"]) +
        '" loading="lazy" decoding="async" width="' + str(d["largura"]) +
        '" height="' + str(d["altura"]) + '"><span aria-hidden="true">Ampliar</span></a>'
        '<figcaption><p class="pergunta-documento">' + escape(tarefa or d["tarefa"]) + '</p><small>' + escape(d["credito"]) +
        ' · <a href="' + escape(d["fonte"]) + '">Consultar o original</a>'
        '</small></figcaption></figure></details>'
    )


def bifurcacao(dados):
    if "origem" not in dados:
        return ""
    pontos = (25, 75) if len(dados["nos"]) == 2 else (16.67, 50, 83.33)
    tracos = f"M50 0V6 M{pontos[0]} 6H{pontos[-1]} "
    tracos += " ".join(f"M{x} 6V16" for x in pontos)
    return (
        '<p class="ml-origem">' + escape(dados["origem"]) + '</p>'
        '<svg class="ml-ramos" viewBox="0 0 100 16" preserveAspectRatio="none" '
        'aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" '
        f'vector-effect="non-scaling-stroke" d="{tracos}"></path></svg>'
    )


def compor(chave, projetado):
    d = MAPAS[chave]
    marca = "proj" if projetado else "estudo"
    titulo_id = f"mapa-{chave}-{marca}"
    forma = d["forma"]
    tag = "ol" if forma in {"percurso", "ciclo", "escala", "tempo"} else "ul"
    etapas = "".join(
        '<li><span class="ml-etiqueta">' + escape(etiqueta) + '</span>'
        '<strong>' + escape(titulo) + '</strong><p>' + escape(descricao) + '</p></li>'
        for etiqueta, titulo, descricao in d["nos"]
    )
    prefixo = "../../../" if projetado else "../../"
    return (
        f'<figure class="mapa-leitura ml-{forma} ml-{marca} ml-n{len(d["nos"])}" aria-labelledby="{titulo_id}">'
        f'<figcaption><h4 id="{titulo_id}">' + escape(d["titulo"]) + '</h4><p>' +
        escape(d["contexto"]) + '</p></figcaption>' + bifurcacao(d) +
        f'<{tag} class="ml-nos" role="list">' + etapas + f'</{tag}>'
        '<div class="ml-verificar"><p>' + escape(d["tarefa"]) + '</p>'
        '<details><summary>Conferir a leitura do esquema</summary><p>' + escape(d["resposta"]) +
        '</p></details></div>' + documento(chave, prefixo) +
        '<p class="ml-fonte">' + escape(d["paginas"]) + '</p></figure>'
    )


def unidade(chave):
    return compor(chave, False)


def projecao(chave):
    return compor(chave, True)
