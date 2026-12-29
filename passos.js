'use strict';
/* Orçamento novo em passos: uma tela por vez (cliente, itens, valores, resumo).
   Só muda a apresentação. Os campos têm os mesmos data-k / data-i do formulário inteiro, então quem guarda, numera,
   salva e gera o arquivo continua sendo o app.js. Orçamento já salvo e os outros tipos usam o formulário de sempre. */
(()=>{
const NOMES=['Cliente','Itens','Valores e condições','Resumo'],CH='cr-passo',abertos=new Set();
const estilo=document.createElement('style');
estilo.textContent=`.ps-ind{margin-bottom:10px}.ps-ind p{margin:0 0 6px;font-size:13px;color:var(--mu)}.ps-ind ol{display:flex;gap:5px;list-style:none;margin:0;padding:0}.ps-ind li{flex:1;height:6px;border-radius:3px;background:var(--ln)}.ps-ind li.ok{background:var(--m3)}
.ps h2:focus{outline:none}.ps summary{padding:12px 0}.ps .tot{margin-top:10px}
.ps-nav{position:sticky;bottom:calc(64px + env(safe-area-inset-bottom));z-index:3;display:flex;gap:8px;background:var(--bg);padding:8px 0}#app .ps-nav>button{flex:1;min-height:50px;margin:0;font-size:16px}#app .ps-nav>button.b{flex:2}
.ps-res{display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--ln);padding:8px 0;overflow-wrap:anywhere}.ps-res>span{min-width:0}.ps-res>b{white-space:nowrap}.ps-txt{margin:0 0 6px;overflow-wrap:anywhere;white-space:pre-line}
body:has(.ps) #msg{bottom:calc(140px + env(safe-area-inset-bottom))}@media (min-width:900px){.ps{max-width:620px;margin:auto}.ps-nav{bottom:0}body:has(.ps) #msg{bottom:90px}}`;
document.head.append(estilo);
Object.assign(ICO_H2,{'Itens':'itens','Valores e condições':'dinheiro','Resumo':'ver'});

/* o passo é guardado por documento: trocar de aba ou recarregar volta para o mesmo lugar */
const passo=()=>{const p=lsGet(CH);return p&&p.id===D.id&&p.n>=1&&p.n<=4?p.n:1};
const emPassos=()=>D.tipo==='orc'&&!(D.numero&&S.documentos[D.id]);
/* as mesmas mensagens da validação de sempre, cobrando só o que já passou na tela */
function falta(n){
 if(n===1)return!D.semCliente&&!D.clienteNome.trim()?'Informe o nome do cliente.':'';
 if(n===2)return validar({...D,semCliente:true,desconto:'',frete:'',sinal:'0'});
 return validar(D);
}
function vai(n){
 lsSet(CH,{id:D.id,n});render();scrollTo(0,0);$('.ps h2')?.focus({preventScroll:true});
}
const dobra=(id,rot,corpo,cheio)=>`<details data-ps-d="${id}"${abertos.has(id)||cheio?' open':''}><summary>${rot}</summary>${corpo}</details>`;
const total_=()=>`<div class="tot" id="tot">Total: ${brl(total(D))}</div>`;

function passoCliente(){
 const tipos=Object.entries(TIPOS).map(([k,v])=>`<button class="${D.tipo===k?'b':'o'}" data-a="tipo" data-v="${k}" aria-pressed="${D.tipo===k}">${v[1]}</button>`).join('');
 return`<div class="card"><h2 tabindex="-1">Cliente</h2>${D.semCliente?'':`<button class="b sel-cli" data-a="cliHub">Selecionar cliente cadastrado</button>${campo('clienteNome','Nome / razão social','list="dlCli" autocomplete="off"')}${campo('clienteFone','Telefone','inputmode="tel"')}${dobra('cli','Mais dados (CPF/CNPJ, endereço, e-mail)',campo('clienteDoc','CPF / CNPJ')+campo('clienteEnd','Endereço')+campo('clienteEmail','E-mail','type="email"'),D.clienteDoc||D.clienteEnd||D.clienteEmail)}`}${marca('semCliente','Sem cliente (deixar linhas para preencher à mão)')}</div>
 <div class="card">${dobra('tipo','Fazer outro tipo de documento',`<div class="tipos" role="group" aria-label="Tipo de documento">${tipos}</div>`)}<button class="o limpa" data-a="limpar">Limpar e começar de novo</button></div><datalist id="dlCli"></datalist>`;
}
const item=(i,n)=>`<div class="item" data-n="${n}"><label>Descrição<input data-i="desc" list="dlItens" autocomplete="off" value="${esc(i.desc)}"></label><div class="g2"><label>Quantidade<input data-i="qtd" inputmode="decimal" value="${esc(i.qtd)}"></label><label>Valor unit. (R$)<input data-i="valor" inputmode="decimal" value="${esc(i.valor)}"></label></div>${dobra('item'+n,'Tipo e unidade',`<div class="g2"><label>Tipo<select data-i="cat"><option value="servico"${i.cat==='servico'?' selected':''}>Serviço</option><option value="insumo"${i.cat==='insumo'?' selected':''}>Insumo</option></select></label><label>Unidade<input data-i="un" value="${esc(i.un)}"></label></div>`)}${D.itens.length>1?'<button class="o del" data-a="rmItem">Remover</button>':''}</div>`;
const passoItens=()=>`<div class="card"><h2 tabindex="-1">Itens</h2><button class="b sel-cli" data-a="catHub">Escolher do catálogo</button><div id="itens">${D.itens.map(item).join('')}</div><div class="row" style="margin-top:8px"><button class="o" data-a="addItem">+ Item</button></div>${total_()}</div><datalist id="dlItens"></datalist>`;
function passoValores(){
 const men=D.modal==='mensal';
 return`<div class="card"><h2 tabindex="-1">Valores e condições</h2>${telaModal()}<div class="g2">${campo('desconto','Desconto (R$)','inputmode="decimal"')}${campo('frete','Frete (R$)','inputmode="decimal"')}</div>${men?'':campo('sinal','Sinal (%)','inputmode="numeric"')}${campo('forma','Forma de pagamento')}${campo('prazo','Prazo de entrega/execução','placeholder="ex.: 10 dias úteis"')}
 ${dobra('mais','Mais opções (data, validade, garantia, local, observações)',`<div class="g2">${campo('data','Data','type="date"')}${campo('validade','Validade (dias)','inputmode="numeric"')}</div>${campo('garantia','Garantia (dias)','inputmode="numeric"')}${campo('local','Local de entrega/execução')}<label>Observações<textarea data-k="obs">${esc(D.obs)}</textarea></label>`,D.obs||D.local)}${total_()}</div>`;
}
function passoResumo(){
 const alt=n=>`<button class="o" data-ps="ir" data-v="${n}" aria-label="Alterar ${NOMES[n-1].toLowerCase()}">Alterar</button>`;
 const linha=(a,b)=>`<div class="ps-res"><span>${a}</span><b>${b}</b></div>`;
 const men=mensal(D),cond=[men?`Mensal: ${nMeses(D)} meses, vence dia ${diaV(D)}`:`Sinal: ${num(D.sinal)}%`,D.forma&&'Pagamento: '+D.forma,D.prazo&&'Prazo: '+D.prazo,'Data: '+dt(D.data),`Validade: ${D.validade||15} dias`,`Garantia: ${D.garantia||90} dias`,D.local&&'Local: '+D.local,D.obs&&'Observações: '+D.obs].filter(Boolean);
 return`<div class="card"><h2 tabindex="-1">Resumo</h2><p class="mu">Confira antes de gerar. O número sai quando você gerar o documento.</p>
 <h3>Cliente</h3><p class="ps-txt">${D.semCliente?'Sem cliente (linhas para preencher à mão)':esc([D.clienteNome,D.clienteDoc,D.clienteFone,D.clienteEnd,D.clienteEmail].filter(Boolean).join('\n'))}</p>${alt(1)}
 <h3>Itens</h3>${usados(D).map(i=>linha(`${esc(i.desc)}<br><span class="mu">${esc(String(i.qtd).replace('.',','))} ${esc(i.un)} x ${brl(num(i.valor))}</span>`,brl(r2(num(i.qtd)*num(i.valor))))).join('')||'<p class="mu">Nenhum item.</p>'}${alt(2)}
 <h3>Valores e condições</h3>${num(D.desconto)?linha('Desconto','- '+brl(num(D.desconto))):''}${num(D.frete)?linha('Frete / deslocamento',brl(num(D.frete))):''}<div class="tot">${men?'Total por mês':'Total'}: ${brl(total(D))}</div><p class="ps-txt">${esc(cond.join('\n'))}</p>${alt(3)}
 <h3>Assinatura</h3>${S.assinatura?marca('semAssin','Sair sem a assinatura padrão'):'<p class="mu">Nenhuma assinatura cadastrada.</p><button class="o" data-a="aba" data-v="emp">Cadastrar assinatura</button>'}</div>`;
}
function telaPassos(){
 const n=passo();
 return`<div class="ps" data-passo="${n}"><div class="ps-ind"><p role="status">Novo orçamento · Passo ${n} de 4: <b>${NOMES[n-1]}</b></p><ol aria-hidden="true">${NOMES.map((_,i)=>`<li${i<n?' class="ok"':''}></li>`).join('')}</ol></div>
 ${[passoCliente,passoItens,passoValores,passoResumo][n-1]()}
 <div class="ps-nav">${n>1?'<button type="button" class="o" data-ps="voltar">Voltar</button>':''}${n<4?'<button type="button" class="b" data-ps="avancar">Avançar</button>':'<button class="b" data-a="gerar">Gerar documento</button>'}</div>
 ${n===4?'<button class="o grande" data-a="ver">Ver prévia</button><div id="prev" style="display:none;margin-top:12px"></div>':''}</div>`;
}
const inteiro=ABAS.doc[1];
ABAS.doc=[ABAS.doc[0],()=>emPassos()?telaPassos():inteiro()];

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-ps]');if(!b)return;const a=b.dataset.ps,n=passo();
 if(a==='voltar')vai(n-1);
 else if(a==='ir')vai(+b.dataset.v);
 else{const er=falta(n);er?msg(er):vai(n+1)}
});
/* lembra o que a pessoa abriu, para não fechar quando a tela é redesenhada */
document.addEventListener('toggle',e=>{const id=e.target.dataset?.psD;if(id)e.target.open?abertos.add(id):abertos.delete(id)},true);
if(tab==='doc')render();
})();
