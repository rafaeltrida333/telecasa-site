/* ===== CAIXA ===== */
const scan=$('scan');
let cart=[],descVenda=0,pedAtual=null,forma=null,pags=[],rec=null,abertos=[],ultimaVenda=null;
let gav=null,gavMeta={},turno=null,vendasTurno=[],movsTurno=[],unsubVT=null,unsubMT=null;

const subtotal=()=>r2(cart.reduce((a,i)=>a+i.p*i.q,0));
const descItens=()=>r2(cart.reduce((a,i)=>a+(Number(i.d)||0),0));
const totalV=()=>Math.max(0,r2(subtotal()-descItens()-descVenda));
const nItensQ=its=>its.reduce((a,i)=>a+(i.un==='kg'?1:(Number(i.q)||0)),0);
function limiteOk(dItens,dVenda){const st=subtotal();if(!st)return true;const p=(dItens+dVenda)/st*100;return p<=descMax()+0.0001}

function showLcd(n,p,s,foto){$('lcdN').textContent=n;$('lcdP').textContent=p==null?'—':brl(p);$('lcdS').textContent=s||' ';
 const f=$('lcdF');if(okImg(foto)){f.src=foto;f.hidden=false}else{f.hidden=true;f.removeAttribute('src')}
 const l=$('lcd');l.classList.remove('flash');void l.offsetWidth;l.classList.add('flash')}
const limpaAux=()=>{$('sugs').innerHTML='';$('novo').innerHTML='';$('pesoBox').innerHTML='';$('msgCx').textContent=''};

function addCart(p,q){
 if(p.un==='kg'&&q==null){pedePeso(p);return}
 const c=String(p.codigo);let it=cart.find(i=>i.c===c);
 if(it&&p.un!=='kg')it.q++;else if(it)it.q=r3(it.q+q);else{it={c,n:nomeP(p),p:Number(p.preco)||0,q:p.un==='kg'?r3(q):1,un:p.un==='kg'?'kg':'un',cat:p.cat||'',d:0};cart.push(it)}
 const e=Number(p.estoque);
 showLcd(it.n,p.un==='kg'?r2(it.p*it.q):it.p,(p.un==='kg'?qtxt(it.q,'kg')+' × '+brl(it.p)+'/kg':'Qtd na venda: '+it.q)+(isFinite(e)?' · Restam no estoque: '+qtxt(r3(e-it.q),p.un):''),p.foto);
 limpaAux();renderCart();scan.focus();
}
function pedePeso(p){
 limpaAux();showLcd(nomeP(p),p.preco,'Preço por kg · informe o peso',p.foto);
 $('pesoBox').innerHTML=`<form class="peso" id="fPeso"><b>${esc(nomeP(p))}</b> — ${brl(p.preco)}/kg<div class="srow" style="margin-top:8px"><input id="pesoV" inputmode="decimal" placeholder="Peso em kg, ex.: 0,350" aria-label="Peso em kg"><button class="red">Adicionar</button><button type="button" id="pesoX">Cancelar</button></div><div class="sub" id="pesoT"></div></form>`;
 $('pesoV').focus();
 $('pesoV').oninput=()=>{const k=num($('pesoV').value);$('pesoT').textContent=k>0?'Valor: '+brl(r2(k*p.preco)):''};
 $('fPeso').onsubmit=e=>{e.preventDefault();const k=num($('pesoV').value);if(!(k>0)){$('pesoT').textContent='Informe o peso.';return}addCart(p,r3(k))};
 $('pesoX').onclick=()=>{$('pesoBox').innerHTML='';scan.focus()};
}
function lookup(v){
 limpaAux();
 const p=prods.get(v);if(p){addCart(p);return}
 if(/[a-zà-ú]/i.test(v)){
  const q=v.toLowerCase();
  const ab=has('caixa')?abertos.filter(o=>String(o.cliente||'').toLowerCase().includes(q)).slice(0,5):[];
  const m=[...prods.values()].filter(x=>nomeP(x).toLowerCase().includes(q)).slice(0,8);
  if(ab.length||m.length){
   $('sugs').innerHTML=(ab.length?'<div class="sub">Pedidos de clientes:</div>'+ab.map(o=>`<button type="button" class="ped" data-ab="${esc(o.id)}"><span><b>Pedido de ${esc(o.cliente)}</b> — ${nItensQ(o.itens||[])} ite${nItensQ(o.itens||[])===1?'m':'ns'} · <b>${brl(o.total)}</b></span></button>`).join(''):'')+(m.length?'<div class="sub" style="margin-top:6px">Produtos com “'+esc(v)+'”:</div>'+m.map(x=>`<button type="button" data-c="${esc(x.codigo)}">${thumb(x.foto)}<span>${esc(nomeP(x))} — <b>${brl(x.preco)}${x.un==='kg'?'/kg':''}</b></span></button>`).join(''):'');
   if(ab.length===1&&!m.length)loadPedido(ab[0].id);
   return}
  showLcd('Nada encontrado para “'+v+'”',null,'');return}
 if(!has('estoque')){showLcd('Produto não cadastrado',null,v+' · Chame o gerente para cadastrar.');return}
 showNovo(v);
}
function showNovo(c){
 showLcd('Código não cadastrado',null,c);let foto=null;
 $('novo').innerHTML=`<form class="new" id="fNovo" autocomplete="off"><b>Produto não cadastrado: ${esc(c)}</b><div class="sub">Cadastre agora e ele entra na venda.</div><div class="grid3"><label>Nome<input id="nN" required></label><label>Preço (R$)<input id="nP" inputmode="decimal" required placeholder="0,00"></label><label>Estoque atual<input id="nQ" inputmode="decimal" placeholder="0"></label><label>Vendido por<select id="nU"><option value="un">Unidade</option><option value="kg">Peso (kg)</option></select></label></div><div class="acts"><label class="pick">Tirar foto<input type="file" class="nF" accept="image/*" capture="environment"></label><label class="pick">Galeria<input type="file" class="nF" accept="image/*"></label><img id="nPv" class="th" alt="" hidden style="width:56px;height:56px"></div><div class="acts"><button class="red">Cadastrar e adicionar</button><button type="button" id="nX">Cancelar</button></div><div class="msg" id="nMsg"></div></form>`;
 $('nN').focus();
 $$('#fNovo .nF').forEach(inp=>inp.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{foto=await lerFoto(f);$('nPv').src=foto;$('nPv').hidden=false}catch(err){msg('nMsg','Não foi possível ler essa foto.',false)}});
 $('fNovo').onsubmit=async e=>{e.preventDefault();const preco=r2(num($('nP').value));
  if(!(preco>=0)){msg('nMsg','Preço inválido.',false);return}
  const p={codigo:c,nome:$('nN').value.trim(),preco,estoque:r3(num($('nQ').value)||0),un:$('nU').value,ts:Date.now()};if(foto)p.foto=foto;
  try{await col('produtos').doc(pid(c)).set(p);addMov({tipo:'cadastro',c,n:p.nome,delta:p.estoque,antes:0,depois:p.estoque,motivo:'Cadastrado no caixa'});prods.set(c,p);addCart(p)}catch(err){msg('nMsg','Não foi possível salvar o produto.',false)}};
 $('nX').onclick=()=>{$('novo').innerHTML='';scan.focus()};
}
function renderRapidos(){
 const r=[...prods.values()].filter(p=>p.rapido).sort((a,b)=>nomeP(a).localeCompare(nomeP(b),'pt-BR')).slice(0,24);
 $('rapidos').innerHTML=r.map(p=>`<button type="button" data-c="${esc(p.codigo)}">${thumb(p.foto)}<span>${esc(nomeP(p))}</span><b>${brl(p.preco)}${p.un==='kg'?'/kg':''}</b></button>`).join('');
}

