'use strict';
/* Marca própria: logotipo e cor principal da empresa, usados na tela, no PDF, no Word, nos slides e nos posts.
   Troca as imagens de window.ASSETS e window.MARCA; assim os geradores de arquivo não precisam mudar. */
const MARCA_LS='cr-marca';
const temMarca=()=>corOk(S.marca?.cor)||logoOk(S.marca?.logo);
const nomeMarca=()=>temMarca()&&String(S.empresa.fantasia||'').trim()||'Claython Robert';
const coresMarca=()=>paleta(S.marca?.cor);
const limpaMarca=m=>({cor:corOk(m?.cor)?m.cor.toUpperCase():'',logo:logoOk(m?.logo)?m.logo:''});
const ORIGINAIS={logo:window.ASSETS.logo,emblema:window.ASSETS.emblema,fundo:window.ASSETS.fundo,escura:window.MARCA.escura,clara:window.MARCA.clara};
const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function encaixa(g,img,x,y,w,h,al='center'){const k=Math.min(w/img.width,h/img.height),iw=img.width*k,ih=img.height*k;g.drawImage(img,al==='left'?x:x+(w-iw)/2,y+(h-ih)/2,iw,ih);return iw}
/* nome em uma linha, diminuindo até caber */
function escreve(g,t,x,y,w,s,cor,al='center'){do g.font=`700 ${s}px EBG,serif`;while(g.measureText(t).width>w&&(s-=4)>24);g.fillStyle=cor;g.textAlign=al;g.textBaseline='middle';g.fillText(t,x,y,w)}
function circuloIniciais(g,x,y,r,fundo,cor,nome){g.fillStyle=fundo;g.beginPath();g.arc(x,y,r,0,7);g.fill();escreve(g,iniciais(nome)||'?',x,y+r*.05,r*1.5,Math.round(r*.9),cor)}
async function imagensMarca(){
 const p=coresMarca(),nome=nomeMarca(),m=S.marca,img=logoOk(m.logo)?await carrega(m.logo).catch(()=>null):null;
 await carregaFontes().catch(()=>{});
 /* cabeçalho do PDF e do Word */
 let c=tela(1532,280),g=c.getContext('2d');
 if(!img)escreve(g,nome.toUpperCase(),766,140,1400,110,p.m2);
 else if(img.width/img.height<1.8){g.font='700 96px EBG,serif';const iw=240*img.width/img.height,tw=Math.min(g.measureText(nome).width,1400-iw-40),x=(1532-iw-40-tw)/2;encaixa(g,img,x,20,iw,240,'left');escreve(g,nome,x+iw+40,142,tw+2,96,p.m2,'left')}
 else encaixa(g,img,66,10,1400,260);
 const logo=c.toDataURL('image/png');
 /* selo redondo (topo, login, rodapé dos slides) */
 c=tela(192,192);g=c.getContext('2d');
 if(img){g.fillStyle='#fff';g.beginPath();g.arc(96,96,96,0,7);g.fill();const d=Math.hypot(img.width,img.height),k=164/d;g.drawImage(img,96-img.width*k/2,96-img.height*k/2,img.width*k,img.height*k)}
 else circuloIniciais(g,96,96,96,'#fff',p.m1,nome);
 g.strokeStyle=p.m3;g.lineWidth=6;g.beginPath();g.arc(96,96,93,0,7);g.stroke();
 const emblema=c.toDataURL('image/png');
 /* marca d'água da folha */
 c=tela(1240,1754);g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1240,1754);
 if(img){g.globalAlpha=.05;encaixa(g,img,240,500,760,760);g.globalAlpha=1}
 const fundo=c.toDataURL('image/jpeg',.88);
 /* versões para fundo claro e fundo escuro (slides e posts) */
 c=tela(1080,814);g=c.getContext('2d');
 if(img)encaixa(g,img,40,40,1000,734);else circuloIniciais(g,540,407,360,p.m1,'#fff',nome);
 const escura=c.toDataURL('image/png');
 c=tela(1080,814);g=c.getContext('2d');
 if(img){g.fillStyle='#fff';pRet(g,0,0,1080,814,90);g.fill();encaixa(g,img,80,80,920,654)}else circuloIniciais(g,540,407,360,'#fff',p.m1,nome);
 return{logo,emblema,fundo,escura,clara:c.toDataURL('image/png')};
}
let vezMarca=0;
/* aplica a marca em tudo; sem marca, volta ao original */
async function aplicaMinhaMarca(){
 const vez=++vezMarca,propria=temMarca();aplicaCores(S.marca?.cor);
 const i=propria?await imagensMarca():ORIGINAIS;if(vez!==vezMarca)return;
 Object.assign(window.ASSETS,{logo:i.logo,emblema:i.emblema,fundo:i.fundo});Object.assign(window.MARCA,{escura:i.escura,clara:i.clara});
 const nome=nomeMarca();$('#marca').src=window.ASSETS.emblema;$('#marca').alt='Logo '+nome;$('header h1').textContent=nome.toUpperCase();document.title=nome+' — Documentos';
 /* guardada no aparelho para a tela de entrada já abrir com a marca */
 try{propria?localStorage.setItem(MARCA_LS,JSON.stringify({...S.marca,nome})):localStorage.removeItem(MARCA_LS)}catch{}
}
/* antes de entrar: usa a cópia guardada neste aparelho */
async function marcaDoAparelho(){
 const c=lsGet(MARCA_LS);if(!c)return;
 S.marca=limpaMarca(c);if(c.nome)S.empresa={...S.empresa,fantasia:String(c.nome).slice(0,80)};
 await aplicaMinhaMarca().catch(()=>{});
}

