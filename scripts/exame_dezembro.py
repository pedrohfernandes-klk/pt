"""Reconstitui as versões de exame anteriores às edições de 5 de dezembro."""
from functools import lru_cache
import json
from pathlib import Path


@lru_cache(maxsize=1)
def _camadas():
    return json.loads(Path(__file__).with_name('exame_dezembro_edicoes.json').read_text('utf-8'))


def reverter_edicoes_de_dezembro(rel, texto):
    for marcador, trocas in _camadas().get(str(rel), ()):
        marcas = [marcador] if isinstance(marcador, str) else marcador
        if not all(marca in texto for marca in marcas):
            continue
        texto = texto.replace('\r\n', '\n')
        for atual, anterior in trocas:
            if texto.count(atual) != 1:
                raise ValueError(f'{rel}: trecho da edição de dezembro ausente ou ambíguo')
            texto = texto.replace(atual, anterior, 1)
    return texto
