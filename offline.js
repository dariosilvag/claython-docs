'use strict';
/* Modo sem internet (tela do dono e tela do técnico).
   Entra antes dos outros scripts e fica entre o sistema e o servidor: guarda no aparelho o que foi lido,
   põe numa fila o que não deu para enviar e manda tudo quando a internet volta. */
const Offline=(()=>{
 const real=window.fetch.bind(window),ESPERA=30000;
 let banco=null,falhouRede=false,enviando=false,precisaEntrar=false,emVoo=null,naFila=0,fotosNaFila=0,recusados=0,enviou='',timerEnviou=0,ultimoErro='';
 const abrir=()=>banco||(banco=new Promise((ok,no)=>{const r=indexedDB.open('orcai-offline',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('fila',{autoIncrement:true})};
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
 const tx=async(loja,modo,fn)=>{const d=await abrir();return new Promise((ok,no)=>{const t=d.transaction(loja,modo),r=fn(t.objectStore(loja));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
 const get=k=>tx('kv','readonly',s=>s.get(k)),set=(k,v)=>tx('kv','readwrite',s=>s.put(v,k)),del=k=>tx('kv','readwrite',s=>s.delete(k));
 const limpaTudo=async()=>{await tx('kv','readwrite',s=>s.clear());await tx('fila','readwrite',s=>s.clear());recusados=0};
 const fila=async()=>{const[k,v]=await Promise.all([tx('fila','readonly',s=>s.getAllKeys()),tx('fila','readonly',s=>s.getAll())]);return k.map((c,i)=>({k:c,...v[i]}))};
 /* uma mexida na fila de cada vez */
 let trava=Promise.resolve();
 const emOrdem=fn=>{const p=trava.then(fn);trava=p.catch(()=>{});return p};

 const ehFoto=x=>x.rota==='dados'?x.corpo.foto!==undefined:x.corpo.acao==='foto';
 async function conta(){const f=await fila();naFila=f.length;fotosNaFila=f.filter(ehFoto).length;const x=await get('falhas')||[];recusados=x.length;ultimoErro=x.at(-1)?.erro||'';pinta()}

 const resp=(j,status=200)=>new Response(JSON.stringify(j),{status,headers:{'Content-Type':'application/json'}});
 async function rede(url,init){
  if(!navigator.onLine){marca(true);throw new TypeError('sem internet')}
  const c=new AbortController(),t=setTimeout(()=>c.abort(),ESPERA);
  try{const r=await real(url,{...init,signal:c.signal});marca(false);return r}
  catch(e){marca(true);throw e}
  finally{clearTimeout(t)}
 }
 function marca(f){if(f===falhouRede)return;falhouRede=f;pinta()}

 /* ---------- o que foi guardado, já com o que está na fila ---------- */
 function aplicaDados(col,docs,itens){
  const t={...docs};
  for(const x of itens){const b=x.corpo;if(x.rota!=='dados'||b.col!==col)continue;
   for(const o of b.ops||[b])o.obj===null?delete t[o.id]:t[o.id]=o.obj}
  return t;
 }
 function aplicaTec(d,itens){
  const t=structuredClone(d),real={};
  for(const x of itens){const b=x.corpo;if(x.rota!=='equipe')continue;const o=t.ordens[b.ordem];if(!o)continue;
   /* conta a versão igual ao servidor, para a assinatura na fila continuar valendo */
   const mexeu=()=>{o.assin=null;o.status='andamento';o.versao=(o.versao||0)+1};
   if(b.acao==='marcar'){const i=o.itens.find(i=>i.id===b.item);if(!i)continue;const obs=b.obs===undefined?i.obs:String(b.obs??'').trim().slice(0,500);
    if(i.feito!==!!b.feito||i.obs!==obs){i.feito=!!b.feito;i.obs=obs;mexeu()}}
   else if(b.acao==='foto'){/* o servidor pode já ter a foto, se só a resposta se perdeu */
    const ja=o.fotos.find(f=>f.id===x.tmp||b.envio&&f.envio===b.envio);if(ja)real[x.tmp]=ja.id;else{o.fotos.push({id:x.tmp,fase:b.fase});mexeu()}}
   else if(b.acao==='tirarFoto'){const n=o.fotos.length,qual=real[b.foto]||b.foto;o.fotos=o.fotos.filter(f=>f.id!==qual);if(o.fotos.length!==n)mexeu()}
   else if(b.acao==='assinar'&&(b.versao||0)===(o.versao||0)){o.assin={img:b.img,nome:b.nome,doc:b.doc,quando:x.quando};o.status='concluido'}
  }
  return t;
 }

 /* ---------- banco do dono: /api/dados ---------- */
 async function dados(url,init,b){
  const q=new URL(url,location.href).searchParams;
  if(!b){
   const foto=q.get('foto'),col=q.get('col');
   if(foto){const g=await get('foto:'+foto);if(g)return resp({img:g});
    const r=await rede(url,init);if(r.ok){const j=await r.clone().json();if(j.img)await set('foto:'+foto,j.img)}return r}
   try{const r=await rede(url,init);if(!r.ok)return r;
    const j=await r.json(),docs=aplicaDados(col,j.docs,await fila());await set('col:'+col,docs);return resp({docs})}
   catch(e){const g=await get('col:'+col);if(g===undefined)throw e;return resp({docs:g})}
  }
  /* recibo de mensalidade precisa da resposta do servidor: só com internet */
  if(b.recibo)return rede(url,init);
  /* parcela também: o saldo dela é calculado no servidor, e refazer a conta no aparelho erra o total */
  if(b.col==='lanc'&&!b.contrato){const g=await get('col:lanc')||{};
   if((b.ops||[b]).some(o=>g[o.id]?.ref||o.obj?.ref)){const nao=()=>resp({erro:'Mensalidade só muda com internet e com tudo já enviado.'},409);
    if((await fila()).length)return nao();
    try{const r=await rede(url,init);if(r.ok)await set('col:lanc',aplicaDados('lanc',g,[{rota:'dados',corpo:b}]));return r}catch{return nao()}}}
  /* contrato mensal também entra na fila: o servidor calcula as parcelas quando receber, na ordem certa */
  const guarda=async()=>{
   if(b.contrato)return;
   if(b.foto!==undefined)await set('foto:'+b.foto,b.img);
   else{const g=await get('col:'+b.col);await set('col:'+b.col,aplicaDados(b.col,g||{},[{rota:'dados',corpo:b}]))}
  };
  if(!(await fila()).length){
   try{const r=await rede(url,init);if(r.ok)await guarda();return r}catch{}
  }
  await emOrdem(async()=>{
   /* várias mexidas no mesmo registro viram um envio só */
   /* só junta com a ÚLTIMA mexida naquele registro: se depois dela veio um lote, a ordem precisa ficar */
   const ult=b.id&&(await fila()).reverse().find(x=>x.rota==='dados'&&(b.col==='lanc'&&x.corpo.contrato||x.corpo.col===b.col&&(x.corpo.id===b.id||x.corpo.ops?.some(o=>o.id===b.id))));
   const igual=ult&&ult.k!==emVoo&&ult.corpo.id===b.id&&ult;
   if(igual)await tx('fila','readwrite',s=>s.put({rota:'dados',corpo:b},igual.k));
   else await tx('fila','readwrite',s=>s.add({rota:'dados',corpo:b}));
   await guarda();
  });
  await conta();setTimeout(envia,50);
  return resp({});
 }

 /* ---------- tela do técnico: /api/equipe ---------- */
 async function equipe(url,init,b){
  const q=new URL(url,location.href).searchParams;
  if(!b){
   if(q.get('como')!=='tecnico')return rede(url,init);
   const foto=q.get('foto');
   if(foto){const g=await get('tfoto:'+foto);if(g)return resp({img:g});
    const r=await rede(url,init);if(r.ok){const j=await r.clone().json();if(j.img)await set('tfoto:'+foto,j.img)}return r}
   try{const r=await rede(url,init);if(r.status===401){precisaEntrar=true;await del('tec');pinta();return r}if(!r.ok)return r;
    precisaEntrar=false;const j=await r.json();await set('tec',j);return resp(aplicaTec(j,await fila()))}
   catch(e){const g=await get('tec');if(!g)throw e;return resp(aplicaTec(g,await fila()))}
  }
  if(b.acao==='sair'){
   if((await fila()).length){avisa('Ainda há envios esperando. Conecte à internet antes de sair.');return resp({erro:'Há envios esperando a internet.'},409)}
   const r=await rede(url,init);if(r.ok)await limpaTudo();return r;
  }
  if(b.acao==='entrar'){const r=await rede(url,init);if(r.ok){precisaEntrar=false;setTimeout(envia,50)}return r}
  if(!['marcar','foto','tirarFoto','assinar'].includes(b.acao))return rede(url,init);
  /* a tela ainda pode mostrar o nome provisório de uma foto que já subiu */
  if(b.acao==='tirarFoto'){const real=await get('id:'+b.foto);if(real){b={...b,foto:real};init={...init,body:JSON.stringify(b)}}}
  let tentou=false;
  if(!(await fila()).length){
   try{const r=await rede(url,init);return r}catch{tentou=navigator.onLine!==false}
  }
  if(!await get('tec'))throw new TypeError('sem internet');
  if(b.acao==='assinar'&&(String(b.nome).trim().split(/\s+/).length<2||String(b.doc).replace(/\W/g,'').length<5))return resp({erro:'Informe o nome completo e o CPF ou RG.'},400);
  await emOrdem(async()=>{
   if(b.acao==='tirarFoto'){const x=(await fila()).find(x=>x.tmp===b.foto&&x.k!==emVoo);
    /* só dá para cancelar o que nunca foi enviado; se já saiu (e a resposta se perdeu), envia o pedido de apagar */
    if(x&&!x.tentou){await tx('fila','readwrite',s=>s.delete(x.k));await del('tfoto:'+b.foto);return}}
   const item={rota:'equipe',corpo:b,quando:new Date().toISOString(),...(tentou?{tentou}:{})};
   if(b.acao==='foto'){item.tmp='aparelho'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await set('tfoto:'+item.tmp,b.img)}
   await tx('fila','readwrite',s=>s.add(item));
  });
  await conta();setTimeout(envia,50);
  return resp({});
 }

 /* ---------- sessão do dono: /api/conta ---------- */
 async function sessao(url,init,b){
  if(!b){
   try{const r=await rede(url,init);if(r.ok){const j=await r.clone().json();j.dentro?await set('conta',true):await del('conta')}return r}
   catch(e){if(!await get('conta'))throw e;return resp({dentro:true,temConta:true})}
  }
  if(b.acao==='sair'&&(await fila()).length){avisa('Ainda há envios esperando. Conecte à internet antes de sair.');return resp({erro:'Há envios esperando a internet.'},409)}
  const r=await rede(url,init);
  if(r.ok&&b.acao==='sair')await limpaTudo();
  if(r.ok&&b.acao!=='sair'){precisaEntrar=false;await set('conta',true);setTimeout(envia,50)}
  return r;
 }

 /* ---------- envio da fila ---------- */
 const manda=corpo=>rede(corpo.url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo.b)});
 /* o envio aceito passa para a cópia guardada (senão ela volta no tempo se a internet cair de novo)
    e a foto troca o nome provisório pelo do servidor, também nos pedidos de apagar que estão na fila */
 const confirmado=(x,j)=>emOrdem(async()=>{
  const real=x.corpo.acao==='foto'&&j.id;
  if(real){await set('id:'+x.tmp,real);await set('tfoto:'+real,x.corpo.img);await del('tfoto:'+x.tmp);
   for(const{k,...y}of await fila())if(y.corpo.acao==='tirarFoto'&&y.corpo.foto===x.tmp){y.corpo.foto=real;await tx('fila','readwrite',s=>s.put(y,k))}}
  const g=await get('tec');if(g)await set('tec',aplicaTec(g,[real?{...x,tmp:real}:x]));
  await tx('fila','readwrite',s=>s.delete(x.k));
 });
 async function envia(){
  if(enviando)return;enviando=true;let total=0,fotos=0,negados=0;const avisos=[];
  try{
   for(;;){
    const x=(await emOrdem(fila))[0];if(!x)break;emVoo=x.k;
    if(x.corpo.acao==='foto'&&!x.tentou){const{k,...y}=x;x.tentou=true;await emOrdem(()=>tx('fila','readwrite',s=>s.put({...y,tentou:true},k)))}
    await conta();
    let b=x.corpo,r=await manda({url:'/api/'+x.rota,b});
    /* número de documento já usado em outro aparelho: pega o próximo */
    for(let n=0;r.status===409&&x.rota==='dados'&&b.col==='documentos'&&b.obj?.numero&&n<30;n++){
     const num=b.obj.numero.replace(/\d+$/,d=>String(+d+1).padStart(d.length,'0'));b={...b,obj:{...b.obj,numero:num,...(b.obj.mens?{mens:{...b.obj.mens,num}}:{})}};r=await manda({url:'/api/dados',b});
     if(r.ok){avisos.push(`Um documento feito sem internet recebeu o número ${num}.`);
      /* as parcelas e a gravação seguinte do mesmo documento passam a usar o número novo */
      await emOrdem(async()=>{for(const{k,...y}of await fila()){if(k===x.k)continue;const c=y.corpo.contrato;
       if(c?.id===b.id&&c.termos)c.termos.num=num;else if(y.corpo.col==='documentos'&&y.corpo.id===b.id&&y.corpo.obj){y.corpo.obj.numero=num;if(y.corpo.obj.mens)y.corpo.obj.mens.num=num}else continue;
       await tx('fila','readwrite',s=>s.put(y,k))}});
     }
    }
    if(r.status===401){precisaEntrar=true;break}
    if(r.status>=500||r.status===429)break;
    precisaEntrar=false;
    if(r.ok){total++;if(ehFoto(x))fotos++}
    else{negados++;const j=await r.json().catch(()=>({}));await set('falhas',[...(await get('falhas')||[]),{rota:x.rota,corpo:b,tmp:x.tmp,quando:x.quando,erro:j.erro||'Recusado pelo servidor.'}])}
    if(r.ok&&x.rota==='equipe')await confirmado(x,await r.json().catch(()=>({})));
    else{
     /* o documento aceito entra na cópia do aparelho, já com o número que valeu */
     if(r.ok&&x.rota==='dados'&&b.col){const g=await get('col:'+b.col);if(g!==undefined)await set('col:'+b.col,aplicaDados(b.col,g,[{...x,corpo:b},...(await fila()).filter(y=>y.k!==x.k)]))}
     if(r.ok&&b!==x.corpo)document.dispatchEvent(new CustomEvent('offline-numero',{detail:{id:b.id,num:b.obj.numero}}));
     await tx('fila','readwrite',s=>s.delete(x.k));
    }
   }
  }catch{}
  finally{emVoo=null;enviando=false;await conta()}
  if(negados&&!total&&!naFila)document.dispatchEvent(new CustomEvent('offline-enviado',{detail:{total,fotos}}));
  if(total&&!naFila){
   enviou=fotos?`Fotos enviadas (${fotos}). Tudo salvo na nuvem.`:'Tudo salvo na nuvem.';
   clearTimeout(timerEnviou);timerEnviou=setTimeout(()=>{enviou='';pinta()},7000);pinta();
   if(avisos.length)avisa(avisos.join(' '));
   document.dispatchEvent(new CustomEvent('offline-enviado',{detail:{total,fotos}}));
  }
 }

 /* ---------- faixa de aviso ---------- */
 const semRede=()=>falhouRede||!navigator.onLine;
 const plural=(n,um,muitos)=>n+' '+(n===1?um:muitos);
 const espera=()=>[fotosNaFila&&plural(fotosNaFila,'foto','fotos'),naFila-fotosNaFila&&plural(naFila-fotosNaFila,'alteração','alterações')].filter(Boolean).join(' e ');
 let faixa=null;
 function avisa(t){const m=document.querySelector('#msg');if(m){m.textContent=t;m.style.display='block';setTimeout(()=>m.style.display='none',6000)}else{enviou=t;pinta();clearTimeout(timerEnviou);timerEnviou=setTimeout(()=>{enviou='';pinta()},7000)}}
 function pinta(){
  if(!document.body){return}
  let cor='',html='';
  const motivo=String(ultimoErro).replace(/[&<>"]/g,'');
  if(semRede()){cor='#92400e';html=`<b>Sem internet.</b> Pode continuar: fica guardado no aparelho.${naFila?` Esperando envio: ${espera()}.`:''}`}
  else if(naFila&&precisaEntrar){cor='#a12b2b';html=`<b>Entre de novo para enviar</b> ${espera()}.`}
  else if(naFila){cor='#0B7A99';html=`Enviando ${espera()}… <button data-off="envia">Tentar agora</button>`}
  else if(recusados){cor='#a12b2b';html=`${plural(recusados,'envio foi recusado','envios foram recusados')}. ${motivo} <button data-off="repete">Tentar de novo</button> <button data-off="descarta">Descartar</button>`}
  else if(enviou){cor='#15703f';html=enviou}
  if(!html){if(faixa){faixa.remove();faixa=null;document.body.style.paddingTop=''}return}
  if(!faixa){faixa=document.createElement('div');faixa.id='faixaOff';faixa.setAttribute('role','status');document.body.append(faixa)}
  faixa.style.cssText=`position:fixed;top:0;left:0;right:0;z-index:50;padding:8px 12px;font:14px/1.35 system-ui,sans-serif;color:#fff;text-align:center;background:${cor}`;
  if(faixa.innerHTML!==html)faixa.innerHTML=html;
  for(const x of faixa.querySelectorAll('button'))x.style.cssText='background:#fff;color:#17222f;border:0;border-radius:8px;padding:6px 10px;margin:4px 2px 0;width:auto;min-height:0;font:600 13px system-ui';
  document.body.style.paddingTop=faixa.offsetHeight+'px';
 }
 addEventListener('click',async e=>{const b=e.target.closest?.('[data-off]');if(!b)return;const a=b.dataset.off;
  if(a==='descarta'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Toque de novo';return}await del('falhas')}
  if(a==='repete'){await emOrdem(async()=>{for(const{erro,...x}of await get('falhas')||[])await tx('fila','readwrite',s=>s.add(x));await del('falhas')})}
  await conta();envia()});
 addEventListener('online',()=>{falhouRede=false;pinta();envia()});
 addEventListener('offline',()=>pinta());

 if(window.indexedDB&&!window.claude?.use){
  window.fetch=(input,init)=>{
   const u=new URL(typeof input==='string'?input:input.url,location.href);
   if(u.origin!==location.origin||!u.pathname.startsWith('/api/'))return real(input,init);
   const b=init?.body?JSON.parse(init.body):null,rota=u.pathname.slice(5),f={dados,equipe,conta:sessao}[rota];
   return f?f(u.href,init,b):real(input,init);
  };
  const liga=()=>{conta().then(envia)};
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',liga):liga();
  /* rede fraca não dispara "online": tenta de tempos em tempos */
  setInterval(async()=>{if(falhouRede&&navigator.onLine){try{await rede('/api/conta',{cache:'no-store'})}catch{}}if(naFila&&!precisaEntrar)envia()},15000);
  if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
 }
 return{alcanca:async()=>!(await fila()).length&&rede('api/dados?col=lanc',{cache:'no-store'}).then(r=>r.ok,()=>false),pendente:()=>naFila>0||semRede(),envia};
})();
