'use strict';
/* Equipamentos e locais: histórico do que já foi feito, etiqueta com QR code e arte de antes e depois */
let equipAberto='',localAberto='',equipBusca='';
const limpaEquip=e=>({nome:String(e?.nome??''),cliente:String(e?.cliente??''),local:String(e?.local??''),obs:String(e?.obs??''),criado:+e?.criado||Date.now()});
const chaveLocal=s=>JSON.stringify([(s.clienteNome||'').trim().toLowerCase(),(s.local||'').trim().toLowerCase()]);
const porData=a=>a.sort((x,y)=>y[1].criado-x[1].criado);
const doEquip=id=>porData(Object.entries(servicos()).filter(([,s])=>s.equip===id));
const doLocal=k=>porData(Object.entries(servicos()).filter(([,s])=>s.local.trim()&&chaveLocal(s)===k));
const quantos=l=>l.length?`${l.length} ${l.length===1?'serviço':'serviços'}, último em ${new Date(l[0][1].criado).toLocaleDateString('pt-BR')}`:'Nenhum serviço ainda';

/* cartão no passo "Marcar" do serviço */
function escolheEquip(s){
 const cli=s.clienteNome.trim().toLowerCase(),lista=Object.entries(S.equip).sort((a,b)=>(b[1].cliente.trim().toLowerCase()===cli)-(a[1].cliente.trim().toLowerCase()===cli)||a[1].nome.localeCompare(b[1].nome));
 return`<div class="card"><label>Equipamento atendido<select data-equip><option value="">Não informado</option>${lista.map(([id,e])=>`<option value="${esc(id)}"${s.equip===id?' selected':''}>${esc([e.nome,e.cliente].filter(Boolean).join(' · '))}</option>`).join('')}</select></label><div class="row"><button class="o" data-a="eqNovoServ">Novo equipamento</button>${S.equip[s.equip]?`<button class="o" data-a="eqVer" data-v="${esc(s.equip)}">Ver histórico</button>`:''}</div></div>`;
}

const cartao=(a,v,titulo,sub,l)=>`<button class="serv" data-a="${a}" data-v="${esc(v)}"><b>${esc(titulo)}</b><span class="mu">${esc(sub)}</span><span class="mu">${quantos(l)}</span></button>`;
const passa=t=>t.toLowerCase().includes(equipBusca.trim().toLowerCase());
function listaEquip(){
 const eq=Object.entries(S.equip).filter(([,e])=>passa(e.nome+' '+e.cliente+' '+e.local)).sort((a,b)=>a[1].nome.localeCompare(b[1].nome));
 const locais=new Map();for(const[,s]of Object.entries(servicos()))if(s.local.trim()&&passa(s.local+' '+s.clienteNome))locais.set(chaveLocal(s),s);
 return`<div class="card"><h2>Equipamentos</h2>${eq.map(([id,e])=>cartao('eqVer',id,e.nome,[e.cliente,e.local].filter(Boolean).join(' · '),doEquip(id))).join('')||`<p class="mu">${equipBusca?'Nada encontrado.':'Cadastre um equipamento para juntar o histórico dele e imprimir a etiqueta.'}</p>`}<button class="b grande" data-a="eqNovo">Novo equipamento</button></div>
 ${locais.size?`<div class="card"><h2>Locais</h2>${[...locais].map(([k,s])=>cartao('eqLocal',k,s.local,s.clienteNome,doLocal(k))).join('')}</div>`:''}`;
}
function historico(lista){
 return`<div class="card"><h2>Histórico</h2>${lista.map(([k,s])=>{const itens=s.itens.filter(i=>i.feito&&i.t.trim());
  return`<div class="lst"><div class="info"><b>${new Date(s.criado).toLocaleDateString('pt-BR')} · ${esc(s.titulo||'Serviço sem nome')}</b><div class="mu">${esc([situacaoServ(s),s.equip&&!equipAberto?S.equip[s.equip]?.nome:'',s.fotos.length?s.fotos.length+' foto(s)':''].filter(Boolean).join(' · '))}</div>${itens.length?`<ul class="feito">${itens.map(i=>`<li>${esc(i.t)}${i.obs.trim()?`<div class="mu">${esc(i.obs)}</div>`:''}</li>`).join('')}</ul>`:''}${s.problema.trim()?`<div class="mu">Encontrado: ${esc(s.problema)}</div>`:''}${s.notas.trim()?`<div class="mu">Observações: ${esc(s.notas)}</div>`:''}</div><div class="row"><button class="o" data-a="eqAbrirServ" data-v="${esc(k)}">Abrir serviço</button></div></div>`}).join('')||'<p class="mu">Nenhum serviço ainda.</p>'}</div>`;
}
const voltar='<button class="o limpa" data-a="eqLista" style="margin:0 0 12px">Voltar para a lista</button>';
function telaEquip(){
 if(equipAberto&&S.equip[equipAberto]){const e=S.equip[equipAberto],l=doEquip(equipAberto);
  return`${voltar}<div class="card"><b>${esc(e.nome)}</b><div class="mu">${esc([e.cliente,e.local].filter(Boolean).join(' · '))}</div>${e.obs?`<p class="mu">${esc(e.obs)}</p>`:''}<button class="b grande" data-a="eqServico">Novo serviço neste equipamento</button><button class="o grande" data-a="eqEtiqueta">Etiqueta com QR code</button><button class="o grande" data-a="eqEditar">Editar equipamento</button></div>${historico(l)}`}
 if(localAberto){const l=doLocal(localAberto);if(l.length)return`${voltar}<div class="card"><b>${esc(l[0][1].local)}</b><div class="mu">${esc(l[0][1].clienteNome)}</div></div>${historico(l)}`}
 equipAberto=localAberto='';
 return`<input id="eqBusca" type="search" placeholder="Procurar equipamento, cliente ou local" aria-label="Procurar" value="${esc(equipBusca)}" style="margin-bottom:12px"><div id="eqLista">${listaEquip()}</div>`;
}

