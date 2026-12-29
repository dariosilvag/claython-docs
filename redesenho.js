'use strict';
/* Organização das telas: cinco destinos embaixo, uma ação principal por tela e o resto em "Mais".
   Só muda a apresentação: dados, gravação e documentos continuam nos arquivos de sempre. */
(()=>{
const MAIS=[
 ['Cadastros',[['cli','Clientes','cli'],['itens','Catálogo de preços','itens'],['emp','Minha empresa e assinatura','emp'],['marca','Logotipo e cor','brilho']]],
 ['Trabalho',[['equipe','Equipe e técnicos','cli'],['equip','Equipamentos dos clientes','itens'],['estoque','Estoque','itens'],['compras','Lista de compras','chk'],['avisos','Garantias e contratos a vencer','hist']]],
 ['Resultados',[['margem','Margem de lucro','dinheiro'],['resumo','Contador e limite do MEI','doc'],['posts','Posts para redes sociais','posts']]],
 ['Aplicativo',[['cfg','Ajustes, backup e sair','cfg']]]];
const filhas=MAIS.flatMap(g=>g[1].map(i=>i[0]));
for(const k in MENU)delete MENU[k];
Object.assign(MENU,{hoje:['Início',['hoje']],doc:['Documentos',['hist','doc','mod']],chk:['Serviços',['chk','agenda']],fin:['Dinheiro',['fin','pix']],mais:['Mais',['mais',...filhas]]});
const ICONE={hoje:'hoje',doc:'doc',chk:'chk',fin:'fin',mais:'lista'};
Object.assign(SUB,{chk:'Serviços',agenda:'Agenda',fin:'Lançamentos',pix:'Cobrar com Pix'});

ABAS.mais=['Mais',()=>MAIS.map(([g,l])=>`<h3 class="rd-grupo">${g}</h3><div class="rd-lista">${l.map(([v,r,i])=>`<button data-a="aba" data-v="${v}">${ico(i,20)}<span>${r}</span></button>`).join('')}</div>`).join('')];

const titulo=()=>tab==='hoje'?'Início':tab==='hist'?'Documentos':tab==='doc'?(S.documentos[D.id]?D.numero:(D.tipo==='pro'||D.tipo==='apr'?'Nova ':'Novo ')+TIPOS[D.tipo][1].toLowerCase()):tab==='chk'||tab==='agenda'?'Serviços':tab==='fin'||tab==='pix'?'Dinheiro':tab==='mais'?'Mais':MAIS.flatMap(g=>g[1]).find(i=>i[0]===tab)?.[1]||ABAS[tab]?.[0]||'';

const h1=document.createElement('p');h1.id='rdTitulo';document.querySelector('header .topo>div').insertBefore(h1,$('#modo'));

window.arruma=function(){
 if(tab!==atual){origem=tab==='emp'&&atual==='doc'?'doc':'';atual=tab}
 const g=Object.keys(MENU).find(k=>MENU[k][1].includes(tab));
 $('#nav').innerHTML=Object.entries(MENU).map(([k,[r,t]])=>`<button data-a="aba" data-v="${t[0]}" class="${k===g?'on':''}"${k===g?' aria-current="page"':''}>${ico(ICONE[k],22)}<span>${r}</span></button>`).join('');
 const app=$('#app');app.querySelector(':scope>.sub')?.remove();
 const duas={chk:['chk','agenda'],agenda:['chk','agenda'],fin:['fin','pix'],pix:['fin','pix']}[tab];
 if(duas&&!(tab==='chk'&&chkAberto))app.insertAdjacentHTML('afterbegin',`<div class="sub">${duas.map(t=>`<button class="${t===tab?'on':''}" data-a="aba" data-v="${t}">${SUB[t]}</button>`).join('')}</div>`);
 const volta=origem==='doc'&&tab==='emp'?['doc','o documento']:filhas.includes(tab)?['mais','Mais']:tab==='doc'||tab==='mod'?['hist','Documentos']:null;
 if(volta)app.insertAdjacentHTML('afterbegin',`<button class="rd-volta" data-a="aba" data-v="${volta[0]}">Voltar para ${volta[1]}</button>`);
 h1.textContent=titulo();
};

/* ---------- Documentos: a lista é a tela; criar e gerenciar ficam em um botão cada ---------- */
let busca='';
/* o que foi começado e não gerado: fica à vista no Início e em Documentos, e não é apagado sem avisar */
const temRascunho=()=>!S.documentos[D.id]&&!virgem(D);
const continuar=()=>temRascunho()?`<button class="rd-rascunho" data-rd="continuar"><b>Continuar o que você começou</b><span>${TIPOS[D.tipo][1]}${D.clienteNome&&!D.semCliente?' para '+esc(D.clienteNome):''}, ainda não gerado</span></button>`:'';
/* de onde a pessoa saiu para cadastrar a assinatura no meio de um documento */
let origem='',atual='';
function dialogo(titulo,corpo){
 const d=document.createElement('dialog');d.id='hub';
 d.innerHTML=`<div class="hub-topo"><h2>${titulo}</h2><button type="button" class="o" data-x>Fechar</button></div><div class="hub-lista">${corpo}</div>`;
 document.body.append(d);d.addEventListener('close',()=>d.remove());$('[data-x]',d).onclick=()=>d.close();d.showModal();return d;
}
const valorDoc=d=>d.tipo==='apr'?'':d.tipo==='rel'?'':brl(d.tipo==='pro'?num(d.proValor):d.tipo==='rec'?num(d.valorRec):total(d))+((d.tipo==='pro'?d.modal==='mensal':mensal(d)&&d.tipo!=='rec')?' por mês':'');
const situ=d=>d.tipo!=='orc'?'':vencido(d)?'Vencido':d.status==='aprovado'?'Aprovado':d.status==='recusado'?'Recusado':d.status==='enviado'?'Enviado':'';
ABAS.hist=['Documentos',()=>{
 const l=Object.entries(S.documentos).sort((a,b)=>(b[1].data+b[1].numero).localeCompare(a[1].data+a[1].numero));
 return`<button class="b grande rd-novo" data-rd="novo">+ Novo documento</button>${continuar()}${l.length>4?`<input type="search" id="rdBusca" placeholder="Procurar por cliente ou número" aria-label="Procurar documento" value="${esc(busca)}">`:''}
 <div class="rd-docs">${l.map(([id,d])=>`<div class="rd-doc" data-t="${esc((d.numero+' '+nomeDoc(d)+' '+TIPOS[d.tipo][1]).toLowerCase())}">${renomeando===id?`<div class="rd-nome">${linhaNome(id,d)}</div>`:`<button class="rd-abrir" data-a="abrir" data-v="${esc(id)}"><b>${esc(nomeDoc(d))}</b><span>${TIPOS[d.tipo][1]} ${esc(d.numero)}, ${dt(d.data)}</span><span class="rd-val">${valorDoc(d)}${situ(d)?` <em class="tag${situ(d)==='Aprovado'?' ok':situ(d)==='Enviado'?'':' ruim'}">${situ(d)}</em>`:''}</span>${d.aprovacao?`<span>Cliente aprovou: ${esc(d.aprovacao.nome)}${d.aprovacao.alterado?'. Mudou depois, peça nova aprovação':''}</span>`:''}</button><button class="rd-op" data-rd="opcoes" data-v="${esc(id)}" aria-label="Opções de ${esc(d.numero)}">Opções</button>`}</div>`).join('')||'<p class="mu">Nenhum documento ainda. Toque em "Novo documento" para fazer o primeiro.</p>'}</div>${resumoOrc()?`<details class="rd-tot"><summary>Totais dos orçamentos</summary>${resumoOrc()}</details>`:''}`;
}];
function novoDoc(){
 const d=dialogo('O que você quer fazer?',`${temRascunho()?'<p class="mu">Começar outro apaga o que ainda não foi gerado.</p>':''}<div class="rd-lista">${temRascunho()?'<button type="button" data-rd="continuar"><span><b>Continuar o que você começou</b></span></button>':''}${Object.entries(TIPOS).map(([k,v])=>`<button type="button" data-rd="tipo" data-v="${k}"><span>${v[1]}</span></button>`).join('')}</div>`);
 d.addEventListener('click',e=>{if(e.target.closest('[data-rd=continuar]')){d.close();return}const b=e.target.closest('[data-rd=tipo]');if(!b)return;d.close();D=novo(b.dataset.v);altera('');lsSet(DR,D);tab='doc';render();scrollTo(0,0)});
}
window.dialogo=dialogo;
/* só estes viram serviço */
const noChecklist=d=>['orc','pro','ctr'].includes(d.tipo);
function opcoes(id){
 const x=S.documentos[id];if(!x)return;
 const d=dialogo(esc(x.numero),`<p class="mu">${esc(nomeDoc(x))}</p>${situacaoHtml(id,x)}<div class="rd-lista"><button data-a="abrir" data-v="${esc(id)}"><span>Abrir</span></button>${noChecklist(x)?`<button data-rd="checklist" data-v="${esc(id)}"><span>Ver no checklist</span></button>`:''}<button data-a="renomear" data-v="${esc(id)}"><span>Renomear</span></button><button data-g1="copiar" data-v="${esc(id)}"><span>Fazer uma cópia</span></button><button class="del" data-a="excluir" data-col="documentos" data-v="${esc(id)}">Excluir</button></div>`);
 d.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;
  if(b.dataset.g1==='copiar')setTimeout(()=>d.close());
  else if(b.dataset.a==='abrir'||b.dataset.a==='renomear'||b.dataset.a==='excluir'&&b.dataset.ok)setTimeout(()=>d.close())});
 d.addEventListener('change',e=>{if(e.target.dataset.st)setTimeout(()=>d.close(),50)});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rd]');if(!b)return;
 if(b.dataset.rd==='continuar'){tab='doc';render();scrollTo(0,0)}
 else if(b.dataset.rd==='checklist'){$('#hub')?.close();tab='chk';trazDoc(b.dataset.v)}
 else if(b.dataset.rd==='novo')novoDoc();else if(b.dataset.rd==='opcoes')opcoes(b.dataset.v)});
