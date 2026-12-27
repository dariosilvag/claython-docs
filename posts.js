'use strict';
/* Aba Posts: foto do serviço -> arte com a marca + legenda */
const P_TIPOS={
 feito:{nome:'Serviço feito',selo:'SERVIÇO REALIZADO',fotos:1,frases:[['Serviço concluído','Feito com cuidado, do começo ao fim.'],['Mais um entregue','Trabalho bem-feito aparece nos detalhes.'],['Tudo pronto','Você cuida do seu negócio, a gente cuida do serviço.'],['Missão cumprida','Compromisso com prazo e acabamento.']]},
 antes:{nome:'Antes e depois',selo:'ANTES E DEPOIS',fotos:2,frases:[['Olha a diferença','Do problema à solução.'],['Antes e depois','O resultado fala por si.'],['Transformação','Cuidado em cada etapa do serviço.']]},
 chamar:{nome:'Chamar cliente',selo:'ATENDEMOS EM MANAUS',fotos:1,frases:[['Precisando de um serviço?','Chame no WhatsApp e peça seu orçamento.'],['Não deixe para depois','Pequeno reparo hoje evita dor de cabeça amanhã.'],['Conte com a gente','Prestação de serviços e fornecimento de insumos.'],['Agenda aberta','Fale com a gente e combine o seu atendimento.']]},
 insumo:{nome:'Insumos',selo:'FORNECIMENTO DE INSUMOS',fotos:1,frases:[['Insumos para sua obra','Peça o orçamento do material que você precisa.'],['Material entregue','Do pedido à entrega, sem complicação.'],['Precisa de material?','Mande sua lista no WhatsApp.']]}
};
const P_FORMATOS={feed:['Feed (4:5)',1080,1350],quad:['Quadrado',1080,1080],story:['Stories / Status',1080,1920]};
const POST={tipo:'feito',formato:'feed',tema:'claro',titulo:'',frase:'',legenda:'',n:0,fotos:[null,null],pos:[{x:50,y:50,z:100},{x:50,y:50,z:100}]};
let pIA=null,pDesenho=0;
const P_LS='cr-post';
const HASHTAGS='#Manaus #ClaythonRobert #Serviços #Insumos #Orçamento';
function pLegenda(){const E=S.empresa,t=P_TIPOS[POST.tipo];return`${POST.titulo}! ${POST.frase}\n\n${t.fotos===2?'Veja o antes e depois.':POST.tipo==='chamar'?'Atendemos com orçamento combinado antes de começar.':''}\nOrçamento pelo WhatsApp: ${E.fone}\n${E.cidade}\n\n${S.pref.hashtags??HASHTAGS}`.replace(/\n{3,}/g,'\n\n')}
function pSugere(){const f=P_TIPOS[POST.tipo].frases,[a,b]=f[POST.n%f.length];POST.titulo=a;POST.frase=b;POST.legenda=pLegenda()}
function pGuarda(){const{tipo,formato,tema,titulo,frase,legenda,n}=POST;lsSet(P_LS,{tipo,formato,tema,titulo,frase,legenda,n})}
{let o=null;try{o=JSON.parse(localStorage.getItem('cr-post'))}catch{}if(o&&P_TIPOS[o.tipo]&&P_FORMATOS[o.formato])Object.assign(POST,o)}

