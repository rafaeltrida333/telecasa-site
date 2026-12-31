import {firebaseConfig,ADMIN_EMAIL} from './config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut,createUserWithEmailAndPassword,sendPasswordResetEmail,setPersistence,browserLocalPersistence} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,updateDoc,deleteDoc,collection,getDocs,Timestamp,serverTimestamp,writeBatch} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
setPersistence(auth,browserLocalPersistence);
const isAdmin=u=>!!u&&u.email&&u.email.toLowerCase()===ADMIN_EMAIL.toLowerCase();
const toUser=(id,d)=>({uid:id,nome:d.nome||'',email:d.email||'',projetos:d.projetos||[],ativo:d.ativo!==false,validade:d.validade?d.validade.toDate():null});
const ALF='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const novoCodigo=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>ALF[b%ALF.length]).join('');
window.TC={
 onAuth:cb=>onAuthStateChanged(auth,cb),
 login:(e,s)=>signInWithEmailAndPassword(auth,e.trim(),s),
 sair:()=>signOut(auth),
 reset:e=>sendPasswordResetEmail(auth,e.trim()),
 async eu(){const u=auth.currentUser;if(!u)return null;if(isAdmin(u))return{admin:true,nome:'Administrador',email:u.email,projetos:['damha','urba','elvira','vitta','bild'],ativo:true,validade:null};
  const s=await getDoc(doc(db,'usuarios',u.uid));return s.exists()?toUser(u.uid,s.data()):{nome:'',email:u.email,projetos:[],ativo:false,validade:null}},
 async dados(p){const s=await getDoc(doc(db,'dados',p));if(!s.exists())throw{code:'sem-dados'};return JSON.parse(s.data().json)},
 async temDados(){const r={};for(const p of ['urba','elvira','damha']){try{const s=await getDoc(doc(db,'dados',p));r[p]=s.exists()?(s.data().atualizado?s.data().atualizado.toDate():true):false}catch(e){r[p]=false}}return r},
 async usuarios(){const q=await getDocs(collection(db,'usuarios'));return q.docs.map(d=>toUser(d.id,d.data()))},
 async convites(){const q=await getDocs(collection(db,'convites'));return q.docs.map(d=>({codigo:d.id,...d.data(),validade:d.data().validade.toDate()})).filter(c=>!c.usado)},
 async convidar({nome,projetos,validade}){const codigo=novoCodigo();await setDoc(doc(db,'convites',codigo),{nome,projetos,validade:Timestamp.fromDate(validade),usado:false,criado:serverTimestamp()});return codigo},
 apagarConvite:c=>deleteDoc(doc(db,'convites',c)),
 salvarConvite:(c,projetos)=>updateDoc(doc(db,'convites',c),{projetos}),
 // primeiro acesso: a pessoa cria o login com o código
 async ativar({codigo,email,senha}){
  codigo=codigo.trim().toUpperCase();
  const c=await createUserWithEmailAndPassword(auth,email.trim(),senha);
  try{
   const cv=await getDoc(doc(db,'convites',codigo));
   if(!cv.exists()||cv.data().usado)throw{code:'convite-invalido'};
   const d=cv.data(),b=writeBatch(db);
   b.set(doc(db,'usuarios',c.user.uid),{nome:d.nome,email:c.user.email,projetos:d.projetos,validade:d.validade,ativo:true,convite:codigo});
   b.update(doc(db,'convites',codigo),{usado:true,uid:c.user.uid});
   await b.commit();
  }catch(e){try{await c.user.delete()}catch(x){await signOut(auth)}throw e.code?e:{code:'convite-invalido'}}
 },
 salvar:(uid,{nome,projetos,validade,ativo})=>updateDoc(doc(db,'usuarios',uid),{nome,projetos,ativo,validade:Timestamp.fromDate(validade)}),
 subirDados:(p,obj)=>setDoc(doc(db,'dados',p),{json:JSON.stringify(obj),atualizado:serverTimestamp()})
};
window.dispatchEvent(new Event('tc-pronto'));