const filtra=()=>{const q=busca.trim().toLowerCase();document.querySelectorAll('.rd-doc').forEach(e=>e.hidden=!!q&&!e.dataset.t?.includes(q))};
document.addEventListener('input',e=>{if(e.target.id==='rdBusca'){busca=e.target.value;filtra()}});

/* "Novo orçamento" no Início pede um segundo toque se houver algo não gerado */
document.addEventListener('click',e=>{const b=e.target.closest('[data-g1=novoOrc]');if(!b||!temRascunho()||b.dataset.ok)return;
 e.stopPropagation();b.dataset.ok=1;b.textContent='Apaga o que não foi gerado. Toque de novo'},true);

/* ---------- repetidos ---------- */
window.tiraRepetidos=function(){
 /* empresa, assinatura e marca já estão em "Mais" */
 if(tab==='cfg')[...document.querySelectorAll('#app .card')].find(c=>c.querySelector('h2')?.textContent.trim()==='Empresa e assinatura')?.remove();
 if(tab==='emp')[...document.querySelectorAll('#app [data-a=aba][data-v=marca]')].forEach(b=>b.remove());
 if(tab==='hist')filtra();
 if(tab==='doc'){
  enxuga();
  /* "Novo documento" e "Fazer uma cópia" ficam na lista de documentos */
  document.querySelectorAll('#app .pronto [data-a=limpar],#app .pronto [data-a=duplicar]').forEach(b=>b.remove());
  const ed=$('#app .pronto [data-a=editarTxt]');if(ed)ed.lastChild.textContent='Editar o texto';
  const tp=$('#app .duas .tipos');if(tp){const d=document.createElement('details');d.innerHTML=`<summary>Tipo: ${TIPOS[D.tipo][1]} (trocar)</summary>`;tp.replaceWith(d);d.append(tp)}
 }
 /* a lista de cadastros já é atualizada sozinha ao abrir */
 if(tab==='cli')document.querySelectorAll('#app button').forEach(b=>{if(b.textContent.trim()==='Atualizar')b.remove()});
 if(tab==='hoje'){const h=$('#app h2');if(h?.textContent.trim()==='Hoje')h.remove();$('#app .card')?.insertAdjacentHTML('beforebegin',continuar())}
};

