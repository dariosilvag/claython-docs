'use strict';
/* Checklist: cada orçamento, contrato ou proposta salvo vira um serviço acompanhado no dia a dia */
let chkAberto='';
const MAX_FOTOS=24;
const comoTexto=v=>String(v??'');
const comoLista=v=>Array.isArray(v)?v:[];
const limpaServ=s=>({
 titulo:comoTexto(s?.titulo),clienteNome:comoTexto(s?.clienteNome),clienteDoc:comoTexto(s?.clienteDoc),clienteEnd:comoTexto(s?.clienteEnd),clienteFone:comoTexto(s?.clienteFone),clienteEmail:comoTexto(s?.clienteEmail),
 local:comoTexto(s?.local),ref:comoTexto(s?.ref),problema:comoTexto(s?.problema),materiais:comoTexto(s?.materiais),
 itens:comoLista(s?.itens).map(i=>({t:comoTexto(i?.t),feito:!!i?.feito,obs:comoTexto(i?.obs)})),
 diario:comoLista(s?.diario).map(x=>({data:comoTexto(x?.data),txt:comoTexto(x?.txt)})),
 fotos:comoLista(s?.fotos).filter(f=>f&&/^[a-z0-9]+$/i.test(f.id)).map(f=>({id:f.id,fase:FASES[f.fase]?f.fase:'durante',leg:comoTexto(f.leg)})).slice(0,MAX_FOTOS),
 relId:comoTexto(s?.relId),oculto:!!s?.oculto,criado:+s?.criado||Date.now()
});
/* documentos derivados um do outro (orçamento que virou contrato) contam como um serviço só */
function gruposDoc(){
 const g={},peso={pro:1,orc:2,ctr:3};
 for(const[id,d]of Object.entries(S.documentos)){
  if(!peso[d.tipo]||d.status==='recusado')continue;
  const k=d.origem||id,v=g[k]||(g[k]={docs:[]});v.docs.push(d);
  if(!v.doc||peso[d.tipo]>peso[v.doc.tipo])v.doc=d;
 }
 return g;
}
function servDoDoc({doc:d,docs}){
 const fonte=d.tipo==='pro'?docs.find(x=>x.tipo!=='pro')||d:d,us=usados(fonte);
 let itens=us.filter(i=>i.cat==='servico').map(i=>i.desc.trim());
 if(d.tipo==='pro'&&fonte===d)itens=[comoTexto(d.proRef).trim()].filter(Boolean);
 return limpaServ({titulo:itens[0]||comoTexto(d.proRef).trim()||us[0]?.desc||'',clienteNome:d.semCliente?'':d.clienteNome,clienteDoc:d.clienteDoc,clienteEnd:d.clienteEnd,clienteFone:d.clienteFone,clienteEmail:d.clienteEmail,
  local:d.local,ref:d.numero,itens:itens.map(t=>({t})),materiais:us.filter(i=>i.cat==='insumo').map(i=>i.desc.trim()).join('\n'),criado:Date.parse(d.data)||0});
}
function servicos(){
 const g=gruposDoc(),r={};
 for(const[k,v]of Object.entries(g))r[k]=S.servicos[k]||servDoDoc(v);
 for(const[k,s]of Object.entries(S.servicos))if(!r[k])r[k]=s;
 return r;
}
/* só vira registro quando o Claython mexe nele */
function pegaServ(k){if(!S.servicos[k]){const s=servicos()[k];if(!s)return null;S.servicos[k]=limpaServ(s)}return S.servicos[k]}
/* grava em fila, para uma alteração não passar na frente da outra */
let filaServ=Promise.resolve();
const salvaServ=k=>filaServ=filaServ.then(()=>S.servicos[k]?gravar('servicos',k,structuredClone(S.servicos[k])):0).catch(()=>{});
const feitos=s=>s.itens.filter(i=>i.feito&&i.t.trim()).length;
const totalItens=s=>s.itens.filter(i=>i.t.trim()).length;
function situacaoServ(s){
 if(S.documentos[s.relId])return'Relatório gerado';
 const f=feitos(s),n=totalItens(s);
 return n&&f===n?'Concluído':f||s.diario.length||s.fotos.length?'Em andamento':'A fazer';
}
const barra=s=>`<span class="prog"><i style="width:${totalItens(s)?Math.round(feitos(s)/totalItens(s)*100):0}%"></i></span><span class="mu">${feitos(s)} de ${totalItens(s)} feitos · ${situacaoServ(s)}</span>`;