function formEquip(id,inicial,depois){
 const e=id?S.equip[id]:limpaEquip(inicial);
 const campo=(n,rot,ph)=>`<label>${rot}<input name="${n}" value="${esc(e[n])}" placeholder="${ph}" maxlength="120"></label>`;
 finDialogo(id?'Editar equipamento':'Novo equipamento',campo('nome','Nome do equipamento','ex.: Split 12.000 BTU da recepção')+campo('cliente','Cliente','')+campo('local','Onde fica','ex.: Loja Centro, 2º andar')+campo('obs','Modelo, série ou observação',''),async v=>{
  const o=limpaEquip({nome:v('nome').trim(),cliente:v('cliente').trim(),local:v('local').trim(),obs:v('obs').trim(),criado:e.criado});
  if(!o.nome)return'Dê um nome ao equipamento.';
  /* o formulário só fecha depois de salvar: se o servidor recusar, o que foi digitado continua ali */
  const novoId=id||uid();await gravar('equip',novoId,o);setTimeout(()=>depois?depois(novoId):render());
 });
}

/* ---------- etiqueta ---------- */
const linkEquip=id=>location.origin+location.pathname+'#eq='+id;
function desenhaEtiqueta(c,id){
 const e=S.equip[id],g=c.getContext('2d'),W=c.width=1000,H=c.height=600;
 g.fillStyle='#fff';g.fillRect(0,0,W,H);g.strokeStyle='#999';g.lineWidth=2;g.strokeRect(1,1,W-2,H-2);
 const q=qrcode(0,'M');q.addData(linkEquip(id));q.make();
 const n=q.getModuleCount(),m=Math.floor(440/(n+8)),lado=m*(n+8),x0=30,y0=(H-lado)/2;
 g.fillStyle='#000';for(let l=0;l<n;l++)for(let k=0;k<n;k++)if(q.isDark(l,k))g.fillRect(x0+(k+4)*m,y0+(l+4)*m,m,m);
 const x=x0+lado+20,larg=W-x-30;let y=90;
 const texto=(t,tam,peso,max)=>{if(!t)return;g.font=`${peso} ${tam}px system-ui,sans-serif`;let linha='',n=0;
  for(const p of t.split(/\s+/)){const nova=linha?linha+' '+p:p;if(linha&&g.measureText(nova).width>larg){g.fillText(linha,x,y,larg);y+=tam*1.2;linha=p;if(++n===max-1)linha=linha+'…'}else linha=nova;if(n>=max)break}
  if(n<max){g.fillText(linha,x,y,larg);y+=tam*1.2}y+=14};
 g.fillStyle='#000';
 texto(S.empresa.fantasia||'Claython Robert',34,800,1);texto(e.nome,46,700,3);texto([e.cliente,e.local].filter(Boolean).join(' · '),28,400,3);
 g.font='400 26px system-ui,sans-serif';g.fillText('Aponte a câmera para ver',x,H-84,larg);g.fillText('o histórico'+(S.empresa.fone?' · '+S.empresa.fone:''),x,H-50,larg);
}
function etiqueta(id){
 const d=document.createElement('dialog');d.id='etq';d.className='fin-d';
 d.innerHTML=`<h2>Etiqueta com QR code</h2><canvas style="width:100%;height:auto;display:block"></canvas><p class="mu">O PDF sai com 8 etiquetas de 9,5 x 5,7 cm numa folha A4.</p><button type="button" class="b grande" data-q="pdf">Baixar para imprimir</button><button type="button" class="o grande" data-q="png">Baixar imagem</button><button type="button" class="o grande" data-q="x">Fechar</button>`;
 document.body.append(d);const c=$('canvas',d);desenhaEtiqueta(c,id);
 d.addEventListener('close',()=>d.remove());
 d.addEventListener('click',async e=>{const q=e.target.closest('[data-q]')?.dataset.q;if(!q)return;if(q==='x')return d.close();
  const nome='etiqueta-'+(S.equip[id].nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'equipamento');
  if(q==='png')c.toBlob(async b=>{if(await baixar(nome+'.png',b))msg('Imagem baixada.')});
  else{const p=new jspdf.jsPDF({unit:'mm',format:'a4'}),img=c.toDataURL('image/png');for(let i=0;i<8;i++)p.addImage(img,'PNG',7+(i%2)*101,14+Math.floor(i/2)*68,95,57,'qr','FAST');if(await baixar(nome+'.pdf',p.output('blob')))msg('PDF baixado. Imprima em tamanho real.')}});
 d.showModal();
}
/* quem aponta a câmera para a etiqueta cai direto no histórico (depois de entrar) */
function abreDoLink(){
 const m=/^#eq=([a-z0-9]+)$/i.exec(location.hash);if(!m||!pronto)return;
 history.replaceState(null,'',location.pathname+location.search);
 if(!Object.hasOwn(S.equip,m[1])){msg('Equipamento não encontrado.');return}
 tab='equip';equipAberto=m[1];localAberto='';render();scrollTo(0,0);
}
addEventListener('hashchange',abreDoLink);

