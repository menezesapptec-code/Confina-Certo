/* ===== Viabilidade de compra (recria e engorda) — módulo separado do TIP Control =====
   Simulação independente: não altera lotes, animais, custos nem cobrança.
   Tudo numa tela, resultado ao vivo. Salvas em  u/{uid}/cfg/op_xxxx  (tipo 'viab'), junto com os dados do módulo operacional. */
(function(){
'use strict';
const T=window.TIP;
if(!T||!T.pdfNovo)return;
const {fld,selF,kv,head,esc,brl,fmt,fmtData,hoje,addDias,impNum,uid,toast,pdfNovo,VIEWS,ACT}=T;
const VBL=()=>{const S=T.S;if(!S.op)S.op={docs:[]};if(!S.op.docs)S.op.docs=[];return S.op.docs};
const VBS=()=>VBL().filter(x=>x.t==='viab');
const byId=(L,id)=>L.find(x=>x.id===id);
const VB0=()=>({id:'',nome:'',qtd:'100',pesoIn:'',vKg:'',frete:'',prot:'',comPct:'',rcIn:'50',oper:'',gmd1:'',dias1:'',vd1:'',cms1:'',gmdM:'',diasM:'',vdM:'',cmsM:'',pesoOut:'',gmd2:'',vd2:'',cms2:'',rcOut:'54',arroba:'',abate:'',senar:'',antec:'',acomp:'',dtIn:hoje(),fin:'0',juros:''});
let VB=VB0();
const VBF=['nome','qtd','pesoIn','vKg','frete','prot','comPct','rcIn','oper','gmd1','dias1','vd1','cms1','gmdM','diasM','vdM','cmsM','pesoOut','gmd2','vd2','cms2','rcOut','arroba','abate','senar','antec','acomp','dtIn','fin','juros'];
function vbEntrada(v){
  const n=k=>impNum(v[k])||0,pIn=n('pesoIn');
  const base=pIn*n('vKg'),com=base*n('comPct')/100,tot=base+com+n('frete')+n('prot');
  const arrC=pIn*n('rcIn')/100/15,arrV=pIn/30;
  return {pIn,base,com,frete:n('frete'),san:n('prot'),tot,kg:pIn>0?tot/pIn:null,arrC,arrV,vArr:arrC>0?tot/arrC:null,vArrV:arrV>0?tot/arrV:null};
}
function vbCalc(v){
  const n=k=>impNum(v[k])||0,qtd=Math.max(1,Math.round(n('qtd'))||1);
  const pIn=n('pesoIn'),pOut=n('pesoOut');if(!(pIn>0)||!(pOut>0))return null;
  const dias1=Math.round(n('dias1')),gmd1=n('gmd1'),gmd2=n('gmd2'),p1=pIn+gmd1*dias1;
  const diasM=Math.round(n('diasM')),pM=p1+n('gmdM')*diasM;
  const dias2=gmd2>0&&pOut>pM?Math.round((pOut-pM)/gmd2):0,dT=dias1+diasM+dias2;
  const E=vbEntrada(v),aq=E.tot;
  const nut1=(pIn+p1)/2*n('cms1')/100*dias1*n('vd1');
  const nutM=diasM>0?(p1+pM)/2*n('cmsM')/100*diasM*n('vdM'):0;
  const nut2=dias2>0?(pM+pOut)/2*n('cms2')/100*dias2*n('vd2'):0,nut=nut1+nutM+nut2;
  const op=n('oper')*(dT/30),jur=(aq+nut+op)*n('fin')/100*n('juros')/100*(dT/365),des=aq+nut+op+jur;
  const carc=pOut*n('rcOut')/100,arr=carc/15,bruto=arr*n('arroba'),imp=bruto*n('senar')/100,aRec=bruto-imp,ant=aRec*n('antec')/100,taxas=imp+ant+n('abate')+n('acomp'),liq=bruto-taxas;
  const lucro=liq-des,rent=des>0?lucro/des*100:0,rentM=dT>0?rent/(dT/30):0;
  const ganho=pOut-pIn,carcIn=pIn*n('rcIn')/100,gCarc=carc-carcIn,aProd=gCarc/15;
  return {E,dtMud:v.dtIn?addDias(v.dtIn,dias1):'',qtd,p1,pM,dias1,diasM,dias2,dT,aq,nut1,nutM,nut2,nut,op,jur,des,carc,arr,bruto,imp,aRec,ant,abate:n('abate'),acomp:n('acomp'),taxas,liq,lucro,rent,rentM,ganho,gCarc,gmdOp:dT>0?ganho/dT:0,rendG:ganho>0?gCarc/ganho*100:0,custoArr:aProd>0?(nut+op)/aProd:null,dtAb:v.dtIn&&dT>0?addDias(v.dtIn,dT):'',p1ok:pOut>pM};
}
function vbPaineis(v){
  const n=k=>impNum(v[k])||0,E=vbEntrada(v),pc=x=>x==null?'—':brl(x),box=(a)=>'<div class="kv">'+a.map(x=>kv(x[0],x[1])).join('')+'</div>';
  const ent=E.pIn>0?box([['Valor por animal',brl(E.tot)],['Valor do kg',pc(E.kg)],['Valor da @ ('+(n('rcIn')>0?'RC '+fmt(n('rcIn'),1)+'%':'sem RC')+')',pc(E.vArr)]])
    +'<p class="note" style="margin:6px 0 0">Valor por animal = compra + comissão ('+brl(E.com)+') + frete + sanidade. @ do animal: '+fmt(E.arrC,2)+' @ de carcaça'+(n('rcIn')>0?'':' (informe o RC)')+' · @ viva (peso ÷ 30): '+fmt(E.arrV,2)+'. Valor da @ viva: '+pc(E.vArrV)+'.</p>'
    :'<p class="note" style="margin:6px 0 0">Informe o peso de entrada para ver o valor por animal, o valor do kg e o valor da @.</p>';
  const dias1=Math.round(n('dias1')),p1=E.pIn+n('gmd1')*dias1,custo1=(E.pIn+p1)/2*n('cms1')/100*dias1*n('vd1');
  const f1=E.pIn>0&&dias1>0?box([['Peso ao final do período',fmt(p1,1)+' kg'],['Data da mudança de dieta',v.dtIn?fmtData(addDias(v.dtIn,dias1)):'informe a data de entrada'],['Custo da fase',brl(custo1)]]):'<p class="note" style="margin:6px 0 0">Preencha peso de entrada, GMD e dias de trato.</p>';
  const diasM=Math.round(n('diasM')),pM=p1+n('gmdM')*diasM,custoM=diasM>0?(p1+pM)/2*n('cmsM')/100*diasM*n('vdM'):0;
  const fM=E.pIn>0&&diasM>0?box([['Peso ao final do período',fmt(pM,1)+' kg'],['Data da mudança de dieta',v.dtIn?fmtData(addDias(v.dtIn,dias1+diasM)):'informe a data de entrada'],['Custo da fase',brl(custoM)]]):'<p class="note" style="margin:6px 0 0">Opcional: preencha GMD e dias de trato para usar uma fase intermediária.</p>';
  const pOut=n('pesoOut'),gmd2=n('gmd2'),dias2=gmd2>0&&pOut>pM?Math.round((pOut-pM)/gmd2):0,custo2=dias2>0?(pM+pOut)/2*n('cms2')/100*dias2*n('vd2'):0;
  const f2=E.pIn>0&&pOut>0?box([['Peso ao final do período',fmt(pOut,1)+' kg'],['Dias de trato (calculado)',dias2+' dias'],['Data prevista de abate',v.dtIn?fmtData(addDias(v.dtIn,dias1+diasM+dias2)):'informe a data de entrada'],['Custo da fase',brl(custo2)]]):'<p class="note" style="margin:6px 0 0">Preencha o peso de entrada e o peso final meta.</p>';
  return {ent,f1,fM,f2};
}
function vbLeCampos(){VBF.forEach(k=>{const e=document.getElementById('vb-'+k);if(e)VB[k]=e.value})}
function vbResHtml(R){
  if(!R)return '<div class="card empty">Preencha o peso de entrada e o peso de saída para ver o resultado.</div>';
  const pct=x=>fmt(x,2)+'%',cor=R.lucro>=0?'var(--green)':'var(--red)',pos=Math.max(0,Math.min(100,(R.rent+30)/60*100));
  const lin=(t,v,b)=>'<tr'+(b?' style="font-weight:800"':'')+'><td style="text-align:left">'+t+'</td><td>'+v+'</td></tr>',tb=(tit,rows)=>'<div class="card"><h3>'+tit+'</h3><div class="scroll"><table>'+rows.join('')+'</table></div></div>';
  const q=R.qtd,l3=(t,v,vl,b)=>'<tr'+(b?' style="font-weight:800"':'')+'><td style="text-align:left">'+t+'</td><td>'+v+'</td><td>'+(vl==null?'—':vl)+'</td></tr>',h3='<tr><th style="text-align:left"></th><th>Por animal</th><th>Lote ('+q+')</th></tr>',tb3=(tit,rows)=>tb(tit,[h3].concat(rows)),m=x=>l3.bind(null),B=(t,x,b)=>l3(t,brl(x),brl(x*q),b),D=(t,x,b)=>l3(t,'− '+brl(x),'− '+brl(x*q),b);
  return '<div class="card" style="border:2px solid '+cor+'"><small class="mut">'+(R.lucro>=0?'Lucro estimado por animal':'Prejuízo estimado por animal')+'</small><div style="font-size:28px;font-weight:800;color:'+cor+'">'+brl(R.lucro)+'</div>'
   +'<div class="kv">'+kv('No período',pct(R.rent))+kv('Ao mês',pct(R.rentM))+kv('Dias de operação',R.dT)+'</div>'
   +'<div style="margin-top:10px"><div style="position:relative;height:12px;border-radius:6px;background:linear-gradient(90deg,#c0392b,#e8c33a 50%,#2e8b57)"><div style="position:absolute;left:calc('+pos+'% - 7px);top:-3px;width:14px;height:18px;border-radius:4px;background:#fff;border:2px solid #222"></div></div><div style="display:flex;justify-content:space-between;font-size:11px" class="mut"><span>−30%</span><span>equilíbrio</span><span>+30%</span></div></div>'
   +(R.p1ok?'':'<p class="note" style="margin:8px 0 0">O peso de saída já foi atingido na fase inicial: dias da terminação = 0.</p>')+'</div>'
   +tb3('Custos',[B('Nutrição (todas as fases)',R.nut),B('Operacional',R.op),B('Aquisição (compra + comissão + frete + sanidade)',R.aq),B('Juros do financiamento',R.jur),B('Desembolso total',R.des,1)])
   +tb('Desempenho zootécnico',[lin('Dias totais',R.dT+' ('+R.dias1+(R.diasM>0?' + '+R.diasM:'')+' + '+R.dias2+')'),lin('Ganho de peso vivo',fmt(R.ganho,1)+' kg'),lin('Ganho de carcaça',fmt(R.gCarc,1)+' kg'),lin('GMD da operação',fmt(R.gmdOp,3)+' kg/dia'),lin('Rendimento do ganho',pct(R.rendG)),lin('Custo por @ produzida',R.custoArr==null?'—':brl(R.custoArr))])
   +tb3('Receita de venda',[l3('Carcaça',fmt(R.arr,2)+' @ ('+fmt(R.carc,1)+' kg)',fmt(R.arr*q,1)+' @'),B('Valor bruto',R.bruto),D('Imposto sobre a receita ('+fmt(impNum(VB.senar)||0,2)+'%)',R.imp),B('Valor a receber',R.aRec),D('Taxa de antecipação ('+fmt(impNum(VB.antec)||0,2)+'%)',R.ant),D('Taxa de abate',R.abate),D('Acompanhamento de abate',R.acomp),B('Valor líquido',R.liq,1)])
   +tb3('Resultado final',[B('Receita líquida',R.liq),B('Desembolso',R.des),B(R.lucro>=0?'Lucro':'Prejuízo',R.lucro,1),l3('Rentabilidade no período',pct(R.rent),pct(R.rent)),l3('Rentabilidade ao mês',pct(R.rentM),pct(R.rentM))])
   +(R.dtAb?'<div class="card"><div class="kv" style="grid-template-columns:1fr">'+kv('Data prevista de abate',fmtData(R.dtAb))+'</div></div>':'');
}
function vbAtualiza(){vbLeCampos();const e=document.getElementById('vb-res');if(e)e.innerHTML=vbResHtml(vbCalc(VB));const P=vbPaineis(VB);[['ent',P.ent],['f1',P.f1],['fM',P.fM],['f2',P.f2]].forEach(([k,h])=>{const x=document.getElementById('vb-o-'+k);if(x)x.innerHTML=h});const c=document.getElementById('vb-comv');if(c)c.textContent=brl(vbEntrada(VB).com)+' por cabeça'}
VIEWS.viab=()=>{
  const F=(k,l,o)=>fld('vb-'+k,l,VB[k],o||{}),L=VBS().sort((a,b)=>a.criado<b.criado?1:-1);
  const sec=(t,html)=>'<div class="card"><h3>'+t+'</h3>'+html+'</div>',row=(...a)=>'<div class="cfgrow">'+a.join('')+'</div>';
  const lista=L.length?'<div class="card"><h3>Simulações salvas</h3>'+L.map(s=>{const R=vbCalc(s.v);return '<div class="row" data-act="vbAbrir" data-id="'+s.id+'" style="cursor:pointer"><div class="g"><b>'+esc(s.nome)+'</b><span>'+fmtData(s.criado)+(R?' · '+R.qtd+' animais':'')+'</span></div><div style="text-align:right">'+(R?'<b style="color:'+(R.lucro>=0?'var(--green)':'var(--red)')+'">'+brl(R.lucro)+'</b><br><span class="mut" style="font-size:12px">'+fmt(R.rent,2)+'% no período</span>':'—')+'</div></div>'}).join('')+'</div>':'';
  return head('Viabilidade de compra','Simule a compra de animais: custo, receita, lucro e rentabilidade','<div style="display:flex;gap:8px"><button class="btn sm sec" data-act="vbNova">Nova</button><button class="btn sm sec" data-act="vbPdf">PDF</button></div>')
  +(VB.id?'<p class="note" style="margin:0 0 6px">Editando uma simulação salva. Toque em Salvar para atualizar ou em Duplicar para criar uma cópia.</p>':'')
  +sec('Identificação',row(F('nome','Nome da simulação',{txt:1,ph:'Ex.: Compra 100 bezerros jan/27'}),F('qtd','Quantidade de animais')))
  +sec('Entrada do animal',row(F('pesoIn','Peso de entrada (kg)'),F('vKg','Valor do kg na compra (R$)'))+row(F('comPct','Comissão (% sobre o valor do animal)'),'<div><label>Comissão em R$/cab.</label><div id="vb-comv" class="num" style="padding:11px 2px">'+brl(vbEntrada(VB).com)+' por cabeça</div></div>')+row(F('frete','Frete por cabeça (R$)'),F('prot','Sanidade por cabeça (R$)'))+row(F('rcIn','RC na chegada (% de carcaça → @ do animal)'),F('oper','Operacional por cabeça/mês (R$)'))+row(F('dtIn','Data de entrada',{type:'date'}),'<div></div>')+'<div id="vb-o-ent">'+vbPaineis(VB).ent+'</div>')
  +sec('Dieta inicial',row(F('gmd1','GMD meta (kg/dia)'),F('dias1','Dias de trato'))+row(F('vd1','Valor do kg da dieta (R$)'),F('cms1','Consumo esperado (CMS, % do peso vivo)'))+'<div id="vb-o-f1">'+vbPaineis(VB).f1+'</div>')
  +sec('Dieta de engorda <span class="mut" style="font-weight:400">(opcional)</span>',row(F('gmdM','GMD meta (kg/dia)'),F('diasM','Dias de trato'))+row(F('vdM','Valor do kg da dieta (R$)'),F('cmsM','Consumo esperado (CMS, % do peso vivo)'))+'<div id="vb-o-fM">'+vbPaineis(VB).fM+'</div>')
  +sec('Dieta de terminação',row(F('pesoOut','Peso final meta (kg)'),F('gmd2','GMD meta (kg/dia)'))+row(F('vd2','Valor do kg da dieta (R$)'),F('cms2','Consumo esperado (CMS, % do peso vivo)'))+'<p class="note" style="margin:4px 0 0">Começa onde a fase anterior terminou. Os dias de trato desta fase o sistema calcula sozinho.</p><div id="vb-o-f2">'+vbPaineis(VB).f2+'</div>')
  +sec('Saída / venda',row(F('rcOut','RC de saída (%)'),F('arroba','Valor da arroba na venda (R$)'))+row(F('abate','Taxa de abate (R$/cabeça)'),F('senar','Imposto sobre a receita (Senar + Funrural, %)'))+row(F('acomp','Acompanhamento de abate (R$/cabeça)'),F('antec','Taxa de antecipação (% sobre o valor a receber)')))
  +sec('Financiamento',row(F('fin','% da operação financiada (0 = capital próprio)'),F('juros','Taxa de juros (% a.a.)')))
  +'<div id="vb-res">'+vbResHtml(vbCalc(VB))+'</div>'
  +'<div class="card"><button class="btn block" data-act="vbSalvar">'+(VB.id?'Salvar alterações':'Salvar simulação')+'</button>'+(VB.id?'<button class="btn block sec" data-act="vbDup" style="margin-top:8px">Duplicar e ajustar</button><button class="btn line block" data-act="vbDel" style="margin-top:8px;color:var(--red)">Excluir simulação</button>':'')+'</div>'
  +lista;
};
function vbSalvar(){
  vbLeCampos();if(!VB.nome.trim())return toast('Dê um nome à simulação');
  const v={};VBF.forEach(k=>v[k]=VB[k]);v.nome=VB.nome.trim();
  if(VB.id){const s=byId(VBL(),VB.id);Object.assign(s,{nome:v.nome,v});}
  else{const s={id:'op_'+uid(),t:'viab',nome:v.nome,criado:hoje(),v};VBL().push(s);VB.id=s.id}
  T.save();T.render(false);toast('Simulação salva');
}
function vbCarrega(s){VB=Object.assign(VB0(),s.v,{id:s.id});T.render(false);window.scrollTo(0,0)}
function vbPdfNome(){return 'viabilidade-'+(VB.nome||'simulacao').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
async function vbPdf(){
  vbLeCampos();const R=vbCalc(VB);if(!R)return toast('Preencha os pesos de entrada e saída');toast('Gerando PDF…');
  const P=await pdfNovo('p','Viabilidade de compra',(VB.nome||'Simulação')+' · '+fmtData(hoje())+' · '+R.qtd+' animais');if(!P)return;
  const b=x=>brl(x),pc=x=>fmt(x,2)+'%',n=k=>VB[k]||'-';
  P.kvs([[R.lucro>=0?'Lucro por animal':'Prejuízo por animal',b(R.lucro)],['Rentabilidade no período',pc(R.rent)],['Rentabilidade ao mês',pc(R.rentM)]]);
  P.h('Dados de entrada',11);
  P.tab(['Item','Valor','Item','Valor'],[['Peso de entrada',n('pesoIn')+' kg','Valor do kg de compra',n('vKg')],['Frete (R$/cab.)',n('frete'),'Sanidade (R$/cab.)',n('prot')],['Comissão',n('comPct')+'% ('+b(R.E.com)+')','Valor por animal / kg / @',b(R.E.tot)+' / '+(R.E.kg==null?'-':b(R.E.kg))+' / '+(R.E.vArr==null?'-':b(R.E.vArr))],['RC na chegada',n('rcIn')+'%','Operacional/cab./mês',n('oper')],['Data de entrada',VB.dtIn?fmtData(VB.dtIn):'-','Financiado / juros a.a.',n('fin')+'% / '+n('juros')+'%']],[42,38,42,38],['l','r','l','r']);
  P.h('Dietas',11);
  P.tab(['Fase','GMD meta','Dias','R$/kg dieta','CMS % PV','Peso ao final','Custo da fase'],[['Inicial',n('gmd1'),String(R.dias1),n('vd1'),n('cms1'),fmt(R.p1,1)+' kg',b(R.nut1)]].concat(R.diasM>0?[['Engorda',n('gmdM'),String(R.diasM),n('vdM'),n('cmsM'),fmt(R.pM,1)+' kg',b(R.nutM)]]:[]).concat([['Terminação',n('gmd2'),R.dias2+' (calc.)',n('vd2'),n('cms2'),n('pesoOut')+' kg',b(R.nut2)]]),[24,22,24,26,22,32,30],['l','r','r','r','r','r','r']);
  P.h('Saída / venda',11);
  P.tab(['Item','Valor','Item','Valor'],[['RC de saída',n('rcOut')+'%','Valor da @',n('arroba')],['Taxa de abate (R$/cab.)',n('abate'),'Imposto s/ receita',n('senar')+'%'],['Acompanhamento (R$/cab.)',n('acomp'),'Taxa de antecipação',n('antec')+'%'],['Data prevista de abate',R.dtAb?fmtData(R.dtAb):'-','','']],[48,32,48,32],['l','r','l','r']);
  const T=(t,rows)=>{P.h(t,11);P.tab(['Item','Valor'],rows,[100,60],['l','r'])},T3=(t,rows)=>{P.h(t,11);P.tab(['Item','Por animal','Lote ('+R.qtd+')'],rows.map(r=>[r[0],b(r[1]),b(r[1]*R.qtd)]),[84,38,38],['l','r','r'])};
  T3('Custos',[['Nutrição',R.nut],['Operacional',R.op],['Aquisição',R.aq],['Juros do financiamento',R.jur],['Desembolso total',R.des]]);
  T('Desempenho zootécnico',[['Dias totais',String(R.dT)],['Ganho de peso vivo',fmt(R.ganho,1)+' kg'],['Ganho de carcaça',fmt(R.gCarc,1)+' kg'],['GMD da operação',fmt(R.gmdOp,3)+' kg/dia'],['Rendimento do ganho',pc(R.rendG)],['Custo por @ produzida',R.custoArr==null?'-':b(R.custoArr)]]);
  T3('Receita de venda',[['Valor bruto',R.bruto],['(−) Imposto sobre a receita',R.imp],['Valor a receber',R.aRec],['(−) Taxa de antecipação',R.ant],['(−) Taxa de abate',R.abate],['(−) Acompanhamento de abate',R.acomp],['Valor líquido',R.liq]]);
  T3('Resultado final',[['Receita líquida',R.liq],['Desembolso',R.des],[R.lucro>=0?'Lucro':'Prejuízo',R.lucro]]);P.p('Rentabilidade no período: '+pc(R.rent)+' · ao mês: '+pc(R.rentM)+' · carcaça: '+fmt(R.arr,2)+' @ por animal ('+fmt(R.arr*R.qtd,1)+' @ no lote).');

  P.save(vbPdfNome());
}
Object.assign(ACT,{vbNova:()=>{VB=VB0();T.render(false);window.scrollTo(0,0)},vbSalvar,vbPdf,
  vbAbrir:d=>{const s=byId(VBL(),d.id);if(s)vbCarrega(s)},
  vbDup:()=>{vbLeCampos();const v={};VBF.forEach(k=>v[k]=VB[k]);v.nome=(VB.nome||'Simulação')+' (cópia)';const s={id:'op_'+uid(),t:'viab',nome:v.nome,criado:hoje(),v};VBL().push(s);T.save();vbCarrega(s);toast('Cópia criada: ajuste o que quiser')},
  vbDel:(d,t)=>{if(!t.dataset.arm){t.dataset.arm=1;t.textContent='Toque de novo para confirmar a exclusão';return}T.S.op.docs=VBL().filter(s=>s.id!==VB.id);T.save();VB=VB0();T.render(false);toast('Excluída')}});
document.addEventListener('input',e=>{const id=e.target.id||'';if(id.startsWith('vb-')&&id!=='vb-res')vbAtualiza()});


/* ---------- card "Viabilidade de compra" na barra de cima (ao lado de Simulações) ---------- */
let vbCAT='',vbCIN='';
function vbBarra(){
  const bar=document.getElementById('setor')||document.body;
  const todosA=[...bar.querySelectorAll('a')].filter(a=>!a.dataset.viab&&/^#(geral|painel|op|sim)\b/.test(a.getAttribute('href')||''));
  const ref=todosA.find(a=>a.getAttribute('href')==='#sim')||todosA.find(a=>/^Simula/i.test(a.textContent.trim()));
  const refF=ref||todosA[todosA.length-1];if(!refF)return;
  const grid=refF.parentElement;if(!grid)return;
  const links=[...grid.children].filter(a=>a.tagName==='A'&&!a.dataset.viab);
  const ativo=a=>{const c=getComputedStyle(a).backgroundColor;return !!c&&c!=='transparent'&&!/rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(c)};
  const ini=links.find(a=>!ativo(a))||links[links.length-1],atv=links.find(ativo);
  if(atv)vbCAT=atv.style.cssText;if(!ativo(ini))vbCIN=ini.style.cssText;
  const sIni=vbCIN||ini.style.cssText,sAtv=vbCAT||sIni;
  /* cards novos, na ordem: Viabilidade de compra, Previsão de receita — antes de Simulações */
  const CARDS=[['#viab','Viabilidade de compra'],['#receita','Previsão de receita']];
  const MC=CARDS.map(([h,t])=>{let m=grid.querySelector('a[data-viab="'+h+'"]');if(!m){m=document.createElement('a');m.dataset.viab=h;m.href=h;m.textContent=t}return m});
  const okOrdem=ref?(ref.previousElementSibling===MC[1]&&MC[1].previousElementSibling===MC[0]):(grid.lastElementChild===MC[1]&&MC[1].previousElementSibling===MC[0]);
  if(!okOrdem){if(ref){MC.forEach(m=>ref.before(m))}else{MC.forEach(m=>grid.appendChild(m))}}
  const noViab=CARDS.some(c=>c[0]===location.hash);
  const todos=[...grid.children].filter(a=>a.tagName==='A');
  todos.forEach(a=>{if(a.dataset.viab)a.style.cssText=(a.dataset.viab===location.hash)?sAtv:sIni;else if(noViab&&ativo(a))a.style.cssText=sIni;});
  todos.forEach(a=>{a.style.fontSize='12.5px';a.style.padding='9px 3px';a.style.display='flex';a.style.flexDirection='column';a.style.alignItems='center';a.style.justifyContent='center';});
  if(getComputedStyle(grid).display==='grid')grid.style.gridTemplateColumns='repeat('+todos.length+',1fr)';
  else todos.forEach(a=>{a.style.flex='1 1 0'});
}
let vbRaf=0;
new MutationObserver(()=>{if(vbRaf)return;vbRaf=requestAnimationFrame(()=>{vbRaf=0;vbBarra()})}).observe(document.body,{childList:true,subtree:true});
window.addEventListener('hashchange',()=>setTimeout(vbBarra,50));
vbBarra();
})();
