'use strict';
/* Claython Robert, grupo 1: cópia na lista, CNPJ automático, reajuste em massa, modelos de checklist, tela Hoje e e-mail sem serviço externo */
(()=>{
const botao=(a,v,rot,ic,cls='o')=>`<button type="button" class="${cls}" data-g1="${a}"${v?` data-v="${esc(v)}"`:''}>${ic?ico(ic,16):''}${rot}</button>`;
const estilo=document.createElement('style');
estilo.textContent='@media(max-width:899px){nav{grid-template-columns:repeat(6,1fr)}nav button{font-size:10px}}.g1-ln{display:flex;gap:10px;align-items:center;min-height:44px;border-top:1px solid var(--ln);padding:6px 0}.g1-ln input[type=checkbox]{flex:none;width:22px;height:22px;margin:0}.g1-ln>span{flex:1;min-width:0;overflow-wrap:anywhere}';
document.head.append(estilo);
function dialogo(titulo,corpo){
 const d=document.createElement('dialog');d.id='hub';
 d.innerHTML=`<div class="hub-topo"><h2>${titulo}</h2><button type="button" class="o" data-x>Fechar</button></div><div class="hub-lista">${corpo}</div>`;
 document.body.append(d);d.addEventListener('close',()=>d.remove());$('[data-x]',d).onclick=()=>d.close();d.showModal();return d;
}

/* ---------- cópia direto da lista de salvos ---------- */
async function copiarSalvo(id){
 if(!S.documentos[id])return;
 D=normaliza(structuredClone(S.documentos[id]));D=copia();altera('');lsSet(DR,D);tab='doc';render();scrollTo(0,0);
 msg('Cópia criada. Ajuste o que mudar e toque em Gerar documento.');
 if(D.tipo==='rel'){const d=D;await carregaFotosRel(d);if(D===d&&tab==='doc')render()}
}

/* ---------- CNPJ: só a consulta gratuita (BrasilAPI); se falhar, preenche à mão ---------- */
const soCnpj=t=>String(t||'').toUpperCase().replace(/[.\/\s-]/g,'');
function cnpjOk(c){
 if(!/^[0-9A-Z]{12}\d{2}$/.test(c)||/^(.)\1+$/.test(c))return false;
 const dv=n=>{let s=0,p=2;for(let i=n-1;i>=0;i--){s+=(c.charCodeAt(i)-48)*p;p=p===9?2:p+1}const r=s%11;return r<2?0:11-r};
 return dv(12)===+c[12]&&dv(13)===+c[13];
}
const foneBr=t=>{const n=String(t||'').replace(/\D/g,'');return n.length===10||n.length===11?`(${n.slice(0,2)}) ${n.slice(2,-4)}-${n.slice(-4)}`:n};
function deCnpj(j){
 const cep=String(j.cep||'').replace(/\D/g,''),rua=[j.descricao_tipo_de_logradouro,j.logradouro].filter(Boolean).join(' ');
 return{nome:j.razao_social||j.nome_fantasia||'',end:[[rua,j.numero].filter(Boolean).join(', '),j.complemento,j.bairro,[j.municipio,j.uf].filter(Boolean).join('/'),cep.length===8?'CEP '+cep.slice(0,5)+'-'+cep.slice(5):''].filter(Boolean).join(' - '),
  fone:foneBr(j.ddd_telefone_1),email:String(j.email||'').toLowerCase()};
}
const consultados=new Map();
function aviso(campo,texto){
 const l=campo.closest('label');let p=l.nextElementSibling;
 if(!p?.classList.contains('g1-cnpj')){p=document.createElement('p');p.className='mu g1-cnpj';p.setAttribute('role','status');l.after(p)}
 p.textContent=texto;
}
async function preencheCnpj(campo){
 const doForm=campo.dataset.k==='clienteDoc',c=soCnpj(campo.value);
 if(c.length!==14||!/^[0-9A-Z]{12}\d{2}$/.test(c)){campo.dataset.cnpj='';return}
 if(campo.dataset.cnpj===c)return;campo.dataset.cnpj=c;
 if(!cnpjOk(c)){aviso(campo,'Esse CNPJ não confere. Revise os números.');return}
 aviso(campo,'Buscando os dados do CNPJ…');
 let dados=consultados.get(c);
 if(!dados){
  const corta=new AbortController(),t=setTimeout(()=>corta.abort(),8000);
  try{const r=await fetch('https://brasilapi.com.br/api/cnpj/v1/'+c,{signal:corta.signal,referrerPolicy:'no-referrer'});if(!r.ok)throw 0;dados=deCnpj(await r.json());if(!dados.nome)throw 0;consultados.set(c,dados)}
  catch{if(campo.isConnected&&soCnpj(campo.value)===c){campo.dataset.cnpj='';aviso(campo,'Não consegui consultar agora. Preencha à mão.')}return}
  finally{clearTimeout(t)}
 }
 /* a pessoa pode ter mudado de tela ou de número enquanto a consulta ia */
 if(!campo.isConnected||soCnpj(campo.value)!==c)return;
 const chaves=doForm?{nome:'clienteNome',end:'clienteEnd',fone:'clienteFone',email:'clienteEmail'}:{nome:'nome',end:'end',fone:'fone',email:'email'};
 let n=0;
 for(const[de,para]of Object.entries(chaves)){
  const el=$(doForm?`[data-k="${para}"]`:`[data-cli="${para}"]`);
  if(!el||el.value.trim()||!dados[de])continue;
  el.value=dados[de];if(doForm)D[para]=dados[de];n++;
 }
 if(doForm)lsSet(DR,D);
 aviso(campo,n?'Dados preenchidos. Confira antes de salvar.':'Os campos já estavam preenchidos; não mudei nada.');
}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset?.cli==='doc'||t.dataset?.k==='clienteDoc')preencheCnpj(t)});

