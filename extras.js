'use strict';
/* Relatório de entrega, modalidade mensal, cláusulas próprias e exportação editável (Word e PowerPoint) */
const REL={
 relTestes:'Após a conclusão dos serviços, foram verificados os componentes e o funcionamento do equipamento.',
 relEntrega:'Por meio deste relatório, registramos a conclusão dos serviços descritos, entregues ao cliente.'
};
const extrasPadrao=()=>({modal:'avulso',status:'',ctrId:'',meses:'12',diaVenc:'10',parcela:'1',clausulas:[],fotos:[],relTitulo:'',relRef:'',relResp:S.empresa?.resp||'',relServicos:'',relMateriais:'',relMedicoes:'',relRecom:'',...REL});
const EXTRA_TXT=['ctrId','meses','diaVenc','parcela','relTitulo','relRef','relResp','relServicos','relMateriais','relMedicoes','relRecom','relTestes','relEntrega','local','garantia','valorRec','forma'];
function normalizaExtras(d){
 for(const k of EXTRA_TXT)d[k]=String(d[k]??'');
 if(d.modal!=='mensal')d.modal='avulso';
 if(!['enviado','aprovado','recusado'].includes(d.status))d.status='';
 d.clausulas=Array.isArray(d.clausulas)?d.clausulas.map(c=>({t:String(c?.t??''),x:String(c?.x??'')})):[];
 d.fotos=Array.isArray(d.fotos)?d.fotos.filter(f=>f&&/^[a-z0-9]+$/i.test(f.id)).map(f=>({id:f.id,leg:String(f.leg??'')})).slice(0,8):[];
 return d;
}
const nMeses=d=>Math.min(120,Math.max(1,Math.round(num(d.meses))||12));
const diaV=d=>Math.min(28,Math.max(1,Math.round(num(d.diaVenc))||10));
const mensal=d=>d.modal==='mensal'&&['orc','ctr','rec'].includes(d.tipo);

/* ---------- contrato mensal no Financeiro ---------- */
const termos=d=>{if(d.tipo!=='ctr'||d.modal!=='mensal')return null;
 const ini=d.inicio||d.data||hoje();let p=ini.slice(0,8)+String(diaV(d)).padStart(2,'0');if(p<ini)p=mesDia(p,1);
 return{n:nMeses(d),v:total(d),p,num:d.numero,cli:d.semCliente?'':d.clienteNome.trim()}};
const idParcela=(id,i)=>id+'m'+i;
async function lancRecentes(){if(db){const q=await db.collection('lanc').get();S.lanc=Object.fromEntries(q.docs.map(x=>[x.id,{...x.data()}]))}}
async function gravarLancs(ops){const e=Object.entries(ops);for(let i=0;i<e.length;i+=100)await gravarVarios('lanc',Object.fromEntries(e.slice(i,i+100)))}
/* antes = termos já lançados; t = termos atuais (null tira o que ainda está em aberto). Parcela recebida nunca muda. */
async function lancaParcelas(id,antes,t){
 if(JSON.stringify(antes||null)===JSON.stringify(t))return 0;
 await lancRecentes();const ops={};let n=0;
 for(let i=1;i<=Math.max(antes?.n||0,t?.n||0);i++){
  const k=idParcela(id,i),l=S.lanc[k];
  if(!t||i>t.n){if(l&&!l.pago)ops[k]=null;continue}
  if(l?.pago||(!l&&antes&&i<=antes.n))continue; /* recebida, ou apagada à mão */
  const jaPago=l&&antes?Math.max(0,r2(antes.v-num(l.valor))):0,falta=r2(t.v-jaPago),data=mesDia(t.p,i-1);
  if(falta<=0){if(l)ops[k]=null;continue}
  ops[k]=lancLimpo({desc:`${t.num} · mensalidade ${i}/${t.n}`,valor:paraCentavos(falta),data,venc:data,cliente:t.cli,cat:'Serviço'});n++;
 }
 await gravarLancs(ops);return n;
}
/* recibo de uma mensalidade dá baixa na parcela, sem lançar o mesmo dinheiro duas vezes */
async function baixaParcela(d){
 if(d.tipo!=='rec'||d.modal!=='mensal'||!d.ctrId)return false;
 await lancRecentes();
 const k=idParcela(d.ctrId,Math.round(num(d.parcela))||1),p=S.lanc[k],v=r2(num(d.valorRec));if(!p)return false;
 if(S.lanc[d.id])return true; /* pagamento parcial já registrado por este recibo */
 const meu=p.desc.endsWith(' · '+d.numero),pago={...p,valor:paraCentavos(v),data:d.data,pago:true,desc:p.desc+(meu?'':' · '+d.numero)};
 if(p.pago){if(meu)await gravar('lanc',k,lancLimpo(pago));return true}
 if(v>=r2(num(p.valor)))await gravar('lanc',k,lancLimpo(pago));
 else await gravarLancs({[d.id]:lancLimpo(pago),[k]:{...p,valor:paraCentavos(r2(num(p.valor)-v))}});
 return true;
}

