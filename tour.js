'use strict';
/* Passeio guiado: acende o item de verdade na tela e explica o que cada um faz.
   Só navega e desenha por cima; não grava nada. Para levar a outro sistema, troque PASSOS_TOUR.
   Precisa de: $, ico, tab, render, D, novo, lsSet, TUT (e chkAberto, se existir). */
/* alvo: seletores em ordem de preferência; itens: [ícone, nome, o que faz, seletor do botão] */
const item=(ic,nome,faz,sel)=>[ic,nome,faz,sel];
const PASSOS_TOUR=[
 {aba:'hoje',ic:'lista',titulo:'Este é o menu',texto:'Cada botão abre uma parte do sistema.',alvo:['#nav'],itens:[
  ['hoje','Hoje','o que precisa da sua atenção'],['doc','Documento','orçamentos, contratos e recibos'],['chk','Checklist','acompanhar o serviço e as fotos'],['fin','Financeiro','o que entrou, saiu e falta receber'],['posts','Posts','artes para redes sociais'],['cli','Cadastros','clientes, itens e sua empresa']]
  .map(([v,n,f])=>item(v==='cli'?'cad':v==='hoje'?'ver':v,n,f,`#nav [data-v="${v}"]`))},
 {aba:'itens',ic:'cad',titulo:'Comece pelos cadastros',texto:'Você preenche uma vez e usa em todos os documentos.',alvo:['#app .sub','#nav [data-v="cli"]'],itens:[
  item('cli','Clientes','nome e contato de cada um','.sub [data-v="cli"]'),item('itens','Catálogo','serviços e insumos com preço','.sub [data-v="itens"]'),item('emp','Empresa','seus dados, banco e assinatura','.sub [data-v="emp"]'),item('brilho','Marca','logotipo e cor dos documentos','.sub [data-v="marca"]')]},
 /* "ou" vale quando o alvo não existe (sistema sem o orçamento em passos) */
 {aba:'doc',ic:'doc',titulo:'Orçamento em 4 passos',texto:'Preencha e toque em "Avançar". No fim, gere o documento para baixar ou enviar pelo WhatsApp. Ele fica guardado em "Salvos".',alvo:['#app .ps-ind'],itens:[
  item('cli','Cliente','para quem é','.ps-ind li:nth-child(1)'),item('itens','Itens','o que vai fazer ou vender','.ps-ind li:nth-child(2)'),item('dinheiro','Valores','desconto, pagamento e prazo','.ps-ind li:nth-child(3)'),item('ver','Resumo','confira e gere','.ps-ind li:nth-child(4)')],
  ou:{ic:'pdf',titulo:'Confira e gere',texto:'Depois de gerar, dá para baixar em PDF ou Word e enviar pelo WhatsApp. Ele fica guardado em "Salvos".',alvo:['#app .acoes','#nav [data-v="doc"]'],itens:[
  item('salvar','Gerar documento','salva e numera','.acoes [data-a="gerar"]'),item('ver','Ver prévia','mostra como vai ficar','.acoes [data-a="ver"]')]}},
 {aba:'doc',ic:'copiar',titulo:'Outros documentos',texto:'Em "Fazer outro tipo de documento" você escolhe:',abre:'#app [data-ps-d="tipo"]',alvo:['#app .tipos','#nav [data-v="doc"]'],itens:[
  item('doc','Orçamento','o preço do serviço','.tipos [data-v="orc"]'),item('slides','Proposta','oferta mais detalhada','.tipos [data-v="pro"]'),item('caneta','Contrato','o combinado, para assinar','.tipos [data-v="ctr"]'),item('dinheiro','Recibo','comprova o pagamento','.tipos [data-v="rec"]'),item('chk','Relatório','o que foi entregue','.tipos [data-v="rel"]'),item('posts','Apresentação','slides para vender','.tipos [data-v="apr"]')]},
 {aba:'chk',ic:'chk',titulo:'Acompanhe o serviço',texto:'Cada orçamento salvo vira um serviço aqui. Marque o que foi feito, tire fotos e colha a assinatura.',alvo:['#app .sub','#nav [data-v="chk"]'],itens:[
  item('chk','Serviços','o que falta fazer','.sub [data-v="chk"]'),item('itens','Equipamentos','o histórico de cada aparelho','.sub [data-v="equip"]'),item('hist','Agenda','datas de visitas e serviços','.sub [data-v="agenda"]'),item('cli','Equipe','serviços dos técnicos','.sub [data-v="equipe"]'),item('zap','Avisos','contratos e garantias a vencer','.sub [data-v="avisos"]')]},
 {aba:'fin',ic:'fin',titulo:'Cuide do dinheiro',texto:'Lance o que entra e o que sai, e veja quem está devendo.',alvo:['#app .sub','#nav [data-v="fin"]'],itens:[
  item('lista','Lançamentos','entradas e despesas','.sub [data-v="fin"]'),item('zap','Pix','cobrança com QR code','.sub [data-v="pix"]'),item('doc','Contador','resumo do mês','.sub [data-v="resumo"]'),item('dinheiro','Margem','quanto sobrou em cada serviço','.sub [data-v="margem"]'),item('itens','Estoque','o que você tem guardado','.sub [data-v="estoque"]'),item('chk','Compras','o que falta comprar','.sub [data-v="compras"]')]},
 {aba:'posts',ic:'posts',titulo:'Divulgue seu trabalho',texto:'Escolha o tipo, envie a foto e baixe a arte pronta, com legenda.',alvo:['#app .posts .card','#nav [data-v="posts"]'],itens:[]},
 {aba:'hoje',ic:'cfg',titulo:'Configurações',texto:'Na engrenagem: aparência, padrões dos documentos e cópia de segurança. Para rever este passeio, toque em "Ver o tutorial".',alvo:['#cfg'],itens:[]}
];
document.head.insertAdjacentHTML('beforeend',`<style>
#tour{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:hidden;color:var(--tx)}
#tour::backdrop{background:transparent}
.tg-luz{position:fixed;border-radius:12px;border:3px solid var(--m3);box-shadow:0 0 0 200vmax #0b1020b8;pointer-events:none}
.tg-n,.tg-i b.n{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--m3);color:#111;font:700 12px/1 system-ui,sans-serif}
.tg-n{position:fixed;border:2px solid #fff;width:22px;height:22px;pointer-events:none;z-index:1}
.tg-balao{position:fixed;width:min(340px,calc(100vw - 20px));display:flex;flex-direction:column;background:var(--card);border:1px solid var(--ln);border-radius:16px;box-shadow:0 12px 36px #0006;padding:12px 14px;z-index:2}
.tg-seta{position:fixed;width:14px;height:14px;background:var(--card);transform:rotate(45deg);z-index:3}
.tg-topo{display:flex;gap:10px;align-items:center}.tg-topo h2{margin:0;font-size:16px;flex:1}.tg-ic{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--m3a);color:var(--ac)}
.tg-corpo{overflow-y:auto;min-height:0}.tg-corpo p{margin:8px 0;font-size:14px}
.tg-i{display:flex;gap:8px;align-items:center;padding:4px 0;border-top:1px solid var(--ln);font-size:13px;line-height:1.3}.tg-i>*{flex:none}.tg-i span{flex:1;min-width:0}.tg-i svg{color:var(--ac)}
.tg-pontos{display:flex;gap:5px;justify-content:center;margin:8px 0}.tg-pontos i{width:7px;height:7px;border-radius:9px;background:var(--ln)}.tg-pontos i.on{width:18px;background:var(--m3)}
.tg-bot{display:flex;gap:8px;align-items:center}.tg-bot button{min-height:42px}.tg-bot .b{margin-left:auto}.tg-pular{background:none;border:0;color:var(--mu);font:600 13px system-ui,sans-serif;padding:0 6px}
.tg-anda .tg-luz{transition:left .25s,top .25s,width .25s,height .25s}
@media (prefers-reduced-motion:reduce){.tg-anda .tg-luz{transition:none}}
</style>`);
const visivel=s=>{const e=document.querySelector(s);return e&&e.getClientRects().length?e:null};
const entre=(v,a,b)=>Math.max(a,Math.min(v,b));
function tutorial(){
 if($('#tour'))return;
 /* o que a pessoa estava fazendo, para devolver no final */
 const antes={tab,y:scrollY,d:D,chk:typeof chkAberto==='string'?chkAberto:null,campos:[...document.querySelectorAll('#app [data-cf]')].map(x=>[x.dataset.cf,x.value])};
 /* documento em branco só na memória: mostra a tela de criação mesmo que haja um documento aberto */
 const vazio=novo('orc');D=vazio;if(antes.chk!==null)chkAberto='';
 const d=document.createElement('dialog');d.id='tour';d.setAttribute('aria-labelledby','tg-t');
 d.innerHTML='<div class="tg-luz"></div><div class="tg-marcas"></div><div class="tg-balao" aria-live="polite"></div><div class="tg-seta"></div>';
 const luz=d.children[0],marcas=d.children[1],balao=d.children[2],seta=d.children[3];
 let n=0,p=PASSOS_TOUR[0],itens=[],chave='',quadro=0,tempo=0,aberto=null;
 /* abrir um "mais opções" para mostrar não pode ficar lembrado depois */
 const calado=e=>e.stopPropagation();addEventListener('toggle',calado,true);
 const alvo=()=>{for(const s of p.alvo){const e=visivel(s);if(e)return e}return null};
 function mostra(){
  const fim=n===PASSOS_TOUR.length-1;p=PASSOS_TOUR[n];
  if(tab!==p.aba){tab=p.aba;render()}
  if(aberto)aberto.open=false;
  aberto=p.abre?document.querySelector(p.abre):null;if(aberto?.open)aberto=null;if(aberto)aberto.open=true;
  if(p.ou&&!alvo())p={...p,...p.ou};
  const tem=p.itens.filter(i=>visivel(i[3]));itens=tem.length?tem:p.itens;
  balao.innerHTML=`<div class="tg-topo"><span class="tg-ic">${ico(p.ic,20)}</span><h2 id="tg-t">${p.titulo}</h2><span class="mu">${n+1} de ${PASSOS_TOUR.length}</span></div><div class="tg-corpo"><p>${p.texto}</p>${itens.map(([ic,nome,faz],k)=>`<div class="tg-i">${tem.length?`<b class="n">${k+1}</b>`:''}${ico(ic,16)}<span><strong>${nome}</strong>: ${faz}</span></div>`).join('')}</div>
  <div class="tg-pontos" aria-hidden="true">${PASSOS_TOUR.map((_,k)=>`<i class="${k===n?'on':''}"></i>`).join('')}</div><div class="tg-bot">${fim?'':'<button type="button" class="tg-pular" data-t="x">Pular</button>'}${n?'<button type="button" class="o" data-t="-1">Voltar</button>':''}<button type="button" class="b" data-t="${fim?'x':'1'}">${fim?'Começar':'Próximo'}</button></div>`;
  marcas.innerHTML=tem.map((_,k)=>`<b class="tg-n">${k+1}</b>`).join('');
  /* traz o alvo para a tela; menu e cabeçalho já ficam no topo ou fixos */
  const a=alvo();
  if(!a||a.closest('header,nav'))scrollTo(0,0);
  else{const r=a.getBoundingClientRect();scrollBy(0,r.top-(r.height<innerHeight*.3?innerHeight*.14:12))}
  clearTimeout(tempo);d.classList.add('tg-anda');tempo=setTimeout(()=>d.classList.remove('tg-anda'),300);
  chave='';posiciona();$('.tg-bot .b',balao).focus({preventScroll:true});
 }
 function posiciona(){
  const W=document.documentElement.clientWidth,H=innerHeight,a=alvo(),r=a?.getBoundingClientRect(),
   alvos=[...marcas.children].map((_,k)=>visivel(itens[k]?.[3])?.getBoundingClientRect()),
   nova=JSON.stringify([W,H,r,alvos]);
  if(nova===chave)return;chave=nova;
  balao.style.maxHeight=H-16+'px';const bw=balao.offsetWidth;let bh=balao.offsetHeight,x=(W-bw)/2,y=(H-bh)/2,lado='';
  let h=r&&{e:entre(r.left-4,2,W-2),t:entre(r.top-4,2,H-2),d:entre(r.right+4,2,W-2),f:entre(r.bottom+4,2,H-2)};
  if(h){
   const cx=entre((h.e+h.d)/2-bw/2,8,W-bw-8),cy=entre(h.t,8,H-bh-8),g=14;
   if(h.f+g+bh<=H-8){lado='baixo';x=cx;y=h.f+g}
   else if(h.t-g-bh>=8){lado='cima';x=cx;y=h.t-g-bh}
   else if(h.d+g+bw<=W-8){lado='dir';x=h.d+g;y=cy}
   else if(h.e-g-bw>=8){lado='esq';x=h.e-g-bw;y=cy}
   else if(W>=560){ /* tela deitada: balão de um lado, luz no que sobra do outro */
    if((h.e+h.d)/2<W/2){lado='dir';x=W-8-bw;h.d=Math.min(h.d,x-g)}else{lado='esq';x=8;h.e=Math.max(h.e,x+bw+g)}
    y=(H-bh)/2;
   }
   else{ /* não cabe ao lado: o balão vai para uma borda e a luz encolhe */
    x=cx;
    if(h.t<H-h.f){lado='baixo';bh=Math.min(bh,Math.max(H*.55,H-h.f-g-8));y=H-8-bh;h.f=Math.min(h.f,y-g)}
    else{lado='cima';bh=Math.min(bh,Math.max(H*.55,h.t-g-8));y=8;h.t=Math.max(h.t,y+bh+g)}
    balao.style.maxHeight=bh+'px';
   }
  }
  Object.assign(balao.style,{left:x+'px',top:y+'px'});
  Object.assign(luz.style,h?{left:h.e+'px',top:h.t+'px',width:Math.max(0,h.d-h.e-6)+'px',height:Math.max(0,h.f-h.t-6)+'px',borderColor:''}:{left:'50%',top:'50%',width:'0',height:'0',borderColor:'transparent'});
  seta.hidden=!lado;
  if(lado){const mx=entre((h.e+h.d)/2,x+20,x+bw-20)-7,my=entre((h.t+h.f)/2,y+20,y+bh-20)-7,
   [sx,sy]={baixo:[mx,y-7],cima:[mx,y+bh-7],dir:[x-7,my],esq:[x+bw-7,my]}[lado];Object.assign(seta.style,{left:sx+'px',top:sy+'px'})}
  [...marcas.children].forEach((m,k)=>{const b=alvos[k];m.hidden=!b||!h||b.top<h.t-2||b.bottom>h.f+2||b.left<h.e-2||b.right>h.d+2;if(!m.hidden)Object.assign(m.style,{left:entre(b.right-18,0,W-22)+'px',top:entre(b.top-8,0,H-22)+'px'})});
 }
 /* acompanha rolagem, giro do aparelho e telas que se redesenham sozinhas */
 const segue=()=>{if(!d.open)return;posiciona();quadro=requestAnimationFrame(segue)};
 d.addEventListener('click',e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;if(t==='x')d.close();else{n+=+t;mostra()}});
 d.addEventListener('close',()=>{
  cancelAnimationFrame(quadro);$('#app').style.paddingBottom='';removeEventListener('toggle',calado,true);if(aberto)aberto.open=false;clearTimeout(tempo);lsSet(TUT,1);d.remove();
  if(D===vazio)D=antes.d;if(antes.chk!==null)chkAberto=antes.chk;
  /* se outra coisa já trocou de tela enquanto fechava, não puxa a pessoa de volta */
  if(tab!==p.aba)return;
  tab=antes.tab;render();
  for(const[k,v]of antes.campos){const c=$(`[data-cf="${k}"]`);if(c)c.value=v}
  scrollTo(0,antes.y);
 });
 /* folga no fim da página para qualquer item poder subir e sobrar lugar para o balão */
 document.body.append(d);$('#app').style.paddingBottom='100vh';d.showModal();mostra();segue();
}