/* ----- carrinho ----- */
let descAberto=-1;
function renderCart(){
 $('cart').innerHTML=cart.length?cart.map((i,k)=>`<li>${thumb((prods.get(i.c)||{}).foto)}<div><div class="nm">${esc(i.n)}</div><div class="sub">${brl(i.p)}${i.un==='kg'?'/kg':' cada'}</div></div>
  <div class="qty">${i.un==='kg'?`<input class="num" data-kg="${k}" inputmode="decimal" value="${virg(i.q,3)}" aria-label="Peso em kg"><button type="button" data-x="${k}" aria-label="Remover">×</button>`:`<button type="button" data-a="-1" data-k="${k}" aria-label="Diminuir">−</button><span>${i.q}</span><button type="button" data-a="1" data-k="${k}" aria-label="Aumentar">+</button>`}</div>
  <div class="tot num">${brl(r2(i.p*i.q-(i.d||0)))}</div>
  <div class="ln2">${i.d?`<span class="dsc">Desconto −${brl(i.d)}</span>`:''}${descAberto===k?`<input data-dv="${k}" inputmode="decimal" placeholder="0" aria-label="Desconto no item"><select data-dt="${k}" aria-label="Tipo"><option value="p">%</option><option value="r">R$</option></select><button type="button" data-dok="${k}">Aplicar</button>`:`<button type="button" data-dop="${k}">${i.d?'Mudar desconto':'Desconto'}</button>`}</div></li>`).join(''):'<li class="empty" style="display:block">Nenhum produto na venda. Bipe um código'+(has('caixa')?' ou digite o nome do cliente para puxar o pedido.':'.')+'</li>';
 const n=nItensQ(cart),st=subtotal(),di=descItens(),t=totalV();
 $('total').textContent=brl(t);$('nItens').textContent=n?n+(n>1?' itens':' item'):'Nenhum item';
 $('subt').textContent=di+descVenda>0?'Subtotal '+brl(st)+' · Descontos −'+brl(di+descVenda):'';
 $('descInfo').textContent=(descVenda?'Desconto na venda: −'+brl(descVenda)+'. ':'')+(descMax()<100?'Seu limite: '+pct(descMax())+' do total.':'');
 $('pedInfo').innerHTML=pedAtual?`<div class="pedinfo"><span>Pedido de <b>${esc(pedAtual.cliente)}</b>${pedAtual.vend?' · lançado por '+quem(pedAtual.vend):''}</span><button type="button" id="pedDel">Excluir pedido</button></div>`:'';
 if(pedAtual)fillNames($('pedInfo'));
 $('enviar').hidden=!has('vender')||!!pedAtual;$('enviar').disabled=!cart.length;
 if(pags.length&&restante()<0)pags=[];
 renderPags();
}
$('cart').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.k!=null){const i=cart[+b.dataset.k];if(!i)return;i.q+=+b.dataset.a;if(i.q<=0){cart.splice(+b.dataset.k,1);descAberto=-1}else if(i.d>i.p*i.q)i.d=r2(i.p*i.q);renderCart();return}
 if(b.dataset.x!=null){cart.splice(+b.dataset.x,1);descAberto=-1;renderCart();return}
 if(b.dataset.dop!=null){descAberto=+b.dataset.dop;renderCart();const inp=$('cart').querySelector('[data-dv]');if(inp)inp.focus();return}
 if(b.dataset.dok!=null){const k=+b.dataset.dok,i=cart[k],v=num($('cart').querySelector('[data-dv]').value)||0,t=$('cart').querySelector('[data-dt]').value;
  const d=r2(Math.min(i.p*i.q,t==='p'?i.p*i.q*v/100:v));
  if(!limiteOk(descItens()-(i.d||0)+d,descVenda)){msg('msgCx','Desconto acima do seu limite ('+pct(descMax())+'). Chame o gerente.',false);return}
  i.d=d>0?d:0;descAberto=-1;msg('msgCx','');renderCart()}
});
$('cart').addEventListener('change',e=>{const k=e.target.dataset.kg;if(k==null)return;const v=num(e.target.value);if(v>0){cart[+k].q=r3(v);if(cart[+k].d>cart[+k].p*cart[+k].q)cart[+k].d=0}renderCart()});
$('descOk').onclick=()=>{const v=num($('descV').value)||0,t=$('descT').value,base=r2(subtotal()-descItens());
 const d=r2(Math.min(base,t==='p'?base*v/100:v));
 if(!limiteOk(descItens(),d)){msg('msgCx','Desconto acima do seu limite ('+pct(descMax())+'). Chame o gerente.',false);return}
 descVenda=d>0?d:0;$('descV').value='';msg('msgCx',descVenda?'Desconto de '+brl(descVenda)+' aplicado.':'Desconto removido.',true);renderCart()};

