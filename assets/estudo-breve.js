(() => {
  "use strict";

  const limparFolha = () => {
    document.documentElement.classList.remove("pt-breve-imprimir");
    document.querySelector(".pt-breve-folha")?.remove();
  };

  function imprimir(atividade) {
    limparFolha();
    const folha = document.createElement("article");
    folha.className = "pt-breve-folha";
    const titulo = document.createElement("h1");
    titulo.textContent = atividade.querySelector("summary strong").textContent;
    const nome = document.createElement("p");
    nome.textContent = "Português · Prática breve";
    const linhas = document.createElement("div");
    linhas.className = "pt-breve-linhas";
    linhas.setAttribute("aria-label", "Espaço para a resposta");
    const conferir = document.createElement("h2");
    conferir.textContent = "Depois de escrever, confere";
    folha.append(nome, titulo, atividade.querySelector("figure").cloneNode(true),
      atividade.querySelector(".pt-breve-pergunta").cloneNode(true), linhas, conferir,
      atividade.querySelector(".pt-breve-ajuda ul").cloneNode(true),
      atividade.querySelector(".pt-breve-fonte").cloneNode(true));
    document.body.append(folha);
    document.documentElement.classList.add("pt-breve-imprimir");
    try {
      window.print();
    } catch (erro) {
      limparFolha();
      atividade.querySelector(".pt-breve-estado").textContent =
        "Podes guardar o enunciado em texto e imprimi-lo a partir desse ficheiro.";
    }
  }

  async function copiar(atividade) {
    const ficheiro = atividade.querySelector("a[download]").getAttribute("href");
    const enunciado = decodeURIComponent(ficheiro.slice(ficheiro.indexOf(",") + 1));
    const estado = atividade.querySelector(".pt-breve-estado");
    try {
      await navigator.clipboard.writeText(enunciado);
      estado.textContent = "Copiado. Podes colar o enunciado nas tuas notas.";
    } catch {
      let caixa = atividade.querySelector(".pt-breve-copiar");
      if (!caixa) {
        caixa = document.createElement("textarea");
        caixa.className = "pt-breve-copiar";
        caixa.readOnly = true;
        caixa.rows = 6;
        caixa.setAttribute("aria-label", "Enunciado para copiar");
        caixa.value = enunciado;
        estado.after(caixa);
      }
      caixa.focus();
      caixa.select();
      estado.textContent = "Texto selecionado. Usa a opção Copiar do teu dispositivo.";
    }
  }

  document.querySelectorAll("[data-breve]").forEach((atividade) => {
    const copiarBotao = atividade.querySelector("[data-breve-copiar]");
    const imprimirBotao = atividade.querySelector("[data-breve-imprimir]");
    copiarBotao.hidden = false;
    copiarBotao.addEventListener("click", () => copiar(atividade));
    if (typeof window.print === "function") {
      imprimirBotao.hidden = false;
      imprimirBotao.addEventListener("click", () => imprimir(atividade));
    }
  });
  window.addEventListener("afterprint", limparFolha);
})();
