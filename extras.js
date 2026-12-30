'use strict';
/* Relatório de entrega, modalidade mensal, cláusulas próprias e exportação editável (Word e PowerPoint) */
const REL={
 relTestes:'Após a conclusão dos serviços, foram verificados os componentes e o funcionamento do equipamento.',
 relEntrega:'Por meio deste relatório, registramos a conclusão dos serviços descritos, entregues ao cliente.'
};
const extrasPadrao=()=>({apelido:'',modal:'avulso',status:'',relTipo:'Manutenção corretiva',relProblema:'',relSituacao:'Funcionando normalmente',relMed:[],ctrId:'',meses:'12',diaVenc:'10',parcela:'1',clausulas:[],fotos:[],relTitulo:'',relRef:'',relResp:S.empresa?.resp||'',relServicos:'',relMateriais:'',relMedicoes:'',relRecom:'',relDiario:'',...REL});
const EXTRA_TXT=['apelido','relTipo','relProblema','relSituacao','ctrId','meses','diaVenc','parcela','relTitulo','relRef','relResp','relServicos','relMateriais','relMedicoes','relRecom','relDiario','origem','assinCli','assinCliNome','assinCliDoc','assinCliData','assinCliBase','relTestes','relEntrega','local','garantia','valorRec','forma'];
function normalizaExtras(d){
 for(const k of EXTRA_TXT)d[k]=String(d[k]??'');
 if(d.modal!=='mensal')d.modal='avulso';
 d.ed=Object.fromEntries(Object.entries(d.ed||{}).filter(([,v])=>typeof v==='string'));
 if(!['enviado','aprovado','recusado'].includes(d.status))d.status='';
 d.clausulas=Array.isArray(d.clausulas)?d.clausulas.map(c=>({t:String(c?.t??''),x:String(c?.x??'')})):[];
 d.fotos=Array.isArray(d.fotos)?d.fotos.filter(f=>f&&/^[a-z0-9]+$/i.test(f.id)).map(f=>({id:f.id,fase:FASES[f.fase]?f.fase:'durante',leg:String(f.leg??''),serv:String(f.serv??'')})).slice(0,MAX_FOTOS):[];
 d.relMed=Array.isArray(d.relMed)?d.relMed.map(m=>({o:String(m?.o??''),a:String(m?.a??''),d:String(m?.d??'')})):[];
 /* medições digitadas no formato antigo "Item: valor" */
 if(d.relMedicoes){d.relMed.push(...linhas(d.relMedicoes).map(parte).map(([o,v])=>({o,a:'',d:v})));d.relMedicoes=''}
 return d;
}
const FASES={antes:'Antes',durante:'Durante',depois:'Depois'};
const MAX_FOTOS=48;
const nMeses=d=>Math.min(120,Math.max(1,Math.round(num(d.meses))||12));
const diaV=d=>Math.min(28,Math.max(1,Math.round(num(d.diaVenc))||10));
const mensal=d=>d.modal==='mensal'&&['orc','ctr','rec'].includes(d.tipo);

/* ---------- contrato mensal no Financeiro ---------- */
const termos=d=>{if(d.tipo!=='ctr'||d.modal!=='mensal')return null;
 const ini=d.inicio||d.data||hoje();let p=ini.slice(0,8)+String(diaV(d)).padStart(2,'0');if(p<ini)p=mesDia(p,1);
 return{n:nMeses(d),v:total(d),p,num:d.numero,cli:d.semCliente?'':d.clienteNome.trim()}};
async function lancRecentes(){const q=await db.collection('lanc').get();S.lanc=Object.fromEntries(q.docs.map(x=>[x.id,{...x.data()}]))}
async function acaoParcelas(corpo){
 if(!pronto){msg('Aguarde: os dados ainda estão carregando.');throw 0}
 try{const r=await db.parcelas(corpo);await lancRecentes();return r}catch(e){msg(e?.message||'Não foi possível atualizar o Financeiro.');throw e}
}
/* antes = termos já lançados; t = termos atuais (null tira o que ainda está em aberto). Parcela recebida nunca muda. */
async function lancaParcelas(id,antes,t){
 if(!db?.parcelas||JSON.stringify(antes||null)===JSON.stringify(t))return 0;
 await acaoParcelas({contrato:{id,antesN:antes?.n||0,termos:t}});
 return t?.n||0;
}
/* recibo de uma mensalidade dá baixa na parcela, sem lançar o mesmo dinheiro duas vezes */
async function baixaParcela(d){
 if(!db?.parcelas||d.tipo!=='rec'||d.modal!=='mensal'||!d.ctrId)return false;
 const r=await acaoParcelas({recibo:{id:d.id,ctr:d.ctrId,parcela:Math.round(num(d.parcela))||1,valor:r2(num(d.valorRec)),data:d.data||hoje(),num:d.numero}});
 return r.feito;
}