/* ----- pagamento ----- */
const pagoParcial=()=>r2(pags.reduce((a,p)=>a+p.v,0));
const restante=()=>r2(totalV()-pagoParcial());
function finPags(){const r=restante(),l=pags.map(p=>({...p}));if(r>0.004&&forma)l.push({f:forma,v:r,...(forma==='credito'?{parc:+$('parc').value||1}:{})});return l}
const devidoDin=()=>r2(finPags().filter(p=>p.f==='dinheiro').reduce((a,p)=>a+p.v,0));
function setForma(f){forma=f;$$('#pay button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===f));$('parcBox').hidden=f!=='credito';renderPags()}
function renderPags(){
 $('pagsList').innerHTML=pags.length?pags.map((p,k)=>`<div><span>${PAGC[p.f]}${p.parc>1?' '+p.parc+'x':''} · <b>${brl(p.v)}</b></span><button type="button" data-rp="${k}">Remover</button></div>`).join('')+`<div><span>Falta pagar: <b>${brl(restante())}</b></span></div>`:'';
 const din=finPags().some(p=>p.f==='dinheiro');$('dinBox').hidden=!din;
 if(din){$('recebLbl').textContent='Quanto o cliente entregou em dinheiro? (a pagar em dinheiro: '+brl(devidoDin())+')'}
 troco();
}
$('pay').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b){setForma(b.dataset.p);if(forma==='dinheiro')$('receb').focus()}});
$('parc').innerHTML=Array.from({length:12},(_,i)=>`<option value="${i+1}">${i+1}x${i?'':' (à vista)'}</option>`).join('');
$('parc').addEventListener('change',renderPags);
$('divBtn').onclick=()=>{$('divBox').hidden=!$('divBox').hidden;if(!$('divBox').hidden){$('divV').value=virg(restante());$('divV').focus()}};
$('divAdd').onclick=()=>{const v=r2(num($('divV').value));if(!forma){msg('msgCx','Escolha a forma de pagamento antes de adicionar.',false);return}
 if(!(v>0)||v>restante()+0.004){msg('msgCx','Valor inválido. Falta pagar '+brl(restante())+'.',false);return}
 pags.push({f:forma,v,...(forma==='credito'?{parc:+$('parc').value||1}:{})});setForma(null);$('divV').value=restante()>0?virg(restante()):'';msg('msgCx','');renderPags()};
