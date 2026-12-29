'use strict';
/* Agenda de serviços (lembrete pelo WhatsApp), estoque de insumos e margem de lucro por serviço */
const qtdTxt=v=>String(Math.round(v*1000)/1000).replace('.',',');
const opHtml=(v,r,at)=>`<option value="${esc(v)}"${v===at?' selected':''}>${esc(r)}</option>`;
const botExcluir=(col,id)=>`<button class="o del" data-a="excluir" data-col="${col}" data-v="${esc(id)}">Excluir</button>`;

/* ---------- agenda ---------- */
const compromissos=()=>Object.entries(S.agenda).filter(([,a])=>ehData(a?.data)).sort((a,b)=>(a[1].data+(a[1].hora||'')).localeCompare(b[1].data+(b[1].hora||'')));
function linkLembrete(a){
 const c=Object.values(S.clientes).find(c=>semAcento(c.nome.trim())===semAcento(String(a.cliente||'').trim()));
 let f=String(a.fone||c?.fone||'').replace(/\D/g,'');if(f.length<10)return'';if(f.length<=11)f='55'+f;
 const quando=(a.data===hoje()?'hoje, ':'')+dt(a.data)+(a.hora?' às '+a.hora:'');
 const corpo=a.pos?`Já está na época da manutenção preventiva do serviço "${a.pos}" que fizemos para você. Quer agendar uma visita?`:`Passando para lembrar do nosso compromisso: ${a.titulo}, ${quando}${a.local?', em '+a.local:''}. Podemos confirmar?`;
 return`https://wa.me/${f}?text=${encodeURIComponent(`Olá${a.cliente?', '+a.cliente:''}! Aqui é da ${S.empresa.fantasia}. ${corpo}`)}`;
}
const linhaAg=([id,a])=>{const w=a.feito?'':linkLembrete(a),h=hoje(),sit=a.feito?['ok','Concluído']:a.data<h?['ruim','Passou']:a.data===h?['','Hoje']:null;
 return`<div class="fin-l"><div class="fin-c"><b class="fin-t">${esc(a.titulo)}</b><b>${dt(a.data).slice(0,5)}${a.hora?' · '+esc(a.hora):''}</b></div>
 <div class="mu">${a.pos?'<span class="tag">Pós-venda</span> ':''}${sit?`<span class="tag ${sit[0]}">${sit[1]}</span> `:''}${[a.cliente,a.local,a.obs].filter(Boolean).map(esc).join(' · ')}</div>
 <div class="row">${w?`<a class="o zap" href="${esc(w)}" target="_blank" rel="noopener">${ico('zap',16)}Lembrar</a>`:''}<button class="${a.feito?'o':'b'}" data-gst="agFeito" data-v="${esc(id)}">${a.feito?'Reabrir':'Concluir'}</button><button class="o" data-gst="agEditar" data-v="${esc(id)}">Editar</button>${botExcluir('agenda',id)}</div></div>`};
function telaAgenda(){
 const t=compromissos(),h=hoje(),abertos=t.filter(([,a])=>!a.feito),prox=abertos.filter(([,a])=>a.data>=h),passou=abertos.filter(([,a])=>a.data<h),feitos=t.filter(([,a])=>a.feito).reverse();
 return`<div class="card"><h2>Agenda</h2><button class="b fin-novo" data-gst="agNovo">+ Agendar serviço ou visita</button>${prox.length?prox.map(linhaAg).join(''):'<p class="mu">Nada marcado daqui para frente.</p>'}</div>
 ${passou.length?`<div class="card"><h2>Ficaram para trás</h2>${passou.map(linhaAg).join('')}</div>`:''}
 ${cartaoPos()}
 ${feitos.length?`<div class="card"><details><summary>Concluídos (${feitos.length})</summary>${feitos.slice(0,50).map(linhaAg).join('')}</details></div>`:''}`;
}
function agForm(id){
 const a=S.agenda[id]||{data:hoje()},novoId=id||uid();
 finDialogo(id?'Editar compromisso':'Novo compromisso',`
 <label>O que é<input name="titulo" value="${esc(a.titulo||'')}" placeholder="ex.: Pintura da fachada"></label>
 <div class="g2"><label>Data<input name="data" type="date" value="${esc(a.data)}"></label><label>Hora<input name="hora" type="time" value="${esc(a.hora||'')}"></label></div>
 <label>Cliente<input name="cliente" list="gstClientes" value="${esc(a.cliente||'')}"></label><datalist id="gstClientes">${Object.values(S.clientes).map(c=>`<option value="${esc(c.nome)}">`).join('')}</datalist>
 <label>WhatsApp (se o cliente não estiver cadastrado)<input name="fone" type="tel" value="${esc(a.fone||'')}"></label>
 <label>Local<input name="local" value="${esc(a.local||'')}"></label><label>Observações<input name="obs" value="${esc(a.obs||'')}"></label>
 <label>Lembrar manutenção preventiva depois de concluir<select name="rep">${opHtml('','Não',a.rep||'')}${PRAZOS.map(n=>opHtml(String(n),`Sim, ${n} meses depois`,a.rep||'')).join('')}</select></label>`,
 async v=>{if(!v('titulo'))return'Diga o que é o compromisso.';if(!ehData(v('data')))return'Informe a data.';
  await gravar('agenda',novoId,{...Object.fromEntries(['titulo','data','hora','cliente','fone','local','obs','rep'].map(k=>[k,v(k)])),...(a.pos?{pos:a.pos}:{}),feito:!!a.feito})});
}

