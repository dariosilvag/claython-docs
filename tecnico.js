'use strict';
/* Tela do técnico: meus serviços, marcar, fotografar, assinar. Nada de valores. */
let D=null,aberto='',ocupado=false,aviso='';
const fotos={};
async function carrega(){
 try{D=await api('equipe?como=tecnico')}catch(e){if(e.status===401)return login();$('#app').innerHTML=`<div class="card"><p class="erro">${esc(e.message)}</p><button data-a="recarrega">Tentar de novo</button></div>`;return}
 pinta();
}
function login(){
 D=null;aberto='';marcaSimples();$('#tit').textContent='Claython Robert';$('#sub').textContent='Acesso do técnico';
 $('#app').innerHTML=`<form class="card" id="entra"><h2>Entrar</h2><label>Usuário<input name="login" autocapitalize="none" autocorrect="off" autocomplete="username" required></label><label>Senha<input name="senha" type="password" autocomplete="current-password" required></label><p class="erro" role="alert"></p><button>Entrar</button></form>`;
}
function pinta(){
 $('#tit').textContent=D.empresa;$('#sub').textContent='Olá, '+D.eu;marcaSimples(D.marca);
 const o=D.ordens[aberto];
 if(!o){aberto='';
  const t=Object.entries(D.ordens).sort((a,b)=>(a[1].data+a[1].hora).localeCompare(b[1].data+b[1].hora));
  const linha=([id,o])=>`<div class="card"><h2>${esc(o.titulo)}</h2><p class="mu">${[dt(o.data)+(o.hora?' às '+o.hora:''),o.cliente,o.local].filter(Boolean).map(esc).join(' · ')}</p><p>${o.itens.filter(i=>i.feito).length} de ${o.itens.length} feitos · ${ESTADO[o.status]}</p><button data-a="abrir" data-v="${id}"${o.status==='concluido'?' class="o"':''}>${o.status==='aberto'?'Começar':o.status==='concluido'?'Ver':'Continuar'}</button></div>`;
  $('#app').innerHTML=(t.filter(x=>x[1].status!=='concluido').map(linha).join('')||'<div class="card"><p>Nenhum serviço para fazer agora.</p></div>')+t.filter(x=>x[1].status==='concluido').slice(-10).map(linha).join('')+'<button class="o leve" data-a="recarrega">Atualizar</button><button class="o leve" data-a="sair">Sair</button>';
  return;
 }
 $('#app').innerHTML=`<button class="o leve" data-a="voltar">Voltar</button>
 <div class="card"><h2>${esc(o.titulo)}</h2><p class="mu">${[o.cliente,o.local].filter(Boolean).map(esc).join(' · ')}</p></div>
 <div class="card"><h2>1. O que fazer</h2>${o.itens.map(i=>`<div class="item"><button class="marca${i.feito?' on':''}" data-a="marca" data-v="${i.id}" aria-pressed="${i.feito}"><span class="bola">${i.feito?'&#10003;':''}</span><span>${esc(i.t)}</span></button><label>Anotação<input data-obs="${i.id}" value="${esc(i.obs)}" maxlength="500"></label></div>`).join('')}</div>
 <div class="card"><h2>2. Fotos</h2>${Object.entries(FASES).map(([k,r])=>`<label class="foto">Foto: ${r}<input type="file" accept="image/*" capture="environment" data-fase="${k}"></label><div class="fotos">${o.fotos.filter(f=>f.fase===k).map(f=>`<div><img data-foto="${f.id}" alt="${r}"><button class="o leve" data-a="tira" data-v="${f.id}">Apagar</button></div>`).join('')}</div>`).join('')}</div>
 <div class="card"><h2>3. Assinatura do cliente</h2>${o.assin?`<p class="ok">Assinado por ${esc(o.assin.nome)}. Serviço concluído.</p><img src="${esc(o.assin.img)}" alt="Assinatura" style="max-width:100%">`:`<label>Nome completo<input id="quem" autocomplete="off"></label><label>CPF ou RG<input id="docq" autocomplete="off"></label><p class="mu">Assine abaixo com o dedo</p><canvas id="pad" width="600" height="240"></canvas><button class="o leve" data-a="limpa">Limpar</button><button data-a="assina">Concluir serviço</button>`}</div>
 <p class="erro" role="alert">${esc(aviso)}</p>`;
 mostraFotos();liga();
}
async function mostraFotos(){
 for(const img of document.querySelectorAll('[data-foto]')){const id=img.dataset.foto;
  try{fotos[id]=fotos[id]||(await api(`equipe?como=tecnico&ordem=${aberto}&foto=${id}`)).img;img.src=fotos[id]}catch{img.alt='Não carregou'}}
}
function liga(){const c=$('#pad');if(!c)return;const g=c.getContext('2d');g.lineWidth=4;g.lineCap=g.lineJoin='round';g.strokeStyle='#06283D';let on=false;
 const p=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);g.beginPath();g.moveTo(...p(e))};
 c.onpointermove=e=>{if(!on)return;g.lineTo(...p(e));g.stroke();c.dataset.sujo=1};c.onpointerup=c.onpointercancel=()=>on=false}