$('pagsList').addEventListener('click',e=>{const b=e.target.closest('[data-rp]');if(b){pags.splice(+b.dataset.rp,1);renderPags()}});

/* ----- dinheiro e troco ----- */
function recMap(){if(rec)return rec;const r=cents(num($('receb').value));return r>0?decompor(r,null).m:{}}
function calcTroco(){
 const t=cents(devidoDin()),rv=$('receb').value.trim(),r=rv?cents(num(rv)):t,ch=r-t;
 if(ch<=0)return{ch:Math.max(ch,0),falta:ch<0?-ch:0,m:{},semTroco:0};
 let stock=null;if(gav){stock={...gav};const rm=recMap();for(const d in rm)stock[d]=(stock[d]||0)+rm[d]}
 const dc=decompor(ch,stock);return{ch,falta:0,m:dc.m,semTroco:dc.falta};
}
function troco(){
 const el=$('troco');let ok=true;
 $('recList').innerHTML=rec&&Object.keys(rec).length?'Recebido: '+chips(rec)+' <button type="button" id="recX">Limpar</button>':'';
 if(!$('dinBox').hidden&&$('receb').value.trim()&&cart.length){
  const T=calcTroco();
  if(T.falta){el.innerHTML='Faltam<b class="num">'+brl(T.falta/100)+'</b>';el.style.color='var(--red)';ok=false}
  else if(!T.ch){el.innerHTML='Sem troco<b class="num">'+brl(0)+'</b>';el.style.color='var(--ok)'}
  else{el.style.color='var(--ok)';el.innerHTML='Troco<b class="num">'+brl(T.ch/100)+'</b><div class="sub">Entregue ao cliente:</div><div class="dar">'+chips(T.m)+'</div>'+(T.semTroco?'<div class="aviso">A gaveta não tem notas e moedas para '+brl(T.semTroco/100)+' do troco. Confira a contagem ou arredonde com o cliente.</div>':'')+(!gav?'<div class="sub">Sugestão sem conferir a gaveta.</div>':'')}
 }else el.textContent='';
 const fp=finPags(),soma=r2(fp.reduce((a,p)=>a+p.v,0));
 $('go').disabled=!cart.length||!fp.length||Math.abs(soma-totalV())>0.004||!ok;
}
$('notas').innerHTML='<button type="button" class="ex" data-n="exato">Valor exato</button>'+DEN.filter(d=>d>=5).map(d=>`<button type="button" class="${d<200?'moeda':''}" data-n="${d}">${dlab(d)}</button>`).join('');
$('notas').addEventListener('click',e=>{const b=e.target.closest('button[data-n]');if(!b)return;
 if(b.dataset.n==='exato'){rec=null;$('receb').value=virg(devidoDin());troco();return}
 if(!rec)rec={};const d=Number(b.dataset.n);rec[d]=(rec[d]||0)+1;$('receb').value=virg(somaM(rec)/100);troco()});
$('receb').addEventListener('input',()=>{rec=null;troco()});
$('recList').addEventListener('click',e=>{if(e.target.closest('#recX')){rec=null;$('receb').value='';troco()}});

