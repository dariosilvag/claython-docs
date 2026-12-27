'use strict';
/* Financeiro: entradas, despesas, valores em aberto e cobrança pelo WhatsApp */
let finMes='';
const lancLimpo=o=>({tipo:o?.tipo==='saida'?'saida':'entrada',desc:String(o?.desc||''),valor:String(o?.valor||''),data:/^\d{4}-\d{2}-\d{2}$/.test(o?.data)?o.data:hoje(),pago:!!o?.pago,cliente:String(o?.cliente||'')});
function linkCobranca(l){
 const c=Object.values(S.clientes).find(c=>semAcento(c.nome.trim())===semAcento(l.cliente.trim()));
 let f=String(c?.fone||'').replace(/\D/g,'');if(f.length<10)return'';if(f.length<=11)f='55'+f;
 const E=S.empresa;
 return`https://wa.me/${f}?text=${encodeURIComponent(`Olá, ${c.nome}! Aqui é da ${E.fantasia}. Consta em aberto o valor de ${brl(num(l.valor))} referente a ${l.desc}, com data ${dt(l.data)}. PIX: ${E.pix}. Se já pagou, pode desconsiderar.`)}`;
}
const linhaFin=([id,l])=>{const e=l.tipo==='entrada',w=e&&!l.pago?linkCobranca(l):'';
 return`<div class="lst"><div class="fin-t"><b>${esc(l.desc)}</b><div class="mu">${dt(l.data)}${l.cliente?' · '+esc(l.cliente):''} · ${l.pago?(e?'Recebido':'Pago'):(e?'A receber':'A pagar')}</div></div><b class="${e?'ent':'sai'}">${e?'+':'-'} ${brl(num(l.valor))}</b><div class="row">${l.pago?'':`<button class="o" data-a="finPagar" data-v="${esc(id)}">${e?'Recebi':'Paguei'}</button>`}${w?`<a class="o zap" href="${esc(w)}" target="_blank" rel="noopener">Cobrar no WhatsApp</a>`:''}<button class="o del" data-a="excluir" data-col="lanc" data-v="${esc(id)}">Excluir</button></div></div>`};
function telaFin(){
 const mes=finMes||hoje().slice(0,7),todos=Object.entries(S.lanc).sort((a,b)=>b[1].data.localeCompare(a[1].data));
 const soma=x=>x.reduce((a,[,l])=>r2(a+num(l.valor)),0),doMes=todos.filter(([,l])=>l.pago&&l.data.startsWith(mes)),abertos=todos.filter(([,l])=>!l.pago).reverse();
 const ent=soma(doMes.filter(([,l])=>l.tipo==='entrada')),sai=soma(doMes.filter(([,l])=>l.tipo==='saida')),rec=soma(abertos.filter(([,l])=>l.tipo==='entrada'));
 const cartao=(r,v,c='')=>`<div class="kpi"><span class="mu">${r}</span><b class="${c}">${brl(v)}</b></div>`;
 return`<div class="card"><h2>Financeiro</h2><label>Mês<input type="month" id="finMes" value="${mes}"></label><div class="kpis">${cartao('Recebido no mês',ent,'ent')}${cartao('Despesas no mês',sai,'sai')}${cartao('Saldo do mês',r2(ent-sai))}${cartao('Total a receber',rec)}</div></div>
 <div class="card"><h2>Novo lançamento</h2><div class="g2"><label>Tipo<select id="fTipo"><option value="entrada">Entrada</option><option value="saida">Despesa</option></select></label><label>Situação<select id="fPago"><option value="1">Já pago</option><option value="">Em aberto</option></select></label></div><label>Descrição<input id="fDesc" placeholder="ex.: Sinal do serviço, compra de material"></label><div class="g2"><label>Valor (R$)<input id="fValor" inputmode="decimal"></label><label>Data<input id="fData" type="date" value="${hoje()}"></label></div><label>Cliente (opcional)<input id="fCli" list="dlCli"></label><button class="b" data-a="finNovo">Lançar</button><p class="mu">Todo recibo que você salva entra aqui sozinho como recebido.</p></div>
 <div class="card"><h2>Em aberto</h2>${abertos.length?abertos.map(linhaFin).join(''):'<p class="mu">Nada em aberto.</p>'}</div>
 <div class="card"><h2>Movimento do mês</h2>${doMes.length?doMes.map(linhaFin).join(''):'<p class="mu">Nenhum movimento neste mês.</p>'}</div><datalist id="dlCli"></datalist>`;
}
async function finNovo(){
 const l=lancLimpo({tipo:$('#fTipo').value,desc:$('#fDesc').value.trim(),valor:$('#fValor').value,data:$('#fData').value,pago:$('#fPago').value,cliente:$('#fCli').value.trim()});
 if(!l.desc||num(l.valor)<=0){msg('Informe descrição e valor.');return}
 await gravar('lanc',uid(),l);if(l.pago)finMes=l.data.slice(0,7);render();msg('Lançamento salvo.');
}
document.addEventListener('change',e=>{if(e.target.id==='finMes'){finMes=e.target.value;render()}});
