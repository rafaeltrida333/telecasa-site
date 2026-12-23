/* ===== RELATÓRIO ===== */
let vendas=[],fechs=[],unsubV=null,unsubF=null,vendasOn=false,de=hoje(),ate=hoje(),devAberto=null;
const vendDe=v=>String(v.vend||v.por||'');
const perTxt=()=>de===ate?(de===hoje()?'hoje':fdia(de)):fdia(de)+' a '+fdia(ate);
function filtro(){return has('relatorio')?$('rVend').value:(myId||'__ninguem')}
function lista(){const f=filtro(),b=[...vendas].sort((a,b)=>(b.ts||0)-(a.ts||0));return f?b.filter(v=>vendDe(v)===f):b}
function loadVendas(){
 if(unsubV)unsubV();
 const todas=modoLocal||has('relatorio')||has('caixa')||has('clientes')||has('estornar');
 const q=todas?col('vendas').where('dia','>=',de).where('dia','<=',ate):col('vendas').where('vend','==',myId||'-');
 unsubV=q.onSnapshot(s=>{vendas=s.docs.map(d=>({...d.data(),id:d.id})).filter(v=>v.dia>=de&&v.dia<=ate);renderRel()},()=>note('Não foi possível carregar as vendas.'));
 if(unsubF){unsubF();unsubF=null}
 if(has('relatorio')||has('caixa'))unsubF=col('turnos').where('dia','>=',de).where('dia','<=',ate).onSnapshot(s=>{fechs=s.docs.map(d=>({...d.data(),id:d.id}));renderFech()},()=>{});
}
const fatorVenda=v=>{const base=(v.itens||[]).reduce((a,i)=>a+(Number(i.p)||0)*(Number(i.q)||0)-(Number(i.d)||0),0);return base>0?(Number(v.total)||0)/base:0};
function agg(vs){
 const A={total:0,by:{},cnt:{},pr:{},pes:{},cat:{},hora:{},dia:{},sem:[0,0,0,0,0,0,0],itens:0,desc:0,dev:0,ndev:0,lucro:0,semCusto:0,taxa:0};
 Object.keys(PAG).forEach(k=>{A.by[k]=0;A.cnt[k]=0});
 vs.forEach(v=>{const t=Number(v.total)||0;A.total+=t;A.desc+=Number(v.desc)||0;if(v.devolvido){A.dev+=Number(v.devolvido)||0;A.ndev++}
  pagsDe(v).forEach(p=>{if(p.f in A.by){A.by[p.f]+=p.v;A.cnt[p.f]++}A.taxa+=p.v*taxaDe(p.f,p.parc)/100});
  const w=vendDe(v);A.pes[w]=A.pes[w]||{t:0,n:0,i:0};A.pes[w].t+=t;A.pes[w].n++;
  const h=new Date(Number(v.ts)).getHours();A.hora[h]=(A.hora[h]||0)+t;A.dia[v.dia]=(A.dia[v.dia]||0)+t;A.sem[new Date(Number(v.ts)).getDay()]+=t;
  const f=fatorVenda(v);
  (v.itens||[]).forEach(i=>{const k=String(i.c),q=Number(i.q)||0,liq=((Number(i.p)||0)*q-(Number(i.d)||0))*f;A.itens+=i.un==='kg'?1:q;A.pes[w].i+=i.un==='kg'?1:q;
   A.pr[k]=A.pr[k]||{c:k,n:i.n,q:0,t:0,un:i.un};A.pr[k].q+=q;A.pr[k].t+=liq;
   const cat=i.cat||(prods.get(k)||{}).cat||'Sem categoria';A.cat[cat]=(A.cat[cat]||0)+liq;
   const cu=custoDe(k);if(cu==null)A.semCusto+=i.un==='kg'?1:q;else A.lucro+=liq-cu*q})});
 A.total=r2(A.total);A.prods=Object.values(A.pr).sort((a,b)=>b.t-a.t);return A;
}
const comissaoDe=id=>Math.max(0,Number((equipe[id]||{}).comissao)||0);
function barras(el,pares){const mx=Math.max(1,...pares.map(p=>p[1]));el.innerHTML=pares.map(([l,v])=>`<div title="${esc(l)}: ${brl(v)}"><em>${v?Math.round(v).toLocaleString('pt-BR'):''}</em><i style="height:${(v/mx*100).toFixed(1)}%"></i><span>${esc(l)}</span></div>`).join('')}
function renderRel(){
 if(!can('relatorio'))return;
 const todos=has('relatorio'),f=filtro(),vs=lista(),A=agg(vs);
 $('rVendBox').hidden=!todos||modoLocal;
 if(todos&&!modoLocal){const ids=[...new Set(vendas.map(vendDe).filter(Boolean))];if(f&&!ids.includes(f))ids.push(f);
  const cur=$('rVend').value;$('rVend').innerHTML='<option value="">Todas as pessoas</option>'+ids.map(i=>`<option value="${esc(i)}" data-uid="${esc(i)}">…</option>`).join('');$('rVend').value=cur;fillNames($('rVend'))}
 $('rTit').innerHTML=(!todos?'Suas vendas':f?'Vendas de '+quem(f):'Vendas')+' · '+esc(perTxt());
 $('rTot').textContent=brl(A.total);$('rN').textContent=vs.length;$('rNi').textContent=A.itens+' ite'+(A.itens===1?'m':'ns')+' vendidos';$('rTk').textContent=vs.length?brl(A.total/vs.length):'—';
 $('rDs').textContent=brl(A.desc);$('rDsS').textContent=A.desc&&A.total?pct(A.desc/(A.total+A.desc)*100)+' do valor cheio':'';
 $('rDv').textContent=brl(A.dev);$('rDvS').textContent=A.ndev?A.ndev+' venda'+(A.ndev>1?'s':'')+' com devolução':'';
 // comissão própria
 const meuCom=myId&&!isAdm?comissaoDe(myId):0;$('rComBox').hidden=!(has('meu')&&meuCom>0);
 if(meuCom>0){const mv=vendas.filter(v=>vendDe(v)===myId).reduce((a,v)=>a+(Number(v.total)||0),0);$('rCom').textContent=brl(mv*meuCom/100);$('rComS').textContent=pct(meuCom)+' de '+brl(mv)+' vendidos'}
 $('rPag').innerHTML=Object.keys(PAG).map(k=>{const pc=A.total?A.by[k]/A.total*100:0;return `<div class="prow"><div class="pl"><b>${PAG[k]}</b><span class="mute">${A.cnt[k]} pagamento${A.cnt[k]===1?'':'s'}</span></div><div class="pbar"><i style="width:${pc.toFixed(1)}%"></i></div><div class="pv2 num">${brl(A.by[k])}<small>${pc.toFixed(0)}%</small></div></div>`}).join('');
 // por vendedor + comissão
 $('rPesBox').hidden=!todos||modoLocal;
 if(todos&&!modoLocal){const B=agg(vendas),pk=Object.keys(B.pes).sort((a,b)=>B.pes[b].t-B.pes[a].t);
  $('rPes').innerHTML=pk.length?pk.map(k=>{const P=B.pes[k],pc=B.total?P.t/B.total*100:0,cm=comissaoDe(k);return `<div class="prow"><div class="pl"><b>${quem(k)}</b><span class="mute">${P.n} venda${P.n===1?'':'s'} · ${P.i} ite${P.i===1?'m':'ns'}</span>${k?`<button type="button" data-fv="${esc(k)}">${f===k?'Ver todos':'Ver o que vendeu'}</button>`:''}</div><div class="pbar"><i style="width:${pc.toFixed(1)}%"></i></div><div class="pv2 num">${brl(P.t)}<small>${cm?'Comissão '+pct(cm)+': '+brl(P.t*cm/100):pc.toFixed(0)+'%'}</small></div></div>`}).join(''):'<p class="empty">Nenhuma venda no período.</p>'}
 // dono: taxas e lucro
 if(can('custo')){
  const rows=['debito','credito','pix','dinheiro'],tx={};let tt=0;
  rows.forEach(k=>{tx[k]=0});vs.forEach(v=>pagsDe(v).forEach(p=>{const t=r2(p.v*taxaDe(p.f,p.parc)/100);tx[p.f]=(tx[p.f]||0)+t;tt+=t}));
  $('rTax').innerHTML=rows.map(k=>`<tr><td>${PAG[k]}</td><td class="r num">${brl(A.by[k])}</td><td class="r num">${tx[k]?'− '+brl(tx[k]):'—'}</td><td class="r num">${brl(A.by[k]-tx[k])}</td></tr>`).join('')+`<tr><td><b>Total</b></td><td class="r num"><b>${brl(A.total)}</b></td><td class="r num"><b>${tt?'− '+brl(tt):'—'}</b></td><td class="r num"><b>${brl(A.total-tt)}</b></td></tr>`;
  $('rLu').textContent=vs.length?brl(A.lucro-tt):'—';
  $('rLuS').textContent=vs.length?'já descontadas as taxas'+(A.semCusto?' · '+A.semCusto+' ite'+(A.semCusto>1?'ns':'m')+' sem valor pago fora da conta':''):'';
 }
 // gráficos
 const hs=Object.keys(A.hora).map(Number),h0=Math.min(7,...hs),h1=Math.max(21,...hs);
 barras($('gHora'),Array.from({length:h1-h0+1},(_,i)=>[(h0+i)+'h',A.hora[h0+i]||0]));
 const dias=Math.round((new Date(ate)-new Date(de))/864e5)+1;
 if(dias>1&&dias<=31){$('gDiaT').textContent='Movimento por dia';const arr=[];for(let i=0;i<dias;i++){const d=new Date(de+'T12:00:00');d.setDate(d.getDate()+i);const k=ymd(d);arr.push([fdm(k),A.dia[k]||0])}barras($('gDia'),arr)}
 else{$('gDiaT').textContent='Movimento por dia da semana';barras($('gDia'),['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((l,i)=>[l,A.sem[i]]))}
 // mais e menos vendidos
 $('rProd').innerHTML=A.prods.length?A.prods.slice(0,15).map(p=>`<tr><td>${esc(p.n)}</td><td class="r num">${qtxt(r3(p.q),p.un)}</td><td class="r num">${brl(p.t)}</td></tr>`).join(''):'<tr><td colspan="3" class="empty">Nenhum produto vendido no período.</td></tr>';
 const menos=[...prods.values()].filter(p=>(Number(p.estoque)||0)>0).map(p=>({p,q:(A.pr[String(p.codigo)]||{q:0}).q})).sort((a,b)=>a.q-b.q||nomeP(a.p).localeCompare(nomeP(b.p),'pt-BR')).slice(0,15);
 $('rMenos').innerHTML=menos.length?menos.map(x=>`<tr><td>${esc(nomeP(x.p))}</td><td class="r num ${x.q?'':'low'}">${qtxt(r3(x.q),x.p.un)}</td><td class="r num">${qtxt(Number(x.p.estoque)||0,x.p.un)}</td></tr>`).join(''):'<tr><td colspan="3" class="empty">Sem produtos em estoque.</td></tr>';
 const cats=Object.entries(A.cat).sort((a,b)=>b[1]-a[1]),ct=cats.reduce((a,c)=>a+c[1],0);
 $('rCat').innerHTML=cats.length?cats.map(([c,t])=>{const pc=ct?t/ct*100:0;return `<div class="prow"><div class="pl"><b>${esc(c)}</b></div><div class="pbar"><i style="width:${pc.toFixed(1)}%"></i></div><div class="pv2 num">${brl(t)}<small>${pc.toFixed(0)}%</small></div></div>`}).join(''):'<p class="empty">Nenhuma venda no período.</p>';
 renderVendas(vs);
 fillNames($('rTit'));fillNames($('rPes'));
}
function renderVendas(vs){
 const est=has('estornar'),varios=de!==ate;
 $('rVen').innerHTML=vs.length?vs.map(v=>{const its=(v.itens||[]);return `<tr><td class="num">${varios?esc(fdm(v.dia))+' ':''}${esc(v.hora)}</td><td>${v.cliente?'<b>'+esc(v.cliente)+'</b><br>':''}${its.map(i=>esc(qx(i.q,i.un))+esc(i.n)).join(', ')}${v.desc?'<br><span class="sub">Desconto −'+brl(v.desc)+'</span>':''}${v.devolvido?'<br><span class="low">Devolvido −'+brl(v.devolvido)+'</span>':''}</td><td>${esc(pagTxt(v))}${modoLocal?'':'<div class="sub">Vendedor: '+quem(vendDe(v))+(v.por&&v.por!==vendDe(v)?' · Caixa: '+quem(v.por):'')+'</div>'}</td><td class="r num"><b>${brl(v.total)}</b></td><td class="r"><button type="button" data-cp="${esc(v.id)}">Comprovante</button>${est?` <button type="button" data-dv="${esc(v.id)}">Devolver</button> <button type="button" data-est="${esc(v.id)}">Estornar</button>`:''}</td></tr>${devAberto===v.id?`<tr><td colspan="5">${formDev(v)}</td></tr>`:''}${compAberto===v.id?`<tr><td colspan="5"><div class="comp" id="compRel"></div></td></tr>`:''}`}).join(''):'<tr><td colspan="5" class="empty">Nenhuma venda no período.</td></tr>';
 if(compAberto){const v=vendas.find(x=>x.id===compAberto),b=$('compRel');if(v&&b)mostraComp(v,b)}
 fillNames($('rVen'));
}
let compAberto=null;
function formDev(v){return `<div class="dev"><b>Devolver itens desta venda</b><div class="sub">Informe quanto de cada item o cliente está devolvendo. O estoque volta e o valor sai das vendas.</div>${(v.itens||[]).map((i,k)=>`<div class="srow" style="margin-top:6px"><input data-dq="${k}" inputmode="decimal" placeholder="0" aria-label="Quantidade a devolver"><span>de ${esc(qtxt(i.q,i.un))} · ${esc(i.n)}</span></div>`).join('')}<div class="srow" style="margin-top:8px"><input id="devMot" placeholder="Motivo (opcional)"><button type="button" class="red" data-dvok="${esc(v.id)}">Confirmar devolução</button></div><div class="msg" id="msgDev"></div></div>`}
async function devolver(v){
 const qs=$$('[data-dq]',$('rVen')).map(i=>r3(num(i.value)||0));
 const its=(v.itens||[]).map(i=>({...i}));let ok=false;
 for(let k=0;k<its.length;k++){if(qs[k]<0||qs[k]>its[k].q+0.0005){msg('msgDev','Quantidade maior que a vendida.',false);return}if(qs[k]>0)ok=true}
 if(!ok){msg('msgDev','Informe ao menos um item.',false);return}
 const f=fatorVenda(v);let valor=0;const dev=[];
 its.forEach((i,k)=>{const qd=qs[k];if(!qd)return;const un=((i.p*i.q)-(i.d||0))/i.q;valor+=un*qd*f;dev.push({c:i.c,n:i.n,q:qd,un:i.un});const nq=r3(i.q-qd);i.d=r2((i.d||0)*(nq/i.q));i.q=nq});
 valor=r2(Math.min(valor,Number(v.total)||0));
 const novos=its.filter(i=>i.q>0.0005),total=r2((Number(v.total)||0)-valor);
 const reg={ts:Date.now(),valor,itens:dev,motivo:($('devMot').value||'').slice(0,120)};if(myId)reg.por=myId;
 try{
  await col('vendas').doc(v.id).update({itens:novos,total,subtotal:r2(novos.reduce((a,i)=>a+i.p*i.q,0)),devolvido:r2((Number(v.devolvido)||0)+valor),devs:[...(v.devs||[]),reg]});
  for(const d of dev)await mexeEstoque(d.c,d.q,{tipo:'devolucao',motivo:'Venda de '+fdia(v.dia)+' '+(v.hora||'')+(reg.motivo?' · '+reg.motivo:'')}).catch(()=>{});
  const din=pagsDe(v).filter(p=>p.f==='dinheiro').reduce((a,p)=>a+p.v,0),dinDev=v.total?r2(valor*din/v.total):0;
  if(dinDev>0&&turno&&turno.aberto){const m={tipo:'devolucao',valor:dinDev,motivo:'Devolução de cliente',ts:Date.now(),dia:hoje(),turno:turno.id};if(myId)m.por=myId;await col('caixamov').add(m);if(gav)await moverGav({},decompor(cents(dinDev),gav).m)}
  if(v.cliId){const c=clientes.find(x=>x.id===v.cliId);if(c)col('clientes').doc(c.id).update({gasto:r2(Math.max(0,(Number(c.gasto)||0)-valor))}).catch(()=>{})}
  devAberto=null;msg('msgRel','Devolução de '+brl(valor)+' registrada. Devolva ao cliente pela mesma forma de pagamento'+(dinDev>0?' ('+brl(dinDev)+' em dinheiro sai da gaveta)':'')+'.',true);renderRel();
 }catch(e){msg('msgDev','Não foi possível registrar a devolução.',false)}
}
async function estornar(v){
 try{await col('vendas').doc(v.id).delete();
  if(v.gaveta&&gav&&has('caixa'))await moverGav(v.gaveta.troco||{},v.gaveta.rec||{}).catch(()=>{});
  for(const i of v.itens||[])await mexeEstoque(String(i.c),Number(i.q)||0,{tipo:'estorno',motivo:'Venda de '+fdia(v.dia)+' '+(v.hora||'')}).catch(()=>{});
  if(v.cliId){const c=clientes.find(x=>x.id===v.cliId);if(c)col('clientes').doc(c.id).update({compras:Math.max(0,(Number(c.compras)||0)-1),gasto:r2(Math.max(0,(Number(c.gasto)||0)-(Number(v.total)||0)))}).catch(()=>{})}
  msg('msgRel','Venda estornada e estoque devolvido.',true)}catch(err){note('Não foi possível estornar a venda.')}
}
$('rVen').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const v=vendas.find(x=>x.id===(b.dataset.est||b.dataset.dv||b.dataset.cp||b.dataset.dvok));
 if(b.dataset.cp){compAberto=compAberto===b.dataset.cp?null:b.dataset.cp;devAberto=null;renderVendas(lista());return}
 if(!v||!has('estornar'))return;
 if(b.dataset.dv){devAberto=devAberto===v.id?null:v.id;compAberto=null;renderVendas(lista());return}
 if(b.dataset.dvok){devolver(v);return}
 if(b.dataset.est)twoStep(b,'Confirmar estorno?',()=>estornar(v));
});
function renderFech(){
 $('rFechBox').hidden=!(has('relatorio')||has('caixa'))||modoLocal&&!fechs.length;
 const arr=[...fechs].sort((a,b)=>(b.fim||0)-(a.fim||0));
 $('rFech').innerHTML=arr.length?arr.map(t=>{const d=Number(t.diferenca)||0;return `<tr><td class="num">${esc(fdh(t.inicio))} – ${esc(fh(t.fim))}</td><td>${quem(t.abertoPor)}${t.fechadoPor&&t.fechadoPor!==t.abertoPor?' / '+quem(t.fechadoPor):''}</td><td class="r num">${brl(t.esperado)}</td><td class="r num">${brl(t.contado)}</td><td class="r num ${Math.abs(d)<0.005?'ok':'low'}">${Math.abs(d)<0.005?'OK':(d>0?'+':'')+brl(d)}</td></tr>`}).join(''):'<tr><td colspan="5" class="empty">Nenhum caixa fechado no período.</td></tr>';
 fillNames($('rFech'));
}
$('rPes').addEventListener('click',e=>{const b=e.target.closest('button[data-fv]');if(!b)return;$('rVend').value=$('rVend').value===b.dataset.fv?'':b.dataset.fv;renderRel();scrollTo({top:0,behavior:'smooth'})});
$('rVend').addEventListener('change',renderRel);
function setPeriodo(p){
 const d=new Date(),y=d.getFullYear(),m=d.getMonth();
 if(p==='hoje'){de=ate=hoje()}else if(p==='ontem'){de=ate=ymd(new Date(y,m,d.getDate()-1))}
 else if(p==='7d'){de=ymd(new Date(y,m,d.getDate()-6));ate=hoje()}else if(p==='mes'){de=ymd(new Date(y,m,1));ate=hoje()}
 else if(p==='mesp'){de=ymd(new Date(y,m-1,1));ate=ymd(new Date(y,m,0))}
 $('de').value=de;$('ate').value=ate;$$('#rPres button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pr===p));
 if(vendasOn)loadVendas();
}
$('rPres').addEventListener('click',e=>{const b=e.target.closest('button[data-pr]');if(b)setPeriodo(b.dataset.pr)});
const onData=()=>{let a=$('de').value,b=$('ate').value;if(!a||!b)return;if(a>b)[a,b]=[b,a];de=a;ate=b;$$('#rPres button').forEach(x=>x.setAttribute('aria-pressed','false'));if(vendasOn)loadVendas()};
$('de').addEventListener('change',onData);$('ate').addEventListener('change',onData);

/* taxas (dono) */
$('txParc').innerHTML=Array.from({length:11},(_,i)=>`<label>Crédito ${i+2}x (%)<input class="tx" data-k="c${i+2}" inputmode="decimal" placeholder="0,00"></label>`).join('');
function setTaxas(o){o=o||{};let cr=o.credito;if(typeof cr==='number')cr={1:cr};taxas={debito:Number(o.debito)||0,pix:Number(o.pix)||0,credito:cr&&typeof cr==='object'?cr:{}};
 $$('.tx').forEach(i=>{if(document.activeElement===i)return;const k=i.dataset.k,v=k[0]==='c'?Number(taxas.credito[k.slice(1)])||0:taxas[k];i.value=v?String(v).replace('.',','):''});renderRel()}
$$('.tx').forEach(i=>i.addEventListener('change',async()=>{
 const v=i.value.trim()?num(i.value):0;if(!(v>=0&&v<100)){msg('msgTx','Taxa inválida. Use por exemplo 1,99.',false);return}
 const k=i.dataset.k,n={debito:taxas.debito,pix:taxas.pix,credito:{...taxas.credito}};if(k[0]==='c')n.credito[k.slice(1)]=v;else n[k]=v;
 try{await col('privado').doc('taxas').set(n);setTaxas(n);msg('msgTx','Taxas salvas.',true)}catch(e){msg('msgTx','Não foi possível salvar as taxas.',false)}
}));

/* copiar e exportar */
$('copiar').onclick=async()=>{
 const vs=lista(),A=agg(vs),todos=has('relatorio'),f=filtro(),B=agg(vendas);
 const nm=await nomes([...new Set([...Object.keys(B.pes),f].filter(x=>x&&x!=='__ninguem'))]);
 let t=['*Relatório de vendas — '+perTxt()+'*'+(todos&&f?' — '+(nm[f]||''):!todos?' — suas vendas':''),'Total vendido: '+brl(A.total),'Vendas: '+vs.length+' ('+A.itens+' itens) · Ticket médio: '+(vs.length?brl(A.total/vs.length):'—')];
 if(A.desc)t.push('Descontos: '+brl(A.desc));if(A.dev)t.push('Devoluções: '+brl(A.dev));
 t.push('',...Object.keys(PAG).map(k=>PAG[k]+': '+brl(A.by[k])));
 if(todos&&!f&&!modoLocal){t.push('','*Por vendedor:*',...Object.keys(B.pes).sort((a,b)=>B.pes[b].t-B.pes[a].t).map(k=>(nm[k]||'Sem nome')+': '+brl(B.pes[k].t)+' ('+B.pes[k].n+' vendas)'+(comissaoDe(k)?' · comissão '+brl(B.pes[k].t*comissaoDe(k)/100):'')))}
 t.push('','*Mais vendidos:*',...A.prods.slice(0,10).map(p=>qx(p.q,p.un)+p.n+' — '+brl(p.t)));
 if(can('custo'))t.push('','Taxas da maquininha: '+brl(A.taxa),'Valor líquido: '+brl(A.total-A.taxa),'Lucro estimado: '+$('rLu').textContent);
 t=t.join('\n');
 try{await navigator.clipboard.writeText(t);msg('msgRel','Relatório copiado. Cole no WhatsApp ou onde quiser.',true)}
 catch(e){$('copyOut').innerHTML='<textarea class="copybox" readonly></textarea>';const ta=$('copyOut').querySelector('textarea');ta.value=t;ta.select()}
};
async function linhasVendas(vs){
 const ids=[...new Set(vs.flatMap(v=>[vendDe(v),v.por]).filter(Boolean))],nm=await nomes(ids);
 const V=vs.map(v=>({data:fdia(v.dia),hora:v.hora||'',cliente:v.cliente||'',vendedor:nm[vendDe(v)]||'',caixa:nm[v.por]||'',itens:(v.itens||[]).map(i=>qx(i.q,i.un)+i.n).join('; '),subtotal:Number(v.subtotal)||'',desconto:Number(v.desc)||0,devolvido:Number(v.devolvido)||0,total:Number(v.total)||0,pagamento:pagTxt(v)}));
 const I=vs.flatMap(v=>(v.itens||[]).map(i=>({data:fdia(v.dia),hora:v.hora||'',codigo:i.c,produto:i.n,categoria:i.cat||'',quantidade:Number(i.q)||0,preco:Number(i.p)||0,desconto:Number(i.d)||0,total:r2((Number(i.p)||0)*(Number(i.q)||0)-(Number(i.d)||0)),vendedor:nm[vendDe(v)]||''})));
 return[V,I];
}
$('expVendas').onclick=async()=>{const vs=lista().slice().reverse(),[V,I]=await linhasVendas(vs);baixarXLSX('vendas-'+de+(de!==ate?'-a-'+ate:'')+'.xlsx',[['Vendas',V],['Itens vendidos',I]],'msgRel')};