/* ----- pedidos (vendedor -> caixa) ----- */
function setAbertos(arr){abertos=arr.filter(a=>a&&Array.isArray(a.itens)).sort((a,b)=>(a.ts||0)-(b.ts||0));renderAbertos()}
function renderAbertos(){
 if(!has('caixa'))return;
 const q=$('abBusca').value.trim().toLowerCase(),arr=abertos.filter(o=>!q||String(o.cliente||'').toLowerCase().includes(q));
 $('abN').innerHTML=abertos.length?'<span class="badge">'+abertos.length+'</span>':'';
 $('abList').innerHTML=arr.length?arr.map(o=>`<button type="button" class="ab" data-ab="${esc(o.id)}"${pedAtual&&pedAtual.id===o.id?' aria-current="true"':''}><span class="c">${esc(o.cliente)}</span><span class="t num">${brl(o.total)}</span><span class="sub">${nItensQ(o.itens)} ite${nItensQ(o.itens)===1?'m':'ns'}${o.vend?' · '+quem(o.vend):''}${o.ts?' · '+fh(o.ts):''}</span></button>`).join(''):`<p class="sub" style="margin:4px 0">${abertos.length?'Nenhum pedido com esse nome.':'Nenhum pedido aguardando.'}</p>`;
 fillNames($('abList'));
}
function loadPedido(id){
 const o=abertos.find(x=>x.id===id);if(!o)return;
 cart=o.itens.map(i=>({c:String(i.c),n:String(i.n),p:Number(i.p)||0,q:Number(i.q)||1,un:i.un==='kg'?'kg':'un',cat:i.cat||'',d:Number(i.d)||0}));
 descVenda=Number(o.descVenda)||0;pags=[];setForma(null);
 pedAtual={id:o.id,vend:o.vend||null,cliente:String(o.cliente||'')};
 $('cli').value=pedAtual.cliente;$('cliTel').value=o.tel||'';limpaAux();
 showLcd('Pedido de '+pedAtual.cliente,totalV(),nItensQ(cart)+' ite'+(nItensQ(cart)===1?'m':'ns')+' · escolha a forma de pagamento');
 renderCart();renderAbertos();
}
function zerarVenda(){rec=null;pedAtual=null;cart=[];descVenda=0;pags=[];descAberto=-1;$('cli').value='';$('cliTel').value='';$('receb').value='';$('divBox').hidden=true;setForma(null);renderCart();renderAbertos()}
$('abList').addEventListener('click',e=>{const a=e.target.closest('button[data-ab]');if(a)loadPedido(a.dataset.ab)});
$('abBusca').addEventListener('input',renderAbertos);
$('sugs').addEventListener('click',e=>{const a=e.target.closest('button[data-ab]');if(a){loadPedido(a.dataset.ab);return}const b=e.target.closest('button[data-c]');if(b){const p=prods.get(b.dataset.c);if(p)addCart(p)}});
$('rapidos').addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(b){const p=prods.get(b.dataset.c);if(p)addCart(p)}});
$('pedInfo').addEventListener('click',e=>{const b=e.target.closest('#pedDel');if(!b||!pedAtual)return;const id=pedAtual.id;twoStep(b,'Confirmar exclusão?',async()=>{try{await col('abertos').doc(id).delete();zerarVenda();showLcd('Pedido excluído',null,'')}catch(err){msg('msgCx','Não foi possível excluir o pedido.',false)}})});
$('limpa').onclick=e=>{const b=e.currentTarget;if(!cart.length&&!pedAtual)return;twoStep(b,pedAtual?'Toque de novo (o pedido continua salvo)':'Toque de novo para cancelar',()=>{b.textContent='Cancelar venda';zerarVenda();showLcd('Venda cancelada',null,'');scan.focus()})};
const itensVenda=()=>cart.map(i=>({c:i.c,n:i.n,p:i.p,q:i.q,un:i.un,cat:i.cat||'',d:r2(i.d||0)}));
$('enviar').onclick=async()=>{
 if(!cart.length||!has('vender')||pedAtual)return;const cli=$('cli').value.trim();
 if(!cli){msg('msgCx','Digite o nome do cliente para enviar o pedido.',false);$('cli').focus();return}
 $('enviar').disabled=true;const t=totalV();
 const o={cliente:cli.slice(0,80),tel:$('cliTel').value.trim().slice(0,30),itens:itensVenda(),descVenda,total:t,ts:Date.now()};if(myId)o.vend=myId;
 try{await col('abertos').add(o);zerarVenda();showLcd('Pedido enviado',t,'O cliente '+cli+' já pode pagar no caixa');msg('msgCx','Pedido de '+cli+' ('+brl(t)+') enviado para o caixa.',true)}
 catch(err){msg('msgCx','Não foi possível enviar o pedido. Tente de novo.',false);$('enviar').disabled=false}
 scan.focus();
};

/* ----- clientes no caixa ----- */
function acharCliente(nome,tel){const t=fone(tel),n=String(nome||'').trim().toLowerCase();
 return clientes.find(c=>t&&fone(c.tel)===t)||(n?clientes.find(c=>String(c.nome||'').trim().toLowerCase()===n):null)||null}
async function garantirCliente(nome,tel){
 nome=String(nome||'').trim();if(!nome&&!fone(tel))return null;
 let c=acharCliente(nome,tel);
 if(c){if(tel&&!c.tel)col('clientes').doc(c.id).update({tel:String(tel).slice(0,30)}).catch(()=>{});return c}
 const d={nome:nome||'Cliente '+String(tel),tel:String(tel||'').slice(0,30),obs:'',ts:Date.now(),compras:0,gasto:0};
 try{const r=await col('clientes').add(d);c={...d,id:r.id};clientes.push(c);return c}catch(e){return null}
}
$('cli').addEventListener('change',()=>{const c=acharCliente($('cli').value,'');if(c&&!$('cliTel').value)$('cliTel').value=c.tel||''});

