"""Ligações estáveis entre a unidade e uma leitura literária complementar."""
from html import escape


LEITURAS = {
    'm2-u2': ('O regresso do Marido, de Gil Vicente', 'vicente/auto-da-india-o-regresso.html',
              'No final do Auto da Índia, compara o que o Marido ouviu da Ama com o que já sabe quem viu a cena da partida.'),
    'm3-u1': ('Este inferno de amar, de Almeida Garrett', 'garrett/este-inferno-de-amar.html',
              'Segue as três estrofes para perceber como a lembrança de um olhar muda o sentido da chama inicial.'),
    'm4-u1': ('Sermão da Sexagésima, de António Vieira', 'vieira/sexagesima-ii.html',
              'Lê a segunda secção e descobre como o pregador transforma uma parábola sobre sementes numa pergunta dirigida ao próprio ofício.'),
    'm4-u3': ('Sermão da Sexagésima, de António Vieira', 'vieira/sexagesima-ii.html',
              'Encontra o momento em que Vieira deixa de explicar a parábola e envolve o auditório na pergunta que conduzirá o sermão.'),
    'm5-u2': ('No moinho, de Eça de Queirós', 'eca/no-moinho.html',
              'Segue a personagem desde o retrato que a vila faz dela até ao que o narrador revela depois do encontro no moinho.'),
    'm8-u2': ('No moinho, de Eça de Queirós', 'eca/no-moinho.html',
              'Compara o que sabemos do mundo interior de Maria da Piedade com o acesso que o leitor tem às memórias de George.'),
    'm7-u1': ('Passos da Cruz, XII, de Fernando Pessoa', 'pessoa/passos-da-cruz-xii.html',
              'Lê o soneto até ao fim e identifica o verso em que a pastora passa de figura observada a destinatária das palavras do «eu».'),
}


def unidade(chave, prefixo):
    """O prefixo é o caminho da página atual até à raiz do sítio."""
    if chave not in LEITURAS:
        return ''
    titulo, caminho, motivo = LEITURAS[chave]
    endereco = escape(f'{prefixo}obras/ler/{caminho}', quote=True)
    return (f'<section class="pt-intro-questao leitura-complementar" aria-label="Leitura complementar">'
            f'<h4>Para continuar a ler</h4><p><a href="{endereco}">{escape(titulo)}</a></p>'
            f'<p>{escape(motivo)}</p></section>')
