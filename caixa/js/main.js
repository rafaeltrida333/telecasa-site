/* ===== início, login, permissões e navegação ===== */
const subs={};
function assina(k,fn){if(subs[k])return;subs[k]=fn()}
let authUser=null,entrou=false,dadosOk=false,meuDocOk=false;
const ERRO_AUTH={'auth/invalid-credential':'E-mail ou senha incorretos.','auth/wrong-password':'E-mail ou senha incorretos.','auth/user-not-found':'E-mail ou senha incorretos.','auth/invalid-email':'E-mail inválido.','auth/too-many-requests':'Muitas tentativas. Espere alguns minutos e tente de novo.','auth/network-request-failed':'Sem internet. Verifique a conexão.','auth/email-already-in-use':'Este e-mail já tem uma conta.','auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.','auth/user-disabled':'Esta conta foi desativada.'};
const erroAuth=e=>ERRO_AUTH[e&&e.code]||'Não foi possível concluir. ('+((e&&e.code)||'erro')+')';

async function start(){
 const X=await fbEspera;
 if(!X){db=LocalDB();modoLocal=true;teamOk=true;note('Modo demonstração: os dados ficam só neste aparelho. Configure o Firebase para usar com login e senha.');iniciarDados();applyPerms();return}
 if(X.erro){note('Não foi possível conectar ao servidor. Verifique a internet e recarregue a página.');return}
 FBX=X;db=FireDB(X);
 U={profiles:async ids=>{const o={};[].concat(ids).forEach(i=>{const m=equipe[i]||{};o[i]={id:i,name:m.nome||m.email||'',isMe:i===myId,avatarUrl:''}});return o}};
 assina('loja',()=>col('config').doc('loja').onSnapshot(s=>setLoja(s.exists?s.data():null),()=>{}));
 col('config').doc('dono').onSnapshot(s=>{donoUid=s.exists?s.data().uid:null;isAdm=!!myId&&donoUid===myId;if(entrou)applyPerms();else if(!authUser)telaLogin()},()=>{});
 X.Au.onAuthStateChanged(X.auth,u=>{
  if(!u){if(authUser){location.reload();return}telaLogin();return}
  authUser=u;myId=u.uid;isAdm=!!donoUid&&donoUid===myId;$('conta').hidden=false;entrar()});
}
function entrar(){
 if(entrou)return;entrou=true;show('v-load');
 const t=setTimeout(()=>note('Ainda não foi possível conectar. Verifique a internet.'),10000);
 col('usuarios').doc(myId).onSnapshot(s=>{
  if(s.exists)equipe[myId]={...s.data(),id:myId};else delete equipe[myId];
  meuDocOk=true;teamOk=true;clearTimeout(t);note('');
  if(membroOk())iniciarDados();applyPerms()},
  ()=>{meuDocOk=true;teamOk=true;clearTimeout(t);applyPerms()});
}
const membroOk=()=>modoLocal||isAdm||!!(meuMembro()&&meuMembro().ativo!==false&&meuMembro().perms);
function iniciarDados(){
 if(dadosOk)return;dadosOk=true;
 if(!modoLocal)assina('usuarios',()=>col('usuarios').onSnapshot(s=>{const o={};s.docs.forEach(d=>{o[d.id]={...d.data(),id:d.id}});equipe=o;applyPerms();renderEquipe()},()=>{}));
 assina('loja',()=>col('config').doc('loja').onSnapshot(s=>setLoja(s.exists?s.data():null),()=>{}));
 col('produtos').onSnapshot(s=>{prods=new Map(s.docs.map(x=>x.data()).filter(p=>p&&p.codigo!=null).map(p=>[String(p.codigo),p]));renderEstoque();renderRapidos();renderCart();renderValor();renderRel()},()=>note('Erro ao carregar os produtos.'));
 if(isAdm||modoLocal){
  col('privado').doc('taxas').onSnapshot(s=>setTaxas(s.exists?s.data():null),()=>{});
  col('custos').onSnapshot(s=>{const o=new Map();s.docs.forEach(x=>{const d=x.data();if(d&&d.codigo!=null)o.set(String(d.codigo),Number(d.custo))});custos=o;renderValor();renderRel()},()=>{});
 }
}
function applyPerms(){
 const m=meuMembro();
 me=modoLocal||isAdm?ALL:(m&&m.ativo!==false&&m.perms&&typeof m.perms==='object'?m.perms:null);
 if(me&&!dadosOk&&(entrou||modoLocal))iniciarDados();
 $$('.tabs a').forEach(a=>a.hidden=!can(a.dataset.v));
 const cx=has('caixa'),vd=has('vender');
 $('pkBox').hidden=!can('custo');$$('.custoCol').forEach(e=>e.hidden=!can('custo'));
 $('rLuBox').hidden=!can('custo');$('rTaxBox').hidden=!can('custo');
 $('payArea').hidden=!cx;$('abBox').hidden=!cx;$('gav').hidden=!cx;$('turnoBar').hidden=!cx;
 $('enviar').classList.toggle('red',!cx);
 if(cx){assina('abertos',()=>col('abertos').onSnapshot(s=>setAbertos(s.docs.map(x=>({...x.data(),id:x.id}))),()=>{}));
  assina('gaveta',()=>col('caixa').doc('gaveta').onSnapshot(s=>setGav(s.exists?s.data():null),()=>{}));
  assina('turno',()=>col('caixa').doc('turno').onSnapshot(s=>setTurno(s.exists?s.data():null),()=>{}))}
 if(me)assina('clientes',()=>col('clientes').onSnapshot(s=>setClientes(s.docs.map(x=>({...x.data(),id:x.id}))),()=>{}));
 if(has('estoque'))assina('movest',()=>col('movest').orderBy('ts','desc').limit(300).onSnapshot(s=>setMovs(s.docs.map(x=>({...x.data(),id:x.id}))),()=>{}));
 if(can('relatorio')&&!vendasOn){vendasOn=true;loadVendas()}
 const fs=funcsDe(m);
 const fn=modoLocal?'Modo demonstração':isAdm?'Dono / administrador':m&&me?(fs.length?fs.map(f=>FUNC[f].nome).join(' + '):'Acesso personalizado'):'';
 $('who').textContent=modoLocal?fn:((m&&m.nome)||(authUser&&authUser.email)||'')+(fn?' · '+fn:'');
 renderCart();renderRel();renderClientes();route();
}