/* fotos do relatório: cada uma é guardada à parte, para não encher a lista de documentos */
const FOTOS={};
/* cada foto é baixada uma vez só, mesmo que duas telas peçam ao mesmo tempo; até 6 juntas */
const baixando={};
const baixaFoto=id=>baixando[id]||=(async()=>{
 try{const x=db?await db.doc('fotos/'+id).get():null,img=x?.exists&&x.data().img;if(fotoOk(img))FOTOS[id]=img}catch{}})().finally(()=>delete baixando[id]);
async function carregaFotosRel(d){
 const falta=d.fotos.filter(f=>!FOTOS[f.id]);
 for(let i=0;i<falta.length;i+=6)await Promise.all(falta.slice(i,i+6).map(f=>baixaFoto(f.id)));
 return d.fotos.every(f=>FOTOS[f.id]);
}
/* backup: as fotos dos relatórios ficam fora dos documentos, então vão junto no arquivo */
async function fotosBackup(){
 const r={};let falta=false;
 for(const d of [...Object.values(S.documentos).filter(d=>d.tipo==='rel'),...Object.values(S.servicos)]){if(!d.fotos?.length)continue;
  if(!await carregaFotosRel(d))falta=true;
  for(const f of d.fotos)if(FOTOS[f.id])r[f.id]=FOTOS[f.id]}
 if(falta)msg('Atenção: algumas fotos não puderam entrar no backup.');
 return r;
}
async function restauraFotos(fotos){
 for(const[id,img]of Object.entries(fotos||{})){if(!/^[a-z0-9]+$/i.test(id)||!fotoOk(img))continue;if(db)await db.doc('fotos/'+id).set({img});FOTOS[id]=img}
}
async function restauraLanc(lanc){
 const ops=Object.entries(lanc||{}).filter(([id,o])=>/^[a-z0-9]+$/i.test(id)&&o&&typeof o==='object').map(([id,o])=>({id,obj:lancLimpo(o)}));
 for(let i=0;i<ops.length;i+=100)await db.lote('lanc',ops.slice(i,i+100),true);
 if(ops.length)await lancRecentes();
}
async function addFotosRel(arqs,fase){
 const d=D;
 for(const a of arqs){
  if(d.fotos.length>=MAX_FOTOS){msg(`O relatório leva até ${MAX_FOTOS} fotos.`);break}
  try{const img=await comprimeFoto(a),id=uid();if(db)await db.doc('fotos/'+id).set({img});FOTOS[id]=img;d.fotos.push({id,fase,leg:''})}
  catch{msg('Não consegui adicionar uma das fotos.')}
 }
 if(D===d){lsSet(DR,D);render()}
}

