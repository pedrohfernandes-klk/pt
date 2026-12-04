/* Preparação formativa; não escreve progresso, classificação ou dados pessoais. */
(function(){'use strict';
 var explored=new Set(),status=document.querySelector('[data-task-status]'),groups=Array.from(document.querySelectorAll('[data-task-question]'));
 groups.forEach(function(group){
  var feedback=group.querySelector('[data-task-feedback]');
  group.querySelectorAll('button[data-response]').forEach(function(button){
   button.addEventListener('click',function(){
    group.querySelectorAll('button[data-response]').forEach(function(other){other.setAttribute('aria-pressed',String(other===button))});
    feedback.textContent=button.getAttribute('data-response');
    feedback.dataset.answer=button.getAttribute('data-correct')==='true'?'supported':'retry';
    feedback.hidden=false;explored.add(group.getAttribute('data-task-question'));
    if(status)status.textContent='Respostas exploradas: '+explored.size+' de '+groups.length+'. Podes rever qualquer escolha.';
   });
  });
 });
})();

/* 04/12/2026 (manual contínuo): quem chega à tarefa por uma ligação do Teams tem, num salto, a matéria da
   unidade no caderno do módulo. A barra «Onde estás» já aponta para a unidade; acrescenta-se o caderno. */
(function(){
 var nav=document.querySelector('nav.task-nav');
 if(!nav||typeof nav.querySelector!=='function'||nav.querySelector('[data-estudo-tarefa]'))return;
 var unit=nav.querySelector('a[href*="#unidade-pedagogica-"]');
 var m=unit&&unit.getAttribute('href').match(/^(\.\.\/\.\.\/m[1-9]\/)#unidade-pedagogica-(\d)$/);
 if(!m)return;
 var a=document.createElement('a');
 a.href=m[1]+'estudo/#u'+m[2];a.textContent='Estudar a matéria';a.setAttribute('data-estudo-tarefa','');
 unit.after(a);
})();
