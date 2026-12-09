"""Compor o encontro com o Romeiro a partir das próprias réplicas da edição do site."""
import argparse
import json
from functools import lru_cache
from html import escape
from html.parser import HTMLParser
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
OBRA = SITE / "obras/ler/garrett/garrett-frei-luis-sousa.html"
LEITOR = OBRA.parent / "cena-do-romeiro" / "index.html"
CENAS = {"sec-28": "XIII", "sec-29": "XIV", "sec-30": "XV"}
NOTAS = json.loads((SITE / "scripts/romeiro_indicios.json").read_text(encoding="utf-8"))


class TextoDasCenas(HTMLParser):
    """Conservar texto e rubricas. A marcação copiada limita-se às vozes e indicações."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.cena = None
        self.indice = 0
        self.tipo = ""
        self.fragmentos = []
        self.passos = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "h2":
            self.cena = attrs.get("id")
            self.indice = 0
        if self.cena not in CENAS:
            return
        if tag == "p":
            self.tipo = attrs.get("class", "")
            self.fragmentos = []
        elif self.tipo and tag in ("b", "i"):
            self.fragmentos.append({"b": "<strong>", "i": "<em>"}[tag])
        elif self.tipo and tag == "br":
            self.fragmentos.append("<br>")

    def handle_data(self, data):
        if self.tipo:
            self.fragmentos.append(escape(data, quote=False))

    def handle_endtag(self, tag):
        if not self.tipo:
            return
        if tag in ("b", "i"):
            self.fragmentos.append({"b": "</strong>", "i": "</em>"}[tag])
        elif tag == "p":
            self.indice += 1
            trecho = "".join(self.fragmentos)
            chave = self.cena.removeprefix("sec-") + "-" + str(self.indice)
            self.passos.append((chave, self.cena, self.tipo, trecho))
            self.tipo = ""


@lru_cache(maxsize=1)
def passos():
    leitor = TextoDasCenas()
    leitor.feed(OBRA.read_text(encoding="utf-8"))
    esperados = {"sec-28": 6, "sec-29": 56, "sec-30": 4}
    for cena, quantidade in esperados.items():
        if sum(c == cena for _, c, _, _ in leitor.passos) != quantidade:
            raise ValueError(f"O texto da cena {CENAS[cena]} mudou. Rever as paragens de leitura.")
    if not NOTAS.keys() <= {p[0] for p in leitor.passos}:
        raise ValueError("Indício sem passagem correspondente.")
    return leitor.passos


def recursos(prefixo):
    return (f'<link rel="stylesheet" href="{prefixo}assets/romeiro-cena.css">'
            f'<script defer src="{prefixo}assets/romeiro-cena.js"></script>')


def indicio(nota):
    linhas = "".join(
        f'<div><dt>{titulo}</dt><dd>{escape(nota[campo])}</dd></div>'
        for campo, titulo in (("sabe", "O que já se sabe"), ("suspeita", "O que se pode inferir"),
                              ("plateia", "Do lugar do público"))
    )
    return ('<aside class="rc-indicio"><p>' + escape(nota["pergunta"]) + '</p>'
            '<details class="rc-nota"><summary>Conferir a leitura até aqui</summary><dl>' +
            linhas + '</dl></details></aside>')


def render(projetado=False, na_obra=False):
    modo = "projecao" if projetado else ("obra" if na_obra else "estudo")
    prefixo = "../../../" if projetado else ("../../../../" if na_obra else "../../")
    texto = prefixo + "obras/ler/garrett/garrett-frei-luis-sousa.html"
    titulo = "h2" if projetado else ("h1" if na_obra else "h3")
    foco = ' tabindex="-1"' if projetado else ""
    proj = ("aula/" if not na_obra else "../../../../m4/estudo/aula/") + "#u2-romeiro"
    ligacoes = [f'<a href="{texto}#sec-28">Abrir na peça integral</a>']
    if not projetado:
        ligacoes.insert(0, f'<a href="{proj}">Projetar a cena</a>')
    fonte = ('<p class="rc-fonte">Almeida Garrett, <cite>Frei Luís de Sousa</cite>, ato II, '
             'cenas XIII a XV. As falas e indicações cénicas conservam a grafia da edição do site.</p>')
    itens = []
    falas = 0
    for i, (chave, cena, tipo, trecho) in enumerate(passos(), 1):
        if tipo == "replica":
            falas += 1
            rotulo = f"Réplica {falas}"
        else:
            rotulo = "Em cena" if tipo == "presencas" else "Indicação cénica"
        etapa = f"Cena {CENAS[cena]} · {rotulo}"
        abre = " open" if i == 1 else ""
        nota = indicio(NOTAS[chave]) if chave in NOTAS else ""
        itens.append(f'<details class="rc-passo" data-cena="{CENAS[cena]}" data-rotulo="{rotulo}"{abre}>'
                     f'<summary>{etapa}</summary><div class="rc-passagem">'
                     f'<blockquote class="rc-{tipo} prosa">{trecho}</blockquote>{nota}</div></details>')
    return (
        f'<section class="romeiro-cena rc-{modo}" data-romeiro-cena id="romeiro-cena-{modo}" '
        f'aria-labelledby="romeiro-titulo-{modo}"><header>'
        f'<{titulo} id="romeiro-titulo-{modo}"{foco}>À porta de Madalena</{titulo}>'
        '<p>Um viajante pede para falar com Madalena. Lê uma réplica de cada vez. Quando surgir '
        'uma pergunta, experimenta respondê-la apenas com o que as personagens já ouviram ou viram.</p>'
        '</header><nav class="rc-ligacoes" aria-label="Leitura e projeção">' +
        "".join(ligacoes) + '</nav><details class="rc-antes"><summary>O que aconteceu antes da visita?</summary>'
        '<p>Madalena vive com Manuel de Sousa Coutinho e com Maria, filha de ambos. D. João de Portugal, '
        'o primeiro marido de Madalena, desapareceu na batalha de Alcácer Quibir. A família está agora '
        'no palácio que lhe pertenceu. Frei Jorge é irmão de Manuel.</p></details>'
        '<div class="rc-painel"><div class="rc-controles" hidden></div>'
        '<div class="rc-passos">' + "".join(itens) + '</div></div>' + fonte + '</section>'
    )


def leitor_independente():
    raiz = "../../../../"
    return ('<!doctype html><html lang="pt-PT" data-appearance-site="pt"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>À porta de Madalena · Frei Luís de Sousa</title>'
            f'<link rel="stylesheet" href="{raiz}assets/appearance.css">'
            f'<script defer src="{raiz}assets/appearance.js"></script>' + recursos(raiz) +
            '</head><body class="rc-pagina"><nav class="rc-voltar" aria-label="Voltar ao estudo">'
            '<a href="../garrett-frei-luis-sousa.html">Frei Luís de Sousa</a>'
            '<a href="../../../../m4/estudo/#romeiro-cena-estudo">Caderno de estudo</a></nav>'
            '<main>' + render(na_obra=True) + '</main></body></html>\n')


def ligar_obra(original):
    anterior = ('<a href="../../../m4/acompanhar/#garrett">Ver e trabalhar a cena do Romeiro</a>')
    novo = ('<a href="cena-do-romeiro/">Descobrir a cena do Romeiro, fala a fala</a> · '
            '<a href="../../../m4/acompanhar/#garrett">Comparar encenações</a>')
    if novo in original:
        return original
    if original.count(anterior) != 1:
        raise ValueError("A navegação da obra mudou. Rever a integração da cena.")
    return original.replace(anterior, novo, 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verificar", action="store_true")
    args = parser.parse_args()
    for caminho, conteudo in ((OBRA, ligar_obra(OBRA.read_bytes().decode("utf-8"))),
                              (LEITOR, leitor_independente())):
        novo = conteudo.encode("utf-8")
        if caminho.exists() and caminho.read_bytes() == novo:
            continue
        if args.verificar:
            raise SystemExit(f"É preciso gerar {caminho.relative_to(SITE)}")
        caminho.parent.mkdir(parents=True, exist_ok=True)
        caminho.write_bytes(novo)


if __name__ == "__main__":
    main()