/* ---------- blocos do relatório ---------- */
/* a assinatura do contratante só sai se o que ele assinou não foi mudado depois */
const baseAssin=(d,campos)=>[...campos.map(k=>String(d[k]||'').trim()),...Object.keys(d.ed||{}).length?[d.ed]:[]];
const BASE_V1=['relTitulo','clienteNome','relServicos','relMateriais','relDiario'];
/* as condições da entrega também fazem parte do que foi assinado */
const BASE_V2=[...BASE_V1,'data','local','relTipo','relRef','relResp','relProblema','relTestes','relRecom','relSituacao','garantia','relEntrega'];
const baseRel2=d=>JSON.stringify({v:2,c:baseAssin(d,BASE_V2),med:d.relMed||[]});
/* as fotos (e as legendas) também fazem parte do que foi assinado */
const baseRel=d=>JSON.stringify({v:3,c:baseAssin(d,BASE_V2),med:d.relMed||[],f:(d.fotos||[]).map(f=>[f.id,f.fase,f.leg||'',f.serv||''])});
/* assinaturas colhidas antes continuam valendo pela regra da época */
const assinouRel=d=>assinOk(d.assinCli)&&(d.assinCliBase===baseRel(d)||d.assinCliBase===baseRel2(d)||d.assinCliBase===JSON.stringify(baseAssin(d,BASE_V1)));
function blocosRel(d,assin){
 const E=S.empresa,B=[];let n=0;const H=t=>B.push(['h',`${++n}. ${t}`]),P=t=>B.push(['p',t]);
 const cliente=d.semCliente?'':d.clienteNome;
 B.push(['title','RELATÓRIO DE ENTREGA DE SERVIÇO'],['sub',`Nº ${d.numero||'(gerado ao salvar)'}  ·  ${d.relTitulo.trim()}`]);
 H('Identificação');
 B.push(['kv',[['Cliente',cliente],['Local',d.local],['Serviço',d.relTitulo],['Tipo',d.relTipo],['Execução',dt(d.data)],['Referência',d.relRef],['Responsável',d.relResp]].filter(x=>x[1]||(d.semCliente&&x[0]!=='Referência'))]);
 if(d.relProblema.trim()){H('Situação encontrada');P(d.relProblema.trim())}
 H('Serviços executados');P(linhas(d.relServicos).map((l,i)=>`${i+1}. ${l.replace(/^\d+[.)]\s*/,'')}`).join('\n'));
 if(linhas(d.relMateriais).length){H('Materiais e peças substituídos');P(linhas(d.relMateriais).map(l=>'• '+l).join('\n'))}
 if(linhas(d.relDiario).length){H('Observações do serviço');P(linhas(d.relDiario).join('\n'))}
 const med=d.relMed.filter(m=>m.o.trim()&&(m.a.trim()||m.d.trim()));
 if(d.relTestes.trim()||med.length){H('Testes e verificações');if(d.relTestes.trim())P(d.relTestes.trim());if(med.length)B.push(['kv',med.map(m=>[m.o.trim(),m.a.trim()&&m.d.trim()?`Antes: ${m.a.trim()}   |   Depois: ${m.d.trim()}`:m.a.trim()?'Antes: '+m.a.trim():m.d.trim()])])}
 if(linhas(d.relRecom).length){H('Recomendações');P(linhas(d.relRecom).map(l=>'• '+l).join('\n'))}
 if(num(d.garantia)){H('Garantia');P(`Garantia de ${num(d.garantia)} dias sobre os serviços executados, contados da entrega, sem prejuízo da garantia legal. Não cobre mau uso, acidentes ou intervenção de terceiros.`)}
 H('Entrega do serviço');if(d.relSituacao)P('Situação do equipamento ou serviço na entrega: '+d.relSituacao.trim().replace(/\.+$/,'').toLowerCase()+'.');P(d.relEntrega.trim()||REL.relEntrega);P(`${E.cidade}, ${dtExt(d.data)}.`);
 /* uma grade por serviço, na ordem antes, durante, depois; duas fotos por linha */
 let nf=0;const comFoto=d.fotos.filter(f=>FOTOS[f.id]),grupos=[...new Set(comFoto.map(f=>f.serv||''))];
 for(const g of grupos){const fs=Object.entries(FASES).flatMap(([k,rot])=>comFoto.filter(f=>(f.serv||'')===g&&f.fase===k).map(f=>[FOTOS[f.id],`Foto ${++nf} (${rot.toLowerCase()})${f.leg.trim()?': '+f.leg.trim():''}`,f.id]));
  if(fs.length)B.push(['fotos',fs,`${++n}. ${g?'Fotos - '+g:grupos.length>1?'Outras fotos':'Registro fotográfico'}`])}
 B.push(['sig',String(E.resp||E.razao).toUpperCase(),'CNPJ '+E.cnpj,assin],assinouRel(d)?['sig',d.assinCliNome,'Recebi o serviço — '+(d.assinCliDoc?'CPF/RG '+d.assinCliDoc+' — ':'')+d.assinCliData.replace('Assinado','assinado'),d.assinCli]:['sig',cliente||'CLIENTE','Recebi o serviço — data: ___/___/_____']);
 return B;
}

