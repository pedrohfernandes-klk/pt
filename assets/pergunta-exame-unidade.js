(() => {
  'use strict';
  const treinos=[...document.querySelectorAll('[data-pergunta-exame]')];
  if (!treinos.length) return;
  function sala(el) {
    const sinal='.projected,.aula-projetada,[data-mode="projection"],[data-modo="projecao"]';
    return el.dataset.peuSala==='true' || document.body.matches(sinal) || document.documentElement.matches(sinal) ||
      new URLSearchParams(location.search).get('projetar')==='1';
  }
  for (const treino of treinos) {
    const gate=treino.querySelector('.peu-discussao'),criterios=treino.querySelector('.peu-criterios'),modelo=treino.querySelector('.peu-modelo');
    gate.addEventListener('toggle',()=>{if(!gate.open){criterios.open=false;modelo.open=false;}});
    criterios.addEventListener('toggle',()=>{if(!criterios.open)modelo.open=false;});
    const botao=treino.querySelector('[data-peu-concluir]');
    if (botao) {
      botao.hidden=sala(treino);
      botao.addEventListener('click',()=>{
        if(sala(treino) || !gate.open || !criterios.open) return;
        const titulo=treino.querySelector('h4').textContent.trim();
        document.dispatchEvent(new CustomEvent('pt:atividade-concluida',{detail:{
          unidade:treino.dataset.perguntaExame,atividade:'pratica',passo:'resposta-de-exame',
          titulo:'Pergunta de exame · '+titulo,destino:'#'+treino.id
        }}));
        botao.disabled=true;botao.textContent='Resposta marcada como concluída';
      });
    }
  }
  // Ao mudar de vista coletiva, a próxima leitura volta a abrir com o enunciado.
  window.addEventListener('hashchange',()=>{for(const t of treinos)if(sala(t))t.querySelector('.peu-discussao').open=false;});
})();