/* ---------- dentro do documento: o principal à vista, o resto recolhido ---------- */
const abertas=new Map();
const dobra=(chave,rotulo,aberta)=>{const d=document.createElement('details');d.className='rd-dobra';d.open=abertas.get(chave)??aberta;const s=document.createElement('summary');s.textContent=rotulo;d.append(s);d.addEventListener('toggle',()=>abertas.set(chave,d.open));return d};
function enxuga(){
 /* documento pronto: enviar e baixar; o restante em "Mais opções" */
 const p=$('#app .pronto');
 if(p){if(p.querySelector('.rd-dobra'))return;
  const resto=[...p.querySelectorAll('.acoes button')].filter(b=>!['zap','pdf'].includes(b.dataset.a));
  const d=dobra('pronto','Mais opções',false),l=document.createElement('div');l.className='rd-lista';l.append(...resto);d.append(l);p.append(d);
  p.querySelectorAll('.acoes:empty').forEach(e=>e.remove());
  if(noChecklist(D))d.insertAdjacentHTML('beforebegin',`<button class="o grande" data-rd="checklist" data-v="${esc(D.id)}">Ver no checklist</button>`);return}
 /* formulários compridos: uma parte aberta por vez, com o título à vista */
 if(!['pro','rel','ctr'].includes(D.tipo)||$('#app .ps'))return;
 const partes=[...document.querySelectorAll('#app .card')].filter(c=>!c.closest('#prev,.rd-dobra')&&c.firstElementChild?.tagName==='H2');
 if(partes.length<3)return;
 partes.forEach((c,i)=>{const h=c.firstElementChild,d=dobra(D.tipo+'|'+h.textContent.trim(),h.textContent.trim(),i===0);d.classList.add('card');h.remove();d.append(...c.childNodes);c.replaceWith(d)});
 const limpar=$('#app .card [data-a=limpar]');if(limpar){limpar.classList.add('grande');$('#app').append(limpar)}
}