/* fotos do relatório: cada uma é guardada à parte, para não encher a lista de documentos */
const FOTOS={};
async function carregaFotosRel(d){
 for(const f of d.fotos){if(FOTOS[f.id])continue;
  try{const x=db?await db.doc('fotos/'+f.id).get():null,img=x?.exists&&x.data().img;if(fotoOk(img))FOTOS[f.id]=img}catch{}}
 return d.fotos.every(f=>FOTOS[f.id]);
}
async function addFotosRel(arqs){
 const d=D;
 for(const a of arqs){
  if(d.fotos.length>=8){msg('O relatório leva até 8 fotos.');break}
  try{const img=await comprimeFoto(a),id=uid();if(db)await db.doc('fotos/'+id).set({img});FOTOS[id]=img;d.fotos.push({id,leg:''})}
  catch{msg('Não consegui adicionar uma das fotos.')}
 }
 if(D===d){lsSet(DR,D);render()}
}

/* ---------- blocos do relatório ---------- */
function blocosRel(d,assin){
 const E=S.empresa,B=[];let n=0;const H=t=>B.push(['h',`${++n}. ${t}`]),P=t=>B.push(['p',t]);
 const cliente=d.semCliente?'':d.clienteNome;
 B.push(['title','RELATÓRIO DE ENTREGA DE SERVIÇO'],['sub',`Nº ${d.numero||'(gerado ao salvar)'}  ·  ${d.relTitulo.trim()}`]);
 H('Identificação');
 B.push(['kv',[['Cliente',cliente],['Local',d.local],['Serviço',d.relTitulo],['Execução',dt(d.data)],['Referência',d.relRef],['Responsável',d.relResp]].filter(x=>d.semCliente?!['Referência'].includes(x[0])||x[1]:x[1])]);
 H('Serviços executados');P(linhas(d.relServicos).map((l,i)=>`${i+1}. ${l.replace(/^\d+[.)]\s*/,'')}`).join('\n'));
 if(linhas(d.relMateriais).length){H('Materiais e peças substituídos');P(linhas(d.relMateriais).map(l=>'• '+l).join('\n'))}
 const med=linhas(d.relMedicoes).map(parte);
 if(d.relTestes.trim()||med.length){H('Testes e verificações');if(d.relTestes.trim())P(d.relTestes.trim());if(med.length)B.push(['kv',med])}
 if(linhas(d.relRecom).length){H('Recomendações');P(linhas(d.relRecom).map(l=>'• '+l).join('\n'))}
 if(num(d.garantia)){H('Garantia');P(`Garantia de ${num(d.garantia)} dias sobre os serviços executados, contados da entrega, sem prejuízo da garantia legal. Não cobre mau uso, acidentes ou intervenção de terceiros.`)}
 H('Entrega do serviço');P(d.relEntrega.trim()||REL.relEntrega);P(`${E.cidade}, ${dtExt(d.data)}.`);
 const fs=d.fotos.filter(f=>FOTOS[f.id]).map(f=>[FOTOS[f.id],f.leg,f.id]);
 if(fs.length)B.push(['fotos',fs,`${++n}. Registro fotográfico`]);
 B.push(['sig',String(E.resp||E.razao).toUpperCase(),'CNPJ '+E.cnpj,assin],['sig',cliente||'CLIENTE','Recebi o serviço — data: ___/___/_____']);
 return B;
}