function telaChk(){
 if(chkAberto){const s=servicos()[chkAberto];if(s)return telaServ(chkAberto,s);chkAberto=''}
 const todos=Object.entries(servicos()).filter(([,s])=>!s.oculto).sort((a,b)=>(situacaoServ(a[1])==='Relatório gerado')-(situacaoServ(b[1])==='Relatório gerado')||b[1].criado-a[1].criado);
 const ocultos=Object.entries(S.servicos).filter(([,s])=>s.oculto);
 return`<div class="card"><h2>Checklist dos serviços</h2><p class="mu">Todo orçamento, contrato ou proposta que você salva aparece aqui.</p>${todos.map(([k,s])=>`<div class="lst"><div style="flex:1 1 200px;min-width:0"><b>${esc(s.titulo||'Serviço sem nome')}</b><div class="mu">${esc([s.clienteNome||'(sem cliente)',s.ref].filter(Boolean).join(' · '))}</div>${barra(s)}</div><div class="row"><button class="b" data-a="chkAbrir" data-v="${esc(k)}">Abrir</button></div></div>`).join('')||'<p class="mu">Nenhum serviço ainda. Salve um orçamento ou crie um serviço abaixo.</p>'}</div>
 <div class="card"><h2>Novo serviço</h2><label>Qual é o serviço<input id="chkNome" placeholder="ex.: Manutenção da câmara frigorífica"></label><label>Cliente<input id="chkCli" list="dlCli"></label><button class="b" data-a="chkNovo">Criar serviço</button><datalist id="dlCli"></datalist></div>
 ${ocultos.length?`<div class="card"><h2>Tirados da lista</h2>${ocultos.map(([k,s])=>`<div class="lst"><div>${esc(s.titulo||'Serviço sem nome')}<div class="mu">${esc(s.clienteNome)}</div></div><button class="o" data-a="chkVoltar" data-v="${esc(k)}">Trazer de volta</button></div>`).join('')}</div>`:''}`;
}
const cs=(k,rot,v,ph='')=>`<label>${rot}<input data-s="${k}" value="${esc(v)}" placeholder="${ph}"></label>`;
function telaServ(k,s){
 const fotos=f=>s.fotos.map((x,i)=>[x,i]).filter(([x])=>x.fase===f);
 return`<button class="o limpa" data-a="chkLista" style="margin:0 0 12px">Voltar para a lista</button>
 <div class="card"><h2>Serviço</h2>${cs('titulo','Qual é o serviço',s.titulo)}<div class="g2">${cs('clienteNome','Cliente',s.clienteNome)}${cs('local','Local',s.local)}</div><label>O que foi encontrado ou pedido<textarea data-s="problema" rows="2">${esc(s.problema)}</textarea></label>${barra(s)}</div>
 <div class="card"><h2>Checklist</h2>${s.itens.map((it,i)=>`<div class="item"><div class="chk"><input type="checkbox" data-sc="${i}"${it.feito?' checked':''} aria-label="Feito"><input data-st-i="${i}" value="${esc(it.t)}" placeholder="O que precisa ser feito" aria-label="Item" style="flex:1;width:auto;height:auto;margin:0"></div><label>O que foi feito<textarea data-so="${i}" rows="2" placeholder="Detalhe, se quiser">${esc(it.obs)}</textarea></label><button class="o del" data-a="chkRm" data-v="${i}">Remover</button></div>`).join('')}<div class="chips" style="margin-top:10px">${RAPIDOS.map(r=>`<button class="o" data-a="chkRapido" data-v="${r}">+ ${r}</button>`).join('')}</div><button class="o" data-a="chkAdd">+ Item</button></div>
 <div class="card"><h2>Anotações do dia</h2>${s.diario.map((x,i)=>`<div class="item"><label>Data<input type="date" data-dd="${i}" value="${esc(x.data)}"></label><label>O que está sendo feito<textarea data-dt="${i}" rows="3">${esc(x.txt)}</textarea></label><button class="o del" data-a="chkRmDia" data-v="${i}">Remover anotação</button></div>`).join('')}<button class="o" data-a="chkDia">+ Anotação de hoje</button></div>
 <div class="card"><h2>Fotos</h2>${Object.entries(FASES).map(([f,rot])=>`<div class="fase"><h3>${rot}</h3><div class="fotos">${fotos(f).map(([x,i])=>`<figure>${FOTOS[x.id]?`<img src="${FOTOS[x.id]}" alt="${rot}: foto ${i+1}">`:'<p class="mu">Carregando foto…</p>'}<input data-sl="${i}" value="${esc(x.leg)}" placeholder="O que a foto mostra" aria-label="Descrição da foto ${i+1}"><button class="o del" data-a="chkRmFoto" data-v="${i}">Tirar foto</button></figure>`).join('')}</div><label class="o envia">+ Foto de ${rot.toLowerCase()}<input type="file" data-sup="${f}" accept="image/*" multiple></label></div>`).join('')}</div>
 <div class="card"><h2>Materiais usados</h2><label>Um por linha<textarea data-s="materiais" rows="3">${esc(s.materiais)}</textarea></label></div>
 <div class="card"><h2>Relatório de entrega</h2><p class="mu">Leva os itens marcados, as anotações, os materiais e as fotos.</p><div class="row"><button class="b" data-a="chkGerar">${S.documentos[s.relId]?'Atualizar relatório':'Gerar relatório de entrega'}</button>${S.documentos[s.relId]?`<button class="o" data-a="abrir" data-v="${esc(s.relId)}">Abrir o salvo</button>`:''}<button class="o del" data-a="chkOcultar">Tirar da lista</button></div></div>`;
}
function geraRelatorio(k){
 const s=pegaServ(k),itens=s.itens.filter(i=>i.feito&&i.t.trim());
 if(!itens.length){msg('Marque no checklist pelo menos um item feito.');return}
 const antigo=S.documentos[s.relId],o=antigo?normaliza(structuredClone(antigo)):novo('rel');
 const linha=t=>t.trim().replace(/\s*\n\s*/g,' ');
 Object.assign(o,{ed:{},clienteNome:s.clienteNome,clienteDoc:s.clienteDoc,clienteEnd:s.clienteEnd,clienteFone:s.clienteFone,clienteEmail:s.clienteEmail,semCliente:!s.clienteNome.trim(),local:s.local,relRef:s.ref,relTitulo:s.titulo||itens[0].t,relProblema:s.problema,
  relServicos:itens.map(i=>linha(i.t)+(i.obs.trim()?' - '+linha(i.obs):'')).join('\n'),relMateriais:s.materiais,
  relDiario:[...s.diario].filter(x=>x.txt.trim()).sort((a,b)=>a.data.localeCompare(b.data)).map(x=>(x.data?dt(x.data)+': ':'')+linha(x.txt)).join('\n'),
  fotos:structuredClone(s.fotos),origem:k});
 D=o;s.relId=o.id;salvaServ(k);lsSet(DR,D);tab='doc';render();scrollTo(0,0);
 const falta=totalItens(s)-itens.length;
 msg('Relatório preenchido. Confira e toque em Salvar.'+(falta?` ${falta} item(ns) sem marcar ficaram de fora.`:''));
 carregaFotosRel(o).then(()=>{if(D===o&&tab==='doc')render()});
}
async function abreServ(k){chkAberto=k;render();scrollTo(0,0);await carregaFotosRel(servicos()[k]);if(chkAberto===k&&tab==='chk'&&!document.activeElement?.matches('input,textarea'))render()}
async function addFotosServ(k,arqs,fase){
 for(const a of arqs){
  if(pegaServ(k).fotos.length>=MAX_FOTOS){msg(`Cada serviço leva até ${MAX_FOTOS} fotos.`);break}
  try{msg('Enviando foto…');const img=await comprimeFoto(a),id=uid();if(db)await db.doc('fotos/'+id).set({img});FOTOS[id]=img;pegaServ(k).fotos.push({id,fase,leg:''});await salvaServ(k);msg('Foto adicionada.')}
  catch{msg('Não consegui adicionar uma das fotos.')}
 }
 if(chkAberto===k&&tab==='chk')render();
}
async function acaoChk(a,v){
 const k=chkAberto;
 if(a==='chkAbrir'){abreServ(v);return true}
 if(a==='chkLista'){chkAberto='';render();return true}
 if(a==='chkNovo'){const t=$('#chkNome').value.trim(),c=$('#chkCli').value.trim();if(!t){msg('Diga qual é o serviço.');return true}
  const id=uid(),x=Object.values(S.clientes).find(y=>y.nome===c);S.servicos[id]=limpaServ({titulo:t,clienteNome:c,clienteDoc:x?.doc,clienteEnd:x?.end,clienteFone:x?.fone,clienteEmail:x?.email,itens:[{t}]});await salvaServ(id);abreServ(id);return true}
 if(a==='chkVoltar'){pegaServ(v).oculto=false;await salvaServ(v);render();return true}
 if(a==='chkGerar'){geraRelatorio(k);return true}
 if(!/^chk/.test(a))return false;
 const s=pegaServ(k);if(!s)return true;
 if(a==='chkAdd')s.itens.push({t:'',feito:false,obs:''});
 else if(a==='chkRapido'){if(!s.itens.some(i=>i.t===v))s.itens.push({t:v,feito:false,obs:''})}
 else if(a==='chkRm')s.itens.splice(+v,1);
 else if(a==='chkDia')s.diario.push({data:hoje(),txt:''});
 else if(a==='chkRmDia')s.diario.splice(+v,1);
 else if(a==='chkRmFoto')s.fotos.splice(+v,1);
 else if(a==='chkOcultar'){const b=$('[data-a=chkOcultar]');if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Toque de novo';return true}s.oculto=true;chkAberto=''}
 await salvaServ(k);render();
 if(a==='chkAdd')[...document.querySelectorAll('[data-st-i]')].at(-1)?.focus();
 if(a==='chkDia')[...document.querySelectorAll('[data-dt]')].at(-1)?.focus();
 return true;
}
/* guarda na memória enquanto digita; grava na nuvem ao sair do campo */
const CAMPOS_S=['s','stI','so','dd','dt','sl'];
document.addEventListener('input',e=>{const t=e.target.dataset;if(!chkAberto||!CAMPOS_S.some(c=>t[c]!==undefined))return;
 const s=pegaServ(chkAberto),v=e.target.value;
 if(t.s!==undefined)s[t.s]=v;else if(t.stI!==undefined)s.itens[t.stI].t=v;else if(t.so!==undefined)s.itens[t.so].obs=v;else if(t.dd!==undefined)s.diario[t.dd].data=v;else if(t.dt!==undefined)s.diario[t.dt].txt=v;else s.fotos[t.sl].leg=v;});
document.addEventListener('change',e=>{const el=e.target,t=el.dataset,k=chkAberto;if(!k)return;
 if(t.sup){const a=[...el.files];el.value='';addFotosServ(k,a,t.sup)}
 else if(t.sc!==undefined){pegaServ(k).itens[t.sc].feito=el.checked;salvaServ(k);render()}
 else if(CAMPOS_S.some(c=>t[c]!==undefined))salvaServ(k)});
