'use strict';
/* Seletor e cadastro de clientes */
const CAMPOS_CLI=[['nome','Nome / razão social'],['doc','CPF / CNPJ'],['fone','Telefone'],['end','Endereço'],['email','E-mail']];
let cliEdit='';
const semAcento=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const iniciais=n=>String(n||'').trim().split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toUpperCase();
const cliOrdem=()=>Object.entries(S.clientes).sort((a,b)=>String(a[1].nome).localeCompare(b[1].nome,'pt-BR'));
const cliBusca=c=>semAcento(`${c.nome} ${c.doc} ${c.fone}`);
const cliInfo=c=>`<span class="av">${esc(iniciais(c.nome))}</span><span class="cli-t"><b>${esc(c.nome)}</b><span class="mu">${esc([c.doc,c.fone].filter(Boolean).join(' · ')||c.end||'Sem documento cadastrado')}</span></span>`;
const cliFiltro=(raiz,q)=>{const t=semAcento(q);let n=0;raiz.querySelectorAll('[data-busca]').forEach(x=>{x.hidden=!x.dataset.busca.includes(t);if(!x.hidden)n++});const v=raiz.querySelector('.nada');if(v)v.hidden=n>0};
const soAlfa=s=>String(s||'').replace(/[^0-9a-z]/gi,'').toUpperCase();
const cliRepetido=(id,c)=>Object.entries(S.clientes).some(([i,x])=>i!==id&&(semAcento(x.nome).trim()===semAcento(c.nome).trim()||soAlfa(x.doc)&&soAlfa(x.doc)===soAlfa(c.doc)));
function telaCli(){
 const c=S.clientes[cliEdit]||{},todos=cliOrdem();
 return`${cliEdit?'':telaCadLink()}<div class="card"><h2>${cliEdit?'Editar cliente':'Novo cliente'}</h2>${CAMPOS_CLI.map(([k,r])=>`<label>${r}<input data-cli="${k}" value="${esc(c[k])}"${k==='fone'?' inputmode="tel"':k==='email'?' type="email"':''}></label>`).join('')}<div class="row"><button class="b" data-a="cliSalvar">Salvar cliente</button>${cliEdit?'<button class="o" data-a="cliCancelar">Cancelar</button>':''}</div></div>
 <div class="card" id="cliLista"><h2>Clientes</h2><p class="mu">Também entram aqui sozinhos quando você salva um documento.</p>${todos.length?`<input type="search" class="busca" placeholder="Buscar cliente" aria-label="Buscar cliente">${todos.map(([id,c])=>`<div class="lst" data-busca="${esc(cliBusca(c))}"><div class="cli">${cliInfo(c)}</div>${c.origem==='link'?`<div class="mu"><span class="tag">Cadastro pelo link</span>${cliRepetido(id,c)?' <span class="tag ruim">Pode estar repetido</span>':''}</div>`:''}<div class="row"><button class="o" data-a="usar" data-v="${esc(id)}">Usar</button><button class="o" data-a="cliEditar" data-v="${esc(id)}">Editar</button><button class="o del" data-a="excluir" data-col="clientes" data-v="${esc(id)}">Excluir</button></div></div>`).join('')}<p class="mu nada" hidden>Nenhum cliente encontrado.</p>`:'<p class="mu">Nenhum cliente ainda.</p>'}</div>`;
}
async function cliSalvar(){
 const c=Object.fromEntries(CAMPOS_CLI.map(([k])=>[k,$(`[data-cli=${k}]`).value.trim()]));
 if(!c.nome){msg('Informe o nome do cliente.');return}
 const igual=Object.keys(S.clientes).find(i=>i!==cliEdit&&semAcento(S.clientes[i].nome.trim())===semAcento(c.nome));
 if(igual){msg('Já existe um cliente com esse nome. Use Editar.');return}
 await gravar('clientes',cliEdit||uid(),c);cliEdit='';render();msg('Cliente salvo.');
}
function cliHub(){
 const todos=cliOrdem(),d=document.createElement('dialog');d.id='hub';
 d.innerHTML=`<div class="hub-topo"><h2>${ico('cli',18)}Escolher cliente</h2><button type="button" class="o" data-h="fechar">Fechar</button></div>
 ${todos.length?`<input type="search" class="busca" placeholder="Buscar por nome, CPF/CNPJ ou telefone" aria-label="Buscar cliente"><div class="hub-lista">${todos.map(([id,c])=>`<button type="button" class="hub-item" data-h="usar" data-v="${esc(id)}" data-busca="${esc(cliBusca(c))}">${cliInfo(c)}</button>`).join('')}<p class="mu nada" hidden>Nenhum cliente encontrado.</p></div>`:'<p class="mu">Nenhum cliente cadastrado ainda.</p>'}
 <button type="button" class="b" data-h="novo">${ico('mais',16)}Cadastrar cliente</button>`;
 document.body.append(d);d.addEventListener('close',()=>d.remove());
 d.addEventListener('click',e=>{
  if(e.target===d){d.close();return}
  const b=e.target.closest('[data-h]');if(!b)return;const h=b.dataset.h;d.close();
  if(h==='novo'){cliEdit='';tab='cli';render()}
  if(h==='usar'){const c=S.clientes[b.dataset.v];if(!c)return;Object.assign(D,{clienteNome:c.nome,clienteDoc:c.doc||'',clienteEnd:c.end||'',clienteFone:c.fone||'',clienteEmail:c.email||'',semCliente:false});lsSet(DR,D);render();msg('Cliente selecionado.')}
 });
 d.showModal();
}
document.addEventListener('input',e=>{if(e.target.classList.contains('busca'))cliFiltro(e.target.closest('#hub,#cliLista'),e.target.value)});
/* Seletor de itens do catálogo */
function catHub(){
 const todos=Object.entries(S.itens).sort((a,b)=>String(a[1].desc).localeCompare(b[1].desc,'pt-BR')),d=document.createElement('dialog');d.id='hub';
 d.innerHTML=`<div class="hub-topo"><h2>${ico('itens',18)}Escolher do catálogo</h2><button type="button" class="o" data-h="fechar">Fechar</button></div>
 ${todos.length?`<input type="search" class="busca" placeholder="Buscar serviço ou insumo" aria-label="Buscar no catálogo"><div class="hub-lista">${todos.map(([id,i])=>`<label class="hub-item" data-busca="${esc(semAcento(i.desc))}"><input type="checkbox" value="${esc(id)}"><span class="cli-t"><b>${esc(i.desc)}</b><span class="mu">${i.cat==='insumo'?'Insumo':'Serviço'} · ${brl(num(i.valor))} / ${esc(i.un)}</span></span></label>`).join('')}<p class="mu nada" hidden>Nada encontrado.</p></div><button type="button" class="b" data-h="add" disabled>Adicionar selecionados</button>`:'<p class="mu">O catálogo está vazio. Cadastre seus serviços e insumos padrão uma vez e depois é só marcar aqui.</p>'}
 <button type="button" class="o" data-h="novo">${ico('mais',16)}Cadastrar no catálogo</button>`;
 document.body.append(d);d.addEventListener('close',()=>d.remove());
 const marcados=()=>[...d.querySelectorAll('input[type=checkbox]:checked')];
 d.addEventListener('change',()=>{const n=marcados().length,b=d.querySelector('[data-h=add]');if(b){b.disabled=!n;b.textContent=n?`Adicionar selecionados (${n})`:'Adicionar selecionados'}});
 d.addEventListener('click',e=>{
  if(e.target===d){d.close();return}
  const b=e.target.closest('[data-h]');if(!b)return;const h=b.dataset.h,sel=marcados().map(x=>S.itens[x.value]).filter(Boolean);d.close();
  if(h==='novo'){tab='itens';render()}
  if(h==='add'){D.itens=D.itens.filter(i=>i.desc.trim()||i.valor);D.itens.push(...sel.map(c=>({...novoItem(),cat:c.cat,desc:c.desc,un:c.un,valor:c.valor})));lsSet(DR,D);render();msg(sel.length===1?'Item adicionado.':sel.length+' itens adicionados.')}
 });
 d.showModal();
}
