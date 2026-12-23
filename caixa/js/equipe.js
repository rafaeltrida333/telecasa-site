/* ===== CLIENTES ===== */
let cliSel=null;
function setClientes(arr){clientes=arr;$('cliList').innerHTML=clientes.slice().sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR')).slice(0,1500).map(c=>`<option value="${esc(c.nome)}">${esc(c.tel||'')}</option>`).join('');renderClientes()}
function renderClientes(){
 if(!can('clientes'))return;
 const q=$('cliBusca').value.trim().toLowerCase(),qd=q.replace(/\D/g,'');
 const arr=clientes.filter(c=>!q||String(c.nome).toLowerCase().includes(q)||(qd&&String(c.tel||'').replace(/\D/g,'').includes(qd))).sort((a,b)=>(Number(b.ultima)||0)-(Number(a.ultima)||0)||String(a.nome).localeCompare(String(b.nome),'pt-BR'));
 $('cliN').textContent='('+clientes.length+')';
 $('cliTab').innerHTML=arr.length?arr.slice(0,300).map(c=>`<tr data-cl="${esc(c.id)}" style="cursor:pointer"><td><b>${esc(c.nome)}</b></td><td>${esc(c.tel||'—')}</td><td class="r num">${Number(c.compras)||0}</td><td class="r num">${brl(c.gasto)}</td><td class="num">${c.ultima?esc(fdh(c.ultima)):'—'}</td></tr>`).join(''):'<tr><td colspan="5" class="empty">'+(clientes.length?'Nenhum cliente encontrado.':'Nenhum cliente ainda. Eles são criados quando o nome é preenchido na venda, ou aqui ao lado.')+'</td></tr>';
}
$('cliBusca').addEventListener('input',renderClientes);
$('cliTab').addEventListener('click',e=>{const tr=e.target.closest('[data-cl]');if(tr)abrirCliente(tr.dataset.cl)});
async function abrirCliente(id){
 const c=clientes.find(x=>x.id===id);if(!c)return;cliSel=id;
 $('cliTit').textContent=c.nome;$('cN').value=c.nome||'';$('cT').value=c.tel||'';$('cO').value=c.obs||'';
 const a=$('cWa');if(fone(c.tel)){a.href=waLink(c.tel,'Olá, '+String(c.nome).split(' ')[0]+'! Aqui é da '+(loja.nome||'loja')+'.');a.hidden=false}else a.hidden=true;
 $('cDel').hidden=false;msg('msgCli','');$('cliHist').innerHTML='<p class="sub">Carregando compras…</p>';
 if(innerWidth<760)$('cliDet').scrollIntoView({behavior:'smooth'});
 try{const s=await col('vendas').where('cliId','==',id).get();const vs=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.ts||0)-(a.ts||0));
  const tot=vs.reduce((a,v)=>a+(Number(v.total)||0),0),cont={};vs.forEach(v=>(v.itens||[]).forEach(i=>{cont[i.n]=(cont[i.n]||0)+(Number(i.q)||0)}));
  const fav=Object.entries(cont).sort((a,b)=>b[1]-a[1]).slice(0,5);
  $('cliHist').innerHTML=`<h3>Compras (${vs.length}) · ${brl(tot)}</h3>${fav.length?'<p class="sub" style="margin-top:0">Mais compra: '+fav.map(([n,q])=>esc(n)+' ('+r3(q).toLocaleString('pt-BR')+')').join(', ')+'</p>':''}<div class="scroll"><table class="stack"><thead><tr><th>Data</th><th>Itens</th><th class="r">Total</th></tr></thead><tbody>${vs.slice(0,50).map(v=>`<tr><td class="num">${esc(fdia(v.dia))} ${esc(v.hora||'')}</td><td>${(v.itens||[]).map(i=>esc(qx(i.q,i.un))+esc(i.n)).join(', ')}</td><td class="r num">${brl(v.total)}</td></tr>`).join('')||'<tr><td colspan="3" class="empty">Nenhuma compra registrada.</td></tr>'}</tbody></table></div>`;
 }catch(e){$('cliHist').innerHTML='<p class="sub">Não foi possível carregar as compras.</p>'}
}
function novoCliente(){cliSel=null;$('fCli').reset();$('cliTit').textContent='Novo cliente';$('cWa').hidden=true;$('cDel').hidden=true;$('cliHist').innerHTML='';msg('msgCli','')}
$('cNovo').onclick=novoCliente;
$('fCli').addEventListener('submit',async e=>{e.preventDefault();
 const d={nome:$('cN').value.trim().slice(0,80),tel:$('cT').value.trim().slice(0,30),obs:$('cO').value.trim().slice(0,500)};if(!d.nome)return;
 try{if(cliSel){await col('clientes').doc(cliSel).update(d);msg('msgCli','Cliente atualizado.',true)}
  else{const r=await col('clientes').add({...d,ts:Date.now(),compras:0,gasto:0});msg('msgCli','Cliente cadastrado.',true);cliSel=r.id;setTimeout(()=>abrirCliente(r.id),300)}}
 catch(err){msg('msgCli','Não foi possível salvar.',false)}});