const estilo=document.createElement('style');
estilo.textContent=`
header{padding:10px 14px}#marca{width:42px;height:42px}header .topo{align-items:center}header h1,header .lema{display:none}
#rdTitulo{margin:0;font:700 20px/1.2 Outfit,system-ui,sans-serif;overflow-wrap:anywhere}header small{display:block}#cfg{display:none}
body{font-size:16px}label{font-size:14px}.mu{font-size:14px}h2{font-size:17px}
@media(max-width:899px){nav{grid-template-columns:repeat(5,1fr)!important}nav button{font-size:11.5px;min-height:54px}}
.rd-volta{background:none;border:0;color:var(--ac);font:600 15px system-ui,sans-serif;min-height:44px;padding:0 4px;margin:-4px 0 6px}.rd-volta::before{content:"‹";font-size:22px;margin-right:6px;vertical-align:-1px}
.rd-grupo{font:600 14px system-ui,sans-serif;color:var(--mu);margin:16px 4px 6px}.rd-grupo:first-of-type{margin-top:2px}
.rd-lista{background:var(--card);border:1px solid var(--ln);border-radius:14px;overflow:hidden}
.rd-lista>button{display:flex;gap:14px;align-items:center;width:100%;min-height:54px;padding:10px 16px;background:none;border:0;border-top:1px solid var(--ln);color:var(--tx);font:16px system-ui,sans-serif;text-align:left}
.rd-lista>button:first-child{border-top:0}.rd-lista>button::after{content:"›";margin-left:auto;color:var(--mu);font-size:22px}.rd-lista>button>.ic{color:var(--ac)}.rd-lista>button.del{color:var(--er)}
#app .rd-novo{margin:0 0 12px}#rdBusca{margin:0 0 10px;background:var(--card)}
.rd-doc{display:flex;align-items:stretch;gap:4px;background:var(--card);border:1px solid var(--ln);border-radius:14px;margin-bottom:8px;padding:4px}
.rd-abrir{flex:1;min-width:0;text-align:left;background:none;border:0;color:var(--tx);font:16px system-ui,sans-serif;padding:8px 10px}.rd-abrir>*{display:block;overflow-wrap:anywhere}.rd-abrir>span{font-size:14px;color:var(--mu)}.rd-abrir>.rd-val{font-size:16px;color:var(--tx);margin-top:2px}.rd-val em{font-style:normal;font-size:12px;margin-left:6px}
.rd-op{background:none;border:0;border-left:1px solid var(--ln);color:var(--ac);font:600 14px system-ui,sans-serif;min-width:72px}.rd-nome{flex:1;padding:8px}
.rd-rascunho{display:block;width:100%;text-align:left;background:var(--card);border:1px solid var(--ac);border-radius:14px;padding:12px 16px;margin:0 0 12px;color:var(--tx);font:16px system-ui,sans-serif}.rd-rascunho>*{display:block}.rd-rascunho>span{font-size:14px;color:var(--mu)}
.rd-tot{margin-top:12px}details.rd-dobra.card>summary{font:700 17px Outfit,system-ui,sans-serif;min-height:32px}details.rd-dobra[open]>summary{margin-bottom:12px}.pronto .acoes>button{flex:1 1 100%}.pronto .rd-dobra{margin-top:10px}.pronto .rd-dobra>summary{min-height:44px;color:var(--ac);font-weight:600}
#hub .sit{margin-bottom:12px}#hub .sit .tag{display:none}
@media (min-width:900px){#rdTitulo{margin-top:8px}header h1{display:block}.rd-docs,.rd-lista{max-width:820px}}
.sit .tag{display:none}.sit .tag.ruim{display:inline-block}`;
document.head.append(estilo);
render();
})();
