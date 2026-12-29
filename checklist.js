'use strict';
/* Checklist: cada orçamento, contrato ou proposta salvo vira um serviço acompanhado no dia a dia */
let chkAberto='',chkPasso=1;
const chkNota=new Set(),chkGrupos=new Set([0]),chkDet=new Set();let chkVer=false;
const comoTexto=v=>String(v??'');
const comoLista=v=>Array.isArray(v)?v:[];
const limpaServ=s=>({
 titulo:comoTexto(s?.titulo),clienteNome:comoTexto(s?.clienteNome),clienteDoc:comoTexto(s?.clienteDoc),clienteEnd:comoTexto(s?.clienteEnd),clienteFone:comoTexto(s?.clienteFone),clienteEmail:comoTexto(s?.clienteEmail),
 local:comoTexto(s?.local),equip:comoTexto(s?.equip),ref:comoTexto(s?.ref),problema:comoTexto(s?.problema),materiais:comoTexto(s?.materiais),
 itens:comoLista(s?.itens).map(i=>({id:typeof i?.id==='string'&&/^[a-z0-9]+$/i.test(i.id)?i.id:uid(),t:comoTexto(i?.t),feito:!!i?.feito,obs:comoTexto(i?.obs)})),
 notas:comoTexto(s?.notas||comoLista(s?.diario).map(x=>x?.txt).filter(Boolean).join('\n')),
 assin:assinOk(s?.assin?.img)?{img:s.assin.img,nome:comoTexto(s.assin.nome),doc:comoTexto(s.assin.doc),quando:comoTexto(s.assin.quando),base:comoTexto(s.assin.base)}:null,
 fotos:comoLista(s?.fotos).filter(f=>f&&/^[a-z0-9]+$/i.test(f.id)).map(f=>({id:f.id,fase:FASES[f.fase]?f.fase:'durante',leg:comoTexto(f.leg),item:comoTexto(f.item),car:Math.min(.5,Math.max(0,+f.car||0))})).slice(0,MAX_FOTOS),
 rel:limpaOpc(s?.rel),
 relId:comoTexto(s?.relId),orig:comoTexto(s?.orig),gerado:comoTexto(s?.gerado),oculto:!!s?.oculto,criado:+s?.criado||Date.now()
});
/* opções do relatório que também dá para preencher pelo checklist */
const OPCOES=['data','relTipo','relResp','relSituacao','relTestes','relMed','relRecom','garantia','relEntrega','semAssin'];
function limpaOpc(o){const r={};
 for(const k of OPCOES)if(o&&k in o)r[k]=k==='semAssin'?!!o[k]:k==='relMed'?comoLista(o[k]).map(m=>({o:comoTexto(m?.o),a:comoTexto(m?.a),d:comoTexto(m?.d)})):comoTexto(o[k]);
 return r;
}
/* o que aparece no campo: o que foi mudado aqui ou, se não foi, o que está no relatório salvo */
function opc(s,k){
 const rel=S.documentos[s.relId];let g=null;try{g=JSON.parse(s.gerado)}catch{}
 if(k in s.rel&&!(rel&&g&&JSON.stringify(g[k])===JSON.stringify(s.rel[k])))return s.rel[k];
 return rel?rel[k]:k in s.rel?s.rel[k]:novo('rel')[k];
}
/* documentos derivados um do outro (orçamento que virou contrato) contam como um serviço só */
function gruposDoc(){
 const g={},peso={pro:1,orc:2,ctr:3};
 for(const[id,d]of Object.entries(S.documentos)){
  if(!peso[d.tipo]||d.status==='recusado')continue;
  /* quem troca o tipo de um documento salvo e muda o cliente cria outro serviço, não uma versão do anterior */
  const raiz=S.documentos[d.origem],quem=x=>x.semCliente?'':String(x.clienteNome||'').trim().toLowerCase();
  /* dois orçamentos (ou duas propostas) são dois serviços, mesmo que um tenha saído do outro */
  const k=raiz&&(quem(raiz)!==quem(d)||raiz.tipo===d.tipo)?id:d.origem||id,v=g[k]||(g[k]={docs:[],ids:[]});v.docs.push(d);v.ids.push(id);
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
/* o que veio do orçamento ou contrato, para saber depois o que mudou lá */
const CAMPOS_DOC=['clienteNome','clienteDoc','clienteEnd','clienteFone','clienteEmail','local','ref','materiais'];
const retrato=s=>JSON.stringify({...Object.fromEntries(CAMPOS_DOC.map(c=>[c,s[c]])),itens:s.itens.map(i=>i.t)});
/* leva para o serviço o que mudou no documento, sem apagar o que foi feito na obra */
function sincroniza(s,n){
 let antes=null;try{antes=JSON.parse(s.orig)}catch{}
 for(const c of CAMPOS_DOC)if(!s[c]||antes&&s[c]===antes[c])s[c]=n[c];
 const novos=n.itens.map(i=>i.t),tem=new Set(s.itens.map(i=>i.t));
 if(antes)s.itens=s.itens.filter(i=>i.feito||i.obs.trim()||s.fotos.some(f=>f.item===i.id)||!antes.itens.includes(i.t)||novos.includes(i.t));
 for(const i of n.itens)if(!tem.has(i.t)&&!antes?.itens.includes(i.t))s.itens.push(i);
 s.orig=retrato(n);
}
function servicos(){
 const g=gruposDoc(),r={};
 for(const[k,v]of Object.entries(g)){const n=servDoDoc(v);n.orig=retrato(n);if(S.servicos[k]){sincroniza(S.servicos[k],n);r[k]=S.servicos[k]}else r[k]=n}
 for(const[k,s]of Object.entries(S.servicos))if(!r[k])r[k]=s;
 /* relatório criado pela aba Documento também é deste serviço */
 for(const[k,s]of Object.entries(r))if(!S.documentos[s.relId]){const x=relDoServ(k);if(x)s.relId=x.id}
 return r;
}
const relDoServ=k=>Object.entries(S.documentos).filter(([,d])=>d.tipo==='rel'&&d.origem===k).map(([id,d])=>({...d,id})).sort((a,b)=>(b.data+b.numero).localeCompare(a.data+a.numero))[0];
/* só vira registro quando o Claython mexe nele */
function pegaServ(k){if(!S.servicos[k]){const s=servicos()[k];if(!s)return null;S.servicos[k]=limpaServ(s)}return S.servicos[k]}
/* grava em fila, para uma alteração não passar na frente da outra */
let filaServ=Promise.resolve();
/* devolve se gravou mesmo; uma falha não trava as próximas da fila */
const salvaServ=k=>{const p=filaServ.then(()=>S.servicos[k]?gravar('servicos',k,structuredClone(S.servicos[k])):0);filaServ=p.catch(()=>{});return p.then(()=>true,()=>false)};
const feitos=s=>s.itens.filter(i=>i.feito&&i.t.trim()).length;
const totalItens=s=>s.itens.filter(i=>i.t.trim()).length;
function situacaoServ(s){
 if(S.documentos[s.relId])return'Relatório gerado';
 const f=feitos(s),n=totalItens(s);
 return n&&f===n?'Concluído':f||s.notas||s.fotos.length?'Em andamento':'A fazer';
}
const barra=s=>`<span class="prog"><i style="width:${totalItens(s)?Math.round(feitos(s)/totalItens(s)*100):0}%"></i></span><span class="mu">${feitos(s)} de ${totalItens(s)} feitos · ${situacaoServ(s)}</span>`;
/* a assinatura vale para o que estava escrito na hora: se mudar, precisa assinar de novo */
const baseServ=s=>JSON.stringify([s.titulo.trim(),s.clienteNome.trim(),s.itens.filter(i=>i.feito&&i.t.trim()).map(i=>[i.t.trim(),i.obs.trim()]),s.materiais.trim(),s.notas.trim(),...OPCOES.filter(k=>k!=='semAssin'&&k in s.rel).map(k=>[k,s.rel[k]])]);
const assinado=s=>!!s.assin&&s.assin.base===baseServ(s);

/* "Adicionar serviço": todos os orçamentos, propostas e contratos salvos, dizendo onde cada um está */
const salvos=()=>Object.entries(S.documentos).filter(([,d])=>['orc','pro','ctr'].includes(d.tipo)).sort((a,b)=>(b[1].data+b[1].numero).localeCompare(a[1].data+a[1].numero));
const chaveDoDoc=id=>S.servicos[id]?id:Object.entries(gruposDoc()).find(([,v])=>v.ids.includes(id))?.[0]||'';
function novoServico(){
 const todos=servicos();
 const d=window.dialogo('Adicionar serviço',`<p class="mu">Escolha um documento salvo ou escreva um serviço novo.</p><div class="rd-lista">${salvos().map(([id,x])=>{const k=chaveDoDoc(id),s=todos[k];return`<button type="button" data-doc="${esc(id)}"><span><b>${esc(x.semCliente||!x.clienteNome?'(sem cliente)':x.clienteNome)}</b><br><span class="mu">${esc(x.numero)}${s?s.oculto?' · excluído':' · já está na lista':''}</span></span></button>`}).join('')||'<p class="mu" style="padding:12px 16px">Nenhum orçamento ou proposta salvo ainda.</p>'}</div>
 <h3>Serviço sem documento</h3><label>Qual é o serviço<input id="chkNome" placeholder="ex.: Manutenção da câmara fria"></label><label>Cliente<input id="chkCli" list="dlCli"></label><datalist id="dlCli">${Object.values(S.clientes).map(c=>`<option value="${esc(c.nome)}">`).join('')}</datalist><button type="button" class="b grande" data-novo>Criar serviço</button>`);
 d.addEventListener('click',async e=>{const b=e.target.closest('[data-doc],[data-novo]');if(!b)return;
  if(b.dataset.doc){d.close();await trazDoc(b.dataset.doc);return}
  const t=$('#chkNome').value.trim(),c=$('#chkCli').value.trim();if(!t){$('#chkNome').focus();$('#chkNome').placeholder='Diga qual é o serviço';return}
  d.close();const id=uid(),x=Object.values(S.clientes).find(y=>y.nome===c);S.servicos[id]=limpaServ({titulo:t,clienteNome:c,clienteDoc:x?.doc,clienteEnd:x?.end,clienteFone:x?.fone,clienteEmail:x?.email,itens:[{t}]});await salvaServ(id);abreServ(id)});
}
/* abre o serviço do documento; se não há, cria; se estava excluído, traz de volta */
async function trazDoc(id){
 const x=S.documentos[id],k=chaveDoDoc(id),s=k&&servicos()[k];if(!x)return;
 if(s){if(s.oculto){pegaServ(k).oculto=false;await salvaServ(k)}abreServ(k);return}
 const n=servDoDoc({doc:x,docs:[x]});n.orig=retrato(n);S.servicos[id]=n;
 if(await salvaServ(id))abreServ(id);else{delete S.servicos[id];render()}
}
/* itens de um documento salvo ou do catálogo entram como "a fazer" */
function somaItens(s,nomes){
 const tem=new Set(s.itens.map(i=>i.t.trim().toLowerCase()));let n=0;
 for(const t of nomes.map(x=>String(x||'').trim()).filter(Boolean))if(!tem.has(t.toLowerCase())){s.itens.push({id:uid(),t,feito:false,obs:''});tem.add(t.toLowerCase());n++}
 return n;
}
function telaChk(){
 if(chkAberto){const s=servicos()[chkAberto];if(s)return telaServ(chkAberto,s);chkAberto=''}
 const todos=Object.entries(servicos()).filter(([,s])=>!s.oculto).sort((a,b)=>(situacaoServ(a[1])==='Relatório gerado')-(situacaoServ(b[1])==='Relatório gerado')||b[1].criado-a[1].criado);
 const ocultos=Object.entries(S.servicos).filter(([,s])=>s.oculto);
 const g=gruposDoc(),numeros=(k,s)=>(g[k]?.docs.map(d=>d.numero).join(', '))||s.ref;
 return`<button class="b grande" data-a="chkNovoHub" style="margin:0 0 12px">+ Adicionar serviço</button>
 <div class="card"><h2>Serviços</h2>${todos.map(([k,s])=>`<button class="serv" data-a="chkAbrir" data-v="${esc(k)}"><b>${esc(s.titulo||'Serviço sem nome')}</b><span class="mu">${esc([s.clienteNome||'(sem cliente)',numeros(k,s)].filter(Boolean).join(' · '))}</span>${barra(s)}</button>`).join('')||'<p class="mu">Nenhum serviço ainda. Toque em "Adicionar serviço".</p>'}</div>
 <details class="card"><summary>Excluídos (${ocultos.length})</summary>${ocultos.length?'':'<p class="mu">Nenhum serviço excluído.</p>'}${ocultos.map(([k,s])=>`<div class="lst"><div>${esc(s.titulo||'Serviço sem nome')}<div class="mu">${esc(s.clienteNome)}</div></div><button class="o" data-a="chkVoltar" data-v="${esc(k)}">Trazer de volta</button></div>`).join('')}</details>`;
}
const cs=(k,rot,v,ph='')=>`<label>${rot}<input data-s="${k}" value="${esc(v)}" placeholder="${ph}"></label>`;
const det=(id,titulo,corpo)=>`<details class="card" data-det="${id}"${chkDet.has(id)?' open':''}><summary>${titulo}</summary>${corpo}</details>`;
function opcoesRel(s){
 const v=k=>esc(opc(s,k)),campoOp=(k,rot,extra='')=>`<label>${rot}<input data-op="${k}" value="${v(k)}" ${extra}></label>`,area=(k,rot,n)=>`<label>${rot}<textarea data-op="${k}" rows="${n}">${v(k)}</textarea></label>`;
 const lista=(k,rot,ops)=>`<label>${rot}<select data-op="${k}">${[...new Set([...ops,opc(s,k)].filter(Boolean))].map(o=>`<option${opc(s,k)===o?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
 return`${campoOp('data','Data de execução','type="date"')}${lista('relTipo','Tipo de serviço',TIPOS_SERV)}${campoOp('relResp','Responsável técnico')}${area('relTestes','O que foi testado',3)}<h3>Medições</h3>${opc(s,'relMed').map((m,i)=>`<div class="item"><label>O que foi medido<input data-om="${i}" data-f="o" value="${esc(m.o)}"></label><div class="g2"><label>Antes<input data-om="${i}" data-f="a" value="${esc(m.a)}"></label><label>Depois<input data-om="${i}" data-f="d" value="${esc(m.d)}"></label></div><button class="o del" data-a="chkRmMed" data-v="${i}">Remover medição</button></div>`).join('')}<button class="o" data-a="chkAddMed">+ Medição</button>${lista('relSituacao','Como ficou na entrega',SITUACOES)}${area('relRecom','Recomendações ao cliente (uma por linha)',3)}${campoOp('garantia','Garantia (dias)','inputmode="numeric"')}${area('relEntrega','Texto de entrega',3)}${S.assinatura?`<label class="chk"><input type="checkbox" data-op="semAssin"${opc(s,'semAssin')?' checked':''}> Sair sem a assinatura da empresa</label>`:''}`;
}
function passoMarcar(s){
 const docs=salvos(),cat=Object.entries(S.itens).sort((a,b)=>a[1].desc.localeCompare(b[1].desc));
 const escolha=(id,rot,vazio,ops)=>ops.length?`<label>${rot}<select id="${id}"><option value="">${vazio}</option>${ops.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`:'';
 return`<div class="card"><h2>O que fazer</h2><p class="mu">Toque no item quando terminar.</p>${s.itens.map((it,i)=>`<div class="tarefa"><div class="linha"><button class="marca${it.feito?' on':''}" data-a="chkMarca" data-v="${i}" aria-pressed="${it.feito}"><span class="bola">${it.feito?ico('certo',18):''}</span><span>${esc(it.t||'Item sem nome')}</span></button><button class="o mais" data-a="chkNota" data-v="${i}" aria-label="Detalhar ${esc(it.t)}">${ico('caneta',18)}</button></div>${chkNota.has(i)||it.obs?`<textarea data-so="${i}" rows="2" placeholder="Detalhe o que foi feito" aria-label="Detalhe">${esc(it.obs)}</textarea>${chkNota.has(i)?`<button class="o del" data-a="chkRm" data-v="${i}">Remover item</button>`:''}`:''}</div>`).join('')||'<p class="mu">Nenhum item. Adicione abaixo.</p>'}</div>
 ${det('add','+ Adicionar item',`<div class="linha"><input id="chkItem" placeholder="Escreva o item" aria-label="Novo item" enterkeyhint="done"><button class="b" data-a="chkAdd">Incluir</button></div>${escolha('chkDoDoc','De um orçamento ou proposta','Escolher documento…',docs.map(([id,d])=>[id,d.numero+' · '+(d.clienteNome||'sem cliente')]))}${escolha('chkDoCat','Do catálogo','Escolher item…',cat.map(([id,i])=>[id,i.desc]))}<div class="chips">${RAPIDOS.filter(r=>!s.itens.some(i=>i.t===r)).map(r=>`<button class="o" data-a="chkChip" data-v="${r}">+ ${r}</button>`).join('')}</div>`)}
 <div class="card"><label>Observações (se quiser)<textarea data-s="notas" rows="3" placeholder="ex.: cliente pediu para voltar na sexta">${esc(s.notas)}</textarea></label></div>
 ${det('dados','Dados do serviço e equipamento',`${cs('titulo','Qual é o serviço',s.titulo)}${cs('clienteNome','Cliente',s.clienteNome)}${cs('clienteDoc','CPF / CNPJ',s.clienteDoc)}${cs('clienteFone','Telefone',s.clienteFone)}${cs('clienteEnd','Endereço',s.clienteEnd)}${cs('clienteEmail','E-mail',s.clienteEmail)}${cs('local','Local',s.local)}${cs('ref','Referência',s.ref)}<label>O que foi encontrado ou pedido<textarea data-s="problema" rows="2">${esc(s.problema)}</textarea></label><label>Materiais usados (um por linha)<textarea data-s="materiais" rows="3">${esc(s.materiais)}</textarea></label>${escolheEquip(s)}`)}
 ${det('opc','Opções do relatório',opcoesRel(s))}
 <button class="b grande" data-a="chkPasso" data-v="2">Continuar para as fotos</button>`;
}
/* as fotos ficam dentro de cada serviço: antes, durante e depois */
const nomeItem=(s,i)=>s.itens[i].t.trim()||'Serviço '+(i+1);
const fotosSoltas=s=>s.fotos.some(f=>!s.itens.some(i=>i.id===f.item));
function grupoFotos(s,i){
 const id=i<0?null:s.itens[i].id,daqui=s.fotos.map((x,n)=>[x,n]).filter(([x])=>id?x.item===id:!s.itens.some(it=>it.id===x.item));
 const aberto=chkGrupos.has(i)||!s.itens.length,qtd=f=>daqui.filter(([x])=>x.fase===f).length,nome=i<0?(s.itens.length?'Outras fotos':'Fotos do serviço'):nomeItem(s,i);
 return`<div class="card"><button class="grupo" data-a="chkGrupo" data-v="${i}" aria-expanded="${aberto}"><span><b>${esc(nome)}</b><span class="mu">${Object.entries(FASES).map(([f,r])=>`${r}: ${qtd(f)}`).join(' · ')}</span></span><span class="seta">${ico(aberto?'menos':'mais',20)}</span></button>${botaoArte(s,i)}${aberto?Object.entries(FASES).map(([f,rot])=>`<div class="fase">${i<0&&s.itens.length?`<h3>${rot}</h3>`:`<label class="foto-btn">${ico('posts',22)}<span>Foto ${f==='durante'?'':'de '}${rot.toLowerCase()}</span><input type="file" data-sup="${f}" data-si="${i}" accept="image/*" multiple></label>`}<div class="fotos">${daqui.filter(([x])=>x.fase===f).map(([x,n])=>`<figure>${FOTOS[x.id]?`<img src="${FOTOS[x.id]}" alt="${esc(nome)}, ${rot}">`:'<p class="mu">Carregando foto…</p>'}<input data-sl="${n}" value="${esc(x.leg)}" placeholder="O que mostra" aria-label="Descrição da foto"><button class="o del" data-a="chkRmFoto" data-v="${n}">Tirar foto</button></figure>`).join('')}</div></div>`).join(''):''}</div>`;
}
function passoFotos(s){
 return`<p class="mu">Toque no serviço para abrir as fotos de antes, durante e depois.</p>${Carimbo.opcao()}${botaoArteGeral(s)}${s.itens.map((_,i)=>grupoFotos(s,i)).join('')}${fotosSoltas(s)||!s.itens.length?grupoFotos(s,-1):''}
 <button class="b grande" data-a="chkPasso" data-v="3">Continuar para a assinatura</button>`;
}
/* no relatório as fotos seguem a ordem dos serviços do checklist */
function fotosDoRel(s){
 const r=[];s.itens.forEach((it,i)=>{for(const f of s.fotos)if(f.item===it.id)r.push({id:f.id,fase:f.fase,leg:f.leg,serv:nomeItem(s,i)})});
 for(const f of s.fotos)if(!s.itens.some(it=>it.id===f.item))r.push({id:f.id,fase:f.fase,leg:f.leg,serv:''});
 return r;
}
function passoAssinar(s){
 const itens=s.itens.filter(i=>i.feito&&i.t.trim()),falta=totalItens(s)-itens.length;
 const resumo=`<div class="card"><h2>Confira com o contratante</h2><p><b>${esc(s.titulo)}</b></p>${itens.length?`<ul class="feito">${itens.map(i=>`<li>${esc(i.t)}${i.obs.trim()?`<div class="mu">${esc(i.obs)}</div>`:''}</li>`).join('')}</ul>`:'<p class="erro">Nenhum item marcado. Volte e marque o que foi feito.</p>'}${s.materiais.trim()?`<p class="mu">Materiais: ${esc(linhas(s.materiais).join(', '))}</p>`:''}${s.notas.trim()?`<p class="mu">Observações: ${esc(s.notas)}</p>`:''}<p class="mu">${falta?`${falta} item(ns) sem marcar não entram. `:''}${fotosDoRel(s).length} foto(s).</p></div>`;
 if(!itens.length)return resumo+'<button class="b grande" data-a="chkPasso" data-v="1">Voltar para marcar</button>';
 if(assinado(s))return resumo+`<div class="card"><h2>Assinado</h2><img class="assin" src="${esc(s.assin.img)}" alt="Assinatura do contratante"><p>${esc(s.assin.nome)}${s.assin.doc?'<br>CPF/RG: '+esc(s.assin.doc):''}<br><span class="mu">${esc(s.assin.quando)}</span></p><button class="b grande" data-a="chkEnviar" data-v="zap">Enviar pelo WhatsApp</button><button class="o grande" data-a="chkEnviar" data-v="pdf">Baixar PDF</button><button class="o grande" data-a="chkEnviar" data-v="ver">Conferir ou editar o relatório</button><button class="o del grande" data-a="chkReassinar">Refazer assinatura</button></div>`;
 return resumo+`<div class="card"><h2>Assinatura do contratante</h2>${s.assin?'<p class="erro">O checklist mudou depois da assinatura. Peça para assinar de novo.</p>':''}<label>Nome completo de quem assina<input id="chkQuem" value="${esc(s.assin?.nome||'')}" autocomplete="off" autocapitalize="words"></label><label>CPF ou RG<input id="chkDocQuem" value="${esc(s.assin?.doc||'')}" autocomplete="off"></label><p class="mu">Assine com o dedo no quadro:</p><canvas id="pad" width="900" height="420"></canvas><button class="o" data-a="limparPad">Limpar</button><button class="b grande" data-a="chkAssinar">Assinar e gerar relatório</button><button class="o grande" data-a="chkEnviar" data-v="ver">Gerar sem assinatura</button></div>`;
}
function telaServ(k,s){
 return`<button class="o limpa" data-a="chkLista" style="margin:0 0 12px">Voltar para a lista</button>
 <div class="card"><b>${esc(s.titulo||'Serviço sem nome')}</b><div class="mu">${esc([s.clienteNome,s.ref].filter(Boolean).join(' · '))}</div>${barra(s)}</div>
 ${chkVer?`<button class="b grande" data-a="chkVer">Voltar ao checklist</button><div id="chkPrev"><p class="mu">Montando a prévia…</p></div>${(queueMicrotask(desenhaPrevia),'')}`:`<div class="sub">${['Marcar','Fotos','Assinar'].map((r,i)=>`<button class="${chkPasso===i+1?'on':''}" data-a="chkPasso" data-v="${i+1}">${i+1}. ${r}</button>`).join('')}</div>
 ${chkPasso===3?'<button class="o grande" data-a="chkVer" style="margin-bottom:12px">Ver prévia do relatório</button>':''}
 ${[passoMarcar,passoFotos,passoAssinar][chkPasso-1](s)}
 <button class="o del grande" data-a="chkOcultar" style="margin-top:14px">Excluir este serviço do checklist</button>`}`;
}
/* monta o relatório com o que está no checklist e já salva */
/* só troca no relatório o que mudou no checklist desde a última vez; o que foi ajustado na aba Documento fica.
   Numa assinatura nova, o que o contratante assinou sai igual ao checklist */
const ASSINADOS=['clienteNome','semCliente','relTitulo','relServicos','relMateriais','relDiario'];
const LISTAS=['relServicos','relMateriais','relDiario'];
/* linhas digitadas direto no relatório continuam depois das que vêm do checklist */
const juntaLinhas=(atual,ultimo,novo)=>{const conhecidas=new Set([...String(ultimo).split('\n'),...String(novo).split('\n')]);
 return[novo,...String(atual).split('\n').filter(l=>l.trim()&&!conhecidas.has(l))].filter(Boolean).join('\n')};
function juntaRel(o,g,ultimo,existe,assinouAgora){
 let u=null;try{u=JSON.parse(ultimo)}catch{}
 const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const[c,v]of Object.entries(g)){
  if(c==='fotos')continue;
  if(!existe||assinouAgora&&ASSINADOS.includes(c))o[c]=v;
  else if(u?!igual(v,u[c]):v!=='')o[c]=u&&LISTAS.includes(c)?juntaLinhas(o[c],u[c],v):v;
 }
 const antes=new Map((u?.fotos||[]).map(f=>[f.id,f])),atual=new Map(o.fotos.map(f=>[f.id,f])),novas=new Set(g.fotos.map(f=>f.id));
 o.fotos=[...g.fotos.filter(f=>!antes.has(f.id)||atual.has(f.id)).map(f=>atual.has(f.id)&&igual(f,antes.get(f.id))?atual.get(f.id):f),
  ...o.fotos.filter(f=>!antes.has(f.id)&&!novas.has(f.id))].slice(0,MAX_FOTOS);
}
/* o relatório como ficaria agora, sem salvar nada */
function montaRel(s,k){
 const itens=s.itens.filter(i=>i.feito&&i.t.trim());
 const antigo=S.documentos[s.relId],o=antigo?normaliza(structuredClone(antigo)):novo('rel');
 const linha=t=>t.trim().replace(/\s*\n\s*/g,' '),a=assinado(s)?s.assin:null;
 const gerado={clienteNome:s.clienteNome,clienteDoc:s.clienteDoc,clienteEnd:s.clienteEnd,clienteFone:s.clienteFone,clienteEmail:s.clienteEmail,semCliente:!s.clienteNome.trim(),local:s.local,relRef:s.ref,relTitulo:s.titulo.trim()||itens[0]?.t||'',relProblema:s.problema,
  relServicos:itens.map(i=>linha(i.t)+(i.obs.trim()?' - '+linha(i.obs):'')).join('\n'),relMateriais:s.materiais,relDiario:s.notas,fotos:fotosDoRel(s),...structuredClone(s.rel)};
 if(!gerado.data)delete gerado.data;
 const nova=!!a&&a.img!==o.assinCli;
 juntaRel(o,gerado,antigo?s.gerado:null,!!antigo,nova);
 if(nova)o.ed={};
 Object.assign(o,{origem:k,assinCli:a?.img||'',assinCliNome:a?.nome||'',assinCliDoc:a?.doc||'',assinCliData:a?.quando||''});
 /* a assinatura vale para o que está no checklist, que foi o que o contratante viu */
 /* reenviar não revalida um relatório que foi mudado depois de assinado */
 o.assinCliBase=!a?'':!nova&&o.assinCliBase?o.assinCliBase:baseRel({...o,...gerado,ed:{}});
 return{o,gerado};
}
async function geraRelatorio(k){
 const s=pegaServ(k);
 if(!s.itens.some(i=>i.feito&&i.t.trim())){msg('Marque no checklist pelo menos um item feito.');return false}
 const{o,gerado}=montaRel(s,k);
 s.gerado=JSON.stringify(gerado);
 D=o;lsSet(DR,D);
 if(!await carregaFotosRel(o)){msg('Algumas fotos não carregaram. Confira a internet e tente de novo.');return false}
 if(!await salvarDoc())return false;
 s.relId=o.id;pegaServ(k).relId=o.id;return salvaServ(k);
}
/* a prévia é redesenhada sempre que a tela é refeita */
async function desenhaPrevia(){
 const el=$('#chkPrev');if(!el||el.dataset.feito)return;el.dataset.feito=1;
 try{const s=pegaServ(chkAberto),{o}=montaRel(s,chkAberto);
  await carregaFotosRel(o);const tmp=document.createElement('div');await previa(blocos(o),tmp);
  if(el.isConnected)el.replaceChildren(...tmp.children)}
 catch(x){console.error(x);el.textContent='Não consegui montar a prévia. Tente de novo.'}
}
async function abreServ(k){chkAberto=k;chkPasso=1;chkVer=false;chkDet.clear();chkNota.clear();chkGrupos.clear();chkGrupos.add(0);render();scrollTo(0,0);await carregaFotosRel(servicos()[k]);if(chkAberto===k&&tab==='chk'&&chkPasso===2&&!document.activeElement?.matches('input,textarea'))render()}
async function addFotosServ(k,arqs,fase,n){
 const item=pegaServ(k).itens[n]?.id||'';
 for(const a of arqs){
  if(pegaServ(k).fotos.length>=MAX_FOTOS){msg(`Cada obra leva até ${MAX_FOTOS} fotos.`);break}
  try{msg('Enviando foto…');const{img,car,semLocal}=await Carimbo.aplica(await comprimeFoto(a),a),id=uid();if(db)await db.doc('fotos/'+id).set({img});FOTOS[id]=img;pegaServ(k).fotos.push({id,fase,leg:'',item,car});if(await salvaServ(k))msg(Offline.pendente()?'Foto guardada no aparelho. Sobe quando a internet voltar.':'Foto adicionada.'+(semLocal?' Ficou sem localização.':''))}
  catch{msg('Não consegui adicionar uma das fotos.')}
 }
 if(chkAberto===k&&tab==='chk')render();
}
/* gerar pelo checklist não pode tirar da aba Documento o que estava sendo preenchido */
const voltaRascunho=d=>{if(d.id!==D.id){D=d;lsSet(DR,D)}};
const avisaAssin=()=>{if(D.assinCli&&!assinouRel(D))msg('Atenção: o relatório foi ajustado depois da assinatura, por isso sai sem ela.')};
/* "Gerar relatório" na aba Documento: usa o relatório ou o checklist que o serviço já tem */
async function relDoServico(){
 if(mensal(D))return false;
 const k=D.origem||D.id,s=servicos()[k];if(!s)return false;
 const x=S.documentos[s.relId];
 if(x){D=normaliza(structuredClone(x));lsSet(DR,D);tab='doc';render();scrollTo(0,0);msg('Este serviço já tem o relatório '+D.numero+'. Abri ele.');const d=D;await carregaFotosRel(d);if(D===d&&tab==='doc')render();return true}
 if(!feitos(s))return false;
 const antes=D;if(!await geraRelatorio(k)){voltaRascunho(antes);return true}
 tab='doc';render();scrollTo(0,0);msg('Relatório '+D.numero+' criado com o checklist.');return true;
}
const irPasso=n=>{chkPasso=n;chkVer=false;render();scrollTo(0,0)};
async function acaoChk(a,v){
 const k=chkAberto;
 if(a==='chkAbrir'){abreServ(v);return true}
 if(a==='chkLista'){chkAberto='';render();return true}
 if(a==='chkNovoHub'){novoServico();return true}
 if(a==='chkVoltar'){pegaServ(v).oculto=false;await salvaServ(v);render();return true}
 if(!/^chk/.test(a))return false;
 const s=pegaServ(k);if(!s)return true;
 if(a==='chkVer'){chkVer=!chkVer;render();scrollTo(0,0);return true}
 if(a==='chkPasso'){irPasso(+v);if(+v>1){await carregaFotosRel(s);if(chkPasso===2)render()}return true}
 if(a==='chkAssinar'){const c=$('#pad'),nome=$('#chkQuem').value.trim().replace(/\s+/g,' '),doc=$('#chkDocQuem').value.trim();
  if(nome.split(' ').length<2){msg('Escreva o nome completo de quem está assinando.');return true}
  if(doc.replace(/\D/g,'').length<5){msg('Informe o CPF ou o RG de quem está assinando.');return true}
  const img=c.dataset.sujo?recorta(c,c.width,c.height):'';if(!assinOk(img)){msg('Falta a assinatura no quadro.');return true}
  s.assin={img,nome,doc,quando:'Assinado em '+new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}),base:baseServ(s)};
  if(!await salvaServ(k)){pegaServ(k).assin=null;return true}
  const antes=D;if(await geraRelatorio(k))msg('Assinado. Relatório '+D.numero+' salvo.');voltaRascunho(antes);render();return true}
 if(a==='chkEnviar'){
  const antes=D;
  if(!await geraRelatorio(k)){voltaRascunho(antes);return true}
  if(v==='ver'){tab='doc';render();scrollTo(0,0);msg('Relatório '+D.numero+' salvo. Confira à vontade.');avisaAssin()}else{await gera(v);avisaAssin();voltaRascunho(antes)}
  return true}
 if(a==='chkAdd'){const t=$('#chkItem').value.trim();if(!t){msg('Escreva o que foi feito.');return true}somaItens(s,[t])}
 else if(a==='chkChip')somaItens(s,[v]);
 else if(a==='chkAddMed')s.rel.relMed=[...structuredClone(opc(s,'relMed')),{o:'',a:'',d:''}];
 else if(a==='chkRmMed'){const m=structuredClone(opc(s,'relMed'));m.splice(+v,1);s.rel.relMed=m}
 else if(a==='chkMarca')s.itens[v].feito=!s.itens[v].feito;
 else if(a==='chkNota'){chkNota.has(+v)?chkNota.delete(+v):chkNota.add(+v);render();if(chkNota.has(+v))$(`[data-so="${v}"]`)?.focus();return true}
 else if(a==='chkRm'){s.itens.splice(+v,1);chkNota.clear();chkGrupos.clear()}
 else if(a==='chkGrupo'){chkGrupos.has(+v)?chkGrupos.delete(+v):chkGrupos.add(+v);render();return true}
 else if(a==='chkRmFoto')s.fotos.splice(+v,1);
 else if(a==='chkReassinar')s.assin=null;
 else if(a==='chkOcultar'){const b=$('[data-a=chkOcultar]');if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Toque de novo';return true}s.oculto=true;chkAberto=''}
 /* mostra na hora; grava em seguida */
 render();
 salvaServ(k);return true;
}
/* guarda na memória enquanto digita; grava na nuvem ao sair do campo */
const CAMPOS_S=['s','so','sl','op','om'];
document.addEventListener('input',e=>{const t=e.target.dataset;if(!chkAberto||!CAMPOS_S.some(c=>t[c]!==undefined))return;
 const s=pegaServ(chkAberto),v=e.target.value;
 if(t.s!==undefined)s[t.s]=v;else if(t.so!==undefined)s.itens[t.so].obs=v;else if(t.sl!==undefined)s.fotos[t.sl].leg=v;
 else if(t.op!==undefined)s.rel[t.op]=t.op==='semAssin'?e.target.checked:v;
 else{const m=structuredClone(opc(s,'relMed'));m[t.om][t.f]=v;s.rel.relMed=m}});
document.addEventListener('toggle',e=>{const id=e.target.dataset?.det;if(id)e.target.open?chkDet.add(id):chkDet.delete(id)},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='chkItem'){e.preventDefault();$('[data-a=chkAdd]').click()}});
document.addEventListener('change',e=>{const el=e.target,t=el.dataset,k=chkAberto;if(!k)return;
 if((el.id==='chkDoDoc'||el.id==='chkDoCat')&&el.value){const s=pegaServ(k),d=el.id==='chkDoDoc'&&S.documentos[el.value];
  const n=somaItens(s,d?servDoDoc({doc:d,docs:[d]}).itens.map(i=>i.t):[S.itens[el.value]?.desc]);
  render();salvaServ(k);msg(n?(n===1?'1 item adicionado.':n+' itens adicionados.'):'Nada novo para adicionar.')}
 else if(t.sup){const a=[...el.files];el.value='';addFotosServ(k,a,t.sup,+t.si)}
 else if(CAMPOS_S.some(c=>t[c]!==undefined))salvaServ(k)});