/* pós-venda: relatório entregue vira lembrete de manutenção preventiva */
const PRAZOS=[3,6,12];
function cartaoPos(){
 const t=Object.entries(S.documentos).filter(([id,d])=>d.tipo==='rel'&&d.relTitulo?.trim()&&!S.agenda['pv'+id]).sort((a,b)=>String(b[1].data).localeCompare(a[1].data)).slice(0,10);
 return t.length?`<div class="card"><h2>Pós-venda</h2><p class="mu">Serviços entregues sem próxima manutenção marcada. Escolha daqui a quanto tempo lembrar o cliente.</p>${t.map(([id,d])=>`<div class="fin-l"><b class="fin-t">${esc(d.relTitulo)}</b><div class="mu">${esc(d.clienteNome||'Sem cliente')} · entregue em ${dt(d.data)}</div><div class="row">${PRAZOS.map(n=>`<button class="o" data-gst="pos" data-v="${esc(id)}" data-n="${n}">${n} meses</button>`).join('')}</div></div>`).join('')}</div>`:'';
}
const manutencao=(base,n,data)=>({titulo:'Manutenção preventiva: '+base.pos,pos:base.pos,data:mesDia(data,n),hora:'',cliente:base.cliente||'',fone:base.fone||'',local:base.local||'',obs:'',rep:String(n),feito:false});
async function concluiAg(id){
 const x=S.agenda[id];await gravar('agenda',id,{...x,feito:!x.feito});
 const n=+x.rep,prox=id+'r';
 if(!x.feito&&n&&prox.length<=60&&!S.agenda[prox]){const m=manutencao({...x,pos:x.pos||x.titulo},n,hoje());await gravar('agenda',prox,m);render();msg('Próxima manutenção marcada para '+dt(m.data)+'.');return}
 render();
}

