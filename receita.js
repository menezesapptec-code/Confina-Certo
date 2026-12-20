/* ===== Previsão de receita (venda no abate) — módulo separado do TIP Control =====
   Escolhe os animais (por lote / proprietário), projeta peso e data de venda e mostra, por animal e por lote,
   o valor bruto, imposto, antecipação, taxas e o valor líquido. Não altera nenhum dado da fazenda.
   Salvas em  u/{uid}/cfg/op_xxxx  (tipo 'receita'). */
(function(){
'use strict';
const T=window.TIP;
if(!T||!T.pdfNovo)return;
const {fld,selF,kv,head,esc,brl,fmt,fmtData,hoje,addDias,diffDias,impNum,uid,toast,pdfNovo,pontosPeso,VIEWS,ACT}=T;
const DOCS=()=>{const S=T.S;if(!S.op)S.op={docs:[]};if(!S.op.docs)S.op.docs=[];return S.op.docs};
const LISTA=()=>DOCS().filter(x=>x.t==='receita');
const byId=(L,id)=>L.find(x=>x.id===id);
const PF=['gmd','dtV','rc','arroba','frete','abate','acomp','imp','antec'];
const RC0=()=>({id:'',nome:'',lote:'',donos:[],q:'',sel:[],gmd:'',dtV:'',rc:'54',arroba:'',frete:'',abate:'',acomp:'',imp:'1,63',antec:''});
let RC=RC0();
const ativos=()=>T.S.animais.filter(a=>!a.venda);
function candidatos(){
  let A=ativos();if(RC.lote)A=A.filter(a=>a.loteId===RC.lote);
  return A;
}
function filtrados(){
  let A=candidatos();
  if(RC.donos.length)A=A.filter(a=>RC.donos.includes(a.dono||'(sem proprietário)'));
  const q=(RC.q||'').trim().toLowerCase();if(q)A=A.filter(a=>String(a.brinco).toLowerCase().includes(q));
  return A.sort((x,y)=>String(x.brinco).localeCompare(String(y.brinco),'pt-BR',{numeric:true}));
}
const ultPeso=a=>{const P=pontosPeso(a);return P.length?P[P.length-1]:null};
function calc(){
  const n=k=>impNum(RC[k])||0,S=T.S;
  const A=RC.sel.map(id=>byId(S.animais,id)).filter(Boolean);if(!A.length)return null;
  const U=A.map(ultPeso).filter(Boolean);if(!U.length)return {n:A.length,semPeso:true};
  const pMed=U.reduce((s,u)=>s+u.kg,0)/U.length;
  const cont={};U.forEach(u=>cont[u.d]=(cont[u.d]||0)+1);
  const dRef=Object.keys(cont).sort((a,b)=>cont[b]-cont[a]||(a<b?1:-1))[0],nRef=cont[dRef];
  const dtV=RC.dtV;if(!dtV)return {n:A.length,pMed,dRef,nRef,nPeso:U.length,semData:true};
  const dias=Math.max(0,diffDias(dRef,dtV)),pFim=pMed+n('gmd')*dias;
  const carc=pFim*n('rc')/100,arr=carc/15,bruto=arr*n('arroba'),imp=bruto*n('imp')/100,aRec=bruto-imp,ant=aRec*n('antec')/100;
  const N=A.length,freteA=n('frete')/N,abate=n('abate'),acomp=n('acomp');
  const liq=aRec-ant-abate-acomp-freteA;
  return {n:N,nPeso:U.length,pMed,dRef,nRef,dias,pFim,carc,arr,bruto,imp,aRec,ant,abate,acomp,freteA,frete:n('frete'),liq,desemb:imp+ant+abate+acomp+freteA};
}
function resHtml(R){
  if(!R)return '<div class="card empty">Marque os animais que entram na previsão.</div>';
  if(R.semPeso)return '<div class="card empty">Os animais marcados não têm pesagem registrada.</div>';
  if(R.semData)return '<div class="card"><h3>Dados da projeção</h3><div class="kv">'+kv('Animais',R.n)+kv('Peso médio atual',fmt(R.pMed,1)+' kg')+kv('Última pesagem (maioria)',fmtData(R.dRef)+' · '+R.nRef+' de '+R.nPeso)+'</div><p class="note">Informe a data de venda para ver a projeção.</p></div>';
  const q=R.n,pct=x=>fmt(impNum(x)||0,2)+'%';
  const l3=(t,a,b,bold)=>'<tr'+(bold?' style="font-weight:800"':'')+'><td style="text-align:left">'+t+'</td><td>'+a+'</td><td>'+b+'</td></tr>',B=(t,x,bold)=>l3(t,brl(x),brl(x*q),bold),D=(t,x,tot)=>l3(t,'− '+brl(x),'− '+brl(tot==null?x*q:tot));
  return '<div class="card"><h3>Projeção de peso e data</h3><div class="kv">'+kv('Animais',q)+kv('Peso médio atual',fmt(R.pMed,1)+' kg')+kv('Última pesagem da maioria',fmtData(R.dRef)+' ('+R.nRef+' de '+R.nPeso+')')+kv('Dias até a venda',R.dias)+kv('Peso final projetado',fmt(R.pFim,1)+' kg')+kv('Carcaça por animal',fmt(R.arr,2)+' @')+kv('Carcaça do lote',fmt(R.arr*q,1)+' @')+'</div></div>'
   +'<div class="card" style="border:2px solid var(--green)"><small class="mut">Receita líquida prevista (lote)</small><div style="font-size:28px;font-weight:800;color:var(--green)">'+brl(R.liq*q)+'</div>'
   +'<div class="kv">'+kv('Por animal',brl(R.liq))+kv('A desembolsar no abate (lote)',brl(R.desemb*q))+kv('Valor bruto (lote)',brl(R.bruto*q))+'</div></div>'
   +'<div class="card"><h3>Receita e custos da venda</h3><div class="scroll"><table><tr><th style="text-align:left"></th><th>Por animal</th><th>Lote ('+q+')</th></tr>'
   +B('Valor bruto da venda',R.bruto)+D('Imposto sobre a receita ('+pct(RC.imp)+')',R.imp)+B('Valor a receber',R.aRec)+D('Taxa de antecipação ('+pct(RC.antec)+')',R.ant)+D('Taxa de abate',R.abate)+D('Acompanhamento de abate',R.acomp)+D('Frete do lote',R.freteA,R.frete)+B('Valor líquido',R.liq,1)
   +'</table></div></div>'
   +'<div class="card"><h3>A desembolsar no abate</h3><div class="scroll"><table><tr><th style="text-align:left">Item</th><th>Lote</th></tr>'
   +[['Imposto sobre a receita',R.imp*q],['Taxa de antecipação',R.ant*q],['Taxa de abate',R.abate*q],['Acompanhamento de abate',R.acomp*q],['Frete do lote',R.frete]].map(r=>'<tr><td style="text-align:left">'+r[0]+'</td><td>'+brl(r[1])+'</td></tr>').join('')
   +'<tr style="font-weight:800"><td style="text-align:left">Total</td><td>'+brl(R.desemb*q)+'</td></tr></table></div></div>';
}
function listaHtml(){
  const F=filtrados(),S=T.S,sel=new Set(RC.sel);
  return '<div class="mut" style="margin:6px 0">'+F.length+' animal(is) neste filtro · '+RC.sel.length+' marcado(s) para a previsão.</div>'
   +'<div style="max-height:320px;overflow:auto;border:1px solid var(--line,#ddd);border-radius:8px">'
   +(F.slice(0,400).map(a=>{const u=ultPeso(a),l=byId(S.lotes,a.loteId);return '<label class="row" style="cursor:pointer;display:flex;gap:10px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--line,#eee)"><input type="checkbox" data-act="rcTog" data-id="'+a.id+'"'+(sel.has(a.id)?' checked':'')+' style="width:20px;height:20px"><b>'+esc(a.brinco)+'</b><span class="mut" style="flex:1">'+esc(l?l.nome:'sem lote')+' · '+esc(a.dono||'sem proprietário')+'</span><span>'+(u?fmt(u.kg,0)+' kg':'—')+'</span></label>'}).join('')||'<div class="mut" style="padding:12px">Nenhum animal com esse filtro.</div>')+'</div>';
}
function donosHtml(){
  const D=[...new Set(candidatos().map(a=>a.dono||'(sem proprietário)'))].sort();
  return D.map(d=>'<label style="display:inline-flex;gap:6px;align-items:center;margin:4px 12px 4px 0"><input type="checkbox" data-act="rcDono" data-id="'+esc(d)+'"'+(RC.donos.includes(d)?' checked':'')+' style="width:18px;height:18px">'+esc(d)+'</label>').join('');
}
function lerCampos(){PF.concat(['nome','q']).forEach(k=>{const e=document.getElementById('rc-'+k);if(e)RC[k]=e.value})}
function atualiza(){lerCampos();const e=document.getElementById('rc-res');if(e)e.innerHTML=resHtml(calc())}
function refazLista(){const e=document.getElementById('rc-lista');if(e)e.innerHTML=listaHtml();const d=document.getElementById('rc-donos');if(d)d.innerHTML=donosHtml();atualiza()}
VIEWS.receita=()=>{
  const S=T.S,L=S.lotes.filter(l=>!l.fimReal),F=(k,l,o)=>fld('rc-'+k,l,RC[k],o||{}),row=(...a)=>'<div class="cfgrow">'+a.join('')+'</div>',sec=(t,h)=>'<div class="card"><h3>'+t+'</h3>'+h+'</div>';
  const salvas=LISTA().sort((a,b)=>a.criado<b.criado?1:-1);
  const lista=salvas.length?'<div class="card"><h3>Previsões salvas</h3>'+salvas.map(s=>{const sv=RC;const bkp=RC;RC=Object.assign(RC0(),s.v);const R=calc();RC=bkp;return '<div class="row" data-act="rcAbrir" data-id="'+s.id+'" style="cursor:pointer"><div class="g"><b>'+esc(s.nome)+'</b><span>'+fmtData(s.criado)+(R&&R.n?' · '+R.n+' animais':'')+'</span></div><div style="text-align:right">'+(R&&R.liq!=null?'<b>'+brl(R.liq*R.n)+'</b><br><span class="mut" style="font-size:12px">receita líquida do lote</span>':'—')+'</div></div>'}).join('')+'</div>':'';
  return head('Previsão de receita','Simule a receita da venda no abate, por animal e por lote','<div style="display:flex;gap:8px"><button class="btn sm sec" data-act="rcNova">Nova</button><button class="btn sm sec" data-act="rcPdf">PDF</button></div>')
   +(RC.id?'<p class="note" style="margin:0 0 6px">Editando uma previsão salva. Toque em Salvar para atualizar ou em Duplicar para criar uma cópia.</p>':'')
   +sec('Identificação',row(F('nome','Nome da previsão',{txt:1,ph:'Ex.: Lote Rem 4 — venda jan/27'}),'<div></div>'))
   +sec('Animais',row(selF('rc-lote','Lote',L.map(x=>[x.id,x.nome]),RC.lote,'Todos os lotes'),F('q','Buscar brinco',{txt:1}))
     +'<label style="display:block;margin:8px 0 2px;font-size:12px" class="mut">PROPRIETÁRIOS</label><div id="rc-donos">'+donosHtml()+'</div>'
     +'<div style="display:flex;gap:8px;margin:8px 0"><button type="button" class="btn sm sec" data-act="rcTodos">Marcar todos do filtro</button><button type="button" class="btn sm sec" data-act="rcLimpa">Limpar seleção</button></div>'
     +'<div id="rc-lista">'+listaHtml()+'</div>')
   +sec('Venda',row(F('gmd','GMD meta (kg/dia)'),F('dtV','Data de venda',{type:'date'}))+row(F('rc','Rendimento de carcaça (%)'),F('arroba','Valor da @ (R$)')))
   +sec('Taxas e impostos',row(F('frete','Frete do lote (R$)'),F('abate','Taxa de abate (R$/cabeça)'))+row(F('acomp','Acompanhamento de abate (R$/cabeça)'),F('imp','Imposto sobre a receita (%)'))+row(F('antec','Taxa de antecipação (% sobre o valor a receber)'),'<div></div>'))
   +'<div id="rc-res">'+resHtml(calc())+'</div>'
   +'<div class="card"><button class="btn block" data-act="rcSalvar">'+(RC.id?'Salvar alterações':'Salvar previsão')+'</button>'+(RC.id?'<button class="btn block sec" data-act="rcDup" style="margin-top:8px">Duplicar e ajustar</button><button class="btn line block" data-act="rcDel" style="margin-top:8px;color:var(--red)">Excluir previsão</button>':'')+'</div>'
   +lista;
};
function snapshot(){const v={};PF.forEach(k=>v[k]=RC[k]);v.nome=RC.nome.trim();v.lote=RC.lote;v.donos=RC.donos.slice();v.sel=RC.sel.slice();return v}
function carrega(s){RC=Object.assign(RC0(),s.v,{id:s.id,q:''});T.render(false);window.scrollTo(0,0)}
async function pdf(){
  lerCampos();const R=calc();if(!R||!R.liq&&R.liq!==0)return toast('Marque os animais e informe a data de venda');
  toast('Gerando PDF…');const q=R.n,b=brl;
  const P=await pdfNovo('p','Previsão de receita',(RC.nome||'Previsão')+' · venda em '+fmtData(RC.dtV)+' · '+q+' animais');if(!P)return;
  P.kvs([['Receita líquida (lote)',b(R.liq*q)],['Por animal',b(R.liq)],['A desembolsar no abate',b(R.desemb*q)]]);
  P.h('Projeção',11);
  P.tab(['Item','Valor'],[['Animais',String(q)],['Peso médio atual',fmt(R.pMed,1)+' kg'],['Última pesagem da maioria',fmtData(R.dRef)+' ('+R.nRef+' de '+R.nPeso+')'],['Dias até a venda',String(R.dias)],['GMD meta',(RC.gmd||'-')+' kg/dia'],['Peso final projetado',fmt(R.pFim,1)+' kg'],['Rendimento de carcaça',(RC.rc||'-')+'%'],['Carcaça por animal / lote',fmt(R.arr,2)+' @ / '+fmt(R.arr*q,1)+' @'],['Valor da @',(RC.arroba||'-')]],[80,80],['l','r']);
  P.h('Receita e custos da venda',11);
  P.tab(['Item','Por animal','Lote ('+q+')'],[['Valor bruto',b(R.bruto),b(R.bruto*q)],['(−) Imposto sobre a receita ('+(RC.imp||0)+'%)',b(R.imp),b(R.imp*q)],['Valor a receber',b(R.aRec),b(R.aRec*q)],['(−) Taxa de antecipação ('+(RC.antec||0)+'%)',b(R.ant),b(R.ant*q)],['(−) Taxa de abate',b(R.abate),b(R.abate*q)],['(−) Acompanhamento de abate',b(R.acomp),b(R.acomp*q)],['(−) Frete do lote',b(R.freteA),b(R.frete)],['Valor líquido',b(R.liq),b(R.liq*q)]],[84,38,38],['l','r','r']);
  P.save('previsao-receita-'+(RC.nome||'lote').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));
}
Object.assign(ACT,{
  rcNova:()=>{RC=RC0();T.render(false);window.scrollTo(0,0)},
  rcPdf:pdf,
  rcTog:(d,t)=>{const i=RC.sel.indexOf(d.id);if(t.checked){if(i<0)RC.sel.push(d.id)}else if(i>=0)RC.sel.splice(i,1);const c=document.querySelector('#rc-lista .mut');if(c)c.textContent=filtrados().length+' animal(is) neste filtro · '+RC.sel.length+' marcado(s) para a previsão.';atualiza()},
  rcDono:(d,t)=>{const i=RC.donos.indexOf(d.id);if(t.checked){if(i<0)RC.donos.push(d.id)}else if(i>=0)RC.donos.splice(i,1);refazLista()},
  rcTodos:()=>{const ids=new Set(RC.sel);filtrados().forEach(a=>ids.add(a.id));RC.sel=[...ids];refazLista()},
  rcLimpa:()=>{RC.sel=[];refazLista()},
  rcAbrir:d=>{const s=byId(DOCS(),d.id);if(s)carrega(s)},
  rcSalvar:()=>{lerCampos();if(!RC.nome.trim())return toast('Dê um nome à previsão');const v=snapshot();
    if(RC.id){const s=byId(DOCS(),RC.id);Object.assign(s,{nome:v.nome,v})}else{const s={id:'op_'+uid(),t:'receita',nome:v.nome,criado:hoje(),v};DOCS().push(s);RC.id=s.id}
    T.save();T.render(false);toast('Previsão salva')},
  rcDup:()=>{lerCampos();const v=snapshot();v.nome=(RC.nome||'Previsão')+' (cópia)';const s={id:'op_'+uid(),t:'receita',nome:v.nome,criado:hoje(),v};DOCS().push(s);T.save();carrega(s);toast('Cópia criada: ajuste o que quiser')},
  rcDel:(d,t)=>{if(!t.dataset.arm){t.dataset.arm=1;t.textContent='Toque de novo para confirmar a exclusão';return}T.S.op.docs=DOCS().filter(s=>s.id!==RC.id);T.save();RC=RC0();T.render(false);toast('Excluída')}
});
document.addEventListener('input',e=>{const id=e.target.id||'';if(id==='rc-q'){RC.q=e.target.value;refazLista();return}if(id.startsWith('rc-')&&PF.includes(id.slice(3)))atualiza()});
document.addEventListener('change',e=>{if(e.target.id==='rc-lote'){RC.lote=e.target.value;RC.donos=[];T.render(false)}});
})();