/* ----- telas de login ----- */
function telaLogin(){
 if(authUser)return;$('conta').hidden=true;show('v-login');
 $('loginBox').hidden=!donoUid;$('primeiroBox').hidden=!!donoUid;
}
$('fLogin').addEventListener('submit',async e=>{e.preventDefault();if(!FBX)return;msg('msgLogin','Entrando…');
 try{await FBX.Au.signInWithEmailAndPassword(FBX.auth,$('lgE').value.trim(),$('lgS').value);msg('msgLogin','')}catch(err){msg('msgLogin',erroAuth(err),false)}});
$('esqueci').onclick=async()=>{const em=$('lgE').value.trim();if(!em){msg('msgLogin','Digite seu e-mail acima e toque de novo em “Esqueci minha senha”.',false);$('lgE').focus();return}
 try{await FBX.Au.sendPasswordResetEmail(FBX.auth,em);msg('msgLogin','Enviamos um e-mail para '+em+' com o link para criar uma nova senha. Veja também a caixa de spam.',true)}catch(err){msg('msgLogin',erroAuth(err),false)}};
$('fPrim').addEventListener('submit',async e=>{e.preventDefault();if(!FBX)return;
 const nome=$('prN').value.trim(),em=$('prE').value.trim(),s1=$('prS').value,s2=$('prS2').value,lj=$('prL').value.trim();
 if(s1!==s2){msg('msgPrim','As senhas não são iguais.',false);return}
 msg('msgPrim','Criando a conta…');
 try{const r=await FBX.Au.createUserWithEmailAndPassword(FBX.auth,em,s1),uid=r.user.uid,F=FBX.F,D=FBX.db;
  await F.setDoc(F.doc(D,'config/dono'),{uid,ts:Date.now()});
  await F.setDoc(F.doc(D,'usuarios/'+uid),{nome:nome.slice(0,60),email:em,dono:true,ativo:true,perms:ALL,funcoes:['gerente'],descMax:100,comissao:0,desde:Date.now()});
  if(lj)await F.setDoc(F.doc(D,'config/loja'),{nome:lj.slice(0,60),tel:'',msg:''});
  msg('msgPrim','Pronto! Conta do dono criada.',true);
 }catch(err){msg('msgPrim',err&&err.code&&err.code.startsWith('auth/')?erroAuth(err):'Não foi possível concluir. Confira se as regras do banco foram publicadas no Firebase. ('+((err&&err.code)||'erro')+')',false)}});
$('sair').onclick=async()=>{if(FBX){await FBX.Au.signOut(FBX.auth).catch(()=>{})}location.reload()};
$('semSair').onclick=()=>$('sair').click();
$('minhaSenha').onclick=async()=>{if(!FBX||!authUser)return;try{await FBX.Au.sendPasswordResetEmail(FBX.auth,authUser.email);note('Enviamos um e-mail para '+authUser.email+' com o link para trocar a senha.')}catch(err){note(erroAuth(err))}};

function show(id){$$('.view').forEach(s=>s.classList.toggle('on',s.id===id))}
function route(){
 if(!modoLocal&&!entrou){return}
 if(!teamOk){show('v-load');return}
 const ok=['caixa','clientes','estoque','relatorio','valor','equipe'].filter(can);
 if(!ok.length){show('v-sem');return}
 const h=location.hash.slice(1),v=ok.includes(h)?h:ok[0];
 show('v-'+v);$$('.tabs a').forEach(a=>a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(v==='caixa')scan.focus();if(v==='valor')renderValor();if(v==='equipe')renderEquipe();
}
addEventListener('hashchange',route);
setPeriodo('hoje');renderCart();start();