/* ---------- estoque ---------- */
const insumos=()=>Object.entries(S.estoque).sort((a,b)=>String(a[1].nome).localeCompare(String(b[1].nome),'pt-BR'));
const baixo=x=>num(x.min)>0&&num(x.qtd)<=num(x.min);
function telaEstoque(){
 const t=insumos(),n=t.filter(([,x])=>baixo(x)).length,valor=r2(t.reduce((s,[,x])=>s+num(x.qtd)*num(x.custo),0));
 return`<div class="card"><h2>Estoque</h2>${t.length?`<div class="kpis"><div class="kpi"><span class="mu">Valor parado em estoque</span><b>${brl(valor)}</b></div><div class="kpi"><span class="mu">Para repor</span><b class="${n?'sai':''}">${n} ${n===1?'item':'itens'}</b></div></div>`:''}
 <button class="b fin-novo" data-gst="esNovo">+ Novo insumo</button>
 ${t.length?t.map(([id,x])=>`<div class="fin-l"><div class="fin-c"><b class="fin-t">${esc(x.nome)}</b><b>${qtdTxt(num(x.qtd))} ${esc(x.un)}</b></div>
 <div class="mu">${baixo(x)?'<span class="tag ruim">Repor</span> ':''}${num(x.custo)?brl(num(x.custo))+' por '+esc(x.un):'Sem custo informado'}${num(x.min)?' · mínimo '+qtdTxt(num(x.min)):''}</div>
 <div class="row"><button class="b" data-gst="esEntra" data-v="${esc(id)}">Entrada</button><button class="o" data-gst="esSai" data-v="${esc(id)}">Saída</button><button class="o" data-gst="esEditar" data-v="${esc(id)}">Editar</button>${botExcluir('estoque',id)}</div></div>`).join(''):'<p class="mu">Cadastre tintas, cabos, peças e o que mais você guarda.</p>'}</div>`;
}
function esForm(id){
 const x=S.estoque[id]||{un:'un'},novoId=id||uid();
 finDialogo(id?'Editar insumo':'Novo insumo',`<label>Nome<input name="nome" value="${esc(x.nome||'')}" placeholder="ex.: Tinta acrílica branca"></label>
 <div class="g2"><label>Unidade<input name="un" value="${esc(x.un||'un')}"></label><label>Custo por unidade (R$)<input name="custo" inputmode="decimal" value="${esc(x.custo||'')}"></label></div>
 <div class="g2"><label>Quantidade em estoque<input name="qtd" inputmode="decimal" value="${esc(x.qtd||'')}"></label><label>Avisar quando chegar em<input name="min" inputmode="decimal" value="${esc(x.min||'')}"></label></div>`,
 async v=>{if(!v('nome'))return'Informe o nome.';if(['custo','qtd','min'].some(k=>num(v(k))<0))return'Os números não podem ser negativos.';
  await gravar('estoque',novoId,{nome:v('nome'),un:v('un')||'un',custo:v('custo'),qtd:v('qtd')||'0',min:v('min')})});
}
function esMov(id,entra){
 const x=S.estoque[id];
 finDialogo(entra?'Entrada no estoque':'Saída do estoque',`<p><b>${esc(x.nome)}</b><br><span class="mu">Hoje: ${qtdTxt(num(x.qtd))} ${esc(x.un)}</span></p><label>Quantidade<input name="q" inputmode="decimal"></label>`,
 async v=>{const q=num(v('q')),atual=S.estoque[id];if(q<=0)return'Informe a quantidade.';if(!atual)return'Esse insumo foi excluído.';
  if(!entra&&q>num(atual.qtd))return`Só há ${qtdTxt(num(atual.qtd))} ${atual.un} no estoque.`;
  await gravar('estoque',id,{...atual,qtd:qtdTxt(num(atual.qtd)+(entra?q:-q))})});
}

