'use strict';
/* Financeiro: painel do mês e do ano, gráfico, atrasados, parcelas, pagamentos e cobrança pelo WhatsApp */
let finMes='',finFiltro='mes',finBusca='';
const FIN_CAT=['Serviço','Venda de insumos','Material','Mão de obra','Transporte','Ferramentas','Impostos','Outros'];
const ehData=x=>/^\d{4}-\d{2}-\d{2}$/.test(x);
/* data = quando foi pago (ou vence, se em aberto); venc = vencimento original */
const lancLimpo=o=>{const data=ehData(o?.data)?o.data:hoje();return{tipo:o?.tipo==='saida'?'saida':'entrada',desc:String(o?.desc||''),valor:String(o?.valor||''),data,venc:ehData(o?.venc)?o.venc:data,pago:!!o?.pago,cliente:String(o?.cliente||''),cat:FIN_CAT.includes(o?.cat)?o.cat:'Outros',...(o?.ref?{ref:String(o.ref),...(o.total!==undefined?{total:String(o.total)}:{}),...(o.rec?{rec:String(o.rec)}:{})}:{})}};
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const somaMes=(m,n)=>{const[a,b]=m.split('-').map(Number),t=a*12+b-1+n;return`${Math.floor(t/12)}-${String(t%12+1).padStart(2,'0')}`};
/* mesmo dia nos meses seguintes, sem estourar o fim do mês */
const mesDia=(data,n)=>{const m=somaMes(data.slice(0,7),n),[a,b]=m.split('-').map(Number),d=Math.min(+data.slice(8),new Date(a,b,0).getDate());return`${m}-${String(d).padStart(2,'0')}`};
const atrasado=l=>!l.pago&&l.data<hoje();
/* parcela já coberta por recibos fica com zero e não aparece */
const lancs=()=>Object.entries(S.lanc).map(([id,l])=>[id,lancLimpo(l)]).filter(([,l])=>!(l.ref&&!num(l.valor)));
const somaV=x=>x.reduce((a,[,l])=>r2(a+num(l.valor)),0);
const paraCentavos=v=>r2(v).toFixed(2).replace('.',',');
function linkCobranca(l){
 const c=Object.values(S.clientes).find(c=>semAcento(c.nome.trim())===semAcento(l.cliente.trim()));
 let f=String(c?.fone||'').replace(/\D/g,'');if(f.length<10)return'';if(f.length<=11)f='55'+f;
 const E=S.empresa;
 return`https://wa.me/${f}?text=${encodeURIComponent(`Olá, ${c.nome}! Aqui é da ${E.fantasia}. Consta em aberto o valor de ${brl(num(l.valor))} referente a ${l.desc}, com vencimento em ${dt(l.data)}. PIX: ${E.pix}. Se já pagou, pode desconsiderar.`)}`;
}
const linhaFin=([id,l])=>{const e=l.tipo==='entrada',at=atrasado(l),w=e&&!l.pago?linkCobranca(l):'';
 const sit=l.pago?(e?'Recebido':'Pago'):at?'Atrasado':(e?'A receber':'A pagar');
 return`<div class="fin-l"><div class="fin-c"><b class="fin-t">${esc(l.desc)}</b><b class="${e?'ent':'sai'}">${e?'+':'-'} ${brl(num(l.valor))}</b></div>
 <div class="mu"><span class="tag ${l.pago?'ok':at?'ruim':''}">${sit}</span> ${dt(l.data)} · ${esc(l.cat)}${l.cliente?' · '+esc(l.cliente):''}</div>
 <div class="row">${l.pago?'':`<button class="b" data-fin="pagar" data-v="${esc(id)}">${e?'Receber':'Pagar'}</button>`}${e&&!l.pago?`<button class="o" data-din="pixLanc" data-v="${esc(id)}">Pix</button>`:''}${w?`<a class="o zap" href="${esc(w)}" target="_blank" rel="noopener">WhatsApp</a>`:''}<button class="o" data-fin="editar" data-v="${esc(id)}">Editar</button><button class="o del" data-a="excluir" data-col="lanc" data-v="${esc(id)}">Excluir</button></div></div>`};