/* ----- finalizar venda ----- */
$('go').onclick=async()=>{
 const fp=finPags();if(!cart.length||!fp.length||!has('caixa'))return;$('go').disabled=true;
 const t=totalV(),d=new Date(),cli=$('cli').value.trim(),tel=$('cliTel').value.trim();
 const v={dia:hoje(),ts:d.getTime(),hora:d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),pags:fp,pag:fp.length>1?'misto':fp[0].f,subtotal:subtotal(),desc:r2(descItens()+descVenda),descVenda,total:t,itens:itensVenda()};
 if(myId)v.por=myId;const vend=pedAtual?pedAtual.vend:myId;if(vend)v.vend=vend;
 if(turno&&turno.aberto)v.turno=turno.id;
 let movG=null;const din=devidoDin();
 if(din>0){const T=calcTroco(),r=$('receb').value.trim()?r2(num($('receb').value)):din;v.recebido=r;if(T.ch)v.troco=r2(T.ch/100);
  const rm=$('receb').value.trim()?recMap():decompor(cents(din),null).m;movG={rec:rm,troco:T.m};v.gaveta=movG}
 try{
  const c=await garantirCliente(cli,tel);if(c){v.cliente=String(c.nome).slice(0,80);v.cliId=c.id}else if(cli)v.cliente=cli.slice(0,80);
  if(tel)v.tel=tel.slice(0,30);
  const ref=await col('vendas').add(v);v.id=ref.id;
  if(pedAtual)await col('abertos').doc(pedAtual.id).delete().catch(()=>{});
  if(movG&&gav)await moverGav(movG.rec,movG.troco).catch(()=>{});
  for(const i of cart)await mexeEstoque(i.c,-i.q).catch(()=>{});
  if(c)col('clientes').doc(c.id).update({compras:(Number(c.compras)||0)+1,gasto:r2((Number(c.gasto)||0)+t),ultima:v.ts}).catch(()=>{});
  const m='Venda de '+brl(t)+(v.cliente?' para '+v.cliente:'')+' registrada · '+pagTxt(v)+(v.troco?' · Troco: '+brl(v.troco):'');
  zerarVenda();showLcd('Venda finalizada',t,m);msg('msgCx',m,true);mostraComp(v);
 }catch(e){msg('msgCx','Não foi possível registrar a venda. Tente de novo.',false);troco()}
 scan.focus();
};

/* ----- comprovante ----- */
function compTxt(v){
 const L=[];L.push('*'+(loja.nome||'Comprovante de compra')+'*');if(loja.tel)L.push(loja.tel);
 L.push(fdia(v.dia)+' '+(v.hora||''));if(v.cliente)L.push('Cliente: '+v.cliente);L.push('');
 (v.itens||[]).forEach(i=>{L.push((i.un==='kg'?qtxt(i.q,'kg'):i.q+'x')+' '+i.n+' — '+brl(r2(i.p*i.q-(i.d||0))))});
 L.push('');if(v.desc)L.push('Descontos: −'+brl(v.desc));L.push('*Total: '+brl(v.total)+'*');
 L.push('Pagamento: '+pagsDe(v).map(p=>PAG[p.f]+(p.parc>1?' em '+p.parc+'x':'')+' '+brl(p.v)).join(' + '));
 if(v.troco)L.push('Recebido em dinheiro: '+brl(v.recebido)+' · Troco: '+brl(v.troco));
 if(v.devolvido)L.push('Devolvido: '+brl(v.devolvido));
 L.push('',loja.msg||'Obrigado pela preferência!');L.push('(Este comprovante não é documento fiscal)');
 return L.join('\n');
}
function mostraComp(v,alvo){
 ultimaVenda=v;const box=alvo||$('compBox');
 box.innerHTML=`<b>Enviar comprovante ao cliente</b><div class="srow" style="margin-top:8px"><input class="cTel" inputmode="tel" placeholder="WhatsApp do cliente" value="${esc(v.tel||'')}" aria-label="WhatsApp do cliente"><a class="cWa" target="_blank" rel="noopener">WhatsApp</a></div><div class="acts"><button type="button" class="cCp">Copiar texto</button><button type="button" class="cX">Fechar</button></div><div class="msg cMsg"></div>`;
 const tel=box.querySelector('.cTel'),a=box.querySelector('.cWa'),txt=compTxt(v);
 const upd=()=>{if(fone(tel.value)){a.href=waLink(tel.value,txt);a.removeAttribute('aria-disabled');a.style.opacity=''}else{a.removeAttribute('href');a.setAttribute('aria-disabled','true');a.style.opacity='.4'}};upd();tel.oninput=upd;
 box.querySelector('.cCp').onclick=async()=>{try{await navigator.clipboard.writeText(txt);msg(box.querySelector('.cMsg'),'Copiado. Cole na conversa com o cliente.',true)}catch(e){const ta=document.createElement('textarea');ta.className='copybox';ta.value=txt;box.appendChild(ta);ta.select()}};
 box.querySelector('.cX').onclick=()=>{box.innerHTML=''};
}

