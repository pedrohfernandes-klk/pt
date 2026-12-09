"""Monta os desafios de leitura no caderno, com correção também disponível em papel."""
from hashlib import sha256
from html import escape
import json
from pathlib import Path

PASTA = Path(__file__).parent
BANCO = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf-8"))
INTRODUCOES = {}
for _fonte in sorted((PASTA / "introducoes").glob("ano-*.json")):
    INTRODUCOES.update(json.loads(_fonte.read_text(encoding="utf-8")))
ETAPAS = (
    ("marca", "Localizar uma marca"),
    ("explicar", "Explicar o efeito"),
    ("alterar", "Mudar e comparar"),
    ("defender", "Defender uma leitura"),
)


def recursos(prefixo):
    base = escape(prefixo, quote=True) + "assets/"
    return (f'<link rel="stylesheet" href="{base}desafios-competencia.css">'
            f'<script defer src="{base}desafios-competencia.js"></script>')


def pergunta(identificador, enunciado, opcoes, pista):
    # O lugar da resposta fundamentada é estável na página e varia entre perguntas.
    ordem = sorted(range(3), key=lambda i: sha256(f"{identificador}-{i}".encode()).digest())
    escolhas = "".join(
        f'<label><input type="radio" name="{identificador}" value="{pos}">'
        f'<span>{escape(opcoes[i])}</span></label>'
        for pos, i in enumerate(ordem)
    )
    return (f'<fieldset class="dc-pergunta" data-correta="{ordem.index(0)}">'
            f'<legend>{escape(enunciado)}</legend>{escolhas}'
            f'<p class="dc-pista" hidden>Pista · {escape(pista)}</p></fieldset>')


def painel(chave, etapa, titulo, dados):
    ident = f"{chave}-dc-{etapa}"
    if etapa == "defender":
        if len(dados) != 8:
            raise ValueError(f"{chave}: a defesa precisa de uma tese e de uma justificação.")
        questoes = [
            ("Que interpretação se sustenta no excerto?", dados[:3], dados[3]),
            ("Que prova defende essa interpretação?", dados[4:7], dados[7]),
        ]
    else:
        if len(dados) != 5:
            raise ValueError(f"{chave}/{etapa}: esperavam-se enunciado, três escolhas e pista.")
        questoes = [(dados[0], dados[1:4], dados[4])]
    perguntas = "".join(pergunta(f"{ident}-{n}", prompt, opcoes, pista)
                         for n, (prompt, opcoes, pista) in enumerate(questoes))
    correcao = "".join(f'<p>{escape(opcoes[0])}</p>' for _, opcoes, _ in questoes)
    return (f'<section class="dc-painel" data-dc-etapa="{etapa}" id="{ident}" '
            f'aria-labelledby="{ident}-titulo"><h5 id="{ident}-titulo" tabindex="-1">{titulo}</h5>'
            f'<form class="dc-form" novalidate>{perguntas}'
            '<button type="submit" class="dc-verificar" hidden>Verificar</button></form>'
            f'<details class="dc-correcao"><summary>Conferir a resposta</summary>{correcao}</details>'
            '<p class="dc-resultado" role="status" aria-live="polite"></p>'
            '<button type="button" class="dc-escolher" hidden>Escolher outro desafio</button></section>')


def unidade(chave):
    dados = BANCO[chave]
    intro = INTRODUCOES[chave]
    versao = sha256(json.dumps(dados, ensure_ascii=False).encode("utf-8")).hexdigest()[:10]
    ident = f"{chave}-desafios"
    botoes = "".join(
        f'<button type="button" data-dc-ir="{etapa}" aria-controls="{chave}-dc-{etapa}">'
        f'{titulo}<span class="dc-estado-etapa"></span></button>'
        for etapa, titulo in ETAPAS
    )
    paineis = "".join(painel(chave, etapa, titulo, dados[etapa]) for etapa, titulo in ETAPAS)
    trecho = "<br>".join(escape(linha) for linha in intro["texto"].splitlines())
    return (f'<details class="dc-percurso" data-unidade="{chave}" data-dc-versao="{versao}" id="{ident}">'
            '<summary>Desafios de leitura</summary><div class="dc-interior">'
            '<p class="dc-instrucao">Localiza uma marca no excerto. Depois, escolhe entre explicar o efeito '
            'e experimentar uma alteração. Para fechar, defende uma leitura com uma prova.</p>'
            f'<figure><blockquote>{trecho}</blockquote><figcaption>{escape(intro["autor"])}</figcaption></figure>'
            '<nav class="dc-mapa" aria-label="Escolher desafio de leitura" hidden>' + botoes + '</nav>' +
            paineis + f'<a class="dc-transferir" href="#{chave}-transferencia">Aplicar a um novo excerto</a>'
            f'<p class="dc-fonte">{escape(intro["paginas"])}</p></div></details>')
