'use strict';
/* Tela do dono: serviços da equipe, técnicos e links para o cliente */
let EQ=null,eqErro='',eqLendo=false;
async function eqCarrega(){
 if(eqLendo)return;eqLendo=true;
 try{EQ=await Nuvem.api('equipe');eqErro=''}catch(e){eqErro=e.message}
 eqLendo=false;if(tab==='equipe')render();
}
const eqEndereco=(pg,t)=>new URL(pg+(t?'#'+t:''),location.href).href;
const EQ_EST={aberto:'Agendado',andamento:'Em andamento',concluido:'Concluído'};
function eqLink(t,texto){
 return`<div class="row"><button class="o" data-eq="copiar" data-v="${esc(t)}">Copiar link</button><a class="o zap" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto+' '+eqEndereco('ver.html',t))}">${ico('zap',16)}Enviar</a><button class="o del" data-eq="revogar" data-v="${esc(t)}">Cancelar link</button></div>`;
}
const eqAcomp=id=>Object.entries(EQ.links).find(([,l])=>l.tipo==='acomp'&&l.ref===id&&l.expira>Date.now())?.[0];
function telaEquipe(){
 if(!noSite)return'<div class="card"><h2>Equipe</h2><p class="mu">Disponível no site, com os dados na nuvem.</p></div>';
 if(!EQ){if(!eqErro&&pronto)setTimeout(eqCarrega);return`<div class="card"><h2>Equipe</h2><p class="mu">${esc(eqErro||'Carregando…')}</p>${eqErro?'<button class="o" data-eq="atualizar">Tentar de novo</button>':''}</div>`}
 const usu=Object.entries(EQ.usuarios),ordens=Object.entries(EQ.ordens).sort((a,b)=>(a[1].status==='concluido')-(b[1].status==='concluido')||(a[1].data+a[1].hora).localeCompare(b[1].data+b[1].hora));
 const orcs=Object.entries(S.documentos).filter(([,d])=>d.tipo==='orc').sort((a,b)=>String(b[1].numero).localeCompare(a[1].numero));
 const aprov=Object.entries(EQ.links).filter(([,l])=>l.tipo==='aprovacao').sort((a,b)=>b[1].criado-a[1].criado);
 return`<div class="card"><h2>Serviços da equipe</h2><button class="b fin-novo" data-eq="ordem">+ Novo serviço para o técnico</button>${eqErro?`<p class="mu">${esc(eqErro)}</p>`:''}
 ${ordens.map(([id,o])=>{const t=eqAcomp(id);return`<div class="fin-l"><b class="fin-t">${esc(o.titulo)}</b><div class="mu"><span class="tag ${o.status==='concluido'?'ok':''}">${EQ_EST[o.status]}</span> ${[EQ.usuarios[o.tecId]?.nome,o.cliente,o.data&&dt(o.data)].filter(Boolean).map(esc).join(' · ')} · ${o.itens.filter(i=>i.feito).length}/${o.itens.length} feitos · ${o.fotos.length} fotos</div>
 <div class="row"><button class="b" data-eq="ver" data-v="${esc(id)}">Acompanhar</button><button class="o" data-eq="ordem" data-v="${esc(id)}">Editar</button><button class="o del" data-eq="apagar" data-v="${esc(id)}">Excluir</button></div>
 ${t?'<div class="mu">Link do cliente ativo</div>'+eqLink(t,'Acompanhe o andamento do seu serviço:'):`<div class="row"><button class="o" data-eq="acomp" data-v="${esc(id)}">Criar link para o cliente acompanhar</button></div>`}</div>`}).join('')||'<p class="mu">Nenhum serviço enviado à equipe.</p>'}
 <button class="o" data-eq="atualizar">Atualizar</button></div>
 <div class="card"><h2>Aprovação por link</h2>${orcs.length?`<label>Orçamento<select id="eqOrc">${orcs.map(([id,d])=>`<option value="${esc(id)}">${esc(d.numero+' · '+nomeDoc(d))}</option>`).join('')}</select></label><button class="b fin-novo" data-eq="aprov">Criar link de aprovação</button>`:'<p class="mu">Salve um orçamento para enviar ao cliente.</p>'}
 ${aprov.map(([t,l])=>{const r=l.resposta,venc=l.expira<Date.now();return`<div class="fin-l"><b class="fin-t">${esc(l.rotulo)}</b><div class="mu"><span class="tag ${r?.decisao==='aprovado'?'ok':r||venc?'ruim':''}">${r?r.decisao==='aprovado'?'Aprovado':'Pediu ajuste':venc?'Vencido':'Aguardando'}</span> ${r?esc(r.nome+(r.texto?': '+r.texto:'')):''}</div>${l.substituido?`<div class="row"><span class="mu">Substituído por um link novo.</span><button class="o del" data-eq="revogar" data-v="${esc(t)}">Tirar da lista</button></div>`:eqLink(t,'Segue o seu orçamento para aprovação:')}</div>`}).join('')}</div>
 <div class="card"><h2>Técnicos</h2><button class="b fin-novo" data-eq="usu">+ Novo técnico</button>${usu.map(([id,u])=>`<div class="fin-l"><b class="fin-t">${esc(u.nome)}</b><div class="mu">usuário: ${esc(u.login)}${u.ativo?'':' · <span class="tag ruim">Sem acesso</span>'}</div><div class="row"><button class="o" data-eq="usu" data-v="${esc(id)}">Editar</button></div></div>`).join('')}
 <p class="mu">O técnico entra por este endereço e vê só os serviços dele, sem valores.</p><button class="o" data-eq="copiarTec">Copiar endereço do técnico</button></div>`;
}
/* cópia de segurança da equipe: técnicos (sem senha), serviços, fotos e respostas dos clientes */
async function equipeBackup(){
 if(!noSite)return;
 try{const q=await Nuvem.api('equipe?copia=1');q.fotos={};
  for(const[id,o]of Object.entries(q.ordens))for(const f of o.fotos){const{img}=await Nuvem.api(`equipe?ordem=${id}&foto=${f.id}`);if(img)q.fotos[f.id]=img}
  return q;
 }catch(e){msg('Não baixei a cópia: faltaram os dados da equipe. '+e.message);throw e}
}
async function restauraEquipe(q){
 if(!noSite||!q)return;
 const lotes=o=>{const e=Object.entries(o||{}),r=[];for(let i=0;i<e.length;i+=10)r.push(Object.fromEntries(e.slice(i,i+10)));return r};
 for(const[id,img]of Object.entries(q.fotos||{}))await Nuvem.api('equipe',{acao:'restaurar',foto:id,img});
 for(const k of['usuarios','ordens','links'])for(const parte of lotes(q[k]))await Nuvem.api('equipe',{acao:'restaurar',[k]:parte});
 EQ=null;
}
async function eqEnvia(corpo){const r=await Nuvem.api('equipe',corpo);await eqCarrega();return r}
/* o diálogo mostra o motivo quando o servidor recusa */
const eqDialogo=(titulo,corpo,monta)=>finDialogo(titulo,corpo,async v=>{try{await eqEnvia(monta(v))}catch(e){return e.message}});
function eqUsuario(id){
 const u=EQ.usuarios[id]||{ativo:true};
 eqDialogo(id?'Editar técnico':'Novo técnico',`<label>Nome<input name="nome" value="${esc(u.nome||'')}"></label><label>Usuário (sem espaços)<input name="login" autocapitalize="none" autocorrect="off" autocomplete="off" value="${esc(u.login||'')}"></label><label>${id?'Nova senha (deixe em branco para manter)':'Senha (6 ou mais)'}<input name="senha" type="password" autocomplete="new-password"></label><label>Acesso<select name="ativo"><option value="1">Liberado</option><option value="0"${u.ativo?'':' selected'}>Bloqueado</option></select></label>`,
  v=>({acao:'usuario',id,nome:v('nome'),login:v('login'),senha:v('senha'),ativo:v('ativo')==='1'}));
}
function eqOrdem(id){
 const o=EQ.ordens[id]||{itens:[],data:hoje()},tecs=Object.entries(EQ.usuarios).filter(([k,u])=>u.ativo||k===o.tecId);
 if(!tecs.length){msg('Cadastre um técnico primeiro.');return eqUsuario()}
 const base=Object.entries(S.documentos).filter(([,d])=>['orc','ctr','pro'].includes(d.tipo));
 eqDialogo(id?'Editar serviço':'Novo serviço',`${!id&&base.length?`<label>Copiar de um documento salvo<select name="base"><option value="">Não, digitar</option>${base.map(([k,d])=>`<option value="${esc(k)}">${esc(d.numero+' · '+nomeDoc(d))}</option>`).join('')}</select></label>`:''}
 <label>Serviço<input name="titulo" value="${esc(o.titulo||'')}" placeholder="ex.: Pintura da fachada"></label>
 <label>Técnico<select name="tecId">${tecs.map(([k,u])=>`<option value="${k}"${k===o.tecId?' selected':''}>${esc(u.nome)}</option>`).join('')}</select></label>
 <label>O que fazer (um item por linha)<textarea name="itens" rows="5">${esc(o.itens.map(i=>i.t).join('\n'))}</textarea></label>
 <label>Cliente<input name="cliente" value="${esc(o.cliente||'')}"></label><label>Local<input name="local" value="${esc(o.local||'')}"></label>
 <div class="g2"><label>Data<input name="data" type="date" value="${esc(o.data||'')}"></label><label>Hora<input name="hora" type="time" value="${esc(o.hora||'')}"></label></div>`,
  v=>({acao:'ordem',id,titulo:v('titulo'),tecId:v('tecId'),itens:v('itens').split('\n'),cliente:v('cliente'),local:v('local'),data:v('data'),hora:v('hora')}));
 const sel=$('.fin-d [name=base]');
 if(sel)sel.onchange=()=>{const d=S.documentos[sel.value];if(!d)return;const its=usados(d).map(i=>i.desc),f=n=>$(`.fin-d [name=${n}]`);
  f('itens').value=its.join('\n');f('titulo').value=its[0]||'';f('cliente').value=d.semCliente?'':d.clienteNome;f('local').value=d.local||d.clienteEnd||''};
}
async function eqVer(id){
 await eqCarrega();const o=EQ.ordens[id];if(!o)return;
 const d=document.createElement('dialog');d.className='fin-d';
 d.innerHTML=`<h2>${esc(o.titulo)}</h2><p class="mu">${EQ_EST[o.status]} · ${esc(EQ.usuarios[o.tecId]?.nome||'')}</p>${o.itens.map(i=>`<div class="fin-l"><div><span class="tag ${i.feito?'ok':''}">${i.feito?'Feito':'Falta'}</span> ${esc(i.t)}</div>${i.obs?`<div class="mu">${esc(i.obs)}</div>`:''}</div>`).join('')}
 <div id="eqFotos" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0">${o.fotos.map(f=>`<figure style="margin:0"><img data-f="${f.id}" alt="" style="width:100%;border-radius:8px"><figcaption class="mu">${{antes:'Antes',durante:'Durante',depois:'Depois'}[f.fase]}</figcaption></figure>`).join('')}</div>
 ${o.assin?`<p class="mu">Assinado por ${esc(o.assin.nome)} (${esc(o.assin.doc)}) em ${new Date(o.assin.quando).toLocaleString('pt-BR')}</p><img class="assin" src="${esc(o.assin.img)}" alt="Assinatura">`:'<p class="mu">Ainda sem assinatura do cliente.</p>'}
 <button type="button" class="b" data-x>Fechar</button>`;
 document.body.append(d);d.addEventListener('close',()=>d.remove());$('[data-x]',d).onclick=()=>d.close();d.showModal();d.scrollTop=0;
 for(const img of d.querySelectorAll('[data-f]'))try{img.src=(await Nuvem.api(`equipe?ordem=${id}&foto=${img.dataset.f}`)).img}catch{img.alt='Não carregou'}
}
async function eqCopia(u){try{await navigator.clipboard.writeText(u);msg('Link copiado.')}catch{prompt('Copie o link:',u)}}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-eq]');if(!b)return;const a=b.dataset.eq,v=b.dataset.v;
 const duas=()=>{if(b.dataset.ok)return true;b.dataset.ok=1;b.textContent='Toque de novo'};
 try{
  if(a==='atualizar'){eqErro='';await eqCarrega()}
  else if(a==='usu')eqUsuario(v);
  else if(a==='ordem')eqOrdem(v);
  else if(a==='ver')await eqVer(v);
  else if(a==='apagar'){if(duas())await eqEnvia({acao:'apagarOrdem',id:v})}
  else if(a==='acomp')await eqEnvia({acao:'link',tipo:'acomp',ref:v});
  else if(a==='aprov'){b.disabled=true;try{await eqEnvia({acao:'link',tipo:'aprovacao',ref:$('#eqOrc').value});msg('Link criado. Envie ao cliente.')}catch(e){b.disabled=false;msg(e.message)}}
  else if(a==='revogar'){if(duas())await eqEnvia({acao:'revogar',t:v})}
  else if(a==='copiar')await eqCopia(eqEndereco('ver.html',v));
  else if(a==='copiarTec')await eqCopia(eqEndereco('tecnico.html'));
 }catch(x){b.disabled=false;msg(x.message)}
});