const pIco=d=>`<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="${d}"/></svg>`;
function telaPosts(){
 if(!POST.titulo)pSugere();
 const t=P_TIPOS[POST.tipo],bot=(grupo,k,rot)=>`<button class="${POST[grupo]===k?'b':'o'}" data-pa="${grupo}" data-v="${k}">${rot}</button>`;
 const foto=i=>`<label>${t.fotos===2?(i?'Foto do DEPOIS':'Foto do ANTES'):'Foto'+(POST.tipo==='chamar'?' (opcional)':' do serviço')}<input type="file" accept="image/*" data-pf="${i}"></label>${POST.fotos[i]?`<div class="g3">${[['x',pIco('M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4')+'Lado',0,100],['y',pIco('M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4')+'Altura',0,100],['z',pIco('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21M8 10.5h5M10.5 8v5')+'Zoom',100,250]].map(([k,r,a,b])=>`<label>${r}<input type="range" data-pr="${i}.${k}" min="${a}" max="${b}" value="${POST.pos[i][k]}"></label>`).join('')}</div><div class="row" style="margin-bottom:10px"><button class="o del" data-pa="tirar" data-v="${i}">Tirar foto</button></div>`:''}`;
 return`<div class="duas posts"><div><div class="card"><h2>Tipo de publicação</h2><div class="row">${Object.entries(P_TIPOS).map(([k,v])=>bot('tipo',k,v.nome)).join('')}</div></div>
 <div class="card"><h2>Foto</h2>${foto(0)}${t.fotos===2?foto(1):''}</div>
 <div class="card"><h2>Arte</h2><div class="row" style="margin-bottom:8px">${Object.entries(P_FORMATOS).map(([k,v])=>bot('formato',k,v[0])).join('')}</div><div class="row" style="margin-bottom:10px">${bot('tema','claro','Fundo claro')}${bot('tema','azul','Fundo azul')}</div>
 <label>Título<input data-p="titulo" maxlength="60" value="${esc(POST.titulo)}"></label><label>Frase<input data-p="frase" maxlength="110" value="${esc(POST.frase)}"></label><div class="row"><button class="o" data-pa="outra">Outra frase</button>${pIA?'<button class="o" data-pa="ia">Criar texto com IA</button>':''}</div></div>
 </div><div class="previa"><canvas id="arte" class="folha"></canvas><div class="row" style="margin-bottom:12px"><button class="b" data-pa="baixar">Baixar arte</button></div>
 <div class="card"><h2>Legenda</h2><textarea data-p="legenda" id="legenda" style="min-height:170px">${esc(POST.legenda)}</textarea><div class="row" style="margin-top:8px"><button class="b" data-pa="copiar">Copiar legenda</button><button class="o" data-pa="refaz">Refazer legenda</button></div></div></div></div>`;
}
/* ---------- desenho ---------- */
function pLinhas(g,texto,max){const out=[''];for(const w of String(texto).split(/\s+/).filter(Boolean)){const t=out[out.length-1],n=t?t+' '+w:w;if(!t||g.measureText(n).width<=max)out[out.length-1]=n;else out.push(w)}return out}
function pAjusta(g,texto,max,tam,maxL,estilo){let s=tam,l;do{g.font=`${estilo} ${s}px Outfit,sans-serif`;l=pLinhas(g,texto,max);if(l.length<=maxL&&l.every(x=>g.measureText(x).width<=max))break;s-=2}while(s>22);return{s,l}}
function pEspacado(g,t,cx,y,esp){const w=[...t].reduce((a,c)=>a+g.measureText(c).width+esp,-esp);let x=cx-w/2;g.textAlign='left';for(const c of t){g.fillText(c,x,y);x+=g.measureText(c).width+esp}return w}
function pRet(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function pFoto(g,i,x,y,w,h,logo){
 g.save();pRet(g,x,y,w,h,22);g.clip();const f=POST.fotos[i];
 if(f){const p=POST.pos[i],k=Math.max(w/f.width,h/f.height)*p.z/100,dw=f.width*k,dh=f.height*k;g.drawImage(f,x-(dw-w)*p.x/100,y-(dh-h)*p.y/100,dw,dh)}
 else{const d=g.createLinearGradient(x,y,x+w,y+h);d.addColorStop(0,'#0B7A99');d.addColorStop(1,'#06283D');g.fillStyle=d;g.fillRect(x,y,w,h);const lw=Math.min(w*.62,h*.8*logo.width/logo.height),lh=lw*logo.height/logo.width;g.drawImage(logo,x+(w-lw)/2,y+(h-lh)/2,lw,lh)}
 g.restore();g.strokeStyle='#14C9B0';g.lineWidth=3;pRet(g,x,y,w,h,22);g.stroke();
}
function pSelo(g,t,x,y){g.font='800 28px Outfit,sans-serif';const w=g.measureText(t).width+t.length*3+44;g.fillStyle='#14C9B0';pRet(g,x,y,w,54,27);g.fill();g.fillStyle='#06283D';g.textBaseline='middle';pEspacado(g,t,x+w/2,y+29,3);g.textBaseline='alphabetic'}
let pFontesP=null;
function pFontes(){return pFontesP||=Promise.all(Object.entries(window.MARCA.fontes).map(async([w,u])=>{const f=new FontFace('Outfit',`url(${u})`,{weight:w});await f.load();document.fonts.add(f)}))}
async function pArte(){
 const c=$('#arte');if(!c)return;const vez=++pDesenho;
 await Promise.all([pFontes(),carregaFontes()]).catch(()=>{});
 const[esc_,cla]=await Promise.all([carrega(window.MARCA.escura),carrega(window.MARCA.clara)]);if(vez!==pDesenho||!c.isConnected)return;
 const[,W,H]=P_FORMATOS[POST.formato],az=POST.tema==='azul',E=S.empresa,t=P_TIPOS[POST.tipo];
 const COR=az?'#FFFFFF':'#06283D',OURO=az?'#6FE3D2':'#0B7A99',SUB=az?'#D5EEF0':'#44506B';
 c.width=W;c.height=H;const g=c.getContext('2d');g.fontKerning='normal';
 g.fillStyle=az?'#06283D':'#FFFFFF';g.fillRect(0,0,W,H);
 const logo=az?cla:esc_,story=POST.formato==='story',quad=POST.formato==='quad';
 /* cabeçalho no padrão do timbrado */
 const topo=story?130:30,lh=quad?128:150,lw=lh*logo.width/logo.height,M=44;
 g.drawImage(logo,M,topo,lw,lh);
 const x0=M+lw+26,x1=W-M,cx=(x0+x1)/2;
 g.fillStyle=COR;let tn=quad?82:92;g.font=`700 ${tn}px EBG,serif`;while(g.measureText('CLAYTHON ROBERT').width>x1-x0&&tn>40)g.font=`700 ${tn-=2}px EBG,serif`;g.textAlign='center';g.fillText('CLAYTHON ROBERT',cx,topo+lh*.52);
 g.fillStyle=OURO;g.font='400 27px Outfit,sans-serif';const sw=pEspacado(g,'SERVIÇOS & INSUMOS',cx,topo+lh*.82,6);
 g.fillRect(x0,topo+lh*.82-10,Math.max(0,cx-sw/2-18-x0),2);g.fillRect(cx+sw/2+18,topo+lh*.82-10,Math.max(0,x1-cx-sw/2-18),2);
 let y=topo+lh+18;g.fillStyle=az?'#14C9B0':'#06283D';g.fillRect(M,y,W-2*M,3);g.fillStyle='#14C9B0';g.fillRect(M,y+7,W-2*M,2);y+=30;
 /* rodapé */
 const rod=story?330:quad?150:172,yr=H-rod;
 /* textos (medidos antes, para a foto ocupar o resto) */
 const ti=pAjusta(g,POST.titulo,W-2*M,story?84:quad?58:70,2,'800'),fr=pAjusta(g,POST.frase,W-2*M-40,story?44:quad?32:38,2,'400');
 const bloco=ti.l.length*ti.s*1.08+fr.l.length*fr.s*1.25+46,fh=yr-bloco-y,fw=W-2*M;
 if(t.fotos===2){const empilha=story,w=empilha?fw:(fw-18)/2,h=empilha?(fh-18)/2:fh;
  [0,1].forEach(i=>{const x=M+(empilha?0:i*(w+18)),yy=y+(empilha?i*(h+18):0);pFoto(g,i,x,yy,w,h,cla);pSelo(g,i?'DEPOIS':'ANTES',x+16,yy+16)})}
 else{pFoto(g,0,M,y,fw,fh,cla);pSelo(g,t.selo,M+18,y+18)}
 let ty=y+fh+22;g.textAlign='center';
 g.fillStyle=COR;g.font=`800 ${ti.s}px Outfit,sans-serif`;for(const l of ti.l){ty+=ti.s*.92;g.fillText(l,W/2,ty);ty+=ti.s*.16}
 ty+=8;g.fillStyle=SUB;g.font=`400 ${fr.s}px Outfit,sans-serif`;for(const l of fr.l){ty+=fr.s;g.fillText(l,W/2,ty);ty+=fr.s*.25}
 g.fillStyle=az?'#031A29':'#06283D';g.fillRect(0,yr,W,rod);g.fillStyle='#14C9B0';g.fillRect(0,yr,W,5);
 g.textAlign='center';const ry=yr+(story?70:rod/2-42);
 g.fillStyle='#6FE3D2';g.font='400 26px Outfit,sans-serif';pEspacado(g,'PEÇA SEU ORÇAMENTO',W/2,ry,5);g.textAlign='center';
 g.fillStyle='#FFFFFF';const zap=pAjusta(g,'WhatsApp '+E.fone,W-2*M,54,1,'800');g.fillText(zap.l[0],W/2,ry+56);
 g.fillStyle='#C5E3E8';const cid=pAjusta(g,[E.cidade,E.email].filter(Boolean).join('  ·  '),W-2*M,27,1,'400');g.fillText(cid.l[0],W/2,ry+98);
}
async function pLerFoto(arq){
 const u=URL.createObjectURL(arq);
 try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,2000/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c}
 finally{URL.revokeObjectURL(u)}
}
const pLimpa=s=>s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/[ \t]+$/gm,'').trim();
async function pTextoIA(){
 const t=P_TIPOS[POST.tipo],fotos=POST.fotos.slice(0,t.fotos).filter(Boolean),op={modelTier:'default',cache:false};
 let comFoto=false;try{comFoto=fotos.length&&!!(await pIA.limits()).images}catch{}
 if(comFoto)op.images=await Promise.all(fotos.map(f=>new Promise(ok=>{const k=Math.min(1,1024/Math.max(f.width,f.height)),c=document.createElement('canvas');c.width=f.width*k;c.height=f.height*k;c.getContext('2d').drawImage(f,0,0,c.width,c.height);c.toBlob(ok,'image/jpeg',.85)})));
 const r=await pIA.json(`Você escreve publicações em português do Brasil para Claython Robert, empresa de prestação de serviços e fornecimento de insumos em Manaus. Tipo: ${t.nome}. ${comFoto?'As fotos anexas são do trabalho: descreva só o que dá para ver, sem inventar marcas, prazos, preços ou garantias, e sem citar pessoas.':'Não invente serviços específicos, prazos, preços ou garantias.'} Texto atual, como referência: "${POST.titulo} - ${POST.frase}". Responda só com JSON: {"titulo":"até 5 palavras","frase":"até 12 palavras","legenda":"2 a 4 linhas com chamada para o WhatsApp ${S.empresa.fone} e 4 hashtags. Nunca use emojis."}`,op);
 if(!r||typeof r.titulo!=='string'||typeof r.frase!=='string'||typeof r.legenda!=='string')throw 0;
 Object.assign(POST,{titulo:pLimpa(r.titulo).slice(0,60),frase:pLimpa(r.frase).slice(0,110),legenda:pLimpa(r.legenda).slice(0,900)});
}
async function iniciarPosts(){pFontes().catch(()=>{});try{if(window.claude?.use)pIA=await window.claude.use('sample')}catch{}if(pIA&&tab==='posts')render()}
document.addEventListener('input',e=>{const t=e.target;
 if(t.dataset.p){POST[t.dataset.p]=t.value;pGuarda();if(t.dataset.p!=='legenda')pArte()}
 else if(t.dataset.pr){const[i,k]=t.dataset.pr.split('.');POST.pos[i][k]=+t.value;pArte()}
});
document.addEventListener('change',async e=>{const t=e.target;if(t.dataset.pf===undefined||!t.files[0])return;const i=+t.dataset.pf;
 try{POST.fotos[i]=await pLerFoto(t.files[0]);POST.pos[i]={x:50,y:50,z:100};render()}catch{msg('Não consegui abrir essa foto. Envie em JPG ou PNG.')}});
