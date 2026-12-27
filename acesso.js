'use strict';
/* Tela de login (só no site; no Claude o acesso já é pela conta) e tutorial do primeiro uso */
const AC='cr-acesso',SES='cr-sessao',TUT='cr-tutorial';
const noSite=!window.claude?.use;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function derivaSenha(senha,sal){
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(sal),iterations:150000},k,256));
}
const travar=sim=>{for(const s of['header','main'])document.querySelector(s).inert=sim};
const sessaoOk=()=>{try{return sessionStorage.getItem(SES)===lsGet(AC)?.hash}catch{return false}};
const abreSessao=h=>{try{sessionStorage.setItem(SES,h)}catch{}};

function telaLogin(){
 const conta=lsGet(AC),d=document.createElement('div');d.id='login';
 d.innerHTML=`<form class="login-card" autocomplete="on"><img src="${window.ASSETS.emblema}" alt="" width="84" height="84"><h1>CLAYTHON ROBERT</h1><div class="lema">SERVIÇOS &amp; INSUMOS</div>
 <p class="mu">${conta?'Digite sua senha para entrar.':'Primeiro acesso neste aparelho: crie sua senha.'}</p>
 <input type="text" name="username" value="claython" autocomplete="username" hidden>
 <label>Senha<input type="password" id="s1" autocomplete="${conta?'current-password':'new-password'}" required></label>
 ${conta?'':'<label>Repita a senha<input type="password" id="s2" autocomplete="new-password" required></label>'}
 <p class="erro" role="alert"></p><button class="b" type="submit">${conta?'Entrar':'Criar senha e entrar'}</button>
 ${conta?'<button type="button" class="o del esqueci">Esqueci a senha</button>':''}</form>`;
 document.body.append(d);travar(true);
 const erro=t=>$('.erro',d).textContent=t;
 $('form',d).addEventListener('submit',async e=>{
  e.preventDefault();const s=$('#s1',d).value;
  if(!crypto.subtle){erro('Abra o site pelo endereço com https.');return}
  if(conta){if(await derivaSenha(s,conta.sal)!==conta.hash){erro('Senha incorreta.');return}abreSessao(conta.hash)}
  else{
   if(s.length<6){erro('Use pelo menos 6 caracteres.');return}
   if(s!==$('#s2',d).value){erro('As duas senhas não são iguais.');return}
   const sal=uid()+uid(),hash=await derivaSenha(s,sal);
   if(!lsSet(AC,{sal,hash})){erro('Este navegador não deixou salvar. Saia da aba anônima e tente de novo.');return}
   abreSessao(hash);
  }
  d.remove();travar(false);tutorialSeNovo();
 });
 $('.esqueci',d)?.addEventListener('click',e=>{
  const b=e.currentTarget;
  if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Apagar tudo deste aparelho';erro('Para criar outra senha é preciso apagar os cadastros e documentos salvos neste aparelho. Se tiver backup, você pode restaurar depois. Toque de novo para confirmar.');return}
  for(const k of[AC,LS,DR,TUT])try{localStorage.removeItem(k)}catch{}
  location.reload();
 });
}
function sair(){try{sessionStorage.removeItem(SES)}catch{}location.reload()}

const PASSOS=[
 ['doc','Bem-vindo','Este é o sistema da Claython Robert. Em poucos passos você conhece tudo o que ele faz. Os botões das áreas ficam no menu.'],
 ['emp','Empresa e assinatura','Em Cadastros, toque em Empresa: confira os dados, preencha banco, agência e conta, e ative a assinatura com o código. Eles saem nos documentos.'],
 ['cli','Clientes','Em Cadastros, cadastre cada cliente uma vez. No documento, toque em Selecionar cliente cadastrado.'],
 ['itens','Catálogo','Em Cadastros, guarde os serviços e insumos com preço. No documento, toque em Escolher do catálogo.'],
 ['pdf','Documentos','Em Documento, escolha Orçamento, Contrato ou Recibo, preencha, veja a prévia e gere o PDF.'],
 ['fin','Financeiro','Lance entradas e despesas, veja o saldo do mês e o que falta receber, com botão para cobrar no WhatsApp.'],
 ['ver','Apresentação comercial','Em Documento, toque em Apresentação para gerar os slides. Ajuste os textos, cadastre cases com até 2 fotos e marque os que combinam com o serviço que vai vender.'],
 ['posts','Posts','Envie a foto de um serviço e baixe a arte pronta, com legenda para as redes sociais.'],
 ['hist','Histórico','Em Documento, toque em Salvos: tudo o que você salva fica ali para abrir de novo. Um orçamento vira contrato ou recibo.'],
 ['cfg','Configurações','No botão de engrenagem ficam a aparência, os padrões dos documentos e a cópia de segurança. Baixe o backup de vez em quando.']
];
function tutorial(){
 const d=document.createElement('dialog');d.id='tour';let n=0;
 const pinta=()=>{const[i,t,x]=PASSOS[n];d.innerHTML=`<div class="tour-ic">${ico(i,34)}</div><h2>${t}</h2><p>${x}</p><p class="mu">${n+1} de ${PASSOS.length}</p><div class="row">${n?'<button type="button" class="o" data-t="-1">Voltar</button>':'<button type="button" class="o" data-t="x">Pular</button>'}<button type="button" class="b" data-t="${n===PASSOS.length-1?'x':'1'}">${n===PASSOS.length-1?'Começar':'Próximo'}</button></div>`};
 pinta();document.body.append(d);d.addEventListener('close',()=>{lsSet(TUT,1);d.remove()});
 d.addEventListener('click',e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;if(t==='x')d.close();else{n+=+t;pinta()}});
 d.showModal();
}
const tutorialSeNovo=()=>{if(!lsGet(TUT))tutorial()};
if(noSite&&!(lsGet(AC)&&sessaoOk()))telaLogin();else tutorialSeNovo();