/* ----- gaveta e turno ----- */
function setGav(doc){gav=doc&&doc.c?limpaG(doc.c):null;gavMeta=doc||{};renderGav();troco()}
async function salvarGav(c){const doc={c:limpaG(c),ts:Date.now()};if(myId)doc.por=myId;await col('caixa').doc('gaveta').set(doc)}
function moverGav(entra,sai){const c={...(gav||{})};for(const d in entra)c[d]=(c[d]||0)+entra[d];for(const d in sai)c[d]=Math.max(0,(c[d]||0)-sai[d]);gav=limpaG(c);return salvarGav(gav)}
function renderGav(){
 $('gavTot').textContent=gav?brl(somaM(gav)/100):'Não conferido';
 if(!$('ggrid').contains(document.activeElement)){
  $('ggrid').innerHTML=DEN.map(d=>{const k=gav?gav[d]||0:0;return `<label><span>${dlab(d)}</span><input type="number" min="0" step="1" inputmode="numeric" data-g="${d}" value="${k||''}" placeholder="0" aria-label="Quantidade de ${dlab(d)}"><small class="num" data-gs="${d}">${k?brl(k*d/100):''}</small></label>`}).join('');
 }
 $('gavInfo').innerHTML=gavMeta.ts?'Gaveta atualizada em '+esc(fdh(gavMeta.ts))+(gavMeta.por?' por '+quem(gavMeta.por):''):'Gaveta ainda não conferida.';
 fillNames($('gavInfo'));renderTurno();
}
const contagemGrid=()=>{const c={};$$('[data-g]',$('ggrid')).forEach(i=>{c[i.dataset.g]=parseInt(i.value)||0});return limpaG(c)};
$('ggrid').addEventListener('input',e=>{const i=e.target.closest('[data-g]');if(!i)return;const d=Number(i.dataset.g),k=Math.max(0,parseInt(i.value)||0);$('ggrid').querySelector('[data-gs="'+d+'"]').textContent=k?brl(k*d/100):''});
$('gavSalvar').onclick=async()=>{const c=contagemGrid();try{await salvarGav(c);msg('msgGav','Contagem salva: '+brl(somaM(c)/100)+'.',true)}catch(e){msg('msgGav','Não foi possível salvar a contagem.',false)}};

function esperado(){
 if(!turno||!turno.aberto)return null;
 const din=vendasTurno.reduce((a,v)=>a+pagsDe(v).filter(p=>p.f==='dinheiro').reduce((s,p)=>s+p.v,0),0);
 const sup=movsTurno.filter(m=>m.tipo==='suprimento').reduce((a,m)=>a+(Number(m.valor)||0),0);
 const san=movsTurno.filter(m=>m.tipo==='sangria').reduce((a,m)=>a+(Number(m.valor)||0),0);
 const dev=movsTurno.filter(m=>m.tipo==='devolucao').reduce((a,m)=>a+(Number(m.valor)||0),0);
 const ini=Number(turno.inicial)||0;
 return{ini,din:r2(din),sup:r2(sup),san:r2(san),dev:r2(dev),tot:r2(ini+din+sup-san),vendas:vendasTurno.length,totalVendas:r2(vendasTurno.reduce((a,v)=>a+(Number(v.total)||0),0))};
}
function renderTurno(){
 if(!has('caixa'))return;const E=esperado(),bar=$('turnoBar');
 if(turno&&turno.aberto){
  bar.innerHTML=`<div class="turno on"><span>Caixa aberto às ${esc(fh(turno.inicio))}${turno.por?' por '+quem(turno.por):''}</span><span>Esperado em dinheiro: <b class="num">${brl(E.tot)}</b></span></div>`;
  $('turnoInfo').innerHTML=`<div class="res"><div>Abertura: <b>${brl(E.ini)}</b> · Vendas em dinheiro: <b>${brl(E.din)}</b>${E.sup?' · Reforços: <b>'+brl(E.sup)+'</b>':''}${E.san?' · Retiradas: <b>−'+brl(E.san)+'</b>':''}${E.dev?' · <span class="sub">(devoluções em dinheiro já descontadas das vendas: '+brl(E.dev)+')</span>':''}</div><div style="margin-top:4px">Deveria ter na gaveta: <b class="num">${brl(E.tot)}</b> · ${E.vendas} venda${E.vendas===1?'':'s'} no turno (${brl(E.totalVendas)})</div></div>`;
  $('fechar').hidden=false;
 }else{
  const ini=gav?somaM(gav)/100:0;
  bar.innerHTML=`<div class="turno off"><span>Caixa fechado${turno&&turno.ultimo?' · último fechamento '+esc(fdh(turno.ultimo.fim)):''}</span><button type="button" class="red" id="abrir">Abrir caixa com ${brl(ini)}</button></div>`;
  $('turnoInfo').innerHTML='<p class="sub">Para abrir o caixa, confira a contagem da gaveta abaixo e toque em “Abrir caixa”. O valor contado vira o troco inicial do turno.</p>';
  $('fechar').hidden=true;
 }
 fillNames(bar);
}
function assinaTurno(){
 if(unsubVT){unsubVT();unsubVT=null}if(unsubMT){unsubMT();unsubMT=null}
 vendasTurno=[];movsTurno=[];
 if(turno&&turno.aberto){
  unsubVT=col('vendas').where('ts','>=',Number(turno.inicio)||0).onSnapshot(s=>{vendasTurno=s.docs.map(d=>({...d.data(),id:d.id}));renderTurno()},()=>{});
  unsubMT=col('caixamov').where('turno','==',turno.id).onSnapshot(s=>{movsTurno=s.docs.map(d=>({...d.data(),id:d.id}));renderTurno()},()=>{});
 }
 renderTurno();
}
function setTurno(doc){const novo=doc||null,mud=(novo&&novo.id)!==(turno&&turno.id)||(novo&&novo.aberto)!==(turno&&turno.aberto);turno=novo;if(mud)assinaTurno();else renderTurno()}
$('turnoBar').addEventListener('click',async e=>{const b=e.target.closest('#abrir');if(!b)return;
 const ini=gav?r2(somaM(gav)/100):0;const t={aberto:true,id:'t'+Date.now().toString(36),inicio:Date.now(),inicial:ini};if(myId)t.por=myId;
 if(turno&&turno.ultimo)t.ultimo=turno.ultimo;
 try{await col('caixa').doc('turno').set(t);msg('msgCx','Caixa aberto com '+brl(ini)+'.',true)}catch(err){msg('msgCx','Não foi possível abrir o caixa.',false)}});
