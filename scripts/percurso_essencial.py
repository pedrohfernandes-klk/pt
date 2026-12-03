"""Aplica ou reverte a reorganização editorial dos índices para as verificações de histórico."""
import gzip
import json
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def _dados():
    with gzip.open(Path(__file__).with_suffix('.json.gz'), 'rt', encoding='utf-8') as stream:
        return json.load(stream)


def transformar(rel, texto, *, reverter=False):
    registo = _dados().get(str(rel))
    if registo is None:
        return texto
    presente = registo['marca'] in texto
    if presente != reverter:
        return texto
    # O leitor de lotes abre os bytes diretamente. As posições do manifesto,
    # tal como os hashes históricos, usam quebras de linha LF.
    texto = texto.replace('\r\n', '\n')
    partes = []
    fim = desvio = 0
    for posicao, antigo, novo in registo['edicoes']:
        if reverter:
            posicao += desvio
            desvio += len(novo) - len(antigo)
            antigo, novo = novo, antigo
        if posicao < fim or not texto.startswith(antigo, posicao):
            raise ValueError(f'{rel}: edição do percurso divergente na posição {posicao}')
        partes.extend((texto[fim:posicao], novo))
        fim = posicao + len(antigo)
    partes.append(texto[fim:])
    return ''.join(partes)