/* ---------- telas ---------- */
const areaD=(k,rot,n,ph='')=>`<label>${rot}<textarea data-k="${k}" rows="${n}" placeholder="${ph}">${esc(D[k])}</textarea></label>`;
const telaModal=()=>`<div class="modal row" role="group" aria-label="Modalidade">${[['avulso','Serviço avulso'],['mensal','Mensal (assinatura)']].map(([v,r])=>`<button class="${D.modal===v?'b':'o'}" data-a="modal" data-v="${v}">${r}</button>`).join('')}</div>${D.modal==='mensal'?`<div class="g2">${D.tipo==='rec'?campo('parcela','Mensalidade nº','inputmode="numeric"'):campo('diaVenc','Dia do vencimento (1 a 28)','inputmode="numeric"')}${campo('meses','Duração (meses)','inputmode="numeric"')}</div>${D.tipo==='rec'?'':'<p class="mu">Os valores dos itens abaixo são cobrados a cada mês.</p>'}`:''}`;
const telaClausulas=()=>`<div class="card"><h2>Cláusulas adicionais</h2><p class="mu">Entram no contrato antes do foro, já numeradas.</p>${D.clausulas.map((c,i)=>`<div class="item"><label>Título<input data-cl="${i}" data-f="t" value="${esc(c.t)}" placeholder="ex.: Confidencialidade"></label><label>Texto<textarea data-cl="${i}" data-f="x" rows="4">${esc(c.x)}</textarea></label><button class="o del" data-a="rmCl" data-v="${i}">Remover cláusula</button></div>`).join('')}<div class="row" style="margin-top:8px"><button class="o" data-a="addCl">+ Cláusula</button></div></div>`;
const TIPOS_SERV=['Manutenção corretiva','Manutenção preventiva','Instalação','Reforma ou adequação','Fornecimento de materiais'];
const SITUACOES=['Funcionando normalmente','Funcionando com ressalvas','Aguardando peça','Serviço concluído'];
const RAPIDOS=['Higienização geral','Inspeção dos componentes','Verificação das conexões elétricas','Substituição de peças','Testes de funcionamento'];
const escolha=(k,rot,ops)=>`<label>${rot}<select data-k="${k}">${[...new Set([...ops,D[k]].filter(Boolean))].map(o=>`<option${D[k]===o?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
/* lista de um item por linha: cada item no seu campo */
const listaRel=(k,ph,mais)=>`<div class="linhas">${(D[k]?D[k].split('\n'):['']).map((v,i)=>`<div class="linha"><input data-lin="${k}" value="${esc(v)}" placeholder="${ph}" aria-label="${ph} ${i+1}"><button class="o del" data-a="rmLin" data-v="${k}:${i}" aria-label="Remover item ${i+1}">×</button></div>`).join('')}</div><button class="o" data-a="addLin" data-v="${k}">${mais}</button>`;
function telaRel(){
 const base=Object.entries(S.documentos).filter(([,x])=>(x.tipo==='orc'||x.tipo==='ctr')&&x.numero).sort((a,b)=>b[1].numero.localeCompare(a[1].numero));
 const fotosDaFase=k=>D.fotos.map((f,i)=>[f,i]).filter(([f])=>f.fase===k);
 return`<div class="card"><h2>1. O serviço</h2>${base.length?`<label>Puxar de um orçamento ou contrato salvo<select id="relBase"><option value="">Escolher…</option>${base.map(([id,x])=>`<option value="${esc(id)}">${esc(x.numero+' · '+(x.clienteNome||'sem cliente'))}</option>`).join('')}</select></label>`:''}${campo('relTitulo','Qual foi o serviço','placeholder="ex.: Manutenção da câmara frigorífica"')}${escolha('relTipo','Tipo de serviço',TIPOS_SERV)}${campo('local','Local','placeholder="ex.: Cozinha do hospital"')}<div class="g2">${campo('relRef','Referência')}${campo('relResp','Responsável técnico')}</div>${areaD('relProblema','O que foi encontrado ou relatado pelo cliente',3,'ex.: A câmara não estava atingindo a temperatura')}</div>
 <div class="card"><h2>2. O que foi feito</h2><p class="mu">Toque para adicionar ou escreva abaixo.</p><div class="chips">${RAPIDOS.map(r=>`<button class="o" data-a="chip" data-v="${r}">+ ${r}</button>`).join('')}</div>${listaRel('relServicos','Serviço executado','+ Outro serviço')}<h3>Peças e materiais trocados</h3>${listaRel('relMateriais','ex.: Resistência de degelo, 2 un','+ Outra peça')}${areaD('relDiario','Observações do serviço',3)}</div>
 <div class="card"><h2>3. Fotos</h2><p class="mu">Coloque cada foto no grupo certo e diga o que ela mostra.</p>${Object.entries(FASES).map(([k,rot])=>`<div class="fase"><h3>${rot}</h3><div class="fotos">${fotosDaFase(k).map(([f,i])=>`<figure>${FOTOS[f.id]?`<img src="${FOTOS[f.id]}" alt="${rot}: foto ${i+1}">`:'<p class="mu">Carregando foto…</p>'}${f.serv?`<p class="mu">${esc(f.serv)}</p>`:''}<input data-leg="${i}" value="${esc(f.leg)}" placeholder="O que a foto mostra" aria-label="Descrição da foto ${i+1}"><select data-fase="${i}" aria-label="Momento da foto ${i+1}">${Object.entries(FASES).map(([v,r])=>`<option value="${v}"${f.fase===v?' selected':''}>${r}</option>`).join('')}</select><button class="o del" data-a="rmFoto" data-v="${i}">Tirar foto</button></figure>`).join('')}</div><label class="o envia">+ Foto de ${rot.toLowerCase()}<input type="file" data-up="${k}" accept="image/*" multiple></label></div>`).join('')}</div>
 <div class="card"><h2>4. Testes e medições</h2>${areaD('relTestes','O que foi testado',3)}<h3>Medições</h3>${D.relMed.map((m,i)=>`<div class="item"><label>O que foi medido<input data-med="${i}" data-f="o" value="${esc(m.o)}" placeholder="ex.: Corrente do compressor"></label><div class="g2"><label>Antes<input data-med="${i}" data-f="a" value="${esc(m.a)}"></label><label>Depois<input data-med="${i}" data-f="d" value="${esc(m.d)}" placeholder="ex.: 8,8 A"></label></div><button class="o del" data-a="rmMed" data-v="${i}">Remover medição</button></div>`).join('')}<button class="o" data-a="addMed">+ Medição</button></div>
 <div class="card"><h2>5. Entrega</h2>${escolha('relSituacao','Como ficou na entrega',SITUACOES)}<h3>Recomendações ao cliente</h3>${listaRel('relRecom','ex.: Limpeza preventiva a cada 3 meses','+ Outra recomendação')}${campo('garantia','Garantia (dias)','inputmode="numeric"')}${areaD('relEntrega','Texto de entrega',3)}</div>`;
}
const linhasDe=k=>D[k]?D[k].split('\n'):[''];
function acaoRel(a,v){
 if(a==='addLin'){D[v]=[...linhasDe(v),''].join('\n')}
 else if(a==='rmLin'){const[k,i]=v.split(':'),l=linhasDe(k);l.splice(+i,1);D[k]=l.join('\n')}
 else if(a==='chip'){if(!linhasDe('relServicos').includes(v))D.relServicos=[...linhasDe('relServicos').filter(x=>x.trim()),v].join('\n')}
 else if(a==='addMed')D.relMed.push({o:'',a:'',d:''});
 else if(a==='rmMed')D.relMed.splice(+v,1);
 else return false;
 lsSet(DR,D);render();
 if(a==='addLin')[...document.querySelectorAll(`[data-lin="${v}"]`)].at(-1)?.focus();
 return true;
}
/* preenche o relatório com o que já está no orçamento ou contrato */
function puxaBase(id){
 const x=S.documentos[id];if(!x)return;
 const its=cat=>usados(x).filter(i=>i.cat===cat).map(i=>i.desc.trim()).join('\n');
 Object.assign(D,{clienteNome:x.clienteNome,clienteDoc:x.clienteDoc,clienteEnd:x.clienteEnd,clienteFone:x.clienteFone,clienteEmail:x.clienteEmail,semCliente:x.semCliente,relRef:x.numero,relServicos:its('servico'),relMateriais:its('insumo'),local:x.local||D.local,relTitulo:D.relTitulo||its('servico').split('\n')[0]});
 lsSet(DR,D);render();
}
document.addEventListener('input',e=>{const t=e.target.dataset;
 if(t.cl!==undefined)D.clausulas[t.cl][t.f]=e.target.value;else if(t.med!==undefined)D.relMed[t.med][t.f]=e.target.value;else if(t.lin!==undefined)D[t.lin]=[...document.querySelectorAll(`[data-lin="${t.lin}"]`)].map(x=>x.value).join('\n');else if(t.leg!==undefined)D.fotos[t.leg].leg=e.target.value;else return;lsSet(DR,D)});
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset.up){const a=[...t.files];t.value='';addFotosRel(a,t.dataset.up)}
 else if(t.dataset.fase!==undefined){D.fotos[t.dataset.fase].fase=t.value;lsSet(DR,D);render()}
 else if(t.id==='relBase'&&t.value)puxaBase(t.value)});