/* ---------- reajuste de preços do catálogo ---------- */
let desfazer=null;
const emLotes=async(itens)=>{const l=Object.entries(itens);for(let i=0;i<l.length;i+=100)await gravarVarios('itens',Object.fromEntries(l.slice(i,i+100)))};
function reajuste(){
 const lista=Object.entries(S.itens).sort((a,b)=>String(a[1].desc).localeCompare(String(b[1].desc),'pt-BR')),fora=new Set();
 const d=dialogo('Reajustar preços',`<label>Porcentagem (use menos para baixar)<input id="rjPct" inputmode="decimal" placeholder="ex.: 8 ou -5"></label>
 <label>Quais itens<select id="rjCat"><option value="">Todos</option><option value="servico">Só serviços</option><option value="insumo">Só insumos</option></select></label>
 <p class="mu">Desmarque o que não deve mudar. Documentos já salvos continuam com o preço antigo.</p><div id="rjLista"></div><p class="erro" role="alert"></p>
 <button type="button" class="b grande" id="rjOk">Aplicar reajuste</button>`);
 const pct=()=>{const t=$('#rjPct',d).value.trim().replace('%','').replace(',','.');return/^-?\d+(\.\d+)?$/.test(t)?+t:NaN};
 const visiveis=()=>lista.filter(([,i])=>!$('#rjCat',d).value||i.cat===$('#rjCat',d).value);
 const novoValor=i=>r2(num(i.valor)*(1+pct()/100));
 const valido=()=>Number.isFinite(pct())&&pct()!==0&&pct()>-100&&pct()<=500;
 const escolhidos=()=>visiveis().filter(([id,i])=>!fora.has(id)&&num(i.valor)>0);
 const pinta=()=>{
  $('#rjLista',d).innerHTML=visiveis().map(([id,i])=>`<label class="g1-ln"><input type="checkbox" data-id="${esc(id)}"${fora.has(id)?'':' checked'}><span>${esc(i.desc)}<br><span class="mu">${brl(num(i.valor))}${valido()?' passa para <b>'+brl(novoValor(i))+'</b>':''}</span></span></label>`).join('')||'<p class="mu">Nenhum item.</p>';
  const n=escolhidos().length;$('#rjOk',d).textContent=valido()?`Aplicar em ${n} ${n===1?'item':'itens'}`:'Aplicar reajuste';
 };
 d.addEventListener('input',e=>{if(e.target.id==='rjPct'||e.target.id==='rjCat')pinta()});
 d.addEventListener('change',e=>{const id=e.target.dataset.id;if(!id)return;e.target.checked?fora.delete(id):fora.add(id);const n=escolhidos().length;if(valido())$('#rjOk',d).textContent=`Aplicar em ${n} ${n===1?'item':'itens'}`});
 $('#rjOk',d).onclick=async()=>{
  const erro=t=>$('.erro',d).textContent=t,l=escolhidos();
  if(!valido()){erro('Digite uma porcentagem, por exemplo 8 ou -5.');return}
  if(!l.length){erro('Marque pelo menos um item.');return}
  const novos={},antes={};for(const[id,i]of l){antes[id]={...i};novos[id]={...i,valor:paraCentavos(novoValor(i))}}
  $('#rjOk',d).disabled=true;desfazer={antes,n:l.length};
  try{await emLotes(novos);d.close();render();msg(`Preços atualizados em ${l.length} ${l.length===1?'item':'itens'}.`)}
  catch{d.close();render();msg('Nem todos os preços foram salvos. Confira a lista ou toque em Desfazer.')}
 };
 pinta();
}
async function desfazReajuste(){
 if(!desfazer)return;const volta=Object.fromEntries(Object.entries(desfazer.antes).filter(([id])=>S.itens[id]));
 await emLotes(volta);desfazer=null;render();msg('Reajuste desfeito.');
}

