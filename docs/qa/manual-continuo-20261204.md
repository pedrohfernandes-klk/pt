# Manual contínuo · primeira fatia (04/12/2026)

Base: `main` em `7708bf8` («Integrar 40 oficinas do manual e da DGE…»). O LENTE ficou fora desta intervenção.

## O que já estava feito

Os ramos `codex/pt-manual-continuo` e `codex/pt-cadernos-percurso` já entraram no `main` pelos PR #219–#222 e pelos commits de 3 e 4/12. Estão lá a entrada simplificada, «Por onde começo?» com o diagnóstico de três perguntas, «Fazer um treino específico» e «Resolver uma prova em cartões», os nove cadernos com sumário, etapas «Ler · Ver um exemplo · Praticar», a ligação de cada lição ao caderno (`?licao=`) e o regresso do caderno à lição. O que se segue fecha os cruzamentos que ainda faltavam.

## Navegação: antes e depois

| Ponto | Antes | Depois |
| --- | --- | --- |
| Capa do módulo (m1–m9) | «Começar: 1.ª lição» · Ver o sumário · PDF | «Começar: 1.ª lição» · **Estudar a matéria** (`./estudo/`) · Ver o sumário · PDF |
| Topo de cada unidade (20) | Estudar esta unidade | Estudar esta unidade · **Ver a tarefa** |
| Tarefa (21 páginas, incluindo as do Teams) | Português › Mn · Unidade k | por baixo da barra, numa linha própria: **Rever a matéria no caderno →** (`mn/estudo/#uk`) |
| Treino de resposta restrita (7) | «Rever a matéria no PT» abria uma lição | «Rever a matéria no caderno» abre `mn/estudo/#uk`; a lição fica como «Abrir a lição» |
| Caderno M1–M3, «Treinar para o exame» | sem treino de resposta restrita | ligação ao treino exato (4 unidades, 7 treinos) |
| Mapa | «N lições» por módulo | sem contagem |

Contagens: a entrada mostrava 13/11/13/16/13/13/17/14/13 (calculadas no navegador a partir do registo de progresso) e o mapa 12/10/12/16/11/11/17/10/10 (texto fixo). Nenhuma das duas séries coincide com as lições numeradas nas capas. Por isso saíram do mapa. A entrada mantém as suas, porque são o denominador do progresso.

## Desenho

- Capa: «Estudar a matéria» com o mesmo peso de botão que «Começar» (contorno, sem o filete vermelho herdado); `assets/manual-continuo.css`.
- Unidade: «Estudar esta unidade» e «Ver a tarefa» deixam o azul do navegador e ganham a cor, o sublinhado e o alvo de toque de 44 px da capa.
- Tarefa: a ligação ao caderno não se confunde com a migalha de pão; fica numa linha própria dentro do primeiro cartão do leitor (a ligação da unidade continua a ser a que o leitor usa para «voltar»).
- Caderno: o treino de resposta restrita é um cartão como as oficinas do livro e da DGE, com setas nas ligações; não se imprime.

## Percursos do relatório

- **A · Cantigas.** Lição M1-F19 › «Estudar a matéria desta lição» › M1 U1 › Praticar › «Do convite à espera» › «Rever a matéria no caderno» › M1 U1.
- **B · Garrett.** Entrada › M4 › Estudar a matéria, ou U2 › Estudar esta unidade (são 3 ações). Tarefa M4-U2 › Estudar a matéria › M4 U2.
- **C · Pessoa.** Lição M7-F36 › caderno M7 U2 (a ligação já existia; não se mexeu).
- **D · Erro transversal.** Treino › caderno › regresso ao treino. Fica feito para os 7 treinos do 10.º.

## Rotas conservadas

Não se moveu nem removeu nenhuma página. As âncoras usadas (`#u1`–`#u3`, `#unidade-pedagogica-n`, ids dos treinos) já existiam.

## Lacunas adiadas, por prioridade

1. Treinos de resposta restrita para o 11.º e o 12.º. Continua a haver 7 treinos, todos do 10.º. Por isso M4–M9 não têm o caminho inverso treino › caderno.
2. Na tarefa M4-U2, «Se precisares de rever» ainda não separa as ajudas do Tema A das do Tema B.
3. Piloto de áudio/vídeo e de imagens (até 3 + 2–3 peças) e exercícios projetáveis: nada novo nesta fatia.
4. Auditoria fina das 20 unidades (explicação, exemplo resolvido, transferência) com matriz por competência.

## Testes

- Feitos em percursos simulados (Chromium, `file://`, 390 px). Não houve testes com alunos.
- `unittest` completo: 870 testes, com as mesmas 63 falhas e 8 erros do `main` de partida. Nenhum resultado novo.
- `node --test`: cartaz, appearance e indices-historicos passam.
- 390 px: não há deslocação horizontal na capa M4 nem na tarefa M4-U2, nem erros de página.

## Como reverter

```
python3 scripts/manual_continuo_20261204.py --reverter
```

O comando devolve os 14 ficheiros HTML. Para desfazer tudo, apagar também o bloco final de `assets/task-90.js` e o gancho em `scripts/caderno_modulo.py`, ou simplesmente fazer `git revert` do commit.