/* grava e relê, guardando o que a pessoa já digitou na assinatura */
let fila=Promise.resolve();
let pendentes=0;
function grava(corpo){pendentes++;return fila=fila.then(async()=>{
 try{await api('equipe',corpo);aviso=''}catch(e){if(e.status===401)return login();aviso='Não salvou: '+e.message}
 try{D=await api('equipe?como=tecnico')}catch(e){if(e.status===401)return login()}
 /* copia a assinatura só agora, na hora de redesenhar: o que o cliente riscou enquanto salvava não se perde */
 const guarda={quem:$('#quem')?.value,docq:$('#docq')?.value},c=$('#pad'),des=c?.dataset.sujo?c.toDataURL():'';
 const y=scrollY;pinta();scrollTo(0,y);
 for(const k in guarda)if(guarda[k]&&$('#'+k))$('#'+k).value=guarda[k];
 if(des&&$('#pad')&&corpo.acao!=='assinar'){const i=new Image();i.onload=()=>{$('#pad').getContext('2d').drawImage(i,0,0);$('#pad').dataset.sujo=1};i.src=des}
}).finally(()=>pendentes--)}
function reduz(arq){return new Promise((ok,no)=>{const u=URL.createObjectURL(arq),i=new Image();
 i.onload=()=>{let lado=900,q=.75,s;do{const k=Math.min(1,lado/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);s=c.toDataURL('image/jpeg',q);lado*=.85;q*=.92}while(s.length>95000&&lado>200);URL.revokeObjectURL(u);ok(s)};
 i.onerror=no;i.src=u})}
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=$('button',f);b.disabled=true;
 try{await api('equipe',{acao:'entrar',login:f.login.value,senha:f.senha.value});await carrega()}catch(x){$('.erro',f).textContent=x.message;b.disabled=false}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset.obs!==undefined){const i=D.ordens[aberto].itens.find(i=>i.id===t.dataset.obs);i.obs=t.value;grava({acao:'marcar',ordem:aberto,item:i.id,feito:i.feito,obs:t.value})}
 else if(t.dataset.fase&&t.files[0]){aviso='';const ordem=aberto,fase=t.dataset.fase;
  /* a foto conta como pendente já na escolha: preparar demora, e a assinatura não pode passar na frente */
  pendentes++;try{grava({acao:'foto',ordem,fase,envio:Date.now().toString(36)+Math.random().toString(36).slice(2,10),img:await reduz(t.files[0])})}catch{aviso='Não consegui abrir essa foto.';pinta()}finally{pendentes--}}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
 if(a==='abrir'){aberto=v;aviso='';pinta();scrollTo(0,0)}
 else if(a==='voltar'){aberto='';pinta();scrollTo(0,0)}
 else if(a==='recarrega')carrega();
 else if(a==='sair'){try{await api('equipe',{acao:'sair'})}catch{return}login()}
 else if(a==='marca'){const i=D.ordens[aberto].itens.find(i=>i.id===v);i.feito=!i.feito;b.classList.toggle('on',i.feito);grava({acao:'marcar',ordem:aberto,item:v,feito:i.feito})}
 else if(a==='tira'){if(b.dataset.ok)grava({acao:'tirarFoto',ordem:aberto,foto:v});else{b.dataset.ok=1;b.textContent='Toque de novo'}}
 else if(a==='limpa'){const c=$('#pad');c.getContext('2d').clearRect(0,0,c.width,c.height);delete c.dataset.sujo}
 else if(a==='assina'){const c=$('#pad');if(!c.dataset.sujo){$('.erro:last-child').textContent='Peça para o cliente assinar no quadro.';return}
  /* a assinatura leva o número da versão: só depois que a última mexida foi salva */
  if(pendentes){$('.erro:last-child').textContent='Salvando a última alteração. Toque em concluir de novo.';return}
  b.disabled=true;grava({acao:'assinar',ordem:aberto,versao:D.ordens[aberto].versao||0,nome:$('#quem').value,doc:$('#docq').value,img:c.toDataURL('image/png')})}
});
carrega();