/* ---------- envio do logotipo ---------- */
const LOGO_MAX=5*1024*1024;
async function leLogo(arq){
 if(!arq)throw new Error('Escolha um arquivo.');
 const b=new Uint8Array(await arq.slice(0,12).arrayBuffer()),ini=String.fromCharCode(...b);
 /* confere o conteúdo, não só o nome do arquivo */
 const tipo=b[0]===0x89&&ini.slice(1,4)==='PNG'||b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF||ini.slice(0,4)==='RIFF'&&ini.slice(8,12)==='WEBP';
 if(!tipo||!/^image\/(png|jpeg|webp)$/.test(arq.type))throw new Error('Use uma imagem PNG, JPG ou WEBP.');
 if(arq.size>LOGO_MAX)throw new Error('A imagem passa de 5 MB. Envie uma menor.');
 const u=URL.createObjectURL(arq);
 try{
  const i=new Image();i.src=u;try{await i.decode()}catch{throw new Error('Não consegui abrir essa imagem.')}
  if(i.width<64||i.height<64)throw new Error('A imagem é pequena demais (mínimo 64 x 64).');
  for(let lado=600;lado>=150;lado=Math.round(lado*.85)){
   const k=Math.min(1,lado/i.width,lado/i.height),c=tela(Math.max(1,Math.round(i.width*k)),Math.max(1,Math.round(i.height*k)));
   c.getContext('2d').drawImage(i,0,0,c.width,c.height);const s=c.toDataURL('image/png');if(logoOk(s))return s;
  }
  throw new Error('Essa imagem é pesada demais. Envie um logotipo mais simples.');
 }finally{URL.revokeObjectURL(u)}
}