$('cDel').onclick=e=>{if(!cliSel)return;twoStep(e.currentTarget,'Confirmar exclusão?',async()=>{try{await col('clientes').doc(cliSel).delete();novoCliente();msg('msgCli','Cliente excluído. As vendas dele continuam no relatório.',true)}catch(err){msg('msgCli','Não foi possível excluir.',false)}})};

/* ===== LOJA ===== */
function setLoja(d){loja=d||{};$('lojaNome').textContent=loja.nome||'Caixa e Estoque';document.title=(loja.nome?loja.nome+' — ':'')+'Caixa e Estoque';
 if(!$('fLoja').contains(document.activeElement)){$('lN').value=loja.nome||'';$('lT').value=loja.tel||'';$('lM').value=loja.msg||''}}
$('fLoja').addEventListener('submit',async e=>{e.preventDefault();const d={nome:$('lN').value.trim().slice(0,60),tel:$('lT').value.trim().slice(0,30),msg:$('lM').value.trim().slice(0,140)};
 try{await col('config').doc('loja').set(d);if(souAdmin&&d.nome)db.collection('lojas').doc(lojaAtual).update({nome:d.nome}).catch(()=>{});setLoja(d);msg('msgLoja','Dados da loja salvos.',true)}catch(err){msg('msgLoja','Não foi possível salvar.',false)}});

/* ===== BACKUP ===== */
$('backup').onclick=async()=>{
 msg('msgBk','Juntando os dados…');
 try{const g=async n=>(await col(n).get()).docs.map(d=>({...d.data(),id:d.id}));
  const [V,M,C,T,X]=await Promise.all([g('vendas'),g('movest'),g('clientes'),g('turnos'),g('caixamov')]);
  const [LV,LI]=await linhasVendas(V.sort((a,b)=>(a.ts||0)-(b.ts||0)));
  const ids=[...new Set([...M.map(m=>m.por),...T.flatMap(t=>[t.abertoPor,t.fechadoPor]),...X.map(x=>x.por)].filter(Boolean))],nm=await nomes(ids);
  const total=prods.size+custos.size+V.length+M.length+C.length+T.length+X.length+abertos.length+5;
  $('dbUso').textContent='Registros no sistema: '+total.toLocaleString('pt-BR')+'.';
  await baixarXLSX('backup-'+(loja.nome?loja.nome.replace(/[^A-Za-z0-9 _-]/g,'').trim()+'-':'')+hoje()+'.xlsx',[
   ['Produtos',[...prods.values()].sort((a,b)=>nomeP(a).localeCompare(nomeP(b),'pt-BR')).map(linhaProd)],
   ['Vendas',LV],['Itens vendidos',LI],
   ['Clientes',C.map(c=>({nome:c.nome,whatsapp:c.tel||'',compras:Number(c.compras)||0,total_gasto:Number(c.gasto)||0,ultima_compra:c.ultima?fdh(c.ultima):'',observacoes:c.obs||''}))],
   ['Movimentações estoque',M.sort((a,b)=>(a.ts||0)-(b.ts||0)).map(m=>({quando:fdh(m.ts),codigo:m.c,produto:m.n,tipo:TIPOM[m.tipo]||m.tipo,quantidade:Number(m.delta)||0,antes:Number(m.antes)||0,depois:Number(m.depois)||0,quem:nm[m.por]||'',motivo:m.motivo||''}))],
   ['Fechamentos de caixa',T.sort((a,b)=>(a.fim||0)-(b.fim||0)).map(t=>({abertura:fdh(t.inicio),fechamento:fdh(t.fim),abriu:nm[t.abertoPor]||'',fechou:nm[t.fechadoPor]||'',troco_inicial:t.inicial,vendas_dinheiro:t.vendasDin,reforcos:t.suprimentos,retiradas:t.sangrias,devolucoes:t.devolucoes,esperado:t.esperado,contado:t.contado,diferenca:t.diferenca}))],
   ['Retiradas e reforços',X.sort((a,b)=>(a.ts||0)-(b.ts||0)).map(x=>({quando:fdh(x.ts),tipo:x.tipo==='sangria'?'Retirada':x.tipo==='suprimento'?'Reforço':'Devolução',valor:x.valor,motivo:x.motivo||'',quem:nm[x.por]||''}))]],'msgBk');
 }catch(e){msg('msgBk','Não foi possível montar o backup.',false)}
};

