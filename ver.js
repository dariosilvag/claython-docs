'use strict';
/* Página do cliente: aprovar orçamento ou acompanhar o serviço. O código fica depois do "#". */
const T=location.hash.slice(1);
const brl=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
async function carrega(){
 let d;try{d=await api('publico',{t:T})}catch(e){$('#app').innerHTML=`<div class="card"><p>${esc(e.message)}</p></div>`;return}
 marcaSimples(d.empresa);document.title=d.empresa.nome+(d.tipo==='cadastro'?' — Cadastro':' — Acompanhe');$('#tit').textContent=d.empresa.nome;$('#sub').textContent=d.empresa.fone?'WhatsApp '+d.empresa.fone:'';
 if(d.tipo==='acomp')return acomp(d.servico);
 if(d.tipo==='cadastro')return d.enviado?enviado():cadastro(d.empresa.nome);
 const o=d.orcamento,r=d.resposta;
/* mesma regra do sistema para o número de meses */
 const meses=Math.min(120,Math.max(1,Math.round(parseFloat(String(o.meses).replace(',','.'))||0)||12));
 const cond=[o.forma&&'Pagamento: '+o.forma,+o.sinal>0&&!o.mensal&&`Sinal de ${o.sinal}% na aprovação`,o.mensal&&`Contrato de ${meses} meses, total de ${brl(o.total*meses)} no período`,o.mensal&&o.vence&&`Vencimento todo dia ${o.vence}`,o.prazo&&'Prazo: '+o.prazo,o.local&&'Local: '+o.local,o.garantia&&`Garantia: ${o.garantia} dias`,o.obs].filter(Boolean);
 $('#app').innerHTML=`<div class="card"><h2>Orçamento ${esc(o.numero)}</h2><p class="mu">${esc(o.cliente)}${o.cliente?' · ':''}${dt(o.data)} · válido por ${esc(o.validade)} dias</p>
 <table>${o.itens.map(i=>`<tr><td>${esc(i.desc)}${i.insumo?' (insumo)':''}<br><span class="mu">${String(i.qtd).replace('.',',')} ${esc(i.un)} × ${brl(i.valor)}</span></td><td>${brl(i.total)}</td></tr>`).join('')}${o.desconto?`<tr><td>Desconto</td><td>- ${brl(o.desconto)}</td></tr>`:''}${o.frete?`<tr><td>Frete/deslocamento</td><td>${brl(o.frete)}</td></tr>`:''}</table>
 <p class="total">${brl(o.total)}${o.mensal?' <span class="mu">por mês</span>':''}</p>${cond.map(c=>`<p class="mu">${esc(c)}</p>`).join('')}</div>
 ${r?`<div class="card"><p class="${r.decisao==='aprovado'?'ok':''}">${r.decisao==='aprovado'?'Orçamento aprovado':'Pedido de ajuste enviado'} por ${esc(r.nome)}.</p></div>`:''}
 ${r?.decisao==='aprovado'?'':d.mudou?'<div class="card"><p>O orçamento mudou depois deste link. Peça um novo à empresa.</p></div>':`<div class="card"><label>Seu nome completo<input id="nome" autocomplete="name"></label><button data-a="aprovado">Aprovar orçamento</button><button class="o" data-a="pedir">Pedir ajuste</button><div id="ajuste" hidden><label>O que precisa mudar?<textarea id="recado" rows="3" maxlength="500"></textarea></label><button data-a="ajuste">Enviar pedido</button></div><p class="erro" role="alert"></p></div>`}`;
}
const fotos={};
/* auto-cadastro do cliente */
const CADASTRO=[['nome','Nome completo ou razão social','autocomplete="name" maxlength="100"'],['doc','CPF ou CNPJ','maxlength="18" autocapitalize="characters" autocomplete="off"'],['fone','Telefone com DDD','type="tel" autocomplete="tel" maxlength="20"'],['end','Endereço (rua, número, bairro, cidade)','autocomplete="street-address" maxlength="200"'],['email','E-mail (opcional)','type="email" autocomplete="email" maxlength="120"']];
function cadastro(empresa){
 $('#app').innerHTML=`<form class="card" id="cad" novalidate><h2>Seu cadastro</h2>${CADASTRO.map(([k,r,x])=>`<label>${r}<input name="${k}" ${x}></label>`).join('')}<p class="mu">Os dados vão só para ${esc(empresa)}, para orçamentos, contratos, cobrança e contato.</p><p class="erro" role="alert"></p><button type="submit">Enviar cadastro</button></form>`;
}
function enviado(){$('#app').innerHTML='<div class="card"><p class="ok">Cadastro enviado. Obrigado!</p><p class="mu">Pode fechar esta página.</p></div>'}
document.addEventListener('submit',async e=>{
 if(e.target.id!=='cad')return;e.preventDefault();
 const f=e.target,b=$('button',f),erro=$('.erro',f);b.disabled=true;erro.textContent='';
 f.querySelectorAll('input').forEach(i=>i.removeAttribute('aria-invalid'));
 try{await api('publico',{...Object.fromEntries(new FormData(f)),t:T,acao:'cadastrar'});enviado()}
 catch(x){erro.textContent=x.message;b.disabled=false;const i=x.campo&&f.elements[x.campo];if(i){i.setAttribute('aria-invalid','true');i.focus()}else if(x.status===404||x.status===409)carrega()}
});
async function acomp(s){
 const n=s.itens.filter(i=>i.feito).length,p=Math.round(n/s.itens.length*100);
 $('#app').innerHTML=`<div class="card"><h2>${esc(s.titulo)}</h2><p><b>${ESTADO[s.status]}</b>${s.data?' · '+dt(s.data)+(s.hora?' às '+esc(s.hora):''):''}</p><div class="barra"><i style="width:${p}%"></i></div><p class="mu">${n} de ${s.itens.length} etapas feitas</p>
 ${s.itens.map(i=>`<div class="item${i.feito?' on':''}" style="display:flex;gap:12px;align-items:center"><span class="bola">${i.feito?'&#10003;':''}</span><span>${esc(i.t)}</span></div>`).join('')}</div>
 ${Object.entries(FASES).map(([k,r])=>{const f=s.fotos.filter(f=>f.fase===k);return f.length?`<div class="card"><h2>${r}</h2><div class="fotos">${f.map(f=>`<div><img data-foto="${f.id}" alt="Foto ${r}"></div>`).join('')}</div></div>`:''}).join('')}
 <button class="o" data-a="atualiza">Atualizar</button>`;
 for(const img of document.querySelectorAll('[data-foto]')){const id=img.dataset.foto;try{fotos[id]=fotos[id]||(await api('publico',{t:T,foto:id})).img;img.src=fotos[id]}catch{img.alt='Não carregou'}}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='atualiza')return carrega();
 if(a==='pedir'){$('#ajuste').hidden=false;$('#recado').focus();return}
 b.disabled=true;
 try{await api('publico',{t:T,acao:'responder',decisao:a,nome:$('#nome').value,texto:$('#recado')?.value||''});await carrega()}catch(x){$('.erro').textContent=x.message;b.disabled=false}
});
addEventListener('hashchange',()=>location.reload());
carrega();