function grafico(todos,ano,mes){
 const dados=MESES.map((_,i)=>{const m=`${ano}-${String(i+1).padStart(2,'0')}`;return{m,
  prev:somaV(todos.filter(([,l])=>l.tipo==='entrada'&&l.venc.startsWith(m))),
  rec:somaV(todos.filter(([,l])=>l.tipo==='entrada'&&l.pago&&l.data.startsWith(m))),
  desp:somaV(todos.filter(([,l])=>l.tipo==='saida'&&l.pago&&l.data.startsWith(m)))}});
 const max=Math.max(1,...dados.flatMap(d=>[d.prev,d.rec,d.desp]));
 const barra=(v,c)=>`<i class="${c}" style="height:${v?Math.max(3,v/max*100):0}%"></i>`;
 return`<div class="graf">${dados.map((d,i)=>`<button class="${d.m===mes?'on':''}" data-fin="ir" data-v="${d.m}" aria-label="${MESES[i]}: previsto ${brl(d.prev)}, recebido ${brl(d.rec)}, despesas ${brl(d.desp)}"><span>${barra(d.prev,'p')}${barra(d.rec,'r')}${barra(d.desp,'d')}</span><small>${MESES[i][0]}</small></button>`).join('')}</div>
 <div class="legenda mu"><span><i class="p"></i>Previsto</span><span><i class="r"></i>Recebido</span><span><i class="d"></i>Despesas</span></div>`;
}
function listaFin(todos,mes){
 const f={mes:l=>l.data.startsWith(mes),atrasados:atrasado,receber:l=>!l.pago&&l.tipo==='entrada',pagar:l=>!l.pago&&l.tipo==='saida'}[finFiltro];
 const q=semAcento(finBusca.trim());
 const x=todos.filter(([,l])=>f(l)&&(!q||semAcento(l.desc+' '+l.cliente+' '+l.cat).includes(q))).sort((a,b)=>finFiltro==='mes'?b[1].data.localeCompare(a[1].data):a[1].data.localeCompare(b[1].data));
 return x.length?x.map(linhaFin).join(''):'<p class="mu">Nada por aqui.</p>';
}
function telaFin(){
 const agora=hoje().slice(0,7),mes=finMes||agora,ano=mes.slice(0,4),todos=lancs();
 const ent=todos.filter(([,l])=>l.tipo==='entrada');
 const previsto=somaV(ent.filter(([,l])=>l.venc.startsWith(mes))),recebido=somaV(ent.filter(([,l])=>l.pago&&l.data.startsWith(mes)));
 const despesas=somaV(todos.filter(([,l])=>l.tipo==='saida'&&l.pago&&l.data.startsWith(mes)));
 const noAno=somaV(ent.filter(([,l])=>l.pago&&l.data.startsWith(ano))),aReceber=somaV(ent.filter(([,l])=>!l.pago));
 const atras=ent.filter(([,l])=>atrasado(l)),devedores=new Set(atras.map(([,l])=>l.cliente||l.desc)).size;
 const pct=previsto?Math.round(recebido/previsto*100):0;
 const kpi=(r,v,c='',x='')=>`<div class="kpi"><span class="mu">${r}</span><b class="${c}">${brl(v)}</b>${x}</div>`;
 const cats=Object.entries(todos.filter(([,l])=>l.tipo==='saida'&&l.pago&&l.data.startsWith(mes)).reduce((a,[,l])=>(a[l.cat]=r2((a[l.cat]||0)+num(l.valor)),a),{})).sort((a,b)=>b[1]-a[1]);
 const chip=(k,r)=>`<button class="${finFiltro===k?'b':'o'}" data-fin="filtro" data-v="${k}">${r}</button>`;
 return`<div class="card"><h2>Financeiro</h2>
 <div class="mes"><button class="o" data-fin="ir" data-v="${somaMes(mes,-1)}" aria-label="Mês anterior">&#8249;</button><b>${MESES[+mes.slice(5)-1]} ${ano}</b><button class="o" data-fin="ir" data-v="${somaMes(mes,1)}" aria-label="Próximo mês">&#8250;</button></div>
 <div class="kpis">${kpi('Recebido no mês',recebido,'ent',previsto?`<span class="prog"><i style="width:${Math.min(100,pct)}%"></i></span><span class="mu">${pct}% de ${brl(previsto)}</span>`:'')}${kpi('Despesas no mês',despesas,'sai')}${kpi('Saldo do mês',r2(recebido-despesas))}${kpi('Recebido em '+ano,noAno,'ent')}${kpi('A receber',aReceber)}${kpi('Em atraso',somaV(atras),atras.length?'sai':'',atras.length?`<span class="mu">${atras.length} ${atras.length>1?'contas':'conta'} · ${devedores} ${devedores>1?'clientes':'cliente'}</span>`:'')}</div>
 <button class="b fin-novo" data-fin="novo">+ Novo lançamento</button></div>
 ${atras.length?`<div class="card"><h2>Cobrar agora</h2>${atras.sort((a,b)=>a[1].data.localeCompare(b[1].data)).map(linhaFin).join('')}</div>`:''}
 <div class="card"><h2>O ano em ${ano}</h2>${grafico(todos,ano,mes)}</div>
 ${cats.length?`<div class="card"><h2>Despesas por categoria</h2>${cats.map(([c,v])=>`<div class="cat"><div class="fin-c"><span>${esc(c)}</span><b>${brl(v)}</b></div><span class="prog"><i style="width:${v/cats[0][1]*100}%"></i></span></div>`).join('')}</div>`:''}
 <div class="card"><h2>Lançamentos</h2><div class="row chips">${chip('mes','Do mês')}${chip('atrasados','Atrasados')}${chip('receber','A receber')}${chip('pagar','A pagar')}</div>
 <input id="finBusca" type="search" placeholder="Buscar lançamento" value="${esc(finBusca)}" aria-label="Buscar lançamento"><div id="finLista">${listaFin(todos,mes)}</div>
 <button class="o" data-fin="csv">Baixar planilha do mês</button><p class="mu">Todo recibo que você salva entra aqui sozinho como recebido.</p></div>`;
}
function finDialogo(titulo,corpo,aoSalvar){
 const d=document.createElement('dialog');d.className='fin-d';
 d.innerHTML=`<form novalidate><h2>${titulo}</h2>${corpo}<p class="erro" role="alert"></p><div class="row"><button type="submit" class="b">Salvar</button><button type="button" class="o" data-x>Cancelar</button></div></form>`;
 document.body.append(d);d.addEventListener('close',()=>d.remove());$('[data-x]',d).onclick=()=>d.close();
 let indo=false;
 $('form',d).onsubmit=async e=>{e.preventDefault();if(indo)return;indo=true;
  try{const erro=await aoSalvar(n=>$(`[name=${n}]`,d).value.trim());if(erro)$('.erro',d).textContent=erro;else{d.close();render();msg('Salvo.')}}
  catch{$('.erro',d).textContent='Não foi possível salvar. Tente de novo.'}finally{indo=false}};
 d.showModal();
}
function finForm(id){
 const l=id?lancLimpo(S.lanc[id]):lancLimpo({data:hoje(),cat:'Serviço'});
 /* lançamento de recibo: valor e data vêm do documento; aqui só muda a categoria */
 const doRecibo=S.documentos[id]?.tipo==='rec',trava=doRecibo?' disabled':'';
 const op=(v,r,at)=>`<option value="${v}"${v===at?' selected':''}>${r}</option>`;
 const ids=uid();
 finDialogo(id?'Editar lançamento':'Novo lançamento',`
 <div class="g2"><label>Tipo<select name="tipo"${trava}>${op('entrada','Entrada',l.tipo)}${op('saida','Despesa',l.tipo)}</select></label><label>Situação<select name="pago"${trava}>${op('','Em aberto',l.pago?'1':'')}${op('1','Já pago',l.pago?'1':'')}</select></label></div>
 <label>Descrição<input name="desc"${trava} value="${esc(l.desc)}" placeholder="ex.: Reforma do bloco B"></label>
 <div class="g2"><label>${id?'Valor (R$)':'Valor total (R$)'}<input name="valor" inputmode="decimal" value="${esc(l.valor)}"${trava}></label><label>${l.pago?'Data':'Vencimento'}<input name="data" type="date" value="${l.data}"${trava}></label></div>
 <div class="g2"><label>Categoria<select name="cat">${FIN_CAT.map(c=>op(c,c,l.cat)).join('')}</select></label>${id?'':'<label>Parcelas<input name="parc" type="number" inputmode="numeric" min="1" max="36" value="1"></label>'}</div>
 <label>Cliente (opcional)<input name="cliente"${trava} list="finClientes" value="${esc(l.cliente)}"></label><datalist id="finClientes">${Object.values(S.clientes).map(c=>`<option value="${esc(c.nome)}">`).join('')}</datalist>${doRecibo?'<p class="mu">Veio de um recibo: para mudar valor, data ou cliente, edite o recibo em Documento, Salvos.</p>':''}`,
 async v=>{
  if(doRecibo){await gravar('lanc',id,{...l,cat:v('cat')});return}
  const total=num(v('valor')),n=id?1:Math.floor(+v('parc')||1),data=v('data');
  if(!v('desc')||total<=0)return'Informe a descrição e o valor.';
  if(!ehData(data))return'Informe a data.';
  if(n<1||n>36||Math.round(total*100)<n)return'Confira o número de parcelas (de 1 a 36).';
  const base={tipo:v('tipo'),desc:v('desc'),cat:v('cat'),cliente:v('cliente'),pago:!!v('pago')};
  if(id)await gravar('lanc',id,lancLimpo({...base,valor:v('valor'),data,venc:l.pago&&base.pago?l.venc:data}));
  else{const cent=Math.round(total*100),parte=Math.floor(cent/n),novos={};
   for(let i=0;i<n;i++){const d=mesDia(data,i);novos[ids+'p'+i]=lancLimpo({...base,desc:n>1?`${base.desc} (${i+1}/${n})`:base.desc,valor:paraCentavos((i===n-1?cent-parte*(n-1):parte)/100),data:d,venc:d,pago:base.pago&&i===0})}
   await gravarVarios('lanc',novos)}
  finMes=data.slice(0,7);
 });
}
function finPagar(id){
 const l=lancLimpo(S.lanc[id]),e=l.tipo==='entrada',idParte=uid();
 finDialogo(e?'Registrar recebimento':'Registrar pagamento',`<p><b>${esc(l.desc)}</b><br><span class="mu">Em aberto: ${brl(num(l.valor))}</span></p>
 <div class="g2"><label>Valor (R$)<input name="valor" inputmode="decimal" value="${paraCentavos(num(l.valor))}"></label><label>Data<input name="data" type="date" value="${hoje()}"></label></div><p class="mu">Se for só uma parte, digite o valor: o restante continua em aberto.</p>`,
 async v=>{
  const pago=r2(num(v('valor'))),devido=r2(num(l.valor)),data=v('data');
  if(pago<=0||pago>devido)return'Informe um valor entre zero e '+brl(devido)+'.';
  if(!ehData(data))return'Informe a data.';
  if(pago<devido){
   await gravarVarios('lanc',{[idParte]:{...l,desc:l.desc+' (parte)',valor:paraCentavos(pago),data,pago:true},[id]:{...l,valor:paraCentavos(devido-pago)}});
  }else await gravar('lanc',id,{...l,data,pago:true});
  finMes=data.slice(0,7);
 });
}
async function finCsv(){
 const mes=finMes||hoje().slice(0,7);
 const cel=t=>{t=String(t);if(/^[=+\-@]/.test(t))t="'"+t;return`"${t.replace(/"/g,'""')}"`};
 const linhas=lancs().filter(([,l])=>l.data.startsWith(mes)).sort((a,b)=>a[1].data.localeCompare(b[1].data)).map(([,l])=>[dt(l.data),l.tipo==='entrada'?'Entrada':'Despesa',l.desc,l.cat,l.cliente,paraCentavos(num(l.valor)),l.pago?'Pago':'Em aberto'].map(cel).join(';'));
 if(!linhas.length){msg('Não há lançamentos neste mês.');return}
 if(await baixar(`financeiro-${mes}.csv`,new Blob(['\ufeff'+['Data;Tipo;Descrição;Categoria;Cliente;Valor;Situação',...linhas].join('\r\n')],{type:'text/csv'})))msg('Planilha gerada.');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fin]');if(!b)return;const a=b.dataset.fin,v=b.dataset.v;
 if(a==='ir'){finMes=v;finFiltro='mes';render()}
 else if(a==='filtro'){finFiltro=v;render()}
 else if(a==='novo')finForm('');
 else if(a==='editar')finForm(v);
 else if(a==='pagar')finPagar(v);
 else if(a==='csv')finCsv();
});
document.addEventListener('input',e=>{if(e.target.id==='finBusca'){finBusca=e.target.value;$('#finLista').innerHTML=listaFin(lancs(),finMes||hoje().slice(0,7))}});
