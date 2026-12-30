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
 if(!st.dentro){await telaLogin(st.temConta,st.falta);try{st=await Nuvem.api('conta')}catch{}}
 codigoNovo=st.kit||codigoNovo;
}
function telaLogin(temConta,falta){return new Promise(entrou=>{
 let criar=!temConta,primeiro=!temConta;const d=document.createElement('div');d.id='login';
 const pinta=()=>{d.innerHTML=`<form class="login-card" autocomplete="on"><img src="${window.ASSETS.emblema}" alt="" width="84" height="84"><h1>${esc(nomeMarca().toUpperCase())}</h1><div class="lema">SERVIÇOS &amp; INSUMOS</div>
 <p class="mu">${!criar?'Digite seu e-mail e sua senha.':!primeiro?'Digite o código de acesso e escolha uma senha nova. Seus dados continuam salvos.':'Primeiro acesso: digite o código de acesso, seu e-mail de administrador e crie sua senha.'}</p>
 ${criar?'<label>Código de acesso<input id="cod" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="XXXX-XXXX-XXXX" required></label>':''}
 <label>E-mail<input type="email" id="email" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></label>
 <label>${criar?'Nova senha (8 ou mais)':'Senha'}<input type="password" id="s1" autocomplete="${criar?'new-password':'current-password'}" required></label>
 ${criar?'<label>Repita a senha<input type="password" id="s2" autocomplete="new-password" required></label>':''}
 <p class="erro" role="alert"></p><button class="b" type="submit">${criar?'Salvar senha e entrar':'Entrar'}</button>
 ${temConta?`<button type="button" class="o troca">${criar?'Voltar':'Esqueci a senha'}</button>${!criar&&falta?'<button type="button" class="o novo">Primeiro acesso</button>':''}`:''}</form>`};
 pinta();document.body.append(d);travar(true);$('#modo').textContent='Entre para ver os dados';
 d.addEventListener('click',e=>{if(e.target.closest('.troca')){criar=!criar;primeiro=false;pinta()}else if(e.target.closest('.novo')){criar=primeiro=true;pinta()}});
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

/* aparece uma vez por conta: marca já na abertura (quem sai no meio não o vê de novo) e grava também na nuvem, para valer em outro aparelho */
const tutorialSeNovo=()=>{
 /* o passeio (tour.js) começa depois que o link de entrada, se houver, abrir a tela certa */
 if(!lsGet(TUT)&&!S.pref.tutorial)setTimeout(tutorial);
 lsSet(TUT,1);
 if(!S.pref.tutorial){S.pref={...S.pref,tutorial:1};db?.doc('config/preferencias').set(S.pref).catch(()=>{})}
};