/* ===== EQUIPE ===== */
$('funcs').innerHTML=Object.values(FUNC).map(f=>`<div class="func"><b>${f.nome}</b><ul>${Object.keys(f.p).map(p=>'<li>'+PERMS[p]+'</li>').join('')}<li>Desconto até ${f.desc}%</li></ul></div>`).join('')+'<div class="func"><b>Dono da loja</b><ul><li>Acesso a tudo da loja</li><li>Valor pago, valor do estoque, taxas e lucro</li><li>Cria os acessos da equipe e faz backup</li></ul></div>';
const fChips=(sel,attr)=>`<div class="fcs">${Object.entries(FUNC).map(([k,f])=>`<label class="fcl"><input type="checkbox" ${attr} data-f="${k}"${sel.includes(k)?' checked':''}>${f.nome}</label>`).join('')}</div>`;
$('addFcs').innerHTML=fChips(['vendedor'],'data-nf');
const papelDe=u=>u.admin?'Administrador geral':u.dono?'Dono da loja':(funcsDe(u).map(f=>FUNC[f].nome).join(' + ')||'Personalizado');
function renderEquipe(){
 if(!can('equipe'))return;
 const loc=modoLocal;$('eqCard').hidden=loc;$('addCard').hidden=loc;$('memCard').hidden=loc;if(loc)return;
 const ae=document.activeElement;if(ae&&ae.tagName==='INPUT'&&ae.type!=='checkbox'&&$('mems').contains(ae))return;
 const ids=Object.keys(equipe).filter(id=>id!==myId&&equipe[id].loja===lojaAtual).sort((a,b)=>(equipe[b].dono?1:0)-(equipe[a].dono?1:0)||String(equipe[a].nome).localeCompare(String(equipe[b].nome),'pt-BR'));
 const eu=euDoc||{};
 $('mems').innerHTML=`<div class="mem"><span class="av">${esc((eu.nome||'?')[0].toUpperCase())}</span><div><b>${esc(eu.nome||'Você')}</b> <span class="tag">você</span><div class="sub">${esc(mostraLogin(eu.email))} · ${esc(souAdmin?'Administrador geral — acesso a todas as lojas':'Dono da loja — acesso total')}</div></div></div>`+(ids.length?ids.map(id=>{const m=equipe[id]||{},pm=m.perms||{},on=m.ativo!==false,trava=m.dono&&!souAdmin;
  return `<div class="mem${on?'':' off'}"><span class="av">${esc((m.nome||'?')[0].toUpperCase())}</span><div><b>${esc(m.nome||'Sem nome')}</b>${m.dono?' <span class="tag">dono da loja</span>':''}${on?'':' <span class="tag">acesso desativado</span>'}<div class="sub">${ehUsuario(m.email)?'Usuário: ':''}${esc(mostraLogin(m.email))}</div></div>`+
  (trava?'<div class="sec">Só o administrador geral altera o dono da loja.</div>':
  `${souAdmin?`<div class="perms"><label><input type="checkbox" data-dn="${esc(id)}"${m.dono?' checked':''}>É dono desta loja (acesso total)</label></div>`:''}${m.dono?'':`<div class="sec">Cargos:</div>${fChips(funcsDe(m),'data-fc="'+esc(id)+'"')}<div class="sec">Permissões (ajuste fino):</div><div class="perms">${Object.keys(PERMS).map(k=>`<label><input type="checkbox" data-pm="${k}" data-id="${esc(id)}"${pm[k]?' checked':''}>${PERMS[k]}</label>`).join('')}</div><div class="nums"><label>Desconto máximo (%)<input data-dm="${esc(id)}" inputmode="decimal" value="${esc(String(m.descMax??0).replace('.',','))}"></label><label>Comissão sobre vendas (%)<input data-cm="${esc(id)}" inputmode="decimal" value="${esc(String(m.comissao??0).replace('.',','))}"></label></div>`}<div class="end">${ehUsuario(m.email)?'':`<button data-rs="${esc(id)}">Enviar e-mail para nova senha</button>`}<button data-at="${esc(id)}">${on?'Desativar acesso':'Reativar acesso'}</button></div>`)+`</div>`}).join(''):'<p class="empty">Ninguém além de você nesta loja ainda. Crie o acesso de cada pessoa no quadro acima.</p>');
}
const saveMembro=(id,patch,el)=>db.collection('usuarios').doc(id).update(patch).then(()=>msg(el||'msgEq','Salvo.',true)).catch(()=>msg(el||'msgEq','Não foi possível salvar.',false));
async function criarAcesso(nome,em,se,dados,msgEl){
 em=String(em).toLowerCase();const ex=Object.values(todos).find(u=>String(u.email).toLowerCase()===em);
 if(ex){if(ex.admin)throw{code:'x/admin'};await db.collection('usuarios').doc(ex.id).update({...dados,nome:nome.slice(0,60),ativo:true});return ex.id}
 if(String(se||'').length<6)throw{code:'auth/weak-password'};
 const uid=await FBX.criarConta(em,se);
 await db.collection('usuarios').doc(uid).set({nome:nome.slice(0,60),email:em,ativo:true,desde:Date.now(),...dados});
 return uid;
}
$('fAdd').addEventListener('submit',async e=>{e.preventDefault();if(!isAdm||!FBX)return;
 const nome=$('adN').value.trim(),em=paraEmail($('adE').value),se=$('adS').value,fs=$$('[data-nf]:checked',$('addFcs')).map(i=>i.dataset.f);
 if(!loginOk($('adE').value)){msg('msgAdd','Use um e-mail ou um nome de usuário com pelo menos 3 letras.',false);return}
 if(!fs.length){msg('msgAdd','Marque pelo menos um cargo.',false);return}
 msg('msgAdd','Criando o acesso…');const b=$('fAdd').querySelector('button');b.disabled=true;
 try{await criarAcesso(nome,em,se,{loja:lojaAtual,dono:false,funcoes:fs,perms:uniao(fs),descMax:Math.max(...fs.map(f=>FUNC[f].desc)),comissao:0},'msgAdd');
  msg('msgAdd','Acesso criado. Passe para '+nome+': o endereço do sistema, o '+(ehUsuario(em)?'usuário “'+mostraLogin(em)+'”':'e-mail '+em)+' e a senha que você digitou. A pessoa pode trocar a senha depois, em “Trocar senha”.',true);$('fAdd').reset();$('addFcs').innerHTML=fChips(['vendedor'],'data-nf');
 }catch(err){msg('msgAdd',err&&err.code==='auth/email-already-in-use'?'Este usuário ou e-mail já existe. Escolha outro (ex.: maria.silva ou maria2).':err&&err.code&&err.code.startsWith('auth/')?erroAuth(err):'Não foi possível criar o acesso.',false)}
 b.disabled=false;
});
async function resetSenha(email,el){try{await FBX.Au.sendPasswordResetEmail(FBX.auth,email);msg(el,'E-mail para criar nova senha enviado para '+email+'.',true)}catch(err){msg(el,erroAuth(err),false)}}
$('v-equipe').addEventListener('click',async e=>{
 const rs=e.target.closest('[data-rs]'),at=e.target.closest('[data-at]');
 if(rs){const m=equipe[rs.dataset.rs];if(m&&m.email)resetSenha(m.email,'msgEq')}
 if(at){const id=at.dataset.at,m=equipe[id];if(!m)return;const on=m.ativo!==false;
  if(on)twoStep(at,'Confirmar? A pessoa perde o acesso',()=>saveMembro(id,{ativo:false}));else saveMembro(id,{ativo:true})}
});
$('v-equipe').addEventListener('change',e=>{
 const fc=e.target.closest('[data-fc]'),pm=e.target.closest('[data-pm]'),dm=e.target.closest('[data-dm]'),cm=e.target.closest('[data-cm]'),dn=e.target.closest('[data-dn]');
 if(dn&&souAdmin){const id=dn.dataset.dn,m=equipe[id]||{};saveMembro(id,dn.checked?{dono:true,perms:ALL,descMax:100}:{dono:false,perms:uniao(funcsDe(m)),descMax:funcsDe(m).length?Math.max(...funcsDe(m).map(f=>FUNC[f].desc)):0})}
 if(fc){const id=fc.dataset.fc,fs=$$('input:checked',fc.closest('.fcs')).map(i=>i.dataset.f);saveMembro(id,{funcoes:fs,perms:uniao(fs),descMax:fs.length?Math.max(...fs.map(f=>FUNC[f].desc)):0})}
 if(pm){const id=pm.dataset.id,cur=equipe[id]||{};saveMembro(id,{perms:{...(cur.perms||{}),[pm.dataset.pm]:pm.checked}})}
 if(dm||cm){const el=dm||cm,id=el.dataset.dm||el.dataset.cm,v=num(el.value);if(!(v>=0&&v<=100)){msg('msgEq','Use um número entre 0 e 100.',false);return}saveMembro(id,{[dm?'descMax':'comissao']:r2(v)})}
});