/* ---------- margem de lucro ---------- */
const custosDe=id=>Array.isArray(S.custos[id]?.itens)?S.custos[id].itens:[];
const somaCustos=id=>r2(custosDe(id).reduce((s,c)=>s+num(c.valor),0));
const valorDoc=d=>d.tipo==='pro'?num(d.proValor):total(d);
function telaMargem(){
 const t=Object.entries(S.documentos).filter(([,d])=>['orc','pro','ctr'].includes(d.tipo)&&valorDoc(d)>0).sort((a,b)=>String(b[1].data).localeCompare(a[1].data)||String(b[1].numero).localeCompare(a[1].numero));
 return`<div class="card"><h2>Margem de lucro</h2><p class="mu">Anote o que cada serviço custou e veja quanto sobrou. No contrato mensal, os valores são por mês.</p>
 ${t.length?t.slice(0,60).map(([id,d])=>{const v=valorDoc(d),c=somaCustos(id),l=r2(v-c),its=custosDe(id);
  return`<div class="fin-l"><div class="fin-c"><b class="fin-t">${esc(d.apelido||d.clienteNome||'Sem cliente')}</b><b>${brl(v)}</b></div>
  <div class="mu">${esc(d.numero)} · ${TIPOS[d.tipo][1]} · ${dt(d.data)}</div>
  ${its.length?`<div>Custo ${brl(c)} · <b class="${l<0?'sai':'ent'}">${l<0?'Prejuízo':'Lucro'} ${brl(Math.abs(l))} (${Math.round(l/v*100)}%)</b></div>
  <details><summary>Ver custos (${its.length})</summary>${its.map((x,i)=>`<div class="lst"><span>${esc(x.desc)}</span><span><b>${brl(num(x.valor))}</b> <button class="o del" data-gst="cuRm" data-v="${esc(id)}" data-i="${i}" aria-label="Remover custo">Remover</button></span></div>`).join('')}</details>`:''}
  <div class="row"><button class="o" data-gst="cuNovo" data-v="${esc(id)}">+ Lançar custo</button></div></div>`}).join(''):'<p class="mu">Gere um orçamento, proposta ou contrato para acompanhar a margem.</p>'}</div>`;
}
function cuForm(id){
 const d=S.documentos[id],est=insumos().filter(([,x])=>num(x.qtd)>0);
 finDialogo('Lançar custo',`<p><b>${esc(d.numero)}</b> <span class="mu">${esc(d.clienteNome||'')}</span></p>
 ${est.length?`<label>Usar do estoque<select name="ins">${opHtml('','Não, é um custo avulso','')}${est.map(([k,x])=>opHtml(k,`${x.nome} (${qtdTxt(num(x.qtd))} ${x.un})`,'')).join('')}</select></label><label>Quantidade usada do estoque<input name="q" inputmode="decimal"></label>`:''}
 <label>Descrição (custo avulso)<input name="desc" placeholder="ex.: Ajudante, transporte, material"></label><label>Valor (R$)<input name="valor" inputmode="decimal"></label>${est.length?'<p class="mu">Usando do estoque, o valor é calculado e a quantidade sai do estoque.</p>':''}`,
 async v=>{
  const ins=est.length?v('ins'):'';
  if(!ins){const valor=num(v('valor'));if(!v('desc')||valor<=0)return'Informe a descrição e o valor.';
   await gravar('custos',id,{itens:[...custosDe(id),{desc:v('desc'),valor:paraCentavos(valor)}]});return}
  const x=S.estoque[ins],q=num(v('q'));if(!x)return'Esse insumo foi excluído.';if(q<=0)return'Informe a quantidade usada.';
  if(q>num(x.qtd))return`Só há ${qtdTxt(num(x.qtd))} ${x.un} no estoque.`;
  if(num(x.custo)<=0)return'Informe o custo por unidade desse insumo no estoque.';
  await gravar('estoque',ins,{...x,qtd:qtdTxt(num(x.qtd)-q)});
  try{await gravar('custos',id,{itens:[...custosDe(id),{desc:`${x.nome} (${qtdTxt(q)} ${x.un})`,valor:paraCentavos(q*num(x.custo)),ins,q}]})}
  catch(e){await gravar('estoque',ins,x);throw e}
 });
}
/* remover um custo devolve ao estoque o que tinha saído dele */
async function cuRemove(id,i){
 const its=custosDe(id),x=its[i];if(!x)return;
 const resto=its.filter((_,n)=>n!==i);await gravar('custos',id,resto.length?{itens:resto}:null);
 const e=x.ins&&S.estoque[x.ins];if(e)await gravar('estoque',x.ins,{...e,qtd:qtdTxt(num(e.qtd)+num(x.q))});
 render();msg(e?'Custo removido. A quantidade voltou ao estoque.':'Custo removido.');
}
let gstOcupado=false;
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-gst]');if(!b||gstOcupado)return;const a=b.dataset.gst,v=b.dataset.v;
 if(a==='agNovo')agForm('');else if(a==='agEditar')agForm(v);
 else if(a==='esNovo')esForm('');else if(a==='esEditar')esForm(v);
 else if(a==='esEntra')esMov(v,true);else if(a==='esSai')esMov(v,false);
 else if(a==='cuNovo')cuForm(v);
 else{gstOcupado=true;
  try{if(a==='agFeito')await concluiAg(v);
   else if(a==='pos'){const d=S.documentos[v],m=manutencao({pos:d.relTitulo.trim(),cliente:d.semCliente?'':d.clienteNome,fone:d.clienteFone,local:d.local},+b.dataset.n,d.data||hoje());await gravar('agenda','pv'+v,m);render();msg('Lembrete marcado para '+dt(m.data)+'.')}
   else if(a==='cuRm')await cuRemove(v,+b.dataset.i)}
  catch(x){if(x)console.error(x)}finally{gstOcupado=false}}
});