/* ---------- modelos de checklist ---------- */
const PRONTOS={
 prevent:{nome:'Manutenção preventiva',itens:['Inspeção visual dos componentes','Limpeza geral','Reaperto e verificação das conexões elétricas','Medição de tensão e corrente','Testes de funcionamento','Orientação ao cliente']},
 corret:{nome:'Manutenção corretiva',itens:['Diagnóstico do defeito','Desligamento seguro antes do serviço','Substituição ou reparo da peça','Testes de funcionamento','Limpeza do local']},
 instal:{nome:'Instalação',itens:['Conferência do local e do material','Fixação do equipamento','Ligações elétricas','Testes de funcionamento','Limpeza do local','Orientação ao cliente']}
};
const limpaMod=m=>({nome:String(m?.nome||''),itens:(Array.isArray(m?.itens)?m.itens:[]).map(x=>String(x).trim()).filter(Boolean).slice(0,60),oculto:!!m?.oculto});
const modelos=()=>Object.entries({...PRONTOS,...S.chkmod}).map(([id,m])=>[id,limpaMod(m)]).filter(([,m])=>!m.oculto&&m.nome).sort((a,b)=>a[1].nome.localeCompare(b[1].nome,'pt-BR'));
const opcoesMod=vazio=>`<option value="">${vazio}</option>`+modelos().map(([id,m])=>`<option value="${esc(id)}">${esc(m.nome)}</option>`).join('');
function editaModelo(id,sugestao){
 const m=sugestao||limpaMod({...PRONTOS,...S.chkmod}[id]),novoId=id||uid();
 finDialogo(id?'Editar modelo':'Novo modelo de checklist',`<label>Tipo de serviço<input name="nome" value="${esc(m.nome)}" placeholder="ex.: Limpeza de ar-condicionado"></label><label>Itens, um por linha<textarea name="itens" rows="9">${esc(m.itens.join('\n'))}</textarea></label>`,async v=>{
  const x=limpaMod({nome:v('nome'),itens:v('itens').split('\n')});
  if(!x.nome||!x.itens.length)return'Informe o nome e pelo menos um item.';
  await gravar('chkmod',novoId,x);
 });
}
async function apagaModelo(id,b){
 if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Toque de novo';return}
 /* modelo que já vem pronto fica escondido; o seu é apagado */
 await gravar('chkmod',id,PRONTOS[id]?{...PRONTOS[id],oculto:true}:null);render();msg('Modelo apagado.');
}
async function aplicaModelo(id){
 const m=modelos().find(([k])=>k===id)?.[1],s=pegaServ(chkAberto);if(!m||!s)return;
 const tem=new Set(s.itens.map(i=>semAcento(i.t.trim()))),novos=m.itens.filter(t=>!tem.has(semAcento(t)));
 s.itens.push(...novos.map(t=>({id:uid(),t,feito:false,obs:''})));
 render();if(await salvaServ(chkAberto))msg(novos.length?`${novos.length} ${novos.length===1?'item incluído':'itens incluídos'}. Toque em cada um quando terminar.`:'Esses itens já estavam na lista.');
}
const acaoChkBase=acaoChk;
acaoChk=async function(a,v){
 const id=$('#chkModelo')?.value;
 if(a!=='chkNovo'||!id)return acaoChkBase(a,v);
 const m=modelos().find(([k])=>k===id)?.[1];if(!m)return acaoChkBase(a,v);
 const t=$('#chkNome').value.trim()||m.nome,c=$('#chkCli').value.trim(),x=Object.values(S.clientes).find(y=>y.nome===c),k=uid();
 S.servicos[k]=limpaServ({titulo:t,clienteNome:c,clienteDoc:x?.doc,clienteEnd:x?.end,clienteFone:x?.fone,clienteEmail:x?.email,itens:m.itens.map(i=>({t:i}))});
 await salvaServ(k);abreServ(k);return true;
};

