/* ===== ESTOQUE ===== */
let fotoAtual=null,movs=[],editando=null;
const TIPOM={entrada:'Entrada',perda:'Perda / avaria',uso:'Uso interno',ajuste:'Ajuste',cadastro:'Cadastro',devolucao:'Devolução de cliente',estorno:'Estorno de venda',importacao:'Importação'};

/* fotos */
function lerFoto(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{const M=240,s=Math.min(1,M/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.75))};
 im.onerror=()=>{URL.revokeObjectURL(url);rej()};im.src=url})}
function showFoto(f){fotoAtual=okImg(f)?f:null;const pv=$('fPv');pv.textContent='';if(fotoAtual){const i=document.createElement('img');i.src=fotoAtual;i.alt='';pv.appendChild(i)}else pv.textContent='Sem foto';$('pfX').hidden=!fotoAtual}
const onFoto=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{showFoto(await lerFoto(f))}catch(err){msg('msgP','Não foi possível ler essa foto. Tente outra.',false)}};
$('pf').addEventListener('change',onFoto);$('pfC').addEventListener('change',onFoto);$('pfX').onclick=()=>showFoto(null);

/* leitura de código pela foto */
let zx=null;
function loadZX(){return zx||(zx=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';s.onload=()=>window.ZXing?res(window.ZXing):rej();s.onerror=()=>{zx=null;rej()};document.head.appendChild(s)}))}
async function lerCodigo(file){
 const url=URL.createObjectURL(file);
 try{const im=new Image();im.src=url;await im.decode();
  if('BarcodeDetector' in window){try{const r=await new BarcodeDetector().detect(im);if(r.length)return r[0].rawValue}catch(e){}}
  const Z=await loadZX(),c=document.createElement('canvas'),M=1400,s=Math.min(1,M/Math.max(im.width,im.height));
  c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const im2=new Image();im2.src=c.toDataURL('image/jpeg',.9);await im2.decode();
  const h=new Map();h.set(Z.DecodeHintType.TRY_HARDER,true);
  const r=await new Z.BrowserMultiFormatReader(h).decodeFromImageElement(im2);return r?r.getText():null;
 }catch(e){return null}finally{URL.revokeObjectURL(url)}
}
$$('.camIn').forEach(inp=>inp.addEventListener('change',async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 const caixa=inp.dataset.t==='scan',m=caixa?'msgCam':'msgCamP';
 msg(m,'Lendo o código…');const code=await lerCodigo(f);
 if(!code){msg(m,'Não consegui ler. Tente mais perto, com boa luz e o código reto, ou digite.',false);return}
 msg(m,'');if(caixa)lookup(code.trim());else{$('pc').value=code.trim();codeCheck();$('pn').focus()}
}));

/* câmera ao vivo: lê vários códigos seguidos no caixa */
let camCtl=null,camAlvo=null,camUlt='',camUltT=0;
function bip(){try{const a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.frequency.value=1700;g.gain.value=.12;o.connect(g);g.connect(a.destination);o.start();setTimeout(()=>{o.stop();a.close()},110)}catch(e){}}
function fecharCamera(){if(camCtl){try{camCtl.reset()}catch(e){}camCtl=null}const v=$('camV');if(v.srcObject){try{v.srcObject.getTracks().forEach(t=>t.stop())}catch(e){}v.srcObject=null}$('camOv').hidden=true}
function codigoLido(c){c=String(c||'').trim();if(!c)return;const t=Date.now();if(c===camUlt&&t-camUltT<2500)return;camUlt=c;camUltT=t;bip();
 if(camAlvo==='scan'){const p=prods.get(c);if(!p||p.un==='kg'){fecharCamera();lookup(c);return}addCart(p);msg('camMsg','✓ '+nomeP(p)+' — '+brl(p.preco)+'. Pode ler o próximo.',true)}
 else{fecharCamera();$('pc').value=c;codeCheck();$('pn').focus()}}
async function abrirCamera(alvo){
 camAlvo=alvo;camUlt='';$('camOv').hidden=false;msg('camMsg','Abrindo a câmera…');
 try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw 0;
  const Z=await loadZX(),h=new Map();h.set(Z.DecodeHintType.TRY_HARDER,true);
  const rd=new Z.BrowserMultiFormatReader(h,250);camCtl=rd;
  await rd.decodeFromConstraints({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}},$('camV'),r=>{if(r)codigoLido(r.getText())});
  msg('camMsg','Aponte para o código de barras, na linha vermelha.');
 }catch(e){if(camCtl){try{camCtl.reset()}catch(x){}camCtl=null}msg('camMsg','Não foi possível abrir a câmera ao vivo (permita o uso da câmera no navegador). Você pode usar uma foto.',false)}
}
$$('.camBtn').forEach(b=>b.addEventListener('click',()=>abrirCamera(b.dataset.t)));
$('camX').onclick=fecharCamera;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('camOv').hidden)fecharCamera()});
$('camFoto').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;msg('camMsg','Lendo a foto…');const c=await lerCodigo(f);if(!c){msg('camMsg','Não consegui ler. Tente mais perto e com boa luz.',false);return}camUlt='';codigoLido(c)});