/* ---------- tela ---------- */
let rascMarca=null; /* escolha ainda não salva */
const CORES=['#0B7A99','#1D4ED8','#0F766E','#15803D','#B91C1C','#C2410C','#A21CAF','#1F2937'];
const escolhaMarca=()=>rascMarca||(rascMarca=limpaMarca(S.marca));
function amostraMarca(){
 const m=escolhaMarca(),p=paleta(m.cor),nome=String(S.empresa.fantasia||'Sua empresa');
 return`<div class="amostra" style="border:1px solid var(--ln);border-radius:12px;overflow:hidden;margin:10px 0"><div style="display:flex;gap:10px;align-items:center;padding:12px;background:linear-gradient(135deg,${p.m1},${p.m2});color:#fff;border-bottom:3px solid ${p.m3}">${m.logo?`<img src="${esc(m.logo)}" alt="Logotipo escolhido" style="height:52px;max-width:45%;object-fit:contain;background:#fff;border-radius:8px;padding:4px">`:''}<b style="min-width:0;overflow-wrap:anywhere">${esc(nome)}</b></div><div style="background:#fff;padding:12px"><b style="color:${p.m2}">ORÇAMENTO</b><div style="border-top:2px solid ${p.m1};margin:6px 0"></div><span style="display:inline-block;background:${p.m1};color:#fff;border-radius:8px;padding:8px 14px;font-weight:700">Botão</span></div></div>${m.cor&&p.m1!==m.cor?'<p class="mu">Essa cor é clara para letras brancas. O sistema usa um tom um pouco mais escuro.</p>':''}`;
}
function telaMarca(){
 const m=escolhaMarca();
 return`<div class="card"><h2>Minha marca</h2><p class="mu">Vale para o sistema, PDF, Word, apresentação, posts e páginas do cliente.</p>
 <label class="foto-btn">${ico('posts',20)}${m.logo?'Trocar logotipo':'Enviar logotipo'}<input type="file" id="logoArq" accept="image/png,image/jpeg,image/webp"></label><p class="mu">PNG, JPG ou WEBP, até 5 MB. Fica melhor com fundo branco ou transparente.</p>
 <p class="erro" id="logoErro" role="alert"></p>
 ${m.logo?'<button class="o del" data-mm="semLogo">Tirar logotipo</button>':''}
 <label style="margin-top:10px">Cor principal<input type="color" id="corMarca" value="${esc((m.cor||COR_PADRAO).toLowerCase())}" style="height:48px;padding:4px"></label>
 <div class="row" role="group" aria-label="Cores prontas" style="margin-bottom:6px">${CORES.map(c=>`<button type="button" data-mm="cor" data-v="${c}" aria-label="Cor ${c}" style="flex:0 0 40px;width:40px;height:40px;border-radius:50%;background:${c};border:2px solid var(--ln)"></button>`).join('')}</div>
 <div id="amostra">${amostraMarca()}</div>
 <p class="mu">O nome que aparece é o Nome fantasia dos dados da empresa.</p><button class="o" data-a="aba" data-v="emp">Mudar o nome</button>
 <button class="b grande" data-mm="salvar">Salvar marca</button>${temMarca()?'<button class="o grande" data-mm="padrao">Voltar ao padrão</button>':''}</div>`;
}
async function salvarMarca(m){
 if(!pronto){msg('Aguarde o carregamento.');return false}
 const antes=S.marca;
 try{if(db){const r=db.doc('config/marca');m?await r.set(m):await r.delete();S.marca=m||{}}else{S.marca=m||{};if(!lsSet(LS,S))throw 0}}
 catch(e){S.marca=antes;msg(e?.message||'Não foi possível salvar a marca.');return false}
 rascMarca=null;await aplicaMinhaMarca().catch(()=>msg('A marca foi salva, mas não carregou. Recarregue a página.'));return true;
}
document.addEventListener('input',e=>{if(e.target.id!=='corMarca')return;escolhaMarca().cor=e.target.value.toUpperCase();$('#amostra').innerHTML=amostraMarca()});
document.addEventListener('change',async e=>{
 if(e.target.id!=='logoArq'||!e.target.files[0])return;const arq=e.target.files[0];e.target.value='';
 try{const logo=await leLogo(arq);escolhaMarca().logo=logo;render()}catch(x){const p=$('#logoErro');if(p)p.textContent=x.message;msg(x.message)}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-mm]');if(!b)return;const a=b.dataset.mm,m=escolhaMarca();
 if(a==='cor'){m.cor=b.dataset.v;$('#corMarca').value=b.dataset.v.toLowerCase();$('#amostra').innerHTML=amostraMarca()}
 else if(a==='semLogo'){m.logo='';render()}
 else if(a==='salvar'){if(!m.cor&&!m.logo){msg('Envie o logotipo ou escolha uma cor.');return}b.disabled=true;if(await salvarMarca({...m}))msg('Marca salva.');render()}
 else if(a==='padrao'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Toque de novo';return}if(await salvarMarca(null))msg('Voltou ao padrão.');render()}
});
