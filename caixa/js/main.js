/* ===== início, login, lojas, permissões e navegação ===== */
const subs={};
function assina(k,fn){if(subs[k])return;subs[k]=fn()}
let authUser=null,entrou=false,dadosOk=false,euDoc=null,adminCarregado=false;
const LKEY='caixa-loja-escolhida';
const ERRO_AUTH={'auth/invalid-credential':'Usuário ou senha incorretos.','auth/wrong-password':'Usuário ou senha incorretos.','auth/user-not-found':'Usuário ou senha incorretos.','auth/invalid-email':'E-mail inválido.','auth/too-many-requests':'Muitas tentativas. Espere alguns minutos e tente de novo.','auth/network-request-failed':'Sem internet. Verifique a conexão.','auth/email-already-in-use':'Este e-mail já tem uma conta.','auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.','auth/user-disabled':'Esta conta foi desativada.'};
const erroAuth=e=>ERRO_AUTH[e&&e.code]||'Não foi possível concluir. ('+((e&&e.code)||'erro')+')';

async function start(){
 const X=await fbEspera;
 if(!X){db=LocalDB();modoLocal=true;lojaAtual='demo';teamOk=true;note('Modo demonstração: os dados ficam só neste aparelho. Configure o Firebase para usar com login e senha.');iniciarDados();applyPerms();return}
 if(X.erro){note('Não foi possível conectar ao servidor. Verifique a internet e recarregue a página.');return}
 FBX=X;db=FireDB(X);
 U={profiles:async ids=>{const o={};[].concat(ids).forEach(i=>{const m=equipe[i]||todos[i]||{};o[i]={id:i,name:m.nome||m.email||(i===adminUid?'Administrador':''),isMe:i===myId,avatarUrl:''}});return o}};
 db.collection('config').doc('admin').onSnapshot(s=>{adminUid=s.exists?s.data().uid:null;adminCarregado=true;if(!authUser)telaLogin();else route()},()=>{adminCarregado=true});
 X.Au.onAuthStateChanged(X.auth,u=>{
  if(!u){if(authUser){location.reload();return}telaLogin();return}
  authUser=u;myId=u.uid;$('conta').hidden=false;entrar()});
}
function entrar(){
 if(entrou)return;entrou=true;show('v-load');
 const t=setTimeout(()=>note('Ainda não foi possível conectar. Verifique a internet.'),10000);
 db.collection('usuarios').doc(myId).onSnapshot(s=>{
  euDoc=s.exists?{...s.data(),id:myId}:null;if(euDoc)equipe[myId]=euDoc;
  souAdmin=!!euDoc&&euDoc.admin===true;clearTimeout(t);note('');
  if(souAdmin){
   assina('lojas',()=>db.collection('lojas').onSnapshot(s=>{
    lojas={};s.docs.forEach(d=>{lojas[d.id]={...d.data(),id:d.id}});
    if(!lojaAtual){let sal=null;try{sal=localStorage.getItem(LKEY)}catch(e){}
     lojaAtual=lojas[sal]?sal:(Object.keys(lojas).sort((a,b)=>String(lojas[a].nome).localeCompare(String(lojas[b].nome),'pt-BR'))[0]||null);
     if(lojaAtual)abrirLoja()}
    teamOk=true;renderLojas();applyPerms()},()=>{teamOk=true;applyPerms()}));
   assina('todos',()=>db.collection('usuarios').onSnapshot(s=>{todos={};s.docs.forEach(d=>{todos[d.id]={...d.data(),id:d.id}});renderLojas()},()=>{}));
  }else if(euDoc&&euDoc.loja){if(!lojaAtual){lojaAtual=euDoc.loja;abrirLoja()}}
  else teamOk=true;
  applyPerms();
 },()=>{teamOk=true;applyPerms()});
}
function abrirLoja(){
 assina('lojaInfo',()=>db.collection('lojas').doc(lojaAtual).onSnapshot(s=>{lojaInfo=s.exists?s.data():{ativo:false};teamOk=true;applyPerms()},()=>{lojaInfo={ativo:false};teamOk=true;applyPerms()}));
}
function trocarLoja(id){try{localStorage.setItem(LKEY,id)}catch(e){}location.hash='#caixa';location.reload()}
const membroOk=()=>modoLocal||(souAdmin&&!!lojaAtual)||(!!euDoc&&euDoc.ativo!==false&&euDoc.loja===lojaAtual&&!!lojaInfo&&lojaInfo.ativo!==false);
function iniciarDados(){
 if(dadosOk)return;dadosOk=true;
 if(!modoLocal)assina('usuarios',()=>db.collection('usuarios').where('loja','==',lojaAtual).onSnapshot(s=>{const o={};s.docs.forEach(d=>{o[d.id]={...d.data(),id:d.id}});if(euDoc)o[myId]=euDoc;equipe=o;applyPerms();renderEquipe()},()=>{}));
 assina('loja',()=>col('config').doc('loja').onSnapshot(s=>setLoja(s.exists?s.data():null),()=>{}));
 col('produtos').onSnapshot(s=>{prods=new Map(s.docs.map(x=>x.data()).filter(p=>p&&p.codigo!=null).map(p=>[String(p.codigo),p]));renderEstoque();renderRapidos();renderCart();renderValor();renderRel()},()=>note('Erro ao carregar os produtos.'));
 if(isAdm){
  col('privado').doc('taxas').onSnapshot(s=>setTaxas(s.exists?s.data():null),()=>{});
  col('custos').onSnapshot(s=>{const o=new Map();s.docs.forEach(x=>{const d=x.data();if(d&&d.codigo!=null)o.set(String(d.codigo),Number(d.custo))});custos=o;renderValor();renderRel()},()=>{});
 }
}
function applyPerms(){
 isAdm=modoLocal||(souAdmin&&!!lojaAtual)||(!!euDoc&&euDoc.dono===true&&euDoc.loja===lojaAtual&&euDoc.ativo!==false&&!!lojaInfo&&lojaInfo.ativo!==false);
 me=!membroOk()?null:isAdm?ALL:(euDoc&&euDoc.perms&&typeof euDoc.perms==='object'?euDoc.perms:null);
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
 const fs=funcsDe(euDoc);
 const fn=modoLocal?'Modo demonstração':souAdmin?'Administrador geral':isAdm?'Dono da loja':euDoc&&me?(fs.length?fs.map(f=>FUNC[f].nome).join(' + '):'Acesso personalizado'):'';
 const nmLoja=souAdmin&&lojaAtual?' · Loja: '+((lojas[lojaAtual]||{}).nome||loja.nome||''):'';
 $('who').textContent=modoLocal?fn:((euDoc&&euDoc.nome)||(authUser&&mostraLogin(authUser.email))||'')+(fn?' · '+fn:'')+nmLoja;
 renderCart();renderRel();renderClientes();route();
}