/* EAN-13 (para códigos gerados e etiquetas) */
const EL=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const EG=['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
const ER=EL.map(s=>[...s].map(b=>b==='1'?'0':'1').join(''));
const EP=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const eanDV=d12=>{let s=0;for(let i=0;i<12;i++)s+=(+d12[i])*(i%2?3:1);return String((10-s%10)%10)};
function eanOk(c){c=String(c);if(/^\d{12}$/.test(c))c='0'+c;return /^\d{13}$/.test(c)&&eanDV(c.slice(0,12))===c[12]?c:null}
function eanBits(c){const f=+c[0],p=EP[f];let b='101';for(let i=1;i<=6;i++)b+=(p[i-1]==='L'?EL:EG)[+c[i]];b+='01010';for(let i=7;i<=12;i++)b+=ER[+c[i]];return b+'101'}
function gerarCodigo(){for(let t=0;t<50;t++){const d='200'+String(Date.now()%1e6).padStart(6,'0')+String(Math.floor(Math.random()*1000)).padStart(3,'0');const c=d+eanDV(d);if(!prods.has(c))return c}return '200'+Date.now()}
function etiquetaSVG(p,x,y,w,h){ // em mm
 const c=eanOk(p.codigo),nm=nomeP(p),pr=brl(p.preco)+(p.un==='kg'?'/kg':'');
 let s=`<g transform="translate(${x},${y})"><rect x="0" y="0" width="${w}" height="${h}" fill="#fff" stroke="#bbb" stroke-width="0.2"/>`;
 s+=`<text x="${w/2}" y="5" font-family="Arial" font-size="3.2" text-anchor="middle" font-weight="bold">${esc(nm.length>34?nm.slice(0,33)+'…':nm)}</text>`;
 s+=`<text x="${w/2}" y="10.5" font-family="Arial" font-size="5" text-anchor="middle" font-weight="bold">${esc(pr)}</text>`;
 if(c){const b=eanBits(c),mw=(w-8)/b.length;let bars='';for(let i=0;i<b.length;i++)if(b[i]==='1')bars+=`<rect x="${(4+i*mw).toFixed(3)}" y="12" width="${(mw+0.02).toFixed(3)}" height="${h-17}" fill="#000"/>`;
  s+=bars+`<text x="${w/2}" y="${h-1.6}" font-family="Arial" font-size="2.8" text-anchor="middle" letter-spacing="0.6">${c}</text>`}
 else s+=`<text x="${w/2}" y="${h/2+5}" font-family="Arial" font-size="3.4" text-anchor="middle">${esc(p.codigo)}</text>`;
 return s+'</g>';
}
function folhaSVG(p,n){const cols=3,w=63,h=34,gx=4.5,gy=2,mx=8,my=10,pg=Math.max(1,Math.min(24,n));let s='';
 for(let i=0;i<pg;i++){const cx=i%cols,cy=Math.floor(i/cols);s+=etiquetaSVG(p,mx+cx*(w+gx),my+cy*(h+gy),w,h)}
 return `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">${s}</svg>`}
$('pEtq').onclick=()=>{
 const p=prods.get($('pc').value.trim());if(!p)return;const ok=eanOk(p.codigo);
 $('etq').innerHTML=`<b>Etiqueta</b>${ok?'':'<div class="sub">Este código não é do padrão EAN-13, então a etiqueta mostra só o número. Use “Gerar código” num produto novo para ter código de barras.</div>'}<div style="margin:8px 0"><span class="lab"><svg viewBox="0 0 63 34" width="252" height="136">${etiquetaSVG(p,0,0,63,34)}</svg></span></div><div class="srow"><label>Quantidade<input id="etqN" type="number" min="1" max="24" value="24" style="width:90px"></label><button type="button" class="red" id="etqB" style="align-self:end">Baixar folha A4 para imprimir</button></div><div class="sub">A folha tem até 24 etiquetas (3 por linha, 63 × 34 mm). Imprima em tamanho real.</div><div class="msg" id="msgEtq"></div>`;
 $('etqB').onclick=()=>baixar('etiquetas-'+String(p.codigo)+'.svg',folhaSVG(p,+$('etqN').value||24),'msgEtq');
};

/* formulário de produto */
function fillForm(p){editando=String(p.codigo);$('pc').value=p.codigo;$('pn').value=p.nome||'';$('pv').value=p.varia||'';$('pcat').value=p.cat||'';$('pforn').value=p.forn||'';$('pp').value=virg(p.preco);$('pun').value=p.un==='kg'?'kg':'un';$('pq').value=p.un==='kg'?virg(p.estoque,3):(Number(p.estoque)||0);$('pmin').value=p.min==null||p.min===''?'':String(p.min).replace('.',',');$('prap').checked=!!p.rapido;
 const k=custoDe(p.codigo);$('pk').value=k==null?'':virg(k);showFoto(p.foto);$('fTit').textContent='Editar produto';$('pVar').hidden=false;$('pEtq').hidden=false;$('etq').innerHTML=''}
function clearForm(){$('fProd').reset();editando=null;showFoto(null);$('fTit').textContent='Cadastrar produto';$('pVar').hidden=true;$('pEtq').hidden=true;$('etq').innerHTML=''}
function codeCheck(){const p=prods.get($('pc').value.trim());if(p){fillForm(p);msg('msgP','Este produto já está cadastrado. Edite e salve.')}else{editando=null;$('fTit').textContent='Cadastrar produto';$('pVar').hidden=true;$('pEtq').hidden=true}}
$('pc').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();codeCheck();$('pn').focus()}});
$('pc').addEventListener('change',codeCheck);
$('pcGen').onclick=()=>{$('pc').value=gerarCodigo();codeCheck();$('pn').focus();msg('msgP','Código gerado. Depois de salvar, use “Etiqueta com código” para imprimir.')};
$('pClear').onclick=()=>{clearForm();msg('msgP','');$('pc').focus()};
$('pVar').onclick=()=>{const base=$('pn').value;$('pc').value='';$('pv').value='';$('pq').value='';editando=null;showFoto(null);$('fTit').textContent='Nova variação de '+base;$('pVar').hidden=true;$('pEtq').hidden=true;$('pc').focus();msg('msgP','Bipe o código da nova variação (ou gere um) e informe tamanho/cor.')};
$('fProd').addEventListener('submit',async e=>{
 e.preventDefault();if(!has('estoque'))return;
 const c=$('pc').value.trim(),preco=r2(num($('pp').value)),q=r3(num($('pq').value)||0),mn=$('pmin').value.trim();
 if(!(preco>=0)){msg('msgP','Preço inválido. Use por exemplo 12,50.',false);return}
 let k;if(can('custo')){const kv=$('pk').value.trim();k=kv?r2(num(kv)):null;if(kv&&!(k>=0)){msg('msgP','Valor pago inválido.',false);return}}
 const dados={nome:$('pn').value.trim(),varia:$('pv').value.trim(),cat:$('pcat').value.trim(),forn:$('pforn').value.trim(),preco,un:$('pun').value,min:mn===''?null:r3(num(mn)||0),rapido:$('prap').checked,foto:fotoAtual||''};
 try{
  const atual=prods.get(c);
  if(atual){await col('produtos').doc(pid(c)).update(dados);const ant=Number(atual.estoque)||0;if(Math.abs(q-ant)>0.0005)await mexeEstoque(c,r3(q-ant),{tipo:'ajuste',motivo:'Alterado no cadastro'})}
  else{await col('produtos').doc(pid(c)).set({codigo:c,...dados,estoque:q,ts:Date.now()});await addMov({tipo:'cadastro',c,n:dados.nome+(dados.varia?' — '+dados.varia:''),delta:q,antes:0,depois:q})}
  if(can('custo')&&k!==custoDe(c))await putCusto(c,k);
  msg('msgP','“'+dados.nome+(dados.varia?' — '+dados.varia:'')+'” salvo: '+brl(preco)+(dados.un==='kg'?'/kg':'')+', '+qtxt(q,dados.un)+' em estoque.',true);clearForm();$('pc').focus();
 }catch(err){msg('msgP','Não foi possível salvar.',false)}
});