/* ---------- antes e depois para rede social ---------- */
const parDeFotos=fotos=>{const a=fotos.find(f=>f.fase==='antes'),d=fotos.find(f=>f.fase==='depois');return a&&d?[a,d]:null};
function botaoArte(s,i){
 const id=i<0?null:s.itens[i].id;
 if(!parDeFotos(s.fotos.filter(f=>id?f.item===id:!s.itens.some(it=>it.id===f.item))))return'';
 return`<button class="o grande" data-a="eqArte" data-v="${i}">Criar arte de antes e depois</button>`;
}
/* antes num item e depois em outro também vale */
function botaoArteGeral(s){
 if(!parDeFotos(s.fotos)||[-1,...s.itens.keys()].some(i=>botaoArte(s,i)))return'';
 return'<div class="card"><button class="o grande" data-a="eqArte" data-v="tudo">Criar arte de antes e depois</button></div>';
}
async function criaArte(v){
 const s=pegaServ(chkAberto),i=v==='tudo'?null:+v,id=i===null||i<0?null:s.itens[i].id;
 const par=parDeFotos(i===null?s.fotos:s.fotos.filter(f=>id?f.item===id:!s.itens.some(it=>it.id===f.item)));
 if(!par)return;
 await carregaFotosRel(s);
 if(!par.every(f=>FOTOS[f.id])){msg('Uma das fotos não carregou. Confira a internet.');return}
 /* sem a faixa do carimbo: o local do cliente não vai para a rede social */
 const imgs=await Promise.all(par.map(f=>Carimbo.limpa(FOTOS[f.id],f.car)));
 POST.tipo='antes';POST.n=0;pSugere();POST.fotos=imgs;POST.pos=[{x:50,y:50,z:100},{x:50,y:50,z:100}];pGuarda();
 tab='posts';render();scrollTo(0,0);msg('Arte pronta. Confira e toque em Baixar.');
}

async function acaoCampo(a,v){
 if(!a.startsWith('eq'))return false;
 if(a==='eqVer'){equipAberto=v;localAberto='';tab='equip';render();scrollTo(0,0)}
 else if(a==='eqLocal'){localAberto=v;equipAberto='';render();scrollTo(0,0)}
 else if(a==='eqLista'){equipAberto=localAberto='';render()}
 else if(a==='eqNovo')formEquip('',{},id=>{equipAberto=id;render();scrollTo(0,0)});
 else if(a==='eqEditar')formEquip(equipAberto);
 else if(a==='eqNovoServ'){const k=chkAberto,s=pegaServ(k);formEquip('',{cliente:s.clienteNome,local:s.local||s.clienteEnd},id=>{pegaServ(k).equip=id;salvaServ(k);render()})}
 else if(a==='eqServico'){const e=S.equip[equipAberto],id=uid(),c=Object.values(S.clientes).find(c=>c.nome===e.cliente),t='Atendimento: '+e.nome;
  S.servicos[id]=limpaServ({titulo:t,clienteNome:e.cliente,clienteDoc:c?.doc,clienteEnd:c?.end,clienteFone:c?.fone,clienteEmail:c?.email,local:e.local,equip:equipAberto,itens:[{t}]});
  if(await salvaServ(id)){tab='chk';abreServ(id)}}
 else if(a==='eqEtiqueta')etiqueta(equipAberto);
 else if(a==='eqAbrirServ'){tab='chk';abreServ(v)}
 else if(a==='eqArte')await criaArte(v);
 return true;
}
document.addEventListener('input',e=>{if(e.target.id==='eqBusca'){equipBusca=e.target.value;$('#eqLista').innerHTML=listaEquip()}});
document.addEventListener('change',e=>{if(e.target.dataset?.equip===undefined||!chkAberto)return;pegaServ(chkAberto).equip=e.target.value;salvaServ(chkAberto);render()});