/* ---------- tela Hoje ---------- */
const cartao=(titulo,linhas,rodape='')=>`<div class="card"><h2>${titulo}</h2>${linhas}${rodape}</div>`;
const verTodos=(n,aba,rot)=>n>5?`<button class="o grande" data-a="aba" data-v="${aba}">${rot} (${n})</button>`:'';
function telaHoje(){
 if(!pronto)return cartao('Hoje','<p class="mu">Carregando seus dados…</p>');
 const h=hoje(),ag=compromissos().filter(([,a])=>!a.feito&&a.data<=h),fin=lancs().filter(([,l])=>!l.pago&&l.data<=h).sort((a,b)=>a[1].data.localeCompare(b[1].data));
 const receber=fin.filter(([,l])=>l.tipo==='entrada'),pagar=fin.filter(([,l])=>l.tipo==='saida');
 const orc=Object.entries(S.documentos).filter(([,d])=>emAberto(d)).sort((a,b)=>a[1].data.localeCompare(b[1].data));
 const andamento=Object.entries(servicos()).filter(([,s])=>!s.oculto&&situacaoServ(s)==='Em andamento');
 const falta=insumos().filter(([,x])=>baixo(x));
 const dia=new Date(h+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
 const partes=[];
 if(ag.length)partes.push(cartao('Agenda de hoje',ag.slice(0,5).map(linhaAg).join(''),verTodos(ag.length,'agenda','Ver a agenda')));
 if(receber.length)partes.push(cartao('Para receber',receber.slice(0,5).map(linhaFin).join(''),verTodos(receber.length,'fin','Ver o financeiro')));
 if(pagar.length)partes.push(cartao('Para pagar',pagar.slice(0,5).map(linhaFin).join(''),verTodos(pagar.length,'fin','Ver o financeiro')));
 if(orc.length)partes.push(cartao('Orçamentos esperando resposta',orc.slice(0,5).map(([id,d])=>`<div class="lst"><div class="info"><b>${esc(d.numero)}</b> · ${esc(nomeDoc(d))}<div class="mu">${dt(d.data)} · ${brl(total(d))}</div>${situacaoHtml(id,d)}</div><div class="row"><button class="o" data-a="abrir" data-v="${esc(id)}">Abrir</button></div></div>`).join(''),verTodos(orc.length,'hist','Ver os salvos')));
 if(andamento.length)partes.push(cartao('Serviços em andamento',andamento.slice(0,5).map(([k,s])=>`<button type="button" class="serv" data-g1="servico" data-v="${esc(k)}"><b>${esc(s.titulo||'Serviço sem nome')}</b><span class="mu">${esc(s.clienteNome)}</span>${barra(s)}</button>`).join(''),verTodos(andamento.length,'chk','Ver os serviços')));
 if(falta.length)partes.push(cartao('Estoque acabando',falta.slice(0,5).map(([,x])=>`<div class="lst"><span>${esc(x.nome)}</span><b>${esc(x.qtd)} ${esc(x.un)}</b></div>`).join(''),'<button class="o grande" data-a="aba" data-v="estoque">Abrir o estoque</button>'));
 return`<div class="card"><h2>Hoje</h2><p class="mu">${dia.charAt(0).toUpperCase()+dia.slice(1)}</p>${botao('novoOrc','','Novo orçamento','mais','b grande')}${botao('resumo','','Resumo da semana por e-mail','doc','o grande')}</div>`+(partes.join('')||cartao('Em dia','<p class="mu">Nada pendente para hoje.</p>'));
}

/* ---------- e-mail sem serviço externo: abre o aplicativo de e-mail do aparelho ---------- */
const mailto=(para,assunto,corpo)=>`mailto:${encodeURIComponent(para).replace(/%40/g,'@')}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo.replace(/\n/g,'\r\n'))}`;
const abreLink=url=>{const a=document.createElement('a');a.href=url;document.body.append(a);a.click();a.remove()};
async function copiaTexto(t){try{await navigator.clipboard.writeText(t);msg('Texto copiado.')}catch{msg('Não consegui copiar. Selecione o texto e copie.')}}
async function emailDoc(){
 const d=structuredClone(D);
 if(d.tipo==='rel'&&!await carregaFotosRel(D)){msg('Não consegui carregar as fotos. Confira a internet.');return}
 msg('Gerando o PDF…');let blob;
 try{blob=d.tipo==='apr'?await pdfSlides(D):pdf(blocos(D)).output('blob')}catch(x){console.error(x);msg('Não consegui gerar o PDF.');return}
 const nome=`${d.numero} ${d.semCliente?'':d.clienteNome}`.normalize('NFD').replace(/[^\w -]/g,'').trim().slice(0,70)+'.pdf';
 const arq=new File([blob],nome,{type:'application/pdf'}),anexa=!!navigator.canShare?.({files:[arq]});
 const x=dialogo('Enviar por e-mail',`<label>Para<input type="email" id="emPara" value="${esc(d.semCliente?'':d.clienteEmail)}" placeholder="email@cliente.com"></label>
 <label>Assunto<input id="emAss" value="${esc(TIPOS[d.tipo][1]+' '+d.numero+' - '+S.empresa.fantasia)}"></label><label>Mensagem<textarea id="emTxt" rows="9">${esc(textoEnvio(d))}</textarea></label>
 ${anexa?`<button type="button" class="b grande" id="emPdf">Compartilhar com o PDF anexado</button><p class="mu">Escolha o aplicativo de e-mail. Se o endereço não vier preenchido, copie antes.</p>${d.clienteEmail&&!d.semCliente?'<button type="button" class="o grande" id="emCopia">Copiar o e-mail do cliente</button>':''}`:''}
 <button type="button" class="${anexa?'o':'b'} grande" id="emBaixa">1. Baixar o PDF</button><button type="button" class="o grande" id="emAbre">2. Abrir o e-mail</button><p class="mu">Por este caminho o PDF não vai sozinho: anexe o arquivo baixado.</p>`);
 $('#emBaixa',x).onclick=()=>baixar(nome,blob);
 $('#emAbre',x).onclick=()=>abreLink(mailto($('#emPara',x).value.trim(),$('#emAss',x).value,$('#emTxt',x).value));
 if($('#emCopia',x))$('#emCopia',x).onclick=()=>copiaTexto($('#emPara',x).value.trim());
 if($('#emPdf',x))$('#emPdf',x).onclick=async()=>{try{await navigator.share({files:[arq],title:$('#emAss',x).value,text:$('#emTxt',x).value})}catch(e){if(e.name!=='AbortError')msg('Não consegui compartilhar. Baixe o PDF e anexe.')}};
}
function textoResumo(){
 const h=hoje(),ini=somaDias(h,-6),fim=somaDias(h,7),noPeriodo=x=>x>=ini&&x<=h;
 const docs=Object.values(S.documentos).filter(d=>noPeriodo(d.data)),orc=docs.filter(d=>d.tipo==='orc');
 const l=lancs().map(([,x])=>x),soma=f=>r2(l.filter(f).reduce((a,x)=>a+num(x.valor),0));
 const atras=l.filter(x=>x.tipo==='entrada'&&!x.pago&&x.data<h),ag=compromissos().map(([,a])=>a).filter(a=>!a.feito&&a.data>h&&a.data<=fim);
 const abertos=Object.values(S.documentos).filter(emAberto);
 return[`Resumo de ${dt(ini)} a ${dt(h)} - ${S.empresa.fantasia}`,'',
  `Orçamentos feitos: ${orc.length} (${brl(r2(orc.reduce((a,d)=>a+valorOrc(d),0)))})`,
  `Outros documentos: ${docs.length-orc.length}`,
  `Recebido: ${brl(soma(x=>x.tipo==='entrada'&&x.pago&&noPeriodo(x.data)))}`,
  `Despesas pagas: ${brl(soma(x=>x.tipo==='saida'&&x.pago&&noPeriodo(x.data)))}`,
  `Em atraso para receber: ${brl(r2(atras.reduce((a,x)=>a+num(x.valor),0)))} (${atras.length})`,
  `Orçamentos esperando resposta: ${abertos.length} (${brl(r2(abertos.reduce((a,d)=>a+valorOrc(d),0)))})`,'',
  'Próximos 7 dias:',...(ag.length?ag.map(a=>`- ${dt(a.data)}${a.hora?' '+a.hora:''} ${a.titulo}${a.cliente?' ('+a.cliente+')':''}`):['- Nada marcado.'])].join('\n');
}
function resumoEmail(){
 const x=dialogo('Resumo da semana',`<label>Para<input type="email" id="emPara" value="${esc(S.empresa.email||'')}"></label><label>Texto<textarea id="emTxt" rows="14">${esc(textoResumo())}</textarea></label>
 <button type="button" class="b grande" id="emAbre">Abrir o e-mail</button><button type="button" class="o grande" id="emCopia">Copiar o texto</button>`);
 $('#emAbre',x).onclick=()=>abreLink(mailto($('#emPara',x).value.trim(),'Resumo da semana - '+S.empresa.fantasia,$('#emTxt',x).value));
 $('#emCopia',x).onclick=()=>copiaTexto($('#emTxt',x).value);
}

/* ---------- o que entra em cada tela, depois de montada ---------- */
const enfeitarBase=enfeitar;
enfeitar=function(){
 enfeitarBase();
 const app=$('#app');
 /* algumas telas chamam enfeitar de novo sem remontar: não repetir o que já foi posto */
 if(app.firstElementChild?.dataset.g1ok)return;if(app.firstElementChild)app.firstElementChild.dataset.g1ok=1;
 if(tab==='hist')app.querySelectorAll('button[data-a="abrir"]').forEach(b=>b.insertAdjacentHTML('afterend',botao('copiar',b.dataset.v,'Copiar','copiar')));
 if(tab==='doc')app.querySelector('.card.pronto .acoes')?.insertAdjacentHTML('beforeend',botao('email','','Enviar por e-mail','doc'));
 if(tab==='itens'&&Object.keys(S.itens).length)app.querySelector('.card').insertAdjacentHTML('beforebegin',`<div class="card"><h2>Preços</h2>${botao('reajuste','','Reajustar preços em massa','dinheiro','o grande')}${desfazer?botao('desfazer','',`Desfazer o último reajuste (${desfazer.n})`,'trocar','o grande'):''}</div>`);
 if(tab==='chk'&&!chkAberto){
  $('#chkCli')?.closest('label').insertAdjacentHTML('afterend',`<label>Modelo (opcional)<select id="chkModelo">${opcoesMod('Sem modelo')}</select></label>`);
  const m=modelos();
  app.insertAdjacentHTML('beforeend',`<details class="card" data-det="mods"${chkDet.has('mods')?' open':''}><summary>Modelos por tipo de serviço (${m.length})</summary>${m.map(([id,x])=>`<div class="lst"><div class="info"><b>${esc(x.nome)}</b><div class="mu">${x.itens.length} ${x.itens.length===1?'item':'itens'}</div></div><div class="row">${botao('modEditar',id,'Editar','caneta')}${botao('modApagar',id,'Apagar','lixo','o del')}</div></div>`).join('')}${botao('modNovo','','Novo modelo','mais','b grande')}</details>`);
 }
 if(tab==='chk'&&chkAberto&&chkPasso===1&&!chkVer){
  $('#chkItem')?.closest('.card').insertAdjacentHTML('beforeend',`<label style="margin-top:12px">Incluir itens de um modelo<select id="chkUsarMod">${opcoesMod('Escolher modelo…')}</select></label>${botao('modDaqui','','Salvar esta lista como modelo','salvar','o grande')}`);
 }
};
document.addEventListener('change',e=>{if(e.target.id==='chkUsarMod'&&e.target.value)aplicaModelo(e.target.value)});
let indo=false;
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-g1]');if(!b||indo)return;const a=b.dataset.g1,v=b.dataset.v;indo=true;
 try{
  if(a==='copiar')await copiarSalvo(v);
  else if(a==='reajuste')reajuste();
  else if(a==='desfazer')await desfazReajuste();
  else if(a==='email')await emailDoc();
  else if(a==='resumo')resumoEmail();
  else if(a==='novoOrc'){D=novo('orc');altera('');lsSet(DR,D);tab='doc';render();scrollTo(0,0)}
  else if(a==='servico'){tab='chk';await abreServ(v)}
  else if(a==='modNovo')editaModelo('');
  else if(a==='modEditar')editaModelo(v);
  else if(a==='modApagar')await apagaModelo(v,b);
  else if(a==='modDaqui'){const s=pegaServ(chkAberto);editaModelo('',{nome:s.titulo,itens:s.itens.map(i=>i.t.trim()).filter(Boolean)})}
 }catch(x){if(x)console.error(x)}finally{indo=false}
});

ICO.hoje='M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2';
Object.assign(ICO_H2,{'Hoje':'hoje','Agenda de hoje':'hist','Para receber':'dinheiro','Para pagar':'dinheiro','Orçamentos esperando resposta':'hist','Serviços em andamento':'chk','Estoque acabando':'itens','Em dia':'certo','Preços':'dinheiro'});
ABAS.hoje=['Hoje',telaHoje];
const resto={...MENU};for(const k in MENU)delete MENU[k];Object.assign(MENU,{hoje:['Hoje',['hoje']]},resto);
tab='hoje';render();
})();