/* ---------- telas ---------- */
const areaD=(k,rot,n,ph='')=>`<label>${rot}<textarea data-k="${k}" rows="${n}" placeholder="${ph}">${esc(D[k])}</textarea></label>`;
const telaModal=()=>`<div class="modal row" role="group" aria-label="Modalidade">${[['avulso','Serviço avulso'],['mensal','Mensal (assinatura)']].map(([v,r])=>`<button class="${D.modal===v?'b':'o'}" data-a="modal" data-v="${v}">${r}</button>`).join('')}</div>${D.modal==='mensal'?`<div class="g2">${D.tipo==='rec'?campo('parcela','Mensalidade nº','inputmode="numeric"'):campo('diaVenc','Dia do vencimento (1 a 28)','inputmode="numeric"')}${campo('meses','Duração (meses)','inputmode="numeric"')}</div>${D.tipo==='rec'?'':'<p class="mu">Os valores dos itens abaixo são cobrados a cada mês.</p>'}`:''}`;
const telaClausulas=()=>`<div class="card"><h2>Cláusulas adicionais</h2><p class="mu">Entram no contrato antes do foro, já numeradas.</p>${D.clausulas.map((c,i)=>`<div class="item"><label>Título<input data-cl="${i}" data-f="t" value="${esc(c.t)}" placeholder="ex.: Confidencialidade"></label><label>Texto<textarea data-cl="${i}" data-f="x" rows="4">${esc(c.x)}</textarea></label><button class="o del" data-a="rmCl" data-v="${i}">Remover cláusula</button></div>`).join('')}<div class="row" style="margin-top:8px"><button class="o" data-a="addCl">+ Cláusula</button></div></div>`;
function telaRel(){
 return`<div class="card"><h2>Serviço entregue</h2>${campo('relTitulo','Serviço','placeholder="ex.: Manutenção corretiva da câmara frigorífica"')}${campo('local','Local')}<div class="g2">${campo('relRef','Referência (orçamento ou contrato)')}${campo('relResp','Responsável técnico')}</div>${areaD('relServicos','Serviços executados (um por linha)',7,'Higienização geral do equipamento')}${areaD('relMateriais','Materiais e peças substituídos (um por linha)',3,'Resistência de degelo, 2 unidades')}</div>
 <div class="card"><h2>Testes e entrega</h2>${areaD('relTestes','Testes e verificações',3)}${areaD('relMedicoes','Medições (uma por linha, Item: valor)',3,'Corrente do compressor: 8,8 A')}${areaD('relRecom','Recomendações ao cliente (uma por linha)',3,'Fazer limpeza preventiva a cada 3 meses')}${campo('garantia','Garantia (dias)','inputmode="numeric"')}${areaD('relEntrega','Texto de entrega',3)}</div>
 <div class="card"><h2>Registro fotográfico</h2><div class="fotos">${D.fotos.map((f,i)=>`<figure>${FOTOS[f.id]?`<img src="${FOTOS[f.id]}" alt="Foto ${i+1}">`:'<p class="mu">Carregando foto…</p>'}<input data-leg="${i}" value="${esc(f.leg)}" placeholder="Legenda: antes, depois…" aria-label="Legenda da foto ${i+1}"><button class="o del" data-a="rmFoto" data-v="${i}">Tirar foto</button></figure>`).join('')}</div><label>Adicionar fotos (até 8)<input type="file" id="relFotos" accept="image/*" multiple></label></div>`;
}
document.addEventListener('input',e=>{const t=e.target.dataset;
 if(t.cl!==undefined)D.clausulas[t.cl][t.f]=e.target.value;else if(t.leg!==undefined)D.fotos[t.leg].leg=e.target.value;else return;lsSet(DR,D)});
document.addEventListener('change',e=>{if(e.target.id==='relFotos'){const a=[...e.target.files];e.target.value='';addFotosRel(a)}});

/* ---------- Word e PowerPoint ---------- */
const libs={};
const lib=(arq,nome)=>libs[arq]||(libs[arq]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=arq;s.onload=()=>ok(window[nome]);s.onerror=()=>{delete libs[arq];s.remove();no(new Error('lib'))};document.head.append(s)}));
const bytes=u=>Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),c=>c.charCodeAt(0));

