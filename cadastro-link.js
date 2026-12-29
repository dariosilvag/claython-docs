'use strict';
/* Dono: cria, envia e cancela o link para o próprio cliente se cadastrar. Só no site, com os dados na nuvem. */
let CL=null,clErro='',clLendo=false;
async function clCarrega(){
 if(clLendo)return;clLendo=true;
 try{
  const[eq,q]=await Promise.all([Nuvem.api('equipe'),db.collection('clientes').get()]);
  CL=Object.entries(eq.links).filter(([,l])=>l.tipo==='cadastro').sort((a,b)=>b[1].criado-a[1].criado);clErro='';
  /* traz quem acabou de se cadastrar */
  S.clientes=Object.fromEntries(q.docs.map(x=>[x.id,{...x.data()}]));
 }catch(e){clErro=e.message;CL=CL||[]}
 clLendo=false;
 /* não redesenha por cima de quem já começou a preencher o formulário */
 if(tab==='cli'){const digitado=Object.fromEntries([...document.querySelectorAll('[data-cli]')].map(x=>[x.dataset.cli,[x.value,x.defaultValue,x===document.activeElement]]));render();
  for(const[k,[v,d,foco]]of Object.entries(digitado)){const el=$(`[data-cli=${k}]`);if(el&&v!==d)el.value=v;if(el&&foco)el.focus()}}
}
function telaCadLink(){
 if(!noSite)return'';
 const linha=([t,l])=>{const r=l.resposta,venc=l.expira<Date.now(),ativo=!r&&!venc;
  return`<div class="fin-l"><div class="mu"><span class="tag ${r?'ok':venc?'ruim':''}">${r?'Preenchido':venc?'Vencido':'Aguardando'}</span> ${r?esc(r.nome)+' · '+new Date(r.quando).toLocaleDateString('pt-BR'):'Criado em '+new Date(l.criado).toLocaleDateString('pt-BR')+', vale até '+new Date(l.expira).toLocaleDateString('pt-BR')}</div>
  <div class="row">${ativo?`<button class="o" data-cl="copiar" data-v="${esc(t)}">Copiar link</button><a class="o zap" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`Olá! Aqui é da ${S.empresa.fantasia}. Faça o seu cadastro por este link: ${eqEndereco('ver.html',t)}`)}">${ico('zap',16)}Enviar</a>`:''}<button class="o del" data-cl="revogar" data-v="${esc(t)}">${ativo?'Cancelar link':'Tirar da lista'}</button></div></div>`};
 return`<div class="card" id="cadLink"><h2>Cadastro pelo cliente</h2><p class="mu">Envie um link e o próprio cliente preenche os dados. Cada link serve para um cadastro e vale 7 dias.</p><button class="b fin-novo" data-cl="novo">${ico('mais',16)}Criar link de cadastro</button>${clErro?`<p class="erro">${esc(clErro)}</p>`:''}${CL?CL.map(linha).join(''):'<p class="mu">Carregando…</p>'}<div class="row"><button class="o" data-cl="atualizar">Atualizar</button></div></div>`;
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-cl]');if(!b)return;const a=b.dataset.cl,v=b.dataset.v;
 try{
  if(a==='atualizar'){await clCarrega();msg('Lista atualizada.')}
  else if(a==='copiar')await eqCopia(eqEndereco('ver.html',v));
  else if(a==='novo'){b.disabled=true;const{t}=await Nuvem.api('equipe',{acao:'link',tipo:'cadastro'});await clCarrega();await eqCopia(eqEndereco('ver.html',t))}
  else if(a==='revogar'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Toque de novo';return}await Nuvem.api('equipe',{acao:'revogar',t:v});await clCarrega();msg('Feito.')}
 }catch(x){b.disabled=false;msg(x.message)}
});