let pOcupado=false;
document.addEventListener('click',async e=>{const b=e.target.closest('[data-pa]');if(!b||pOcupado)return;const a=b.dataset.pa,v=b.dataset.v;
 if(a==='tipo'){POST.tipo=v;POST.n=0;pSugere()}
 else if(a==='formato'||a==='tema')POST[a]=v;
 else if(a==='outra'){POST.n++;pSugere()}
 else if(a==='refaz')POST.legenda=pLegenda();
 else if(a==='tirar')POST.fotos[v]=null;
 else if(a==='copiar'){try{await navigator.clipboard.writeText(POST.legenda);msg('Legenda copiada.')}catch{$('#legenda').select();msg('Selecionei a legenda: toque em Copiar.')}return}
 else if(a==='baixar'){
  const t=P_TIPOS[POST.tipo];if(POST.tipo!=='chamar'&&POST.fotos.slice(0,t.fotos).some(f=>!f)){msg(t.fotos===2?'Envie as duas fotos antes de baixar.':'Envie a foto antes de baixar.');return}
  pOcupado=true;try{await pArte();const blob=await new Promise(ok=>$('#arte').toBlob(ok,'image/png'));if(await baixar(`post-claython-${POST.tipo}-${hoje()}.png`,blob))msg('Arte baixada.')}finally{pOcupado=false}return}
 else if(a==='ia'){pOcupado=true;b.disabled=true;b.textContent='Criando…';
  try{await pTextoIA()}catch(err){msg(err?.code==='rate_limited'?'Muitos pedidos agora. Tente daqui a pouco.':'Não consegui criar o texto. Use "Outra frase".')}finally{pOcupado=false}}
 pGuarda();if(tab==='posts')render();
});
