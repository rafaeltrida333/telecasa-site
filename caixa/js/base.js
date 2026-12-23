/* ===== base: utilidades, dados, permissões ===== */
let FBX=null;const fbEspera=new Promise(r=>{window.fbPronto=r});
const $=id=>document.getElementById(id);
const $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>(Number(n)||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const r2=n=>Math.round((Number(n)||0)*100)/100;
const r3=n=>Math.round((Number(n)||0)*1000)/1000;
const num=s=>{s=String(s??'').trim().replace(/\s|R\$|%/g,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)?n:NaN};
const virg=(n,d=2)=>(Number(n)||0).toFixed(d).replace('.',',');
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoje=()=>ymd(new Date());
const fdia=s=>{const[a,m,d]=String(s).split('-');return d+'/'+m+'/'+a};
const fdm=s=>{const[,m,d]=String(s).split('-');return d+'/'+m};
const fdh=ts=>new Date(Number(ts)).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
const fh=ts=>new Date(Number(ts)).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const pct=n=>isFinite(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:1})+'%':'—';
const pid=c=>'p'+String(c).trim().replace(/[^A-Za-z0-9_~:@+-]/g,'_').slice(0,150);
const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const thumb=f=>okImg(f)?`<img class="th" src="${esc(f)}" alt="">`:'<span class="th"></span>';
const okAv=s=>typeof s==='string'&&(s.startsWith('data:image/')||s.startsWith('/')||s.startsWith('https://'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const qtxt=(q,un)=>un==='kg'?virg(q,3).replace(/,?0+$/,'').replace(/,$/,'')+' kg':String(r3(q));
const qx=(q,un)=>un==='kg'?qtxt(q,'kg')+' de ':String(r3(q)).replace('.',',')+'× ';
const nomeP=p=>String(p.nome||'')+(p.varia?' — '+p.varia:'');
const fone=s=>{let d=String(s||'').replace(/\D/g,'');if(d.length===10||d.length===11)d='55'+d;return d.length>=12?d:''};
const waLink=(tel,txt)=>{const t=fone(tel);return 'https://wa.me/'+t+'?text='+encodeURIComponent(txt)};
/* login por nome de usuário: vira um e-mail interno que nunca recebe mensagens */
const LOGIN_DOM='usuarios.caixa-estoque-lojas.firebaseapp.com';
const normUser=v=>String(v||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'.').replace(/[^a-z0-9._-]/g,'');
const paraEmail=v=>{v=String(v||'').trim().toLowerCase();return v.includes('@')?v:normUser(v)+'@'+LOGIN_DOM};
const ehUsuario=em=>String(em||'').toLowerCase().endsWith('@'+LOGIN_DOM);
const mostraLogin=em=>ehUsuario(em)?String(em).split('@')[0]:String(em||'');
const loginOk=v=>{v=String(v||'').trim();return v.includes('@')?/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v):normUser(v).length>=3};
const note=t=>{$('note').textContent=t};
function msg(el,t,ok){el=typeof el==='string'?$(el):el;if(!el)return;el.textContent=t;el.style.color=ok===true?'var(--ok)':ok===false?'var(--red)':'var(--mute)'}
function twoStep(btn,txt,fn){if(btn.dataset.arm){delete btn.dataset.arm;fn();return}const old=btn.textContent;btn.dataset.arm=1;btn.textContent=txt;setTimeout(()=>{if(btn.isConnected&&btn.dataset.arm){delete btn.dataset.arm;btn.textContent=old}},3500)}

const PAG={pix:'Pix',dinheiro:'Dinheiro',credito:'Cartão de crédito',debito:'Cartão de débito'};
const PAGC={pix:'Pix',dinheiro:'Dinheiro',credito:'Crédito',debito:'Débito'};
const PERMS={vender:'Lançar pedidos no nome do cliente',caixa:'Receber pagamento, abrir e fechar o caixa',estoque:'Cadastrar produtos e movimentar estoque',clientes:'Ver e editar clientes',meu:'Ver as próprias vendas e comissão',relatorio:'Ver o relatório de todas as vendas',estornar:'Estornar vendas e fazer devoluções'};
const FUNC={
 vendedor:{nome:'Vendedor',p:{vender:true,meu:true,clientes:true},desc:5},
 caixa:{nome:'Operador de caixa',p:{caixa:true,clientes:true},desc:5},
 estoquista:{nome:'Estoquista',p:{estoque:true},desc:0},
 gerente:{nome:'Gerente',p:{vender:true,caixa:true,estoque:true,clientes:true,meu:true,relatorio:true,estornar:true},desc:20}};
const ALL=Object.fromEntries(Object.keys(PERMS).map(k=>[k,true]));

/* estado global */
let db=null,U=null,DL=null,myId=null,isAdm=false,modoLocal=false,teamOk=false,me=null;
let equipe={},loja={},donoUid=null;
let lojaAtual=null,souAdmin=false,adminUid=null,lojas={},todos={},lojaInfo=null;
let prods=new Map(),custos=new Map(),taxas={debito:0,pix:0,credito:{}};
let clientes=[];

const has=k=>!!(me&&me[k]);
const can=k=>{if(k==='lojas')return souAdmin&&!modoLocal;if(!modoLocal&&!lojaAtual)return false;switch(k){
 case 'equipe':return isAdm||modoLocal;
 case 'valor':case 'custo':return isAdm||modoLocal;
 case 'caixa':return has('caixa')||has('vender');
 case 'relatorio':return has('relatorio')||has('meu');
 case 'clientes':return has('clientes')||has('relatorio');
 default:return has(k)}};
const meuMembro=()=>myId&&equipe[myId]||null;
const descMax=()=>isAdm||modoLocal?100:Math.max(0,Number((meuMembro()||{}).descMax)||0);
const custoDe=c=>{const v=custos.get(String(c));return typeof v==='number'&&isFinite(v)?v:null};
const funcsDe=m=>m?(Array.isArray(m.funcoes)?m.funcoes.filter(f=>FUNC[f]):(m.funcao&&FUNC[m.funcao]?[m.funcao]:[])):[];
const uniao=fs=>{const p={};fs.forEach(f=>Object.assign(p,FUNC[f].p));return p};
const minDe=p=>{const m=Number(p.min);return isFinite(m)&&p.min!==''&&p.min!=null?m:3};
const taxaDe=(f,parc)=>f==='credito'?(Number((taxas.credito||{})[parc||1])||Number((taxas.credito||{})[1])||0):(Number(taxas[f])||0);

/* nomes das pessoas */
async function fillNames(root){
 if(!root)return;const els=$$('[data-uid],[data-avu]',root);if(!U||!els.length)return;
 const ids=[...new Set(els.map(e=>e.dataset.uid||e.dataset.avu))];
 const ps=await U.profiles(ids);
 els.forEach(e=>{const p=ps[e.dataset.uid||e.dataset.avu];if(!p)return;if(e.dataset.uid)e.textContent=(p.isMe?'Você':p.name)||'Pessoa sem nome';else if(okAv(p.avatarUrl))e.src=p.avatarUrl});
}
async function nomes(ids){const o={};ids=ids.filter(Boolean);if(!U||!ids.length)return o;const ps=await U.profiles(ids);ids.forEach(i=>o[i]=(ps[i]&&(ps[i].isMe?'Você':ps[i].name))||'Sem nome');return o}
const quem=id=>id?`<span data-uid="${esc(id)}">…</span>`:'<span>—</span>';

/* ===== banco local (mesma interface do banco na nuvem) ===== */
function LocalDB(){
 const K='caixa-sistema-v2';let S={};try{S=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}
 const subs=new Set(),save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
 let pend=false;const fire=()=>{if(pend)return;pend=true;setTimeout(()=>{pend=false;for(const f of [...subs])f()},0)};
 const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
 const merge=(a,b)=>{const o={...a};for(const k in b){o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'?merge(a[k],b[k]):b[k]}return o};
 const snap=p=>{const d=S[p];return{id:p.split('/').pop(),exists:d!=null,data:()=>clone(d)??undefined,metadata:{fromCache:false,hasPendingWrites:false}}};
 const nid=()=>'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
 const cmp=(x,op,v)=>op==='=='?x===v:op==='!='?x!==v:op==='<'?x<v:op==='<='?x<=v:op==='>'?x>v:op==='>='?x>=v:op==='in'?v.includes(x):op==='array-contains'?Array.isArray(x)&&x.includes(v):true;
 const docRef=p=>({id:p.split('/').pop(),path:p,
  get:async()=>snap(p),set:async d=>{S[p]=clone(d);save();fire()},
  update:async d=>{if(S[p]==null)throw{code:'invalid_argument'};S[p]=merge(S[p],clone(d));save();fire()},
  delete:async()=>{delete S[p];save();fire()},acquire:async()=>({acquired:true}),
  onSnapshot:n=>{const f=()=>n(snap(p));subs.add(f);setTimeout(f,0);return()=>subs.delete(f)},
  collection:c=>colRef(p+'/'+c)});
 const colRef=(p,q={w:[],o:null,l:0})=>{
  const run=()=>{let docs=Object.keys(S).filter(k=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(snap);
   for(const[f,op,v]of q.w)docs=docs.filter(d=>cmp(d.data()[f],op,v));
   if(q.o){const[f,dir]=q.o;docs.sort((a,b)=>{const x=a.data()[f],y=b.data()[f];return(x>y?1:x<y?-1:0)*(dir==='desc'?-1:1)})}
   else docs.sort((a,b)=>a.id<b.id?-1:1);
   if(q.l)docs=docs.slice(0,q.l);return{docs,size:docs.length,empty:!docs.length,docChanges:()=>[],metadata:{fromCache:false,hasPendingWrites:false}}};
  return{path:p,doc:id=>docRef(p+'/'+(id||nid())),add:async d=>{const r=docRef(p+'/'+nid());await r.set(d);return r},
   where:(f,op,v)=>colRef(p,{...q,w:[...q.w,[f,op,v]]}),orderBy:(f,dir)=>colRef(p,{...q,o:[f,dir||'asc']}),limit:n=>colRef(p,{...q,l:n}),
   get:async()=>run(),onSnapshot:n=>{const f=()=>n(run());subs.add(f);setTimeout(f,0);return()=>subs.delete(f)}}};
 return{doc:docRef,collection:colRef};
}

/* ===== banco na nuvem (Firebase) com a mesma interface ===== */
function FireDB(X){
 const F=X.F,fs=X.db;
 const wd=s=>({id:s.id,exists:s.exists(),data:()=>s.data(),metadata:s.metadata});
 const wq=s=>({docs:s.docs.map(wd),size:s.size,empty:s.empty,metadata:s.metadata,docChanges:()=>s.docChanges()});
 const docRef=p=>{const r=F.doc(fs,p);return{id:r.id,path:p,_r:r,
  get:async()=>wd(await F.getDoc(r)),set:d=>F.setDoc(r,d),update:d=>F.updateDoc(r,d),delete:()=>F.deleteDoc(r),
  acquire:async()=>({acquired:true}),onSnapshot:(n,e)=>F.onSnapshot(r,s=>n(wd(s)),e),collection:c=>colRef(p+'/'+c)}};
 const colRef=(p,cs=[])=>{const c=F.collection(fs,p),q=()=>cs.length?F.query(c,...cs):c;
  return{path:p,doc:id=>docRef(id?p+'/'+id:F.doc(c).path),add:async d=>{const r=await F.addDoc(c,d);return{id:r.id}},
   where:(f,op,v)=>colRef(p,[...cs,F.where(f,op,v)]),orderBy:(f,d)=>colRef(p,[...cs,F.orderBy(f,d||'asc')]),limit:n=>colRef(p,[...cs,F.limit(n)]),
   get:async()=>wq(await F.getDocs(q())),onSnapshot:(n,e)=>F.onSnapshot(q(),s=>n(wq(s)),e)}};
 return{doc:docRef,collection:colRef,_fb:true};
}

/* ===== operações de dados ===== */
const col=n=>db.collection(n==='usuarios'||n==='lojas'?n:'lojas/'+lojaAtual+'/'+n);
async function addMov(m){m={...m,ts:Date.now(),dia:hoje()};if(myId)m.por=myId;try{await col('movest').add(m)}catch(e){}}
/* muda o estoque com trava, para dois caixas não se atropelarem */
async function mexeEstoque(c,delta,mov){
 if(db._fb){const F=FBX.F,r=F.doc(FBX.db,'lojas/'+lojaAtual+'/produtos/'+pid(c));
  if(!mov){await F.updateDoc(r,{estoque:F.increment(r3(delta))});return null}
  const res=await F.runTransaction(FBX.db,async t=>{const s=await t.get(r);if(!s.exists())return null;const p=s.data(),antes=Number(p.estoque)||0,depois=r3(antes+delta);t.update(r,{estoque:depois});return{p,antes,depois}});
  if(res)await addMov({...mov,c:String(c),n:nomeP(res.p),delta:r3(delta),antes:res.antes,depois:res.depois});
  return res?res.depois:null}
 const ref=col('produtos').doc(pid(c));
 for(let t=0;t<6;t++){let r;try{r=await ref.acquire({holder:(myId||'anon')+':'+SID,ttlMs:4000})}catch(e){r={acquired:true}}if(r&&r.acquired)break;await sleep(250+Math.random()*400)}
 const s=await ref.get();if(!s.exists)return null;const p=s.data();
 const antes=Number(p.estoque)||0,depois=r3(antes+delta);
 await ref.update({estoque:depois});
 if(mov)await addMov({...mov,c:String(c),n:nomeP(p),delta:r3(delta),antes,depois});
 return depois;
}
const SID=Math.random().toString(36).slice(2,8);
async function putCusto(c,v){const r=col('custos').doc(pid(c));if(v==null)await r.delete();else await r.set({codigo:String(c),custo:v})}

/* ===== downloads e planilhas ===== */
let xlsxP=null;
function loadXLSX(){return xlsxP||(xlsxP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=()=>window.XLSX?res(window.XLSX):rej();s.onerror=()=>{xlsxP=null;rej()};document.head.appendChild(s)}))}
function salvarArquivo(nome,data){const b=data instanceof Blob?data:new Blob([data],{type:nome.endsWith('.svg')?'image/svg+xml':'application/octet-stream'});const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
async function baixar(nome,data,msgEl){
 if(!DL){try{salvarArquivo(nome,data);msg(msgEl,'Arquivo baixado: '+nome,true);return true}catch(e){msg(msgEl,'Não foi possível baixar o arquivo.',false);return false}}
 try{await DL.save({filename:nome,data});msg(msgEl,'Arquivo pronto: '+nome,true);return true}
 catch(e){msg(msgEl,e&&e.code==='declined'?'Download cancelado.':e&&e.code==='host_unavailable'?'Este app não salva arquivos. Abra no navegador ou no computador.':'Não foi possível baixar o arquivo.',false);return false}
}
async function baixarXLSX(nome,abas,msgEl){
 msg(msgEl,'Preparando planilha…');
 let X;try{X=await loadXLSX()}catch(e){msg(msgEl,'Não foi possível carregar o gerador de planilhas. Verifique a internet.',false);return}
 const wb=X.utils.book_new();for(const[t,rows]of abas)X.utils.book_append_sheet(wb,X.utils.json_to_sheet(rows.length?rows:[{'(vazio)':''}]),t.slice(0,31));
 const buf=X.write(wb,{type:'array',bookType:'xlsx'});
 await baixar(nome,new Blob([buf]),msgEl);
}

/* ===== moedas e notas ===== */
const DEN=[20000,10000,5000,2000,1000,500,200,100,50,25,10,5,1];
const dlab=c=>'R$ '+(c%100?(c/100).toFixed(2).replace('.',','):String(c/100));
const cents=n=>Math.round((Number(n)||0)*100);
const somaM=m=>Object.entries(m||{}).reduce((a,[d,k])=>a+Number(d)*(Number(k)||0),0);
const chips=m=>DEN.filter(d=>m&&m[d]).map(d=>`<span class="${d<200?'m':''}">${m[d]}× ${dlab(d)}</span>`).join('');
function decompor(v,stock){
 v=Math.max(0,Math.round(v));
 const gul=lim=>{const m={};let r=v;for(const d of DEN){const k=Math.min(Math.floor(r/d),lim?(lim[d]||0):Infinity);if(k){m[d]=k;r-=k*d}}return{m,falta:r}};
 if(!stock||v>200000)return gul(stock);
 const cap=[];let acc=0;for(let i=DEN.length-1;i>=0;i--){acc+=DEN[i]*(stock[DEN[i]]||0);cap[i]=acc}
 const memo=new Set();
 const go=(i,r)=>{if(r===0)return{};if(i>=DEN.length||cap[i]<r)return null;const key=i*1e7+r;if(memo.has(key))return null;
  const d=DEN[i],mx=Math.min(Math.floor(r/d),stock[d]||0);
  for(let k=mx;k>=0;k--){const s=go(i+1,r-k*d);if(s){if(k)s[d]=k;return s}}
  memo.add(key);return null};
 const s=go(0,v);return s?{m:s,falta:0}:gul(stock);
}
const limpaG=c=>{const o={};DEN.forEach(d=>{const k=Math.max(0,Math.floor(Number(c&&c[d])||0));if(k)o[d]=k});return o};

/* ===== pagamentos de uma venda (compatível com vendas antigas) ===== */
function pagsDe(v){
 let ps=Array.isArray(v.pags)&&v.pags.length?v.pags:[{f:v.pag,v:Number(v.total)||0}];
 const orig=ps.reduce((a,p)=>a+(Number(p.v)||0),0),tot=Number(v.total)||0;
 const fat=orig>0?tot/orig:0;
 return ps.map(p=>({f:p.f,v:r2((Number(p.v)||0)*fat),parc:p.parc||1}));
}
const pagTxt=v=>pagsDe(v).map(p=>(PAGC[p.f]||p.f)+(p.f==='credito'&&p.parc>1?' '+p.parc+'x':'')+(pagsDe(v).length>1?' '+brl(p.v):'')).join(' + ');