/* ----- telas de login ----- */
function telaLogin(){
 if(authUser||!adminCarregado)return;$('conta').hidden=true;show('v-login');
 $('loginBox').hidden=!adminUid;$('primeiroBox').hidden=!!adminUid;
}
$('fLogin').addEventListener('submit',async e=>{e.preventDefault();if(!FBX)return;msg('msgLogin','Entrando…');
 try{await FBX.Au.signInWithEmailAndPassword(FBX.auth,paraEmail($('lgE').value),$('lgS').value);msg('msgLogin','')}catch(err){msg('msgLogin',erroAuth(err),false)}});
$('esqueci').onclick=async()=>{const em=$('lgE').value.trim();if(!em){msg('msgLogin','Digite seu usuário ou e-mail acima e toque de novo em “Esqueci minha senha”.',false);$('lgE').focus();return}
 if(!em.includes('@')){msg('msgLogin','Acesso por nome de usuário não recebe e-mail. Peça ao dono da loja um novo usuário e senha.',false);return}
 try{await FBX.Au.sendPasswordResetEmail(FBX.auth,em);msg('msgLogin','Enviamos um e-mail para '+em+' com o link para criar uma nova senha. Veja também a caixa de spam.',true)}catch(err){msg('msgLogin',erroAuth(err),false)}};
/* primeiro acesso: só o e-mail do administrador, confirmado por link */
const ADM=String(window.ADMIN_EMAIL||'').toLowerCase();
$('fPrim').addEventListener('submit',async e=>{e.preventDefault();if(!FBX)return;
 const nome=$('prN').value.trim(),em=$('prE').value.trim().toLowerCase(),s1=$('prS').value,s2=$('prS2').value;
 if(!ADM||em!==ADM){msg('msgPrim','O primeiro acesso é só para o administrador do sistema. Se você trabalha numa loja, peça seu usuário e senha ao dono dela.',false);return}
 if(s1!==s2){msg('msgPrim','As senhas não são iguais.',false);return}
 msg('msgPrim','Criando a conta…');
 try{try{sessionStorage.setItem('admNome',nome.slice(0,60))}catch(x){}
  try{await FBX.Au.createUserWithEmailAndPassword(FBX.auth,em,s1)}
  catch(err){if(err&&err.code==='auth/email-already-in-use')await FBX.Au.signInWithEmailAndPassword(FBX.auth,em,s1);else throw err}
 }catch(err){msg('msgPrim',erroAuth(err),false)}});