/* lista de produtos */
$('pBusca').addEventListener('input',renderEstoque);$('pCatF').addEventListener('change',renderEstoque);
$('pList').addEventListener('click',e=>{
 const ed=e.target.closest('button[data-ed]'),dl=e.target.closest('button[data-del]');
 if(ed){const p=prods.get(ed.dataset.ed);if(p){fillForm(p);msg('msgP','');scrollTo({top:0,behavior:'smooth'});$('pn').focus()}}
 if(dl)twoStep(dl,'Confirmar?',async()=>{try{const c=dl.dataset.del,p=prods.get(c);await col('produtos').doc(pid(c)).delete();if(can('custo'))col('custos').doc(pid(c)).delete().catch(()=>{});addMov({tipo:'ajuste',c,n:p?nomeP(p):c,delta:-(Number(p&&p.estoque)||0),antes:Number(p&&p.estoque)||0,depois:0,motivo:'Produto excluído'})}catch(err){msg('msgP','Não foi possível excluir.',false)}});
});
function renderEstoque(){
 const q=$('pBusca').value.trim().toLowerCase(),cf=$('pCatF').value;
 const arr=[...prods.values()].filter(p=>(!q||nomeP(p).toLowerCase().includes(q)||String(p.codigo).includes(q))&&(!cf||(p.cat||'')===cf)).sort((a,b)=>nomeP(a).localeCompare(nomeP(b),'pt-BR'));
 $('pCount').textContent='('+prods.size+')';
 $('pList').innerHTML=arr.length?arr.map(p=>{const e=Number(p.estoque)||0,low=e<=minDe(p);return `<tr><td><div class="pcell">${thumb(p.foto)}<span><b>${esc(nomeP(p))}</b>${p.rapido?'<span class="tag">rápido</span>':''}${p.forn?'<br><span class="sub">'+esc(p.forn)+'</span>':''}</span></div></td><td>${esc(p.codigo)}</td><td>${esc(p.cat||'—')}</td><td class="r num">${brl(p.preco)}${p.un==='kg'?'/kg':''}</td><td class="r num ${low?'low':''}">${qtxt(e,p.un)}${low?' · repor':''}</td><td class="r"><button type="button" data-ed="${esc(p.codigo)}">Editar</button> <button type="button" data-del="${esc(p.codigo)}">Excluir</button></td></tr>`}).join(''):`<tr><td colspan="6" class="empty">${prods.size?'Nenhum produto encontrado.':'Nenhum produto cadastrado ainda. Use o formulário acima, importe uma planilha ou bipe no Caixa.'}</td></tr>`;
 // listas auxiliares
 const cats=[...new Set([...prods.values()].map(p=>p.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 const forns=[...new Set([...prods.values()].map(p=>p.forn).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 $('catList').innerHTML=cats.map(c=>`<option value="${esc(c)}">`).join('');$('fornList').innerHTML=forns.map(c=>`<option value="${esc(c)}">`).join('');
 const cur=$('pCatF').value;$('pCatF').innerHTML='<option value="">Todas as categorias</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');$('pCatF').value=cats.includes(cur)?cur:'';
 $('prodList').innerHTML=[...prods.values()].slice(0,2000).map(p=>`<option value="${esc(p.codigo)}">${esc(nomeP(p))}</option>`).join('');
 renderRepor();
}

/* repor */
function precisaRepor(){return[...prods.values()].filter(p=>(Number(p.estoque)||0)<=minDe(p)).map(p=>{const e=Number(p.estoque)||0,m=minDe(p);return{p,e,m,sug:p.un==='kg'?r3(Math.max(m*2-e,0)):Math.max(Math.ceil(m*2-e),1)}}).sort((a,b)=>(a.p.forn||'~').localeCompare(b.p.forn||'~','pt-BR')||nomeP(a.p).localeCompare(nomeP(b.p),'pt-BR'))}
function renderRepor(){
 const r=precisaRepor();$('repN').innerHTML=r.length?'<span class="badge">'+r.length+'</span>':'';
 $('repList').innerHTML=r.length?'<div class="scroll"><table class="stack"><thead><tr><th>Produto</th><th>Fornecedor</th><th class="r">Tem</th><th class="r">Mínimo</th><th class="r">Comprar</th></tr></thead><tbody>'+r.slice(0,200).map(x=>`<tr><td>${esc(nomeP(x.p))}</td><td>${esc(x.p.forn||'—')}</td><td class="r num low">${qtxt(x.e,x.p.un)}</td><td class="r num">${qtxt(x.m,x.p.un)}</td><td class="r num"><b>${qtxt(x.sug,x.p.un)}</b></td></tr>`).join('')+'</tbody></table></div>':'<p class="empty">Nada para repor. Todos os produtos estão acima do mínimo.</p>';
}
$('repCopy').onclick=async()=>{const r=precisaRepor();if(!r.length)return;const g={};r.forEach(x=>{(g[x.p.forn||'Sem fornecedor']=g[x.p.forn||'Sem fornecedor']||[]).push(x)});
 const t=['Lista de reposição — '+fdia(hoje()),''];for(const f in g){t.push('*'+f+'*');g[f].forEach(x=>t.push('- '+nomeP(x.p)+' ('+x.p.codigo+'): '+qtxt(x.sug,x.p.un)));t.push('')}
 try{await navigator.clipboard.writeText(t.join('\n'));msg('msgRep','Lista copiada. Cole no WhatsApp do fornecedor.',true)}catch(e){msg('msgRep','Não foi possível copiar.',false)}};

/* movimentar estoque */
$('mT').addEventListener('change',()=>{$('mQl').firstChild.textContent=$('mT').value==='ajuste'?'Quantidade contada (exata)':'Quantidade'});
const acharProd=v=>{v=String(v||'').trim();return prods.get(v)||[...prods.values()].find(p=>nomeP(p).toLowerCase()===v.toLowerCase())||null};
$('fMov').addEventListener('submit',async e=>{
 e.preventDefault();if(!has('estoque'))return;const p=acharProd($('mP').value),t=$('mT').value,q=r3(num($('mQ').value));
 if(!p){msg('msgMov','Produto não encontrado. Use o código ou escolha da lista.',false);return}
 if(!(q>=0)||(t!=='ajuste'&&!(q>0))){msg('msgMov','Quantidade inválida.',false);return}
 const atual=Number(p.estoque)||0,delta=t==='entrada'?q:t==='ajuste'?r3(q-atual):-q;
 try{const fica=await mexeEstoque(p.codigo,delta,{tipo:t,motivo:$('mM').value.trim().slice(0,120)});
  msg('msgMov',TIPOM[t]+' registrada: '+nomeP(p)+' '+(delta>=0?'+':'')+qtxt(delta,p.un)+'. Agora: '+qtxt(fica,p.un)+'.',true);$('fMov').reset()}
 catch(err){msg('msgMov','Não foi possível registrar.',false)}
});

/* histórico */
function setMovs(arr){movs=arr;renderHist()}
$('hBusca').addEventListener('input',renderHist);
function renderHist(){
 const q=$('hBusca').value.trim().toLowerCase(),arr=movs.filter(m=>!q||String(m.n||'').toLowerCase().includes(q)||String(m.c||'').includes(q)).slice(0,150);
 $('hList').innerHTML=arr.length?arr.map(m=>{const p=prods.get(String(m.c)),un=p?p.un:'un';return `<tr><td class="num">${esc(fdh(m.ts))}</td><td>${esc(m.n||m.c)}</td><td>${esc(TIPOM[m.tipo]||m.tipo)}</td><td class="r num ${m.delta<0?'low':'ok'}">${m.delta>0?'+':''}${qtxt(m.delta,un)}</td><td class="r num">${qtxt(m.depois,un)}</td><td>${quem(m.por)}${m.motivo?' · '+esc(m.motivo):''}</td></tr>`}).join(''):'<tr><td colspan="6" class="empty">Nenhuma movimentação ainda.</td></tr>';
 fillNames($('hList'));
}

/* importar / exportar */
const COLS=['codigo','nome','variacao','categoria','fornecedor','preco','estoque','minimo','vendido_por','custo'];
const normH=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z_]/g,'');
const ALIAS={codigo:'codigo',codigodebarras:'codigo',cod:'codigo',ean:'codigo',nome:'nome',produto:'nome',descricao:'nome',variacao:'variacao',tamanho:'variacao',cor:'variacao',categoria:'categoria',fornecedor:'fornecedor',preco:'preco',precodevenda:'preco',valor:'preco',estoque:'estoque',quantidade:'estoque',qtd:'estoque',minimo:'minimo',estoqueminimo:'minimo',vendido_por:'vendido_por',vendidopor:'vendido_por',unidade:'vendido_por',custo:'custo',valorpago:'custo',precodecusto:'custo'};
let impRows=[];
$('impF').addEventListener('change',async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;msg('msgImp','Lendo planilha…');
 let X;try{X=await loadXLSX()}catch(err){msg('msgImp','Não foi possível carregar o leitor de planilhas. Verifique a internet.',false);return}
 try{const wb=X.read(await f.arrayBuffer(),{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]],raw=X.utils.sheet_to_json(ws,{defval:'',raw:false});
  impRows=raw.map(r=>{const o={};for(const k in r){const a=ALIAS[normH(k)];if(a)o[a]=String(r[k]).trim()}return o}).filter(o=>o.codigo&&o.nome);
  if(!impRows.length){msg('msgImp','Não encontrei linhas com código e nome. Confira os títulos das colunas (use o modelo).',false);$('impPrev').innerHTML='';return}
  const novos=impRows.filter(r=>!prods.has(r.codigo)).length;
  $('impPrev').innerHTML=`<div class="prev"><table><thead><tr><th>Código</th><th>Nome</th><th class="r">Preço</th><th class="r">Estoque</th><th></th></tr></thead><tbody>${impRows.slice(0,50).map(r=>`<tr><td>${esc(r.codigo)}</td><td>${esc(r.nome)}${r.variacao?' — '+esc(r.variacao):''}</td><td class="r num">${r.preco?brl(r2(num(r.preco))):'—'}</td><td class="r num">${esc(r.estoque||'—')}</td><td>${prods.has(r.codigo)?'atualiza':'<b>novo</b>'}</td></tr>`).join('')}</tbody></table></div><div class="acts"><button type="button" class="red" id="impGo">Importar ${impRows.length} produto${impRows.length>1?'s':''} (${novos} novo${novos===1?'':'s'})</button><button type="button" id="impX">Cancelar</button></div>`;
  msg('msgImp',impRows.length>50?'Mostrando os 50 primeiros.':'');
 }catch(err){msg('msgImp','Não consegui ler esse arquivo.',false)}
});
$('impPrev').addEventListener('click',async e=>{
 if(e.target.closest('#impX')){impRows=[];$('impPrev').innerHTML='';msg('msgImp','');return}
 if(!e.target.closest('#impGo')||!has('estoque'))return;e.target.disabled=true;let ok=0,er=0;
 for(const r of impRows){
  try{const c=r.codigo,at=prods.get(c),d={};
   if(r.nome)d.nome=r.nome;if('variacao' in r)d.varia=r.variacao;if('categoria' in r)d.cat=r.categoria;if('fornecedor' in r)d.forn=r.fornecedor;
   if(r.preco!==undefined&&r.preco!=='')d.preco=r2(num(r.preco))||0;if(r.minimo!==undefined&&r.minimo!=='')d.min=r3(num(r.minimo))||0;
   if(r.vendido_por)d.un=/kg|peso|quilo/i.test(r.vendido_por)?'kg':'un';
   const q=r.estoque!==undefined&&r.estoque!==''?r3(num(r.estoque)):null;
   if(at){await col('produtos').doc(pid(c)).update(d);if(q!=null&&isFinite(q)&&Math.abs(q-(Number(at.estoque)||0))>0.0005)await mexeEstoque(c,r3(q-(Number(at.estoque)||0)),{tipo:'importacao',motivo:'Planilha importada'})}
   else{await col('produtos').doc(pid(c)).set({codigo:c,nome:'',preco:0,un:'un',...d,estoque:q||0,ts:Date.now()});await addMov({tipo:'importacao',c,n:d.nome,delta:q||0,antes:0,depois:q||0,motivo:'Planilha importada'})}
   if(can('custo')&&r.custo!==undefined&&r.custo!==''){const k=r2(num(r.custo));if(k>=0)await putCusto(c,k)}
   ok++;if(ok%10===0)msg('msgImp','Importando… '+ok+' de '+impRows.length)}catch(err){er++}
 }
 impRows=[];$('impPrev').innerHTML='';msg('msgImp',ok+' produto'+(ok===1?'':'s')+' importado'+(ok===1?'':'s')+(er?', '+er+' com erro':'')+'.',!er);
});
$('impModelo').onclick=()=>baixarXLSX('modelo-produtos.xlsx',[['Produtos',[{codigo:'7891234567895',nome:'Refrigerante 2L',variacao:'',categoria:'Bebidas',fornecedor:'Distribuidora X',preco:'12,50',estoque:24,minimo:6,vendido_por:'unidade',...(can('custo')?{custo:'8,00'}:{})},{codigo:'2000000000015',nome:'Queijo minas',variacao:'',categoria:'Frios',fornecedor:'',preco:'45,90',estoque:'3,5',minimo:1,vendido_por:'kg',...(can('custo')?{custo:'30,00'}:{})}]]],'msgImp');
const linhaProd=p=>{const o={codigo:p.codigo,nome:p.nome,variacao:p.varia||'',categoria:p.cat||'',fornecedor:p.forn||'',preco:Number(p.preco)||0,estoque:Number(p.estoque)||0,minimo:minDe(p),vendido_por:p.un==='kg'?'kg':'unidade',botao_rapido:p.rapido?'sim':'não'};if(can('custo')){const k=custoDe(p.codigo);o.custo=k==null?'':k}return o};
$('expProd').onclick=()=>baixarXLSX('produtos-'+hoje()+'.xlsx',[['Produtos',[...prods.values()].sort((a,b)=>nomeP(a).localeCompare(nomeP(b),'pt-BR')).map(linhaProd)]],'msgImp');

/* ===== VALOR DO ESTOQUE (só dono) ===== */
let vPend=false;
function renderValor(){
 if(!can('valor'))return;
 if($('vList').contains(document.activeElement)){vPend=true;return}
 const all=[...prods.values()];let it=0,cus=0,ven=0,venC=0,sem=0;
 all.forEach(p=>{const q=Math.max(0,Number(p.estoque)||0),pr=Number(p.preco)||0,k=custoDe(p.codigo);it+=p.un==='kg'?0:q;ven+=q*pr;if(k==null){sem++}else{cus+=q*k;venC+=q*pr}});
 $('vCus').textContent=brl(cus);$('vCusS').textContent=sem?'Sem contar '+sem+' produto'+(sem>1?'s':'')+' sem valor pago':'Todos os produtos com valor pago';
 $('vVen').textContent=brl(ven);$('vLu').textContent=brl(venC-cus);$('vMg').textContent=venC?'Margem '+pct((venC-cus)/venC*100):'';
 $('vIt').textContent=it.toLocaleString('pt-BR');$('vPr').textContent=all.length+' produto'+(all.length===1?'':'s')+(all.some(p=>p.un==='kg')?' (itens a granel fora da contagem)':'');
 $('vAviso').textContent=sem?sem+' produto'+(sem>1?'s ainda não têm':' ainda não tem')+' valor pago. Preencha na tabela abaixo para o valor do estoque e o lucro ficarem completos.':'';
 const q=$('vBusca').value.trim().toLowerCase(),so=$('vSem').checked;
 const arr=all.filter(p=>(!so||custoDe(p.codigo)==null)&&(!q||nomeP(p).toLowerCase().includes(q)||String(p.codigo).includes(q))).sort((a,b)=>nomeP(a).localeCompare(nomeP(b),'pt-BR'));
 $('vList').innerHTML=arr.length?arr.map(p=>{const qn=Math.max(0,Number(p.estoque)||0),pr=Number(p.preco)||0,k=custoDe(p.codigo);
  return `<tr><td><div class="pcell">${thumb(p.foto)}<b>${esc(nomeP(p))}</b></div></td><td class="r num">${qtxt(qn,p.un)}</td><td class="r"><input class="ck num" data-ck="${esc(p.codigo)}" inputmode="decimal" placeholder="0,00" value="${k==null?'':virg(k)}" aria-label="Valor pago"></td><td class="r num">${brl(pr)}${p.un==='kg'?'/kg':''}</td><td class="r num">${k==null?'<span class="semc">sem custo</span>':brl(qn*k)}</td><td class="r num">${brl(qn*pr)}</td><td class="r num">${k==null||!pr?'—':pct((pr-k)/pr*100)}</td></tr>`}).join(''):'<tr><td colspan="7" class="empty">Nenhum produto aqui.</td></tr>';
}
$('vList').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.ck')){e.preventDefault();e.target.blur()}});
$('vList').addEventListener('change',async e=>{
 const i=e.target.closest('.ck');if(!i)return;const s=i.value.trim(),v=s?r2(num(s)):null;
 if(s&&!(v>=0)){msg('msgV','Valor inválido. Use por exemplo 8,90.',false);return}
 try{await putCusto(i.dataset.ck,v);msg('msgV','Valor pago salvo.',true)}catch(err){msg('msgV','Não foi possível salvar.',false)}
});
$('vList').addEventListener('focusout',()=>setTimeout(()=>{if(vPend&&!$('vList').contains(document.activeElement)){vPend=false;renderValor()}},0));
$('vBusca').addEventListener('input',renderValor);$('vSem').addEventListener('change',renderValor);