/* ===== LOJAS (administrador geral) ===== */
function renderLojas(){
 if(!souAdmin)return;
 const ids=Object.keys(lojas).sort((a,b)=>String(lojas[a].nome).localeCompare(String(lojas[b].nome),'pt-BR'));
 $('lojasN').textContent='('+ids.length+')';
 const porLoja={};Object.values(todos).forEach(u=>{if(u.loja)(porLoja[u.loja]=porLoja[u.loja]||[]).push(u)});
 $('lojasList').innerHTML=ids.length?ids.map(id=>{const L=lojas[id],us=porLoja[id]||[],donos=us.filter(u=>u.dono),on=L.ativo!==false;
  return `<div class="mem${on?'':' off'}"><span class="av">${esc((L.nome||'?')[0].toUpperCase())}</span><div><b>${esc(L.nome||id)}</b>${id===lojaAtual?' <span class="tag">aberta agora</span>':''}${on?'':' <span class="tag">desativada</span>'}<div class="sub">Dono: ${donos.length?donos.map(d=>esc(d.nome)+' ('+esc(mostraLogin(d.email))+')').join(', '):'—'} · ${us.length} pessoa${us.length===1?'':'s'}${L.criado?' · criada em '+esc(fdia(ymd(new Date(Number(L.criado))))):''}</div></div><div class="end">${id===lojaAtual?'':`<button class="red" data-ent="${esc(id)}">Entrar nesta loja</button>`}<button data-lat="${esc(id)}">${on?'Desativar loja':'Reativar loja'}</button></div></div>`}).join(''):'<p class="empty">Nenhuma loja ainda. Crie a primeira no quadro acima.</p>';
 const q=$('todosBusca').value.trim().toLowerCase();
 const us=Object.values(todos).filter(u=>!q||String(u.nome).toLowerCase().includes(q)||String(u.email).toLowerCase().includes(q)||String((lojas[u.loja]||{}).nome||'').toLowerCase().includes(q))
  .sort((a,b)=>(b.admin?1:0)-(a.admin?1:0)||String((lojas[a.loja]||{}).nome||'').localeCompare(String((lojas[b.loja]||{}).nome||''),'pt-BR')||(b.dono?1:0)-(a.dono?1:0)||String(a.nome).localeCompare(String(b.nome),'pt-BR'));
 $('todosTab').innerHTML=us.length?us.map(u=>{const on=u.ativo!==false;return `<tr><td><b>${esc(u.nome||'—')}</b></td><td>${esc(mostraLogin(u.email))}</td><td>${esc(u.admin?'Todas':(lojas[u.loja]||{}).nome||'—')}</td><td>${esc(papelDe(u))}</td><td class="${on?'ok':'low'}">${on?'Ativo':'Desativado'}</td><td class="r">${u.admin?'':`${ehUsuario(u.email)?'':`<button data-trs="${esc(u.id)}">Nova senha</button> `}<button data-tat="${esc(u.id)}">${on?'Desativar':'Reativar'}</button>`}</td></tr>`}).join(''):'<tr><td colspan="6" class="empty">Ninguém encontrado.</td></tr>';
}
$('todosBusca').addEventListener('input',renderLojas);
$('v-lojas').addEventListener('click',e=>{
 const en=e.target.closest('[data-ent]'),la=e.target.closest('[data-lat]'),tr=e.target.closest('[data-trs]'),ta=e.target.closest('[data-tat]');
 if(en)trocarLoja(en.dataset.ent);
 if(la){const id=la.dataset.lat,on=lojas[id].ativo!==false;const fz=()=>db.collection('lojas').doc(id).update({ativo:!on}).then(()=>msg('msgLojas',on?'Loja desativada: ninguém dela consegue entrar até você reativar.':'Loja reativada.',true)).catch(()=>msg('msgLojas','Não foi possível alterar.',false));if(on)twoStep(la,'Confirmar? Ninguém da loja entra',fz);else fz()}
 if(tr){const u=todos[tr.dataset.trs];if(u&&u.email)resetSenha(u.email,'msgTodos')}
 if(ta){const u=todos[ta.dataset.tat];if(!u)return;const on=u.ativo!==false;const fz=()=>saveMembro(u.id,{ativo:!on},'msgTodos');if(on)twoStep(ta,'Confirmar?',fz);else fz()}
});
$('fNovaLoja').addEventListener('submit',async e=>{e.preventDefault();if(!souAdmin||!FBX)return;
 const nome=$('nlN').value.trim(),dn=$('nlD').value.trim(),em=paraEmail($('nlE').value),se=$('nlS').value;
 if(!loginOk($('nlE').value)){msg('msgNL','Use um e-mail ou um nome de usuário com pelo menos 3 letras.',false);return}
 const id=(nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'loja')+'-'+Math.random().toString(36).slice(2,6);
 msg('msgNL','Criando a loja…');const b=$('fNovaLoja').querySelector('button');b.disabled=true;
 try{
  const uid=await criarAcesso(dn,em,se,{loja:id,dono:true,perms:ALL,funcoes:['gerente'],descMax:100,comissao:0},'msgNL');
  await db.collection('lojas').doc(id).set({nome:nome.slice(0,60),ativo:true,criado:Date.now(),dono:uid});
  await db.collection('lojas/'+id+'/config').doc('loja').set({nome:nome.slice(0,60),tel:'',msg:''});
  msg('msgNL','Loja “'+nome+'” criada. Passe para '+dn+': o endereço do sistema, o '+(ehUsuario(em)?'usuário “'+mostraLogin(em)+'”':'e-mail '+em)+(se?' e a senha que você digitou':'')+'. Ele entra como dono e cria a equipe dele.',true);$('fNovaLoja').reset();
 }catch(err){msg('msgNL',err&&err.code==='x/admin'?'Esse e-mail é o do administrador geral. Use outro e-mail para o dono.':err&&err.code&&err.code.startsWith('auth/')?erroAuth(err):'Não foi possível criar a loja.',false)}
 b.disabled=false;
});