/* ---------- Word e PowerPoint ---------- */
const libs={};
const lib=(arq,nome)=>libs[arq]||(libs[arq]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=arq;s.onload=()=>ok(window[nome]);s.onerror=()=>{delete libs[arq];s.remove();no(new Error('lib'))};document.head.append(s)}));
const bytes=u=>Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),c=>c.charCodeAt(0));

async function wordDoc(B){
 const X=await lib('docx.umd.js','docx'),A=window.ASSETS,E=S.empresa,K=coresMarca(),AZUL=K.meio.slice(1),NAVY=K.m2.slice(1),CREME=K.creme.slice(1),LINHA=K.linha.slice(1);
 const W=9640,t=(text,o={})=>new X.TextRun({text:String(text),...o}),P=(runs,o={})=>new X.Paragraph({children:[].concat(runs),...o});
 const img=async(src,maxW,maxH)=>{const i=await carrega(src),k=Math.min(maxW/i.width,maxH/i.height);return new X.ImageRun({type:src.startsWith('data:image/png')?'png':'jpg',data:bytes(src),transformation:{width:Math.round(i.width*k),height:Math.round(i.height*k)}})};
 const sem={style:X.BorderStyle.NONE,size:0,color:'FFFFFF'},fio={style:X.BorderStyle.SINGLE,size:4,color:LINHA};
 const cel=(filhos,w,o={})=>new X.TableCell({children:[].concat(filhos),width:{size:w,type:X.WidthType.DXA},margins:{top:60,bottom:60,left:100,right:100},...o});
 const tabela=(larguras,linhasT,borda=fio)=>new X.Table({width:{size:larguras.reduce((a,b)=>a+b),type:X.WidthType.DXA},columnWidths:larguras,borders:{top:borda,bottom:borda,left:sem,right:sem,insideHorizontal:borda,insideVertical:sem},rows:linhasT});
 const fundo={shading:{fill:CREME,type:X.ShadingType.CLEAR,color:'auto'}},dir={alignment:X.AlignmentType.RIGHT},centro={alignment:X.AlignmentType.CENTER};
 const corpo=[],sigs=[];let colar=false; /* do fecho em diante, tudo vai junto com as assinaturas */
 const assinaturas=async()=>{if(!sigs.length)return;const col=sigs.length>1?2:1,lin=[];
  for(let i=0;i<sigs.length;i+=col){const cs=[];for(const[nome,papel,assin]of sigs.slice(i,i+col))
    cs.push(cel([P(assin?await img(assin,220,80):t(''),{...centro,keepNext:true,keepLines:true,spacing:{before:assin?200:700}}),P(t(nome,{bold:true,size:20}),{...centro,keepNext:true,border:{top:{style:X.BorderStyle.SINGLE,size:6,color:'1B2430',space:4}},indent:{left:250,right:250}}),P(t(String(papel).toUpperCase(),{bold:true,size:16,color:AZUL}),{...centro,keepNext:i+col<sigs.length})],W/col));
   while(cs.length<col)cs.push(cel(P(t('')),W/col));lin.push(new X.TableRow({cantSplit:true,children:cs}))}
  corpo.push(P(t(''),{keepNext:true}),tabela(Array(col).fill(W/col),lin,sem))
  sigs.length=0};
 for(const[k,a,b,c]of B){
  if(k==='sig'){sigs.push([a,b,c]);continue}
  if(k==='junto'){colar=true;continue}
  if(k==='quebra'){colar=false;await assinaturas();corpo.push(P(new X.PageBreak()));continue}
  if(k==='dir'){corpo.push(P(t(a,{italics:true}),{...dir,spacing:{after:200}}));continue}
  if(k==='title')corpo.push(P(t(a,{bold:true,size:34,color:NAVY}),centro));
  else if(k==='sub')corpo.push(P(t(a,{italics:true,size:21,color:'646C78'}),{...centro,spacing:{after:200}}));
  else if(k==='h')corpo.push(P(t(a.toUpperCase(),{bold:true,size:21,color:AZUL}),{keepNext:true,spacing:{before:200,after:100}}));
  else if(k==='p')for(const l of a.split('\n'))corpo.push(P(t(l),{keepNext:colar,alignment:X.AlignmentType.JUSTIFIED,spacing:{after:80}}));
  else if(k==='kv')corpo.push(tabela([2300,W-2300],a.map(([r,v])=>new X.TableRow({children:[cel(P(t(r.toUpperCase(),{bold:true,size:16,color:AZUL})),2300,fundo),cel(P(t(v)),W-2300)]}))));
  else if(k==='dest')corpo.push(P(t(a,{bold:true,size:40,color:NAVY}),dir));
  else if(k==='t'){const w=[600,4840,1000,1600,1600],lin=(r,cab)=>new X.TableRow({tableHeader:cab,cantSplit:true,children:r.map((v,i)=>cel(P(t(v,cab?{bold:true,size:17,color:AZUL}:{}),i>2?dir:{}),w[i],cab?fundo:{}))});
   corpo.push(tabela(w,[lin(['Nº','DESCRIÇÃO','QTD','UNIT.','TOTAL'],true),...a.map(r=>lin(r))]))}
  else if(k==='tot')for(const[r,v]of a){const T=r.startsWith('TOTAL');corpo.push(P(t(`${r}:  ${v}`,{bold:T,size:T?26:21,color:T?NAVY:'646C78'}),dir))}
  else if(k==='fotos'){const cels=[];for(const[i,[src,leg]]of a.entries()){const fim={...centro,keepNext:i>=a.length-(a.length%2||2)};cels.push(cel([P(await img(src,290,230),{...centro,keepNext:true}),P(t(leg,{size:18,italics:true}),fim)],W/2))}
   const lin=[];for(let i=0;i<cels.length;i+=2)lin.push(new X.TableRow({cantSplit:true,children:[cels[i],cels[i+1]||cel(P(t('')),W/2)]}));
   corpo.push(P(t(b.toUpperCase(),{bold:true,size:21,color:AZUL}),{keepNext:true,spacing:{before:200,after:100}}),tabela([W/2,W/2],lin,sem))}
 }
 await assinaturas();
 const rod=s=>P(t(s,{size:16,color:'646C78'}),centro);
 const doc=new X.Document({styles:{default:{document:{run:{font:'Garamond',size:23,color:'1B2430'}}}},sections:[{
  properties:{page:{size:{width:11906,height:16838},margin:{top:2100,bottom:1500,left:1133,right:1133,header:400,footer:400}}},
  headers:{default:new X.Header({children:[P(await img(A.logo,620,120),{...centro,border:{bottom:{style:X.BorderStyle.DOUBLE,size:8,color:NAVY,space:6}}})]})},
  footers:{default:new X.Footer({children:[rod(`${E.fantasia}  ·  CNPJ ${E.cnpj}  ·  PIX ${E.pix}`),rod([E.email,'WhatsApp '+E.fone,E.endereco,E.cidade].filter(Boolean).join('  ·  '))]})},
  children:corpo}]});
 return X.Packer.toBlob(doc);
}

