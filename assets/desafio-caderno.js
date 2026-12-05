(() => {
  'use strict';

  const challenges = {
    m1: {
      title: 'Quem leva o recado?',
      unit: 'u1',
      lesson: 'Voltar às cantigas medievais',
      passage: 'Mana, se fores à fonte,\npergunta por quem lá vi.\nSe ele perguntar por mim,\nnão digas que te pedi.',
      question: 'O que revelam os dois últimos versos sobre quem fala?',
      options: ['Já perdeu a esperança de receber notícias.', 'Quer notícias, mas quer esconder a própria iniciativa.', 'Pede à irmã que guarde segredo sobre o encontro dos dois.'],
      correct: 1,
      hint: 'Repara no que deve ficar em segredo em «não digas que te pedi».',
      explanation: 'A irmã pode fazer a pergunta. O segredo é ter sido a pessoa que fala a pedi-lo. É por essa pequena manobra que percebemos o desejo de saber do ausente.'
    },
    m2: {
      title: 'Quem ouve a segunda fala?',
      unit: 'u2',
      lesson: 'Rever a fala em cena',
      passage: 'PRETENDENTE — Por vós, vendia até o cavalo!\n(Ao público, enquanto ela busca uma cadeira.)\nPRETENDENTE — Se o cavalo fosse meu.',
      question: 'Quem fica em condições de avaliar a promessa?',
      options: ['A mulher, porque a cadeira lhe dá tempo para pensar.', 'As duas personagens, porque a ressalva é dita em voz alta.', 'O público, porque a segunda fala lhe revela o que a mulher ignora.'],
      correct: 2,
      hint: 'Entre as duas falas, a indicação cénica muda o destinatário.',
      explanation: 'O aparte deixa o público perceber que o pretendente oferece aquilo que nem sequer possui. A mulher só ouve a promessa generosa. O efeito cómico nasce da diferença entre o que a mulher e o público sabem.'
    },
    m3: {
      title: 'Uma rasura na glória',
      unit: 'u2',
      lesson: 'Rever a celebração e a crítica na epopeia',
      passage: 'Cantem o braço que venceu o mar.\nMas quem dará um nome aos que remaram?',
      question: 'Que mudança introduz o segundo verso?',
      options: ['A celebração passa a interrogar a escolha de quem fica na memória.', 'A voz conclui que a viagem fracassou.', 'A voz pede a lista de nomes para completar a descrição do barco.'],
      correct: 0,
      hint: 'Compara o singular de «o braço» com o plural de «aos que remaram».',
      explanation: '«Cantem» convida ao louvor. O «Mas» muda o foco para os muitos remadores anónimos e abre uma questão sobre a distribuição da glória.'
    },
    m4: {
      title: 'Uma acusação muda de dono',
      unit: 'u1',
      lesson: 'Rever a argumentação de Vieira',
      passage: 'Queixamo-nos da praça suja. Quem deixou cair o primeiro papel? E quantos passámos por ele?',
      question: 'Que efeito produz a passagem de «quem» para «quantos passámos»?',
      options: ['Dá a entender que todos deitaram papel para o chão.', 'Transforma a queixa num pedido de dados sobre a limpeza.', 'Alarga a responsabilidade a quem viu o papel e seguiu caminho.'],
      correct: 2,
      hint: 'Quem deixou cair o papel e quem passou por ele fizeram a mesma coisa?',
      explanation: 'A primeira pergunta procura quem praticou o ato. A segunda inclui o próprio orador, pelo verbo «passámos», entre os que podiam ter agido. A indiferença também entra em julgamento.'
    },
    m5: {
      title: 'O salão já conhecia o aplauso',
      unit: 'u2',
      lesson: 'Rever a leitura de Os Maias',
      passage: 'O deputado ergueu-se para improvisar. O criado, que lhe passara o discurso a limpo três vezes, foi o primeiro a bater palmas.',
      question: 'Que pormenor põe em causa a imagem pública do deputado?',
      options: ['O criado já copiou várias vezes o discurso dito de improviso.', 'O deputado levanta-se antes de começar a falar.', 'O criado aplaude antes de o resto da sala o fazer.'],
      correct: 0,
      hint: 'Procura o que aconteceu antes de o deputado se levantar.',
      explanation: '«Improvisar» sugere que o discurso nasce ali. As três cópias revelam uma preparação demorada, conhecida precisamente por quem abre o aplauso. O leitor vê a encenação.'
    },
    m6: {
      title: 'Uma rua muda de som',
      unit: 'u2',
      lesson: 'Rever a cidade na poesia de Cesário',
      passage: 'Uma a uma, baixam as grades das lojas.\nNo passeio já vazio, ouço enfim\na água que corre junto ao lancil.',
      question: 'O que permite à voz do poema reparar na água?',
      options: ['A água começa a correr quando fecha a última loja.', 'O esvaziamento da rua deixa ouvir um som antes encoberto.', 'O passeio vazio leva a voz a recordar uma rua de outra cidade.'],
      correct: 1,
      hint: '«Enfim» acompanha o verbo «ouço». Que transformação ocorreu na rua?',
      explanation: 'O fecho gradual das lojas e o passeio vazio alteram o ambiente sonoro. A mudança assinalada por «enfim» dá-se na perceção de quem escuta.'
    },
    m7: {
      title: 'O que cabe numa folha?',
      unit: 'u2',
      lesson: 'Rever as vozes dos heterónimos',
      passage: 'A folha caiu na minha manga.\nIa chamar-lhe despedida.\nPeguei-lhe pelo pé. Era uma folha.',
      question: 'Que gesto de leitura aproxima o final deste exercício da poesia de Caeiro?',
      options: ['Descobrir na queda uma lição sobre o destino.', 'Converter a folha num emblema da perda.', 'Abandonar a interpretação simbólica para atender ao objeto concreto.'],
      correct: 2,
      hint: 'Entre «despedida» e «folha», que palavra descreve aquilo em que se pode pegar?',
      explanation: '«Ia chamar-lhe» mostra uma interpretação a formar-se. O contacto com a folha interrompe-a. A última frase devolve ao objeto o seu nome comum.'
    },
    m8: {
      title: 'A chave já sabe o caminho',
      unit: 'u2',
      lesson: 'Rever o tempo e a memória no conto',
      passage: 'A chave já não cabia na fechadura. Ainda assim, a mão de Clara desenhou no ar as duas voltas de sempre.',
      question: 'Como é que o passado entra nesta cena?',
      options: ['Um hábito antigo reaparece no movimento da mão.', 'O narrador interrompe a ação para contar a infância de Clara.', 'Clara descreve em voz alta quem vivia naquela casa.'],
      correct: 0,
      hint: 'O que sabe a mão de Clara que a fechadura atual já não confirma?',
      explanation: 'As «duas voltas de sempre» condensam muitas chegadas anteriores num só gesto presente. O leitor reconhece a memória pela ação da personagem.'
    },
    m9: {
      title: 'Um nome na pedra',
      unit: 'u1',
      lesson: 'Rever o poder e o trabalho no romance',
      passage: 'Na fachada lavraram o nome do rei. A pedra subiu aos ombros de oito homens. Para os seus nomes já não houve lugar.',
      question: 'Que contraste organiza estas três frases?',
      options: ['A leveza das letras e a dureza da pedra.', 'A homenagem a um só nome e o anonimato de quem fez a obra.', 'A vontade dos trabalhadores e a recusa pessoal do rei.'],
      correct: 1,
      hint: 'Conta os homens que transportam a pedra e os nomes que ficam na fachada.',
      explanation: 'O rei surge pelo nome inscrito. Os trabalhadores surgem pelo número e pelo esforço dos ombros. A última frase expõe o que a homenagem pública deixou de fora.'
    }
  };

  const moduleId = document.body?.dataset.module;
  const challenge = Object.hasOwn(challenges, moduleId) ? challenges[moduleId] : null;
  const panorama = document.querySelector('main .panorama');
  if (!challenge || !panorama || document.getElementById('desafio-de-leitura')) return;

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }

  const card = element('details', 'pt-desafio');
  card.id = 'desafio-de-leitura';
  const summary = element('summary', 'pt-desafio-cab');
  const heading = element('h2');
  const label = element('span', 'pt-desafio-rotulo', 'Desafio de leitura');
  heading.append(label, document.createTextNode(' '), element('span', 'pt-desafio-titulo', challenge.title));
  summary.append(heading);
  const body = element('div', 'pt-desafio-corpo');
  const source = element('p', 'pt-desafio-fonte', 'Texto criado para este desafio');
  const passage = element('blockquote');
  challenge.passage.split('\n').forEach((line, index) => {
    if (index) passage.append(element('br'));
    passage.append(document.createTextNode(line));
  });
  const question = element('p', 'pt-desafio-pergunta', challenge.question);
  question.id = 'pergunta-desafio-de-leitura';
  const options = element('div', 'pt-desafio-opcoes');
  options.setAttribute('role', 'group');
  options.setAttribute('aria-labelledby', question.id);
  const feedback = element('p', 'pt-desafio-feedback');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-atomic', 'true');
  const actions = element('div', 'pt-desafio-acoes');
  const retry = element('button', '', 'Voltar a jogar');
  retry.type = 'button';
  retry.hidden = true;
  actions.append(retry);
  const unitId = challenge.unit + '-ler';
  if (document.getElementById(unitId)) {
    const lesson = element('a', '', challenge.lesson);
    lesson.href = '#' + unitId;
    actions.append(lesson);
  }

  const key = 'pt-desafio-leitura-v1-' + moduleId;
  // A turma deve poder resolver o desafio sem herdar a resposta do docente.
  const personal = window.self === window.top &&
    !document.body.classList.contains('projected') &&
    new URLSearchParams(location.search).get('projetar') !== '1';

  function showSuccess() {
    label.textContent = 'Desafio de leitura · Resolvido';
    feedback.dataset.estado = 'certo';
    feedback.textContent = 'Certo. ' + challenge.explanation;
    for (const [index, button] of [...options.children].entries()) {
      button.setAttribute('aria-disabled', 'true');
      button.removeAttribute('aria-label');
      delete button.dataset.resposta;
      if (index === challenge.correct) {
        button.dataset.resposta = 'certa';
        button.setAttribute('aria-label', button.textContent + ' — resposta certa');
      }
    }
    retry.hidden = false;
  }

  for (const [index, answer] of challenge.options.entries()) {
    const button = element('button', '', answer);
    button.type = 'button';
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      if (index === challenge.correct) {
        showSuccess();
        if (personal) {
          try { localStorage.setItem(key, '1'); } catch {}
        }
      } else {
        button.dataset.resposta = 'rever';
        button.setAttribute('aria-disabled', 'true');
        button.setAttribute('aria-label', answer + ' — resposta a rever');
        feedback.dataset.estado = 'pista';
        feedback.textContent = 'Pista. ' + challenge.hint + ' Escolhe outra leitura.';
      }
    });
    options.append(button);
  }

  retry.addEventListener('click', () => {
    if (personal) {
      try { localStorage.removeItem(key); } catch {}
    }
    for (const button of options.children) {
      button.removeAttribute('aria-disabled');
      button.removeAttribute('aria-label');
      delete button.dataset.resposta;
    }
    label.textContent = 'Desafio de leitura';
    delete feedback.dataset.estado;
    feedback.textContent = '';
    retry.hidden = true;
    options.firstElementChild.focus();
  });

  body.append(source, passage, question, options, feedback, actions);
  card.append(summary, body);
  panorama.before(card);
  if (personal) {
    try { if (localStorage.getItem(key) === '1') showSuccess(); } catch {}
  }
  const unitEntry = document.querySelector('#pratica a[href="#' + challenge.unit + '-praticar"]');
  if (unitEntry) {
    const shortcut = element('a', '', 'Desafio de leitura');
    shortcut.href = '#' + card.id;
    shortcut.addEventListener('click', () => { card.open = true; });
    unitEntry.parentElement.append(shortcut);
  }
  window.addEventListener('hashchange', () => {
    if (location.hash === '#' + card.id) card.open = true;
  });
  if (location.hash === '#' + card.id) {
    card.open = true;
    card.scrollIntoView({block: 'start'});
  }
})();
