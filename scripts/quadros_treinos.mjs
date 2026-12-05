import {readFileSync, writeFileSync} from 'node:fs';

function folhaQuadro(id,dados){
  const ops=[];
  const tinta='0.10 0.13 0.12',verde='0.07 0.34 0.29';
  const extra={'–':150,'—':151,'…':133,'’':146,'‘':145,'“':147,'”':148,'·':183,'‑':45,'→':62};
  const hex=texto=>Array.from(texto,c=>(extra[c]??(c==='\u00a0'?32:c.charCodeAt(0))).toString(16).padStart(2,'0')).join('');
  let y=798;
  function linha(x1,x2,altura,cor='0.60 0.66 0.63'){
    ops.push(cor+' RG 0.55 w '+x1+' '+altura+' m '+x2+' '+altura+' l S');
  }
  function escrever(texto,x,altura,fonte,tamanho,cor=tinta){
    ops.push('BT /'+fonte+' '+tamanho+' Tf '+cor+' rg 1 0 0 1 '+x+' '+altura+' Tm <'+hex(texto)+'> Tj ET');
  }
  function largura(texto,tamanho){
    return Array.from(texto).reduce((s,c)=>s+(' il.,:;!j|íì'.includes(c)?.26:'mwMW@ÓQO'.includes(c)?.85:/[A-ZÁÉÍÓÚÀÂÊÔÇ]/.test(c)?.68:.52),0)*tamanho;
  }
  function par(texto,x,altura,max,fonte,tamanho,entrelinha,cor=tinta){
    for(const bloco of texto.split('\n')){
      let atual='';
      for(const palavra of bloco.split(/\s+/)){
        const proxima=atual?atual+' '+palavra:palavra;
        if(atual && largura(proxima,tamanho)>max){escrever(atual,x,altura,fonte,tamanho,cor);altura-=entrelinha;atual=palavra;}
        else atual=proxima;
      }
      if(atual){escrever(atual,x,altura,fonte,tamanho,cor);altura-=entrelinha;}
    }
    return altura;
  }
  linha(48,547,813,verde);escrever('PORTUGUÊS  /  PREPARAÇÃO DE EXAME  /  '+id.toUpperCase(),48,y,'B',9,verde);y-=32;
  y=par(dados.titulo,48,y,499,'T',21,24)-6;
  y=par(dados.fonte,48,y,499,'B',9,12,verde)-7;
  y=par(dados.passagem,48,y,499,'R',13,17)-9;
  y=par(dados.pergunta,48,y,499,'B',11,15)-3;
  y=par(dados.explicacao,48,y,499,'R',11,14)-8;
  for(let i=0;i<dados.quadro.length;i++){
    const [esq,dir]=dados.quadro[i];const fonte=i===0?'B':'R';
    const a=par(esq,52,y,177,fonte,10,13);
    const b=par(dir,247,y,297,fonte,10,13);
    y=Math.min(a,b)-2;linha(48,547,y);y-=13;
  }
  escrever('Uma resposta possível',48,y,'B',10,verde);y-=16;
  y=par(dados.modelo,48,y,495,'R',12,15)-13;
  escrever('A minha resposta e o pormenor que a sustenta',48,y,'B',10,verde);y-=19;
  if(y<125)throw Error('Espaço insuficiente para escrever em '+id);
  for(;y>65;y-=24)linha(48,547,y,'0.77 0.80 0.77');
  escrever('Reabrir este quadro na aula',48,43,'B',9,verde);
  const target='https://pedrohfernandes-klk.github.io/pt/exame/aula/?sessao='+id+'#treino';
  const items=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Annots [8 0 R] /Resources << /Font << /R 4 0 R /B 5 0 R /T 6 0 R >> >> /Contents 7 0 R >>',...['Times-Roman','Helvetica-Bold','Times-Bold'].map(nome=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+nome+' /Encoding /WinAnsiEncoding >>'),'<< /Length '+(ops.join('\n').length+1)+' >>\nstream\n'+ops.join('\n')+'\nendstream','<< /Type /Annot /Subtype /Link /Rect [45 37 232 56] /Border [0 0 0] /A << /S /URI /URI ('+target+') >> >>'];
  let pdf='%PDF-1.4\n';const offsets=[0];
  for(const [i,obj] of items.entries()){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';}
  const xref=pdf.length;
  pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return pdf;
}

const pasta=new URL('../exame/aula/',import.meta.url);
const dados=JSON.parse(readFileSync(new URL('quadros-treinos.json',pasta),'utf8'));
for(const [id,quadro] of Object.entries(dados)) {
  writeFileSync(new URL('sinteses/'+id+'-quadro.pdf',pasta),folhaQuadro(id,quadro),'ascii');
}