async function concluirAdmin(enviar){
 const u=FBX&&FBX.auth.currentUser;if(!u)return;
 try{await u.reload()}catch(e){}
 const cu=FBX.auth.currentUser;
 if(!cu.emailVerified){if(enviar){try{await FBX.Au.sendEmailVerification(cu);msg('msgVerif','Link enviado para '+cu.email+'. Veja também a caixa de spam.',true)}catch(e){msg('msgVerif',erroAuth(e),false)}}else msg('msgVerif','Ainda não aparece como confirmado. Clique no link do e-mail e tente de novo.',false);return}
 msg('msgVerif','Confirmado! Criando o acesso de administrador…');
 try{await cu.getIdToken(true);const F=FBX.F,D=FBX.db;let nome='';try{nome=sessionStorage.getItem('admNome')||''}catch(x){}
  await F.setDoc(F.doc(D,'config/admin'),{uid:cu.uid,ts:Date.now()});
  await F.setDoc(F.doc(D,'usuarios/'+cu.uid),{nome:nome||'Administrador',email:cu.email,admin:true,ativo:true,desde:Date.now()});
  location.reload();
 }catch(e){msg('msgVerif','Não foi possível concluir. ('+((e&&e.code)||'erro')+')',false)}
}
let verifEnviado=false;
function telaVerificar(){
 show('v-login');$('loginBox').hidden=true;$('primeiroBox').hidden=false;$('fPrim').hidden=true;$('verifBox').hidden=false;
 const em=authUser?String(authUser.email||'').toLowerCase():'';
 if(em!==ADM){$('verifTxt').textContent='O sistema ainda não foi ativado pelo administrador. Fale com quem te passou o endereço.';$('jaConf').hidden=true;$('reenv').hidden=true;return}
 $('verifEm').textContent=em;if(!verifEnviado){verifEnviado=true;concluirAdmin(true)}
}
$('jaConf').onclick=()=>concluirAdmin(false);$('reenv').onclick=()=>concluirAdmin(true);$('verifSair').onclick=()=>$('sair').click();
$('sair').onclick=async()=>{if(FBX){await FBX.Au.signOut(FBX.auth).catch(()=>{})}location.reload()};
$('semSair').onclick=()=>$('sair').click();
$('minhaSenha').onclick=()=>{$('senhaOv').hidden=false;$('fSenha').reset();msg('msgSenha','');$('ns1').focus()};
$('senhaX').onclick=()=>{$('senhaOv').hidden=true};
$('fSenha').addEventListener('submit',async e=>{e.preventDefault();if(!FBX||!FBX.auth.currentUser)return;const a=$('ns1').value,b=$('ns2').value;
 if(a!==b){msg('msgSenha','As senhas não são iguais.',false);return}
 try{await FBX.Au.updatePassword(FBX.auth.currentUser,a);msg('msgSenha','Senha trocada. Use a nova senha no próximo acesso.',true);setTimeout(()=>{$('senhaOv').hidden=true},1800)}
 catch(err){msg('msgSenha',err&&err.code==='auth/requires-recent-login'?'Por segurança, saia e entre de novo, e depois troque a senha.':erroAuth(err),false)}});

function show(id){$$('.view').forEach(s=>s.classList.toggle('on',s.id===id))}
function route(){
 if(!modoLocal&&!entrou)return;
 if(!modoLocal&&!adminCarregado){show('v-load');return}
 if(!modoLocal&&!adminUid&&!souAdmin){telaVerificar();return}
 if(!teamOk){show('v-load');return}
 const ok=(souAdmin?['lojas','caixa','clientes','estoque','relatorio','valor','equipe']:['caixa','clientes','estoque','relatorio','valor','equipe']).filter(can);
 if(!ok.length){show('v-sem');return}
 const h=location.hash.slice(1),v=ok.includes(h)?h:ok[0];
 show('v-'+v);$$('.tabs a').forEach(a=>a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(v==='caixa')scan.focus();if(v==='valor')renderValor();if(v==='equipe')renderEquipe();if(v==='lojas')renderLojas();
}
addEventListener('hashchange',route);
setPeriodo('hoje');renderCart();start();
