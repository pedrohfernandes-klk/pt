/* Sugestões opcionais no final dos três índices de ano. */
(function (doc) {
  'use strict';
  var script = doc.currentScript;
  if (!script) return;
  var links = {
    '1': [['../exame/resposta-restrita/', 'Escolher um dos sete treinos de resposta restrita']],
    '2': [['../exame/#s23/escrever', 'Escrever uma exposição sobre escolhas individuais e condicionamentos sociais em duas obras']],
    '3': [
      ['../exame/#s26/escrever', 'Rever uma resposta e justificar as alterações'],
      ['../exame/provas/', 'Praticar com os cartões de provas de exame']
    ]
  }[script.getAttribute('data-ano')];
  function mount() {
    var extras = doc.querySelector('main .extras-l');
    if (!links || !extras || !doc.querySelector('[data-cartaz="ano"]') || doc.getElementById('exame-fim-de-ano')) return;
    var row = doc.createElement('p');
    row.id = 'exame-fim-de-ano';
    var label = doc.createElement('span');
    label.className = 'p-rot';
    label.textContent = 'Preparação de exame · opcional no final do ano';
    var list = doc.createElement('span');
    list.className = 'ls';
    links.forEach(function (item) {
      var link = doc.createElement('a');
      link.href = item[0];
      link.textContent = item[1];
      list.appendChild(link);
    });
    row.appendChild(label);
    row.appendChild(list);
    extras.appendChild(row);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
}(document));