/* mesmos slides do PDF, com textos e caixas editáveis */
async function pptxSlides(d){
 const P=await lib('pptxgen.bundle.js','PptxGenJS'),{ops,links}=await desenhaSlides(d),p=new P(),I=v=>v/120;
 p.defineLayout({name:'W',width:SW/120,height:SH/120});p.layout='W';
 ops.forEach((lista,n)=>{
  const s=p.addSlide();
  for(const o of lista){
   const pos={x:I(o.x),y:I(o.y),w:I(o.w),h:I(o.h)},cor=String(o.cor||'').replace('#','');
   if(o.k==='bg')s.background={color:cor};
   else if(o.k==='r')s.addShape(o.r?p.ShapeType.roundRect:p.ShapeType.rect,{...pos,fill:{color:cor},line:{color:cor},...(o.r?{rectRadius:Math.min(.5,o.r/Math.min(o.w,o.h))}:{})});
   else if(o.k==='e')s.addShape(p.ShapeType.ellipse,{...pos,fill:{color:cor},line:{color:cor}});
   else if(o.k==='i')s.addImage({...pos,data:o.src});
   else s.addText(o.t,{...pos,fontSize:Math.round(o.s*.6*10)/10,bold:o.b>=600,color:cor,fontFace:o.serif?'Garamond':'Calibri',align:o.al,valign:'top',margin:0,fit:'shrink',...(o.lh?{lineSpacing:Math.round(o.s*o.lh*.6)}:{})});
  }
  for(const[x,y,w,h,url]of links[n])s.addShape(p.ShapeType.rect,{x:I(x),y:I(y),w:I(w),h:I(h),fill:{color:'FFFFFF',transparency:100},line:{color:'FFFFFF',transparency:100},hyperlink:{url}});
 });
 return p.write({outputType:'blob'});
}

