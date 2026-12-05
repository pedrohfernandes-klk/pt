(() => {
  const box=document.querySelector('[data-pesquisa]');
  if(!box)return;
  const input=box.querySelector('input'),status=box.querySelector('[role="status"]');
  const normal=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-PT').replace(/[^a-z0-9]+/g,' ').trim();
  const groups=[...document.querySelectorAll('.grupo-versos')].map(group=>({group,rows:[...group.querySelectorAll('[data-verso]')].map(row=>({row,words:normal(row.textContent+' '+row.dataset.verso)}))}));
  let saved=null;
  input.addEventListener('input',()=>{
    const terms=normal(input.value).split(' ').filter(Boolean);
    if(terms.length&&!saved)saved=groups.map(({group})=>group.open);
    let count=0;
    groups.forEach(({group,rows},i)=>{
      let found=0;
      rows.forEach(({row,words})=>{row.hidden=!terms.every(t=>words.includes(t));if(!row.hidden)found++;});
      group.hidden=found===0;
      if(terms.length)group.open=found>0;else if(saved)group.open=saved[i];
      count+=found;
    });
    if(!terms.length)saved=null;
    status.textContent=terms.length?(count===0?'Nenhum primeiro verso corresponde à pesquisa.':count===1?'1 entrada encontrada.':count+' entradas encontradas.'):'';
  });
  box.hidden=false;
})();