async function wordDoc(B){
 const X=await lib('docx.umd.js','docx'),A=window.ASSETS,E=S.empresa,AZUL='0E345C',NAVY='06283D',CREME='EAF6F7',LINHA='CCE5E9';
 const W=9640,t=(text,o={})=>new X.TextRun({text:String(text),...o}),P=(runs,o={})=>new X.Paragraph({children:[].concat(runs),...o});
 const img=async(src,maxW,maxH)=>{const i=await carrega(src),k=Math.min(maxW/i.width,maxH/i.height);return new X.ImageRun({type:src.startsWith('data:image/png')?'png':'jpg',data:bytes(src),transformation:{width:Math.round(i.width*k),height:Math.round(i.height*k)}})};
 const sem={style:X.BorderStyle.NONE,size:0,color:'FFFFFF'},fio={style:X.BorderStyle.SINGLE,size:4,color:LINHA};
 const cel=(filhos,w,o={})=>new X.TableCell({children:[].concat(filhos),width:{size:w,type:X.WidthType.DXA},margins:{top:60,bottom:60,left:100,right:100},...o});
 const tabela=(larguras,linhasT,borda=fio)=>new X.Table({width:{size:larguras.reduce((a,b)=>a+b),type:X.WidthType.DXA},columnWidths:larguras,borders:{top:borda,bottom:borda,left:sem,right:sem,insideHorizontal:borda,insideVertical:sem},rows:linhasT});
 const fundo={shading:{fill:CREME,type:X.ShadingType.CLEAR,color:'auto'}},dir={alignment:X.AlignmentType.RIGHT},centro={alignment:X.AlignmentType.CENTER};
 const corpo=[],sigs=[];
 for(const[k,a,b,c]of B){
  if(k==='sig'){sigs.push([a,b,c]);continue}
  if(k==='title')corpo.push(P(t(a,{bold:true,size:34,color:NAVY}),centro));
  else if(k==='sub')corpo.push(P(t(a,{italics:true,size:21,color:'646C78'}),{...centro,spacing:{after:200}}));
  else if(k==='h')corpo.push(P(t(a.toUpperCase(),{bold:true,size:21,color:AZUL}),{keepNext:true,spacing:{before:200,after:100}}));
  else if(k==='p')for(const l of a.split('\n'))corpo.push(P(t(l),{alignment:X.AlignmentType.JUSTIFIED,spacing:{after:80}}));
  else if(k==='kv')corpo.push(tabela([2300,W-2300],a.map(([r,v])=>new X.TableRow({children:[cel(P(t(r.toUpperCase(),{bold:true,size:16,color:AZUL})),2300,fundo),cel(P(t(v)),W-2300)]}))));
  else if(k==='dest')corpo.push(P(t(a,{bold:true,size:40,color:NAVY}),dir));
  else if(k==='t'){const w=[600,4840,1000,1600,1600],lin=(r,cab)=>new X.TableRow({tableHeader:cab,cantSplit:true,children:r.map((v,i)=>cel(P(t(v,cab?{bold:true,size:17,color:AZUL}:{}),i>2?dir:{}),w[i],cab?fundo:{}))});
   corpo.push(tabela(w,[lin(['Nº','DESCRIÇÃO','QTD','UNIT.','TOTAL'],true),...a.map(r=>lin(r))]))}
  else if(k==='tot')for(const[r,v]of a){const T=r.startsWith('TOTAL');corpo.push(P(t(`${r}:  ${v}`,{bold:T,size:T?26:21,color:T?NAVY:'646C78'}),dir))}
  else if(k==='fotos'){const cels=[];for(const[src,leg]of a)cels.push(cel([P(await img(src,290,230),centro),P(t(leg,{size:18,italics:true}),centro)],W/2));
   const lin=[];for(let i=0;i<cels.length;i+=2)lin.push(new X.TableRow({cantSplit:true,children:[cels[i],cels[i+1]||cel(P(t('')),W/2)]}));
   corpo.push(P(t(b.toUpperCase(),{bold:true,size:21,color:AZUL}),{keepNext:true,spacing:{before:200,after:100}}),tabela([W/2,W/2],lin,sem))}
 }
 if(sigs.length){const col=sigs.length>1?2:1,lin=[];
  for(let i=0;i<sigs.length;i+=col){const cs=[];for(const[nome,papel,assin]of sigs.slice(i,i+col))
    cs.push(cel([P(assin?await img(assin,220,80):t(''),{...centro,spacing:{before:assin?200:700}}),P(t(nome,{bold:true,size:20}),{...centro,border:{top:{style:X.BorderStyle.SINGLE,size:6,color:'1B2430',space:4}},indent:{left:250,right:250}}),P(t(String(papel).toUpperCase(),{bold:true,size:16,color:AZUL}),centro)],W/col));
   while(cs.length<col)cs.push(cel(P(t('')),W/col));lin.push(new X.TableRow({cantSplit:true,children:cs}))}
  corpo.push(P(t('')),tabela(Array(col).fill(W/col),lin,sem))}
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
 return`<div class="sit"><span class="tag ${d.status==='aprovado'?'ok':vencido(d)||d.status==='recusado'?'ruim':''}">${vencido(d)?'Vencido':SITUACAO[d.status]}</span><select data-st="${esc(id)}" aria-label="Situação do orçamento ${esc(d.numero)}">${Object.entries(SITUACAO).map(([k,v])=>`<option value="${k}"${d.status===k?' selected':''}>${v}</option>`).join('')}</select>${emAberto(d)&&f?`<a class="o zap" href="${esc(linkZap(f,cobra))}" target="_blank" rel="noopener">Cobrar resposta</a>`:''}</div>`;
}
document.addEventListener('change',async e=>{const id=e.target.dataset.st;if(!id)return;try{await marcaSituacao(id,e.target.value)}catch{}render()});