/* ---------- acompanhamento de orçamentos ---------- */
const SITUACAO={'':'Em aberto',enviado:'Enviado',aprovado:'Aprovado',recusado:'Recusado'};
const somaDias=(data,n)=>{const d=new Date(data+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const validoAte=d=>somaDias(d.data||hoje(),Math.round(num(d.validade))||15);
const emAberto=d=>d.tipo==='orc'&&(!d.status||d.status==='enviado');
const vencido=d=>emAberto(d)&&validoAte(d)<hoje();
const valorOrc=d=>r2(total(d)*(d.modal==='mensal'?nMeses(d):1));
async function marcaSituacao(id,status){
 if(db){const q=await db.collection('documentos').get();q.docs.forEach(x=>S.documentos[x.id]=normaliza({...x.data()}))}
 const d=S.documentos[id];if(!d)return;
 await gravar('documentos',id,{...structuredClone(d),status});
 if(D.id===id){D.status=status;lsSet(DR,D)}
}
const foneZap=f=>{const n=String(f||'').replace(/\D/g,'');return!n?'':n.length<=11?'55'+n:n};
const foneDe=d=>foneZap(d.clienteFone||Object.values(S.clientes).find(c=>c.nome.trim().toLowerCase()===d.clienteNome.trim().toLowerCase())?.fone);
const linkZap=(fone,texto)=>`https://wa.me/${fone}?text=${encodeURIComponent(texto)}`;
function textoEnvio(d){
 const E=S.empresa,nome=d.semCliente?'':d.clienteNome.trim(),oi=`Olá${nome?', '+nome:''}! Tudo bem?\nAqui é da ${E.fantasia} Serviços & Insumos.`;
 const its=usados(d).map(i=>i.desc.trim()),que=its.slice(0,3).join(', ')+(its.length>3?' e outros itens':'');
 const valor=d.modal==='mensal'?`${brl(total(d))} por mês, durante ${nMeses(d)} meses`:brl(total(d));
 const corpo={
  pro:()=>`Segue a proposta técnica e comercial ${d.numero} referente a: ${d.proRef.trim().replace(/\.+$/,'')}.\nValor: ${brl(num(d.proValor))}${d.modal==='mensal'?' por mês':''}.\n\nQualquer dúvida, é só me chamar.`,
  orc:()=>`Segue o orçamento ${d.numero} referente a: ${que}.\nValor: ${valor}.\nVálido até ${dt(validoAte(d))}.\n\nQualquer dúvida, é só me chamar. Estando de acordo, me confirme por aqui para combinarmos o serviço.`,
  ctr:()=>`Segue o contrato ${d.numero} referente a: ${que}.\nValor: ${valor}.\n\nConfira com calma e, estando tudo certo, me devolva assinado.`,
  rec:()=>`Segue o recibo ${d.numero}, no valor de ${brl(num(d.valorRec))}, referente a ${d.refRec.trim().replace(/\.+$/,'')}.`,
  rel:()=>`Segue o relatório de entrega ${d.numero}: ${d.relTitulo.trim()}.\nNele estão os serviços executados e o registro do que foi feito.`,
  apr:()=>`Segue a nossa apresentação${d.aprServico.trim()?' sobre '+d.aprServico.trim():''}. Posso preparar um orçamento sem compromisso.`
 }[d.tipo]();
 return`${oi}\n\n${corpo}\n\nObrigado pela confiança!\n${E.resp||E.fantasia}`;
}
/* o PDF é gerado antes: o celular só abre o compartilhamento logo depois do toque */
function telaEnvio(d,blob,nome){
 const arq=new File([blob],nome,{type:'application/pdf'}),anexa=!!navigator.canShare?.({files:[arq]}),fone=foneDe(d),x=document.createElement('dialog');x.id='hub';
 x.innerHTML=`<div class="hub-topo"><h2>Enviar pelo WhatsApp</h2><button type="button" class="o" data-h="fechar">Fechar</button></div><div class="hub-lista"><label>Mensagem (pode editar)<textarea id="zTxt" rows="11">${esc(textoEnvio(d))}</textarea></label><p class="mu">${anexa?'Escolha o WhatsApp e o contato. Se o texto não aparecer junto do arquivo, é só colar: ele já fica copiado.':'Neste aparelho o PDF é baixado e a conversa abre com o texto. Anexe o arquivo na conversa.'}</p></div><button type="button" class="b" data-h="pdf">${anexa?'Enviar PDF com a mensagem':'Baixar PDF e abrir conversa'}</button>${anexa&&fone?'<button type="button" class="o" data-h="texto">Abrir a conversa do cliente só com o texto</button>':''}`;
 document.body.append(x);x.addEventListener('close',()=>x.remove());
 const feito=async()=>{if(d.tipo==='orc'&&!S.documentos[d.id]?.status)try{await marcaSituacao(d.id,'enviado')}catch{}x.close();render()};
 x.addEventListener('click',async e=>{
  const h=e.target.closest('[data-h]')?.dataset.h;if(!h)return;if(h==='fechar'){x.close();return}
  const texto=$('#zTxt',x).value;
  if(h==='texto'){window.open(linkZap(fone,texto),'_blank','noopener');await feito();return}
  if(anexa){navigator.clipboard?.writeText(texto).catch(()=>{});
   try{await navigator.share({files:[arq],text:texto})}catch(err){if(err.name!=='AbortError')msg('Não consegui abrir o compartilhamento. Gere o PDF e anexe na conversa.');return}}
  else{window.open(linkZap(fone,texto),'_blank','noopener');await baixar(nome,blob)}
  await feito();
 });
 x.showModal();
}
function resumoOrc(){
 const o=Object.values(S.documentos).filter(d=>d.tipo==='orc');if(!o.length)return'';
 const linha=(r,f)=>{const l=o.filter(f);return`<div class="lst"><span>${r} (${l.length})</span><b>${brl(r2(l.reduce((a,d)=>a+valorOrc(d),0)))}</b></div>`};
 return`<div class="card"><h2>Orçamentos</h2>${linha('Em aberto',emAberto)}${linha('Vencidos sem resposta',vencido)}${linha('Aprovados',d=>d.status==='aprovado')}${linha('Recusados',d=>d.status==='recusado')}</div>`;
}
function situacaoHtml(id,d){
 if(d.tipo!=='orc')return'';
 const f=foneDe(d),cobra=`Olá${d.semCliente||!d.clienteNome?'':', '+d.clienteNome.trim()}! Aqui é da ${S.empresa.fantasia}. Passando para saber se você conseguiu ver o orçamento ${d.numero}, no valor de ${brl(total(d))}${d.modal==='mensal'?' por mês':''}. Posso ajudar em alguma dúvida?`;
 const ap=d.aprovacao,registro=ap?`<div class="mu">Cliente aprovou: ${esc(ap.nome)}, ${new Date(ap.quando).toLocaleDateString('pt-BR')}, ${brl(ap.total)}${ap.alterado?'. O orçamento mudou depois: peça nova aprovação.':''}</div>`:'';
 return`${registro}<div class="sit"><span class="tag ${d.status==='aprovado'?'ok':vencido(d)||d.status==='recusado'?'ruim':''}">${vencido(d)?'Vencido':SITUACAO[d.status]}</span><select data-st="${esc(id)}" aria-label="Situação do orçamento ${esc(d.numero)}">${Object.entries(SITUACAO).map(([k,v])=>`<option value="${k}"${d.status===k?' selected':''}>${v}</option>`).join('')}</select>${emAberto(d)&&f?`<a class="o zap" href="${esc(linkZap(f,cobra))}" target="_blank" rel="noopener">Cobrar resposta</a>`:''}</div>`;
}
document.addEventListener('change',async e=>{const id=e.target.dataset.st;if(!id)return;try{await marcaSituacao(id,e.target.value)}catch{}render()});