$('mvOk').onclick=async()=>{
 const tipo=$('mvT').value,v=r2(num($('mvV').value)),mo=$('mvM').value.trim();
 if(!(v>0)){msg('msgGav','Informe o valor.',false);return}
 if(!turno||!turno.aberto){msg('msgGav','Abra o caixa antes de registrar retiradas ou reforços.',false);return}
 const m={tipo,valor:v,motivo:mo.slice(0,120),ts:Date.now(),dia:hoje(),turno:turno.id};if(myId)m.por=myId;
 try{await col('caixamov').add(m);
  let aviso='';if(tipo==='sangria'&&gav){const dc=decompor(cents(v),gav);await moverGav({},dc.m);if(dc.falta)aviso=' A gaveta registrada não tinha notas para o valor exato: confira a contagem.'}
  if(tipo==='suprimento'){await moverGav(decompor(cents(v),null).m,{})}
  $('mvV').value='';$('mvM').value='';msg('msgGav',(tipo==='sangria'?'Retirada':'Reforço')+' de '+brl(v)+' registrado.'+aviso,!aviso)}
 catch(e){msg('msgGav','Não foi possível registrar.',false)}};
$('fechar').onclick=e=>{if(!turno||!turno.aberto)return;twoStep(e.currentTarget,'Confirmar fechamento?',async()=>{
 const c=contagemGrid(),contado=r2(somaM(c)/100),E=esperado(),dif=r2(contado-E.tot),fim=Date.now();
 const r={inicio:turno.inicio,fim,turno:turno.id,abertoPor:turno.por||null,inicial:E.ini,vendasDin:E.din,suprimentos:E.sup,sangrias:E.san,devolucoes:E.dev,esperado:E.tot,contado,diferenca:dif,vendas:E.vendas,totalVendas:E.totalVendas,dia:hoje()};if(myId)r.fechadoPor=myId;
 try{await salvarGav(c);await col('turnos').add(r);await col('caixa').doc('turno').set({aberto:false,id:turno.id,ultimo:{fim,contado,diferenca:dif}});
  $('fechRes').innerHTML=`<b>Caixa fechado.</b> Esperado <b class="num">${brl(E.tot)}</b> · Contado <b class="num">${brl(contado)}</b> · <span class="${Math.abs(dif)<0.005?'ok':'low'}">${Math.abs(dif)<0.005?'Bateu certinho':dif>0?'Sobrou '+brl(dif):'Faltou '+brl(-dif)}</span><div class="sub">Vendas no turno: ${E.vendas} (${brl(E.totalVendas)}), sendo ${brl(E.din)} em dinheiro.</div>`;
 }catch(err){msg('msgGav','Não foi possível fechar o caixa.',false)}})};

/* ----- teclado: qualquer tecla volta para o campo do código ----- */
document.addEventListener('keydown',e=>{
 if(!$('v-caixa').classList.contains('on')||e.ctrlKey||e.metaKey||e.altKey||e.key.length!==1)return;
 const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='SELECT'||a.tagName==='TEXTAREA'))return;scan.focus();
});
$('fScan').addEventListener('submit',e=>{e.preventDefault();const v=scan.value.trim();scan.value='';if(v)lookup(v)});
