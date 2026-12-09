"""Recursos de leitura acompanhada para cadernos e aulas de projeção."""

from html import escape


def recursos(prefixo):
    assets = escape(prefixo, quote=True) + "assets/"
    return (
        f'<link rel="stylesheet" data-leitura-voz-css href="{assets}leitura-voz.css">'
        f'<script defer data-leitura-voz src="{assets}leitura-voz.js"></script>'
    )
