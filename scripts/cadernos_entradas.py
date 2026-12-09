"""Reconstrói os quatro índices de ano e de entrada para as verificações históricas."""

import json
from functools import lru_cache
from pathlib import Path
from percurso_essencial import transformar
from pt_frente import sem_frente
from entrada_vozes import sem_vozes
from indice_relacoes import MARCA as MARCA_DIALOGOS
from retomar_estudo import sem_retoma_inicio


@lru_cache(maxsize=1)
def _edicoes():
    # Cada registo guarda a posição no HTML original, o texto antigo e o novo.
    return json.loads(Path(__file__).with_suffix('.json').read_text(encoding='utf-8'))


def _transformar(rel, texto, reverter):
    partes = []
    fim = 0
    desvio = 0
    for posicao, antigo, novo in _edicoes().get(str(rel), ()):
        if reverter:
            posicao += desvio
            desvio += len(novo) - len(antigo)
            antigo, novo = novo, antigo
        if posicao < fim or not texto.startswith(antigo, posicao):
            raise ValueError(f'{rel}: edição inesperada na posição {posicao}')
        partes.extend((texto[fim:posicao], novo))
        fim = posicao + len(antigo)
    partes.append(texto[fim:])
    return ''.join(partes)


def aplicar_entrada(rel, texto):
    if 'id="cadernos-de-modulo"' not in texto:
        texto = _transformar(rel, texto, False)
    return transformar(rel, texto)


def reverter_entrada(rel, texto):
    texto = MARCA_DIALOGOS.sub('', sem_vozes(texto))
    if str(rel) == 'index.html':
        texto = sem_retoma_inicio(texto)
    texto = sem_frente(texto)
    if str(rel) == 'index.html':
        # Os três fac-símiles foram sobrepostos aos cartazes depois do percurso.
        for imagem, sinal in (('codax-pergaminho-vindel.jpg', 'Aa'),
                              ('os-maias-1888.jpg', '“ ”'), ('mensagem-1934.jpg', '≠')):
            moldura = '<span class="ano-art" aria-hidden="true">'
            facsimile = f'<img alt="" src="img/fontes/{imagem}" decoding="async"><i>{sinal}</i>'
            texto = texto.replace(moldura + facsimile + '</span>', moldura + sinal + '</span>', 1)
    if 'id="cadernos-de-modulo"' not in texto:
        return texto
    return _transformar(rel, transformar(rel, texto, reverter=True), True)
