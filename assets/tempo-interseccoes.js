/* Dois planos fotográficos dentro da janela existente da projeção. */
(() => {
  'use strict';
  const script = document.currentScript;
  const palco = document.querySelector('dialog.pt-tempo-palco');
  const vidro = palco?.querySelector('.pt-tempo-vidro');
  if (!script || !vidro || vidro.querySelector('.pt-interseccao')) return;

  const cena = document.createElement('div');
  cena.className = 'pt-interseccao';
  cena.setAttribute('aria-hidden', 'true');
  cena.hidden = true;
  const planos = ['fundo', 'segundo'].map(nome => {
    const quadro = document.createElement('div');
    quadro.className = 'pt-inter-' + nome;
    const imagem = document.createElement('img');
    imagem.alt = '';
    imagem.draggable = false;
    quadro.append(imagem);
    cena.append(quadro);
    return imagem;
  });
  const materia = document.createElement('div');
  materia.className = 'pt-inter-materia';
  const sombra = document.createElement('div');
  sombra.className = 'pt-inter-sombra';
  cena.append(materia, sombra);
  vidro.append(cena);

  const modos = new Set(['margem', 'obliqua', 'noturna']);
  let folhaPronta = false;
  let pedido = 0;
  let enquadramento = null;
  const folha = document.createElement('link');
  folha.rel = 'stylesheet';
  folha.href = new URL('tempo-interseccoes.css', script.src).href;
  folha.addEventListener('load', () => {
    folhaPronta = true;
    cena.hidden = !enquadramento;
  }, {once: true});
  document.head.append(folha);

  function limpar() {
    enquadramento = null;
    cena.hidden = true;
    delete cena.dataset.plano;
    planos.forEach(img => img.removeAttribute('src'));
  }

  function apresentar(modo, primeira, segunda) {
    const fotos = [primeira || segunda, segunda || primeira];
    enquadramento = modo;
    cena.dataset.plano = modo;
    fotos.forEach((url, i) => {
      if (planos[i].src !== url) planos[i].src = url;
    });
    cena.hidden = !folhaPronta;
  }

  function carregar(url) {
    if (!url) return Promise.resolve('');
    let endereco;
    try { endereco = new URL(url); } catch { return Promise.resolve(''); }
    if (!['http:', 'https:'].includes(endereco.protocol)) return Promise.resolve('');
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(endereco.href);
      img.onerror = () => resolve('');
      img.src = endereco.href;
    });
  }

  function aplicar({montagem, imagem, segunda}) {
    const atual = ++pedido;
    if (!modos.has(montagem) || (!imagem && !segunda)) {
      limpar();
      return;
    }
    const fotos = ['', ''];
    const primeira = carregar(imagem);
    const outra = imagem === segunda ? primeira : carregar(segunda);
    const preparadas = [primeira, outra].map((promessa, i) => promessa.then(url => {
      if (atual !== pedido || !url) return;
      fotos[i] = url;
      apresentar(montagem, fotos[0], fotos[1]);
    }));
    Promise.all(preparadas).then(() => {
      if (atual === pedido && !fotos.some(Boolean)) limpar();
    });
  }

  window.addEventListener('pt-tempo-paisagem', evento => aplicar(evento.detail || {}));
  aplicar({
    montagem: palco.dataset.montagem,
    imagem: palco.dataset.foto,
    segunda: palco.dataset.fotoSecundaria
  });
})();
