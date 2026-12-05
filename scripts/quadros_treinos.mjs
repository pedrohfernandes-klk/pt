import {readFileSync, writeFileSync} from 'node:fs';

// Métricas AFM das três fontes PDF de base, em milésimos de em, na ordem WinAnsi de 32 a 255.
const avancos = {
  R: [
    250, 333, 408, 500, 500, 833, 778, 180, 333, 333, 500, 564, 250, 333, 250, 278,
    500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 564, 564, 564, 444,
    921, 722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722,
    556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611, 333, 278, 333, 469, 500,
    333, 444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500,
    500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444, 480, 200, 480, 541, 350,
    500, 350, 333, 500, 444, 1000, 500, 500, 333, 1000, 556, 333, 889, 350, 611, 350,
    350, 333, 333, 444, 444, 350, 500, 1000, 333, 980, 389, 333, 722, 350, 444, 722,
    250, 333, 500, 500, 500, 500, 200, 500, 333, 760, 276, 500, 564, 333, 760, 333,
    400, 564, 300, 300, 333, 500, 453, 250, 333, 300, 310, 500, 750, 750, 750, 444,
    722, 722, 722, 722, 722, 722, 889, 667, 611, 611, 611, 611, 333, 333, 333, 333,
    722, 722, 722, 722, 722, 722, 722, 564, 722, 722, 722, 722, 722, 722, 556, 500,
    444, 444, 444, 444, 444, 444, 667, 444, 444, 444, 444, 444, 278, 278, 278, 278,
    500, 500, 500, 500, 500, 500, 500, 564, 500, 500, 500, 500, 500, 500, 500, 500
  ],
  B: [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
    611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 350,
    556, 350, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350,
    350, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 350, 500, 667,
    278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333,
    400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611,
    722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278,
    611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556
  ],
  T: [
    250, 333, 555, 500, 500, 1000, 833, 278, 333, 333, 500, 570, 250, 333, 250, 278,
    500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 570, 570, 570, 500,
    930, 722, 667, 722, 722, 667, 611, 778, 778, 389, 500, 778, 667, 944, 722, 778,
    611, 778, 722, 556, 667, 722, 722, 1000, 722, 722, 667, 333, 278, 333, 581, 500,
    333, 500, 556, 444, 556, 444, 333, 500, 556, 278, 333, 556, 278, 833, 556, 500,
    556, 556, 444, 389, 333, 556, 500, 722, 500, 500, 444, 394, 220, 394, 520, 350,
    500, 350, 333, 500, 500, 1000, 500, 500, 333, 1000, 556, 333, 1000, 350, 667, 350,
    350, 333, 333, 500, 500, 350, 500, 1000, 333, 1000, 389, 333, 722, 350, 444, 722,
    250, 333, 500, 500, 500, 500, 220, 500, 333, 747, 300, 500, 570, 333, 747, 333,
    400, 570, 300, 300, 333, 556, 540, 250, 333, 300, 330, 500, 750, 750, 750, 500,
    722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 389, 389, 389, 389,
    722, 722, 778, 778, 778, 778, 778, 570, 778, 722, 722, 722, 722, 722, 611, 556,
    500, 500, 500, 500, 500, 500, 722, 444, 444, 444, 444, 444, 278, 278, 278, 278,
    500, 556, 500, 500, 500, 500, 500, 570, 500, 556, 556, 556, 556, 500, 556, 500
  ]
};

function folhaQuadro(id,dados){
  const ops=[];
  const tinta='0.10 0.13 0.12',verde='0.07 0.34 0.29';
  const extra={'–':150,'—':151,'…':133,'’':146,'‘':145,'“':147,'”':148,'·':183,'‑':45,'→':62};
  const codigo = c => extra[c] ?? (c === '\u00a0' ? 32 : c.codePointAt(0));
  const hex = texto => Array.from(texto, c => codigo(c).toString(16).padStart(2, '0')).join('');
  let y=798;
  function linha(x1,x2,altura,cor='0.60 0.66 0.63'){
    ops.push(cor+' RG 0.55 w '+x1+' '+altura+' m '+x2+' '+altura+' l S');
  }
  function escrever(texto, x, altura, fonte, tamanho, cor=tinta, espaco=0) {
    ops.push('BT /'+fonte+' '+tamanho+' Tf '+cor+' rg '+espaco.toFixed(5)+' Tw 1 0 0 1 '+x+' '+altura+' Tm <'+hex(texto)+'> Tj ET');
  }
  function largura(texto, fonte, tamanho) {
    let unidades = 0;
    for (const letra of texto) {
      const medida = avancos[fonte][codigo(letra) - 32];
      if (medida === undefined) throw Error('Caráter fora de WinAnsi: ' + letra);
      unidades += medida;
    }
    return unidades * tamanho / 1000;
  }
  function par(texto, x, altura, max, fonte, tamanho, entrelinha, cor=tinta, prosa=false) {
    for (const bloco of texto.split('\n')) {
      let atual = '';
      for (const palavra of bloco.trim().split(/\s+/)) {
        const proxima = atual ? atual + ' ' + palavra : palavra;
        if (atual && largura(proxima, fonte, tamanho) > max) {
          const intervalos = atual.split(' ').length - 1;
          const espaco = prosa && intervalos ? (max - largura(atual, fonte, tamanho)) / intervalos : 0;
          escrever(atual, x, altura, fonte, tamanho, cor, espaco);
          altura -= entrelinha;
          atual = palavra;
        } else {
          atual = proxima;
        }
      }
      if (atual) escrever(atual, x, altura, fonte, tamanho, cor);
      altura -= entrelinha;
    }
    return altura;
  }
  linha(48,547,813,verde);escrever('PORTUGUÊS  /  PREPARAÇÃO DE EXAME  /  '+id.toUpperCase(),48,y,'B',9,verde);y-=32;
  y=par(dados.titulo,48,y,499,'T',21,24)-6;
  y=par(dados.fonte,48,y,499,'B',9,12,verde)-7;
  y=par(dados.passagem,48,y,499,'R',13,17,tinta,dados.formaPassagem !== 'versos')-9;
  y=par(dados.pergunta,48,y,499,'B',11,15,tinta,true)-3;
  y=par(dados.explicacao,48,y,499,'R',11,14,tinta,true)-8;
  for(let i=0;i<dados.quadro.length;i++){
    const [esq,dir]=dados.quadro[i];const fonte=i===0?'B':'R';
    const a=par(esq,52,y,177,fonte,10,13);
    const b=par(dir,247,y,297,fonte,10,13,tinta,i>0);
    y=Math.min(a,b)-2;linha(48,547,y);y-=13;
  }
  escrever('Uma resposta possível',48,y,'B',10,verde);y-=16;
  y=par(dados.modelo,48,y,495,'R',12,15,tinta,true)-13;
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
