/* Conexão com o Firebase (login e banco de dados). Carregado como módulo. */
const V='10.12.2';
const cfg=window.FIREBASE_CONFIG||{};
const configurado=cfg.apiKey&&!String(cfg.apiKey).includes('COLE');
if(!configurado){window.fbPronto(null)}
else{
 try{
  const A=await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const Au=await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
  const F=await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const app=A.initializeApp(cfg);
  let fs;
  try{fs=F.initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})})}
  catch(e){fs=F.initializeFirestore(app,{ignoreUndefinedProperties:true})}
  const auth=Au.getAuth(app);
  /* cria a conta de um funcionário sem deslogar o dono */
  async function criarConta(email,senha){
   const app2=A.initializeApp(cfg,'cadastro-'+Date.now());
   try{const a2=Au.getAuth(app2);const r=await Au.createUserWithEmailAndPassword(a2,email,senha);const uid=r.user.uid;await Au.signOut(a2);return uid}
   finally{A.deleteApp(app2).catch(()=>{})}
  }
  window.fbPronto({cfg,app,db:fs,auth,F,Au,criarConta});
 }catch(e){console.error(e);window.fbPronto({erro:e})}
}
