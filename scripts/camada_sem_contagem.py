"""Reconstitui, para as auditorias anteriores, as interfaces que incluíam relógios."""
import json
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def _dados():
    ficheiro = Path(__file__).resolve().parents[1] / 'tests' / 'fixtures' / 'sem-contagem.json'
    return json.loads(ficheiro.read_text(encoding='utf-8'))


def _trocar(texto, pares):
    for origem, destino in pares:
        if texto.count(origem) != 1:
            return None
        texto = texto.replace(origem, destino, 1)
    return texto


def repor_para_auditoria(rel, texto):
    """Preserva edições exteriores e aceita também documentos já reconstituídos."""
    dados = _dados()
    ids = dados['files'].get(str(rel).replace('\\', '/'))
    if not ids:
        return texto
    texto = texto.replace('\r\n', '\n')
    pares = [dados['replacements'][i] for i in ids]
    anterior = _trocar(texto, pares)
    if anterior is not None:
        return anterior
    inversas = [(b, a) for a, b in reversed(pares)]
    if _trocar(texto, inversas) is not None:
        return texto
    raise ValueError(f'{rel}: as alterações de remoção dos relógios não conferem')
