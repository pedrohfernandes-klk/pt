(() => {
  'use strict';
  function loadReader(panel) {
    if(!panel.open)return;
    const source=panel.querySelector('a.abrir-edicao');
    const url=new URL(source.href);
    if(url.protocol!=='https:')return;
    if(!panel.querySelector('iframe')){
      const frame=document.createElement('iframe');
      frame.title=source.dataset.titulo || source.textContent;
      frame.referrerPolicy='no-referrer';
      frame.src=source.href;
      panel.append(frame);
    }
  }
  for(const panel of document.querySelectorAll('details.edicao-exterior')) {
    panel.addEventListener('toggle',()=>loadReader(panel));
    if(location.hash===('#'+panel.id)){panel.open=true;loadReader(panel);}
  }
})();