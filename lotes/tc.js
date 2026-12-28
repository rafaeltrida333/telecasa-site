import {firebaseConfig,ADMIN_EMAIL} from './config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut,createUserWithEmailAndPassword,sendPasswordResetEmail,setPersistence,browserLocalPersistence} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,updateDoc,collection,getDocs,Timestamp,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
setPersistence(auth,browserLocalPersistence);
const isAdmin=u=>!!u&&u.email&&u.email.toLowerCase()===ADMIN_EMAIL.toLowerCase();
const toUser=(id,d)=>({uid:id,nome:d.nome||'',email:d.email||'',projetos:d.projetos||[],ativo:d.ativo!==false,validade:d.validade?d.validade.toDate():null});
window.TC={
 onAuth:cb=>onAuthStateChanged(auth,cb),
 login:(e,s)=>signInWithEmailAndPassword(auth,e.trim(),s),
 sair:()=>signOut(auth),
 reset:e=>sendPasswordResetEmail(auth,e.trim()),
 async eu(){const u=auth.currentUser;if(!u)return null;if(isAdmin(u))return{admin:true,nome:'Administrador',email:u.email,projetos:['damha','urba'],ativo:true,validade:null};
  const s=await getDoc(doc(db,'usuarios',u.uid));return s.exists()?toUser(u.uid,s.data()):{nome:'',email:u.email,projetos:[],ativo:false,validade:null}},
 async dados(p){const s=await getDoc(doc(db,'dados',p));if(!s.exists())throw{code:'sem-dados'};return JSON.parse(s.data().json)},
 async usuarios(){const q=await getDocs(collection(db,'usuarios'));return q.docs.map(d=>toUser(d.id,d.data()))},
 async criar({nome,email,senha,projetos,validade}){
  const sec=initializeApp(firebaseConfig,'sec'+Date.now()),sa=getAuth(sec);
  const c=await createUserWithEmailAndPassword(sa,email.trim(),senha);await signOut(sa);
  await setDoc(doc(db,'usuarios',c.user.uid),{nome,email:email.trim().toLowerCase(),projetos,ativo:true,validade:Timestamp.fromDate(validade),criado:serverTimestamp()});return c.user.uid},
 salvar:(uid,{nome,projetos,validade,ativo})=>updateDoc(doc(db,'usuarios',uid),{nome,projetos,ativo,validade:Timestamp.fromDate(validade)}),
 subirDados:(p,obj)=>setDoc(doc(db,'dados',p),{json:JSON.stringify(obj),atualizado:serverTimestamp()})
};
window.dispatchEvent(new Event('tc-pronto'));
