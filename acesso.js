'use strict';
/* Login do site (no Claude o acesso já é pela conta) e tutorial do primeiro uso */
const TUT='cr-tutorial';
const noSite=!window.claude?.use;
const travar=sim=>{for(const s of['header','main'])document.querySelector(s).inert=sim};
let codigoNovo='';

/* só libera o sistema depois que o servidor confirma a sessão */
async function autenticar(){
 let st;
 for(;;){try{st=await Nuvem.api('conta');break}catch(e){$('#modo').textContent=e.message+' Tentando de novo…';await new Promise(ok=>setTimeout(ok,4000))}}
 if(!st.dentro){await telaLogin(st.temConta);try{st=await Nuvem.api('conta')}catch{}}
 codigoNovo=st.kit||codigoNovo;
}
function telaLogin(temConta){return new Promise(entrou=>{
 let criar=!temConta;const d=document.createElement('div');d.id='login';
 const pinta=()=>{d.innerHTML=`<form class="login-card" autocomplete="on"><img src="${window.ASSETS.emblema}" alt="" width="84" height="84"><h1>CLAYTHON ROBERT</h1><div class="lema">SERVIÇOS &amp; INSUMOS</div>
 <p class="mu">${!criar?'Digite seu e-mail e sua senha.':temConta?'Digite o código de recuperação e escolha uma senha nova. Seus dados continuam salvos.':'Primeiro acesso: digite o e-mail da empresa e crie sua senha. Eles valem em qualquer aparelho.'}</p>
 ${criar&&temConta?'<label>Código de recuperação<input id="cod" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="XXXX-XXXX-XXXX" required></label>':''}
 <label>E-mail<input type="email" id="email" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></label>
 <label>${criar?'Nova senha (8 ou mais)':'Senha'}<input type="password" id="s1" autocomplete="${criar?'new-password':'current-password'}" required></label>
 ${criar?'<label>Repita a senha<input type="password" id="s2" autocomplete="new-password" required></label>':''}
 <p class="erro" role="alert"></p><button class="b" type="submit">${criar?'Salvar senha e entrar':'Entrar'}</button>
 ${temConta?`<button type="button" class="o troca">${criar?'Voltar':'Esqueci a senha'}</button>`:''}</form>`};
 pinta();document.body.append(d);travar(true);$('#modo').textContent='Entre para ver os dados';
 d.addEventListener('click',e=>{if(e.target.closest('.troca')){criar=!criar;pinta()}});
 d.addEventListener('submit',async e=>{
  e.preventDefault();const erro=t=>$('.erro',d).textContent=t,b=$('[type=submit]',d),senha=$('#s1',d).value,email=$('#email',d).value.trim(),codigo=$('#cod',d)?.value||'';
  if(!/^\S+@\S+\.\S+$/.test(email)){erro('Digite um e-mail válido.');return}
  if(criar&&senha.length<8){erro('Use pelo menos 8 caracteres na senha.');return}
  if(criar&&senha!==$('#s2',d).value){erro('As duas senhas não são iguais.');return}
  b.disabled=true;erro('');
  try{await Nuvem.api('conta',{acao:criar?'criar':'entrar',email,senha,codigo});codigoNovo=codigo;d.remove();travar(false);$('#modo').textContent='Carregando dados…';entrou()}
  catch(x){erro(x.message);b.disabled=false}
 });
})}
async function sair(){
 try{await Nuvem.api('conta',{acao:'sair'})}catch{msg('Não consegui sair. Confira a internet.');return}
 try{localStorage.removeItem(DR)}catch{}location.reload();
}

const PASSOS=[
 ['doc','Bem-vindo','Este é o sistema da Claython Robert. Em poucos passos você conhece tudo o que ele faz. Os botões das áreas ficam no menu.'],
 ['emp','Empresa e assinatura','Em Cadastros, toque em Empresa: confira os dados, preencha banco, agência e conta, e confira a assinatura. Eles saem nos documentos.'],
 ['cli','Clientes','Em Cadastros, cadastre cada cliente uma vez. No documento, toque em Selecionar cliente cadastrado.'],
 ['itens','Catálogo','Em Cadastros, guarde os serviços e insumos com preço. No documento, toque em Escolher do catálogo.'],
 ['pdf','Documentos','Em Documento, escolha Orçamento, Contrato, Recibo ou Relatório de entrega. Gere em PDF ou em Word. Serviço fechado por mês: toque em Mensal. Para mandar ao cliente, use Enviar pelo WhatsApp.'],
 ['chk','Checklist','Cada orçamento salvo vira um serviço aqui. Marque o que foi feito, tire as fotos e peça para o contratante assinar. O relatório de entrega sai pronto.'],
 ['fin','Financeiro','Veja o mês e o ano, o que está atrasado e a receber. Lance entradas e despesas, parcele, registre pagamento parcial e cobre pelo WhatsApp.'],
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
/* aparece uma vez por conta: marca já na abertura (quem sai no meio não o vê de novo) e grava também na nuvem, para valer em outro aparelho */
const tutorialSeNovo=()=>{
 if(!lsGet(TUT)&&!S.pref.tutorial)tutorial();
 lsSet(TUT,1);
 if(!S.pref.tutorial){S.pref={...S.pref,tutorial:1};db?.doc('config/preferencias').set(S.pref).catch(()=>{})}
};
