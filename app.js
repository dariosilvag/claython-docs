'use strict';
const EMP={razao:'69 922 727 CLAYTHON ROBERT BARROSO',fantasia:'Claython Robert',resp:'Claython Robert Barroso',cnpj:'69.922.727/0001-22',endereco:'',cidade:'Manaus/AM',email:'claythonrobert@gmail.com',fone:'(92) 99439-4385',banco:'',agencia:'',conta:'',pix:'69.922.727/0001-22'};
const TIPOS={orc:['ORC','Orçamento'],pro:['PRO','Proposta'],ctr:['CTR','Contrato'],rec:['REC','Recibo'],rel:['REL','Relatório de entrega'],apr:['APR','Apresentação']};
const S={empresa:{...EMP},clientes:{},itens:{},documentos:{},cases:{},lanc:{},servicos:{},agenda:{},estoque:{},custos:{},chkmod:{},equip:{},assinatura:'',pref:{},marca:{}};
const assinOk=a=>typeof a==='string'&&a.startsWith('data:image/png;base64,')&&a.length<200000;
let db=null,dl=null,pronto=false,tab='doc',D;
const $=(q,e=document)=>e.querySelector(q);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=v=>{if(typeof v==='number')return v;let s=String(v||'').replace(/[^\d,.-]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return parseFloat(s)||0};
const r2=v=>Math.round(v*100+1e-6)/100;
const brl=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const hoje=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const dt=s=>s?s.split('-').reverse().join('/'):'___/___/_____';
const dtExt=s=>s?new Date(s+'T12:00').toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'}):'____ de ______________ de ______';
function msg(t){const m=$('#msg');m.textContent=t;m.style.display='block';clearTimeout(msg.t);msg.t=setTimeout(()=>m.style.display='none',4500)}
function extenso(v){
 const u=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'],d=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'],c=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
 const g=n=>{if(n===100)return'cem';const p=[];if(n>=100)p.push(c[n/100|0]);const r=n%100;if(r>=20){p.push(d[r/10|0]);if(r%10)p.push(u[r%10])}else if(r)p.push(u[r]);return p.join(' e ')};
 let cent=Math.round(v*100),int=Math.floor(cent/100);cent%=100;
 const mi=int/1e6|0,mil=(int/1000|0)%1000,res=int%1000,p=[];
 if(mi)p.push([g(mi)+(mi>1?' milhões':' milhão'),mi]);if(mil)p.push([(mil>1?g(mil)+' ':'')+'mil',mil]);if(res)p.push([g(res),res]);
 let t=p.map((x,i)=>(i?((i===p.length-1&&(x[1]<100||x[1]%100===0))?' e ':' '):'')+x[0]).join('');
 if(int)t+=(mi&&!mil&&!res?' de':'')+(int===1?' real':' reais');
 if(cent)t+=(int?' e ':'')+g(cent)+(cent===1?' centavo':' centavos');
 return t||'zero real';
}
/* ---------- armazenamento ---------- */
const LS='cr-docs-v1',DR='cr-rascunho';
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
async function gravar(col,id,obj){
 if(!pronto){msg('Aguarde: os dados ainda estão carregando.');throw 0}
 const antes=S[col][id];if(obj)S[col][id]=obj;else delete S[col][id];
 try{if(db){const r=db.doc(col+'/'+id);obj?await r.set(obj):await r.delete();if(col==='lanc'&&db.parcelas)await lancRecentes().catch(()=>{})}else if(!lsSet(LS,S))throw 0}
 catch(e){if(antes)S[col][id]=antes;else delete S[col][id];msg(noSite&&e?.message||'Não foi possível salvar. Tente de novo.');throw e}
}
/* vários itens da mesma coleção de uma vez: ou grava tudo, ou nada */
async function gravarVarios(col,itens){
 if(!db?.lote){for(const[id,o]of Object.entries(itens))await gravar(col,id,o);return}
 if(!pronto){msg('Aguarde: os dados ainda estão carregando.');throw 0}
 try{await db.lote(col,Object.entries(itens).map(([id,obj])=>({id,obj})));for(const[id,o]of Object.entries(itens))if(o===null)delete S[col][id];else S[col][id]=o;if(col==='lanc'&&db.parcelas)await lancRecentes().catch(()=>{})}
 catch(e){msg(e?.message||'Não foi possível salvar. Tente de novo.');throw e}
}
async function salvarEmpresa(e){if(!pronto){msg('Aguarde o carregamento.');return}
 try{if(db)await db.doc('config/empresa').set(e);else{S.empresa=e;if(!lsSet(LS,S))throw 0}S.empresa=e;msg('Dados da empresa salvos.');if(temMarca())await aplicaMinhaMarca().catch(x=>console.error(x))}catch{msg('Não foi possível salvar.')}}
async function iniciar(){
 try{if(window.claude?.use){dl=await window.claude.use('downloads');db=await window.claude.use('db')}}catch{}
 await marcaDoAparelho();
 if(noSite){await autenticar();db=Nuvem.db}
 try{
  if(db){for(const c of['clientes','itens','documentos','cases','lanc','servicos','agenda','estoque','custos','chkmod','equip']){const q=await db.collection(c).get();q.docs.forEach(x=>S[c][x.id]={...x.data()})}
   const e=await db.doc('config/empresa').get();if(e.exists)S.empresa={...EMP,...e.data()};
   const a=await db.doc('config/assinatura').get();if(a.exists&&assinOk(a.data().img))S.assinatura=a.data().img;
   const pf=await db.doc('config/preferencias').get();if(pf.exists)S.pref={...pf.data()}
   const mm=await db.doc('config/marca').get();S.marca=mm.exists?limpaMarca(mm.data()):{}}
  else{const s=lsGet(LS);if(s)Object.assign(S,s);S.marca=limpaMarca(s?.marca)}
  if(noSite)await trazerDoAparelho();
  await aplicaMinhaMarca().catch(x=>console.error(x));
  for(const[id,o]of Object.entries(S.documentos))S.documentos[id]=normaliza(o);
  S.servicos=Object.fromEntries(Object.entries(S.servicos||{}).map(([id,o])=>[id,limpaServ(o)]));
  S.equip=Object.fromEntries(Object.entries(S.equip||{}).map(([id,o])=>[id,limpaEquip(o)]));
  pronto=true;if(virgem(D))D=novo(D.tipo);$('#modo').textContent=db?'Dados salvos na nuvem':'Dados salvos neste navegador';
  const f=document.activeElement?.dataset?.k;render();if(f)$(`[data-k="${f}"]`)?.focus();
 }catch{$('#modo').textContent='Falha ao carregar os dados. Recarregue a página.'}
 if(pronto&&noSite){
  if(codigoNovo){if(!S.empresa.conta||!S.empresa.endereco)await completaEmpresa(codigoNovo);if(!S.assinatura)await ativarAssin(codigoNovo)}
  codigoNovo='';tutorialSeNovo();
 }
}
/* o que ficou na fila sem internet acabou de subir: as parcelas são calculadas no servidor */
/* documento feito sem internet que ganhou outro número: a tela passa a mostrar o que valeu */
document.addEventListener('offline-numero',e=>{const{id,num}=e.detail,troca=d=>{if(d){d.numero=num;if(d.mens)d.mens.num=num}};
 troca(S.documentos[id]);if(D.id===id){troca(D);lsSet(DR,D)}if(tab==='hist'||tab==='doc')render()});
document.addEventListener('offline-enviado',()=>{if(db?.parcelas&&pronto)lancRecentes().then(()=>{if(tab==='fin')render()}).catch(()=>{})});
/* o servidor pode ajustar o que subiu (orçamento aprovado que mudou volta para "enviado"): vale o que ficou lá */
document.addEventListener('offline-enviado',async()=>{if(!db||!pronto)return;
 try{const q=await db.collection('documentos').get();q.docs.forEach(x=>{const d=normaliza({...x.data()});S.documentos[x.id]=d;
  if(D.id===x.id){D.status=d.status;if(d.aprovacao)D.aprovacao=d.aprovacao;else delete D.aprovacao;lsSet(DR,D)}});
  if(tab==='hist')render()}catch{}});
/* o que já estava salvo no aparelho sobe para a nuvem na primeira entrada */
async function trazerDoAparelho(){
 const velho=lsGet(LS);if(!velho||lsGet('cr-migrado'))return;
 for(const c of['clientes','itens','documentos','cases','lanc','servicos','agenda','estoque','custos','chkmod','equip'])for(const[id,o]of Object.entries(velho[c]||{}))if(!S[c][id]){await db.doc(c+'/'+id).set(o);S[c][id]=o}
 const tem=async p=>(await db.doc(p).get()).exists;
 if(velho.empresa&&!await tem('config/empresa')){await db.doc('config/empresa').set(velho.empresa);S.empresa={...EMP,...velho.empresa}}
 if(Object.keys(velho.pref||{}).length&&!await tem('config/preferencias')){await db.doc('config/preferencias').set(velho.pref);S.pref={...velho.pref}}
 if(!S.assinatura&&assinOk(velho.assinatura)){await db.doc('config/assinatura').set({img:velho.assinatura});S.assinatura=velho.assinatura}
 lsSet('cr-migrado',1);
}
/* ---------- documento ---------- */
const novoItem=()=>({cat:'servico',desc:'',un:'un',qtd:'1',valor:''});
const novo=(tipo='orc')=>({id:uid(),tipo,numero:'',data:hoje(),clienteNome:'',clienteDoc:'',clienteEnd:'',clienteFone:'',clienteEmail:'',itens:[novoItem()],desconto:'',frete:'',validade:'15',prazo:'',inicio:'',local:'',sinal:'50',forma:'PIX ou transferência bancária',garantia:'90',obs:'',valorRec:'',refRec:'',semCliente:false,semAssin:false,...extrasPadrao(),...aprPadrao(),...proPadrao(),...Object.fromEntries(['validade','sinal','garantia','forma','prazo','local'].filter(k=>typeof S.pref?.[k]==='string').map(k=>[k,S.pref[k]]))});
const sub=(d,c)=>r2(d.itens.filter(i=>!c||i.cat===c).reduce((a,i)=>a+r2(num(i.qtd)*num(i.valor)),0));
const total=d=>r2(sub(d)-num(d.desconto)+num(d.frete));
const usados=d=>d.itens.filter(i=>i.desc.trim());
function normaliza(o){const d=Object.assign(novo(),o);d.itens=Array.isArray(d.itens)&&d.itens.length?d.itens.map(i=>({...novoItem(),...i,desc:String(i?.desc??'')})):[novoItem()];for(const k of['data','numero','clienteNome','refRec','obs'])d[k]=String(d[k]??'');if(!TIPOS[d.tipo])d.tipo='orc';for(const k of['aprServico','aprValor',...APR_K])d[k]=String(d[k]??'');if(!Array.isArray(d.aprCases))d.aprCases=[];return normalizaExtras(normalizaPro(d))}
function validar(d){
 if(d.tipo==='apr')return linhas(d.aprServicos).length||d.aprCases.length?'':'Liste o que você faz ou marque pelo menos um case.';
 if(!d.semCliente&&!d.clienteNome.trim())return'Informe o nome do cliente.';
 if(d.tipo==='rel')return!d.relTitulo.trim()?'Informe qual foi o serviço.':!linhas(d.relServicos).length?'Liste os serviços executados.':'';
 if(d.tipo==='pro')return validarPro(d);
 if(d.tipo==='rec'){if(num(d.valorRec)<=0)return'Informe o valor recebido.';if(!d.refRec.trim())return'Informe a que se refere o recibo.';return''}
 if(!usados(d).length)return'Adicione pelo menos um item com descrição.';
 if(d.itens.some(i=>!i.desc.trim()&&num(i.valor)))return'Há um item com valor e sem descrição.';
 if(usados(d).some(i=>num(i.qtd)<=0||num(i.valor)<=0))return'Todo item precisa de quantidade e valor maiores que zero.';
 if(num(d.desconto)<0||num(d.frete)<0||total(d)<=0)return'Confira desconto e frete: o total precisa ser positivo.';
 if(num(d.sinal)<0||num(d.sinal)>100)return'O sinal deve ficar entre 0 e 100%.';
 return'';
}
function proximo(tipo,data){const p=TIPOS[tipo][0]+'-'+data.slice(0,4)+'-';const n=Math.max(0,...Object.values(S.documentos).filter(x=>x.numero?.startsWith(p)).map(x=>+x.numero.slice(p.length)));return p+String(n+1).padStart(3,'0')}
/* blocos: a mesma lista gera a prévia e o PDF */
function blocos(d){return aplicaEdicao(d,blocosBase(d))}
function blocosBase(d){
 const E=S.empresa,assin=d.semAssin?'':S.assinatura,B=[],H=t=>B.push(['h',t]),P=t=>B.push(['p',t]);
 const L='____________________________',nomeCli=d.semCliente?'':d.clienteNome;
 if(d.tipo==='rel')return blocosRel(d,assin);
 if(d.tipo==='pro')return blocosPro(d,assin);
 if(d.semCliente)d={...d,clienteNome:L+L,clienteDoc:'',clienteEnd:'',clienteFone:'',clienteEmail:''};
 const emBranco=`\nNome: ${L+L}\nCPF/CNPJ: ${L}\nEndereço: ${L+L}\nTelefone: ${L}   E-mail: ${L}`;
 const cli=d.semCliente?emBranco:`${d.clienteNome}, CPF/CNPJ ${d.clienteDoc||'____________________'}, endereço: ${d.clienteEnd||'________________________________________'}${d.clienteFone?', telefone '+d.clienteFone:''}${d.clienteEmail?', e-mail '+d.clienteEmail:''}`;
 const emp=`${E.razao}, inscrita no CNPJ ${E.cnpj}${E.endereco?', com sede em '+E.endereco:''}, ${E.cidade}, representada por ${E.resp}, e-mail ${E.email}, WhatsApp ${E.fone}`;
 const banco=[`PIX (CNPJ): ${E.pix}`,[E.banco,E.agencia&&'agência '+E.agencia,E.conta&&'conta '+E.conta,'titular '+(String(E.razao).replace(/^[\d\s.\/-]+/,'')||E.resp)].filter(Boolean).join(', ')].join(' | ');
 const ficha=d.semCliente?[['Nome',''],['CPF/CNPJ',''],['Endereço',''],['Telefone',''],['E-mail','']]:[['Nome',nomeCli],['CPF/CNPJ',d.clienteDoc],['Endereço',d.clienteEnd],['Telefone',d.clienteFone],['E-mail',d.clienteEmail]].filter(x=>x[1]);
 const tot=total(d),sinal=r2(tot*num(d.sinal)/100),its=usados(d);
 const tabela=()=>{B.push(['t',its.map((i,n)=>[String(n+1),i.desc+(i.cat==='insumo'?' (insumo)':' (serviço)'),`${String(i.qtd).replace('.',',')} ${i.un}`,brl(num(i.valor)),brl(r2(num(i.qtd)*num(i.valor)))])]);
  const t=[];if(sub(d,'servico'))t.push(['Serviços',brl(sub(d,'servico'))]);if(sub(d,'insumo'))t.push(['Insumos',brl(sub(d,'insumo'))]);if(num(d.desconto))t.push(['Desconto','- '+brl(num(d.desconto))]);if(num(d.frete))t.push(['Frete/deslocamento',brl(num(d.frete))]);t.push([mensal(d)?'TOTAL POR MÊS':'TOTAL',brl(tot)]);B.push(['tot',t])};
 const men=mensal(d),nm=nMeses(d),periodo=r2(tot*nm);
 const pag=men?`${nm} mensalidades de ${brl(tot)}, com vencimento todo dia ${diaV(d)}, total de ${brl(periodo)} no período`:sinal>0&&sinal<tot?`sinal de ${brl(sinal)} (${num(d.sinal)}%) na aprovação e saldo de ${brl(r2(tot-sinal))} na entrega/conclusão`:sinal>=tot?`pagamento integral de ${brl(tot)} na aprovação`:`pagamento integral de ${brl(tot)} na entrega/conclusão`;
 if(d.tipo==='rec'){
  const v=num(d.valorRec);B.push(['title','RECIBO'],['sub','Nº '+(d.numero||'(gerado ao salvar)')]);B.push(['dest',brl(v)]);
  P(`Recebi de ${d.clienteNome}, CPF/CNPJ ${d.clienteDoc||'____________________'}, a quantia de ${brl(v)} (${extenso(v)}), referente ${men?`à mensalidade ${Math.max(1,Math.round(num(d.parcela))||1)} de ${nm}, `:'a '}${d.refRec.trim().replace(/\.+$/,'')}, por meio de ${d.forma}.`);
  B.push(['junto']);P('Para maior clareza, firmo o presente recibo, dando quitação do valor acima.');
  P(`${E.cidade}, ${dtExt(d.data)}.`);B.push(['sig',String(E.resp||E.razao).toUpperCase(),'CNPJ '+E.cnpj,assin]);return B}
 if(d.tipo==='orc'){
  B.push(['title','ORÇAMENTO'],['sub',`Nº ${d.numero||'(gerado ao salvar)'}  ·  ${dt(d.data)}  ·  válido por ${d.validade||15} dias`]);
  H('Cliente');B.push(['kv',ficha]);H('Itens');tabela();H('Condições');
  P(`Pagamento: ${pag}. Forma: ${d.forma}.`);if(d.prazo)P(`Prazo de entrega/execução: ${d.prazo}.`);if(d.local)P(`Local: ${d.local}.`);
  P(`Garantia: ${d.garantia||90} dias. Itens ou serviços não listados serão orçados à parte.`);if(d.obs)P('Observações: '+d.obs);
  B.push(['junto']);H('Dados para pagamento');P(banco);B.push(['sig',String(E.resp||E.razao).toUpperCase(),'CNPJ '+E.cnpj,assin],['sig',nomeCli||'CLIENTE','De acordo — data: ___/___/_____']);return B}
 const sv=its.some(i=>i.cat==='servico'),ins=its.some(i=>i.cat==='insumo');let n=0;const C=t=>H(`CLÁUSULA ${++n}ª — ${t}`);
 B.push(['title',`CONTRATO DE ${sv&&ins?'PRESTAÇÃO DE SERVIÇOS E FORNECIMENTO DE INSUMOS':sv?'PRESTAÇÃO DE SERVIÇOS':'FORNECIMENTO DE INSUMOS'}`]);B.push(['sub','Nº '+(d.numero||'(gerado ao salvar)')]);
 B.push(['kv',[['Contratada',emp+'.'],['Contratante',d.semCliente?cli.trim():cli+'.']]]);P('As partes acima identificadas celebram o presente contrato, regido pelo Código Civil (Lei nº 10.406/2002) e, quando houver relação de consumo, pelo Código de Defesa do Consumidor (Lei nº 8.078/1990), nas cláusulas a seguir.');
 C('OBJETO');P(`O objeto é ${sv&&ins?'a prestação de serviços e o fornecimento de insumos':sv?'a prestação de serviços':'o fornecimento de insumos'} descritos abaixo:`);tabela();
 C('PREÇO E PAGAMENTO');P(men?`O valor mensal é de ${brl(tot)} (${extenso(tot)}), pago em ${nm} mensalidades com vencimento todo dia ${diaV(d)}, por ${d.forma}, totalizando ${brl(periodo)} (${extenso(periodo)}) no período. Os valores são fixos durante a vigência e, em caso de renovação, podem ser reajustados pelo IPCA acumulado.`:`O preço total é de ${brl(tot)} (${extenso(tot)}), com ${pag}, por ${d.forma}.`);P(banco+'.');
 if(men){C('VIGÊNCIA E LOCAL');P(`Este contrato tem vigência de ${nm} meses, contados de ${d.inicio?dt(d.inicio):'sua assinatura'}. A renovação depende de acordo escrito entre as partes. Os serviços e entregas descritos no objeto são prestados a cada mês. Local: ${d.local||'endereço do CONTRATANTE'}.`)}
 else{C('PRAZO E LOCAL');P(`${d.inicio?'Início previsto em '+dt(d.inicio)+'. ':''}Prazo de entrega/execução: ${d.prazo||'a combinar por escrito entre as partes'}. Local: ${d.local||'endereço do CONTRATANTE'}.${num(d.sinal)>0?' O prazo passa a contar da confirmação do sinal.':''} Atrasos causados por falta de acesso, informação, aprovação ou pagamento do CONTRATANTE prorrogam o prazo pelo mesmo período.`)}
 C('OBRIGAÇÕES DA CONTRATADA');P(`Cumprir o objeto com qualidade e dentro do prazo; informar o CONTRATANTE sobre qualquer fato que afete a execução${sv?'; executar os serviços com pessoal capacitado e observando as normas de segurança aplicáveis':''}${ins?'; entregar insumos novos, conforme a especificação e dentro da validade, quando houver':''}; emitir o documento fiscal cabível.`);
 C('OBRIGAÇÕES DO CONTRATANTE');P('Pagar nas condições pactuadas; fornecer informações e acesso necessários; conferir o que for entregue e registrar divergências por escrito.');
 if(ins){C('ENTREGA DOS INSUMOS');P('A entrega será comprovada por assinatura ou confirmação escrita do CONTRATANTE, que deverá apontar avarias ou faltas visíveis no ato do recebimento, sem prejuízo dos prazos legais para vícios. A CONTRATADA responde pelos insumos até a entrega. A substituição por item equivalente depende de concordância do CONTRATANTE.')}
 C('ALTERAÇÕES DE ESCOPO');P('Acréscimos ou mudanças no objeto só serão executados após aprovação escrita (inclusive por e-mail ou WhatsApp) do novo valor e prazo.');
 C('GARANTIA');P(`A CONTRATADA garante o objeto por ${d.garantia||90} dias contados ${men?'de cada execução ou entrega':'da entrega/conclusão'}, sem prejuízo da garantia legal. A garantia não cobre mau uso, desgaste natural, acidentes ou intervenção de terceiros.`);
 C('ATRASO NO PAGAMENTO');P('O atraso sujeita o CONTRATANTE a multa de 2% sobre o valor em aberto, juros de 1% ao mês e correção pelo IPCA. A CONTRATADA poderá suspender a execução ou as entregas, após aviso escrito, enquanto durar o atraso.');
 C('RESCISÃO');P(men?'Qualquer parte pode encerrar o contrato com aviso escrito de 30 dias, ou rescindi-lo por descumprimento não corrigido em 5 dias úteis após notificação. São devidas as mensalidades até o fim do aviso. Quem encerrar sem justa causa antes do fim da vigência, ou der causa à rescisão, pagará multa de 10% sobre as mensalidades restantes. Ficam ressalvados o direito de arrependimento e demais direitos previstos em lei.':'Qualquer parte pode rescindir por descumprimento não corrigido em 5 dias úteis após notificação, ou por acordo. Na rescisão serão pagos os serviços executados e insumos entregues ou adquiridos sob encomenda, devolvendo-se o que foi pago a mais. A parte que der causa à rescisão pagará multa de 10% sobre o saldo não executado. Ficam ressalvados os direitos de arrependimento e demais direitos previstos em lei.');
 C('PROTEÇÃO DE DADOS');P('Os dados pessoais deste contrato serão usados apenas para sua execução, cobrança e cumprimento de obrigações legais, conforme a Lei nº 13.709/2018 (LGPD).');
 if(sv){C('AUSÊNCIA DE VÍNCULO');P('Este contrato não gera vínculo empregatício entre as partes nem entre o CONTRATANTE e a equipe da CONTRATADA.')}
 for(const c of d.clausulas)if(c.x.trim()){C((c.t.trim()||'Disposição adicional').toUpperCase());P(c.x.trim())}
 B.push(['junto']);C('FORO');P(`Fica eleito o foro da comarca de ${E.cidade} para resolver questões deste contrato, ressalvado o direito do consumidor de demandar no foro do seu domicílio.`);
 if(d.obs){C('DISPOSIÇÕES ESPECIAIS');P(d.obs)}
 P('E, por estarem de acordo, as partes assinam em duas vias de igual teor, com duas testemunhas.');P(`${E.cidade}, ${dtExt(d.data)}.`);
 B.push(['sig',String(E.resp||E.razao).toUpperCase(),'CONTRATADA — CNPJ '+E.cnpj,assin],['sig',nomeCli||'CONTRATANTE','CONTRATANTE — CPF/CNPJ '+(d.clienteDoc||'______________')],['sig','Testemunha 1','Nome e CPF:'],['sig','Testemunha 2','Nome e CPF:']);return B
}
function pdf(B){
 const {jsPDF}=window.jspdf,p=new jsPDF({unit:'mm',format:'a4',compress:true}),A=window.ASSETS;
 for(const[est,dados]of Object.entries(A.fontes)){p.addFileToVFS(est+'.ttf',dados);p.addFont(est+'.ttf','EBG',est)}
 const ops=grava(p);
 const K=coresMarca(),NAVY=rgb(K.m2),OURO=rgb(K.m1),CLARO=rgb(K.m4),TINTA=[27,36,48],MUDO=[100,108,120],AZUL=rgb(K.meio),CREME=rgb(K.creme),LINHA=rgb(K.linha);
 const L=20,R=190,W=R-L,FIM=269;let y=0,pag=0;
 const fonte=(s,est='normal',cor=TINTA)=>{p.setFont('EBG',est);p.setFontSize(s);p.setTextColor(...cor)};
 const risco=(x1,x2,yy,cor,esp)=>{p.setDrawColor(...cor);p.setLineWidth(esp);p.line(x1,yy,x2,yy)};
 const cabecalho=()=>{pag++;p.addImage(A.fundo,'JPEG',0,0,210,297,'fundo','FAST');
  const esc1=pag===1?1:105/W,w=186*esc1,h=w*280/1532,topo=9;p.addImage(A.logo,'PNG',105-w/2,topo,w,h,'logo','FAST');
  const yy=topo+h+2;risco(12,198,yy,NAVY,.6);risco(12,198,yy+1.3,OURO,.35);y=yy+10};
 const nova=()=>{p.addPage();cabecalho()};const cabe=h=>{if(y+h>FIM)nova()};
 cabecalho();
 const limpa=s=>String(s).replace(/\u00a0|\u202f/g,' ').replace(/[^\x20-\xff\n\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]/g,'');
 const larg=(t,s)=>p.getStringUnitWidth(t,{doKerning:false})*s/p.internal.scaleFactor;
 const quebra=(t,w,s,est)=>{fonte(s,est);return limpa(t).split('\n').flatMap(b=>p.splitTextToSize(b,w))};
 const par=(t,s=11.5)=>{const h=s*.43;for(const bl of limpa(t).split('\n')){fonte(s);const ls=p.splitTextToSize(bl,W);ls.forEach((l,i)=>{cabe(h);fonte(s);const g=l.split(' ').length-1;
   if(i<ls.length-1&&g>0){const ps=l.split(' '),esp=(W-ps.reduce((a,w)=>a+larg(w,s),0))/g;let x=L;ps.forEach(w=>{p.text(w,x,y);x+=larg(w,s)+esp})}else p.text(l,L,y);y+=h})}};
 const cols=[L+2,L+10,L+102,R-28,R-2];
 const cabTab=()=>{p.setFillColor(...CREME);p.rect(L,y-4.4,W,6.6,'F');fonte(8.5,'bold',AZUL);['Nº','DESCRIÇÃO','QTD'].forEach((t,i)=>p.text(t,cols[i],y));p.text('UNIT.',cols[3],y,{align:'right'});p.text('TOTAL',cols[4],y,{align:'right'});y+=7};
 let sigs=[];
 const assinaturas=()=>{if(!sigs.length)return;const img=sigs.some(s=>s[2]),duas=sigs.length>1,lw=duas?76:90,alt=img?30:25;
  cabe(Math.ceil(sigs.length/2)*alt);
  for(let i=0;i<sigs.length;i+=duas?2:1){const base=y+(img&&i===0?18:14);
   sigs.slice(i,i+(duas?2:1)).forEach(([nome,papel,assin],j)=>{const x=duas?(j?R-lw:L):105-lw/2,c=x+lw/2;
    if(assin){const m=p.getImageProperties(assin),k=Math.min(62/m.width,23/m.height),w=m.width*k,h=m.height*k;p.addImage(assin,'PNG',c-w/2,base-h*.68,w,h,'assin'+assin.length+assin.slice(-48),'FAST')}
    risco(x,x+lw,base,TINTA,.25);let yy=base+4.2;
    quebra(nome,lw,10,'bold').forEach(l=>{p.text(l,c,yy,{align:'center'});yy+=4});
    quebra(String(papel).toUpperCase(),lw,7.8,'bold').forEach(l=>{fonte(7.8,'bold',AZUL);p.text(l,c,yy,{align:'center'});yy+=3.4})});
   y=base+12}
  sigs=[]};
 /* altura do fecho (texto final e assinaturas), para não deixar as assinaturas sozinhas numa folha */
 const alturaSigs=l=>{const s=l.filter(x=>x[0]==='sig');return s.length?Math.ceil(s.length/2)*(s.some(x=>x[3])?30:25)+4:0};
 const resto=i=>{const j=B.findIndex((x,n)=>n>i&&x[0]==='quebra');return B.slice(i+1,j<0?B.length:j)};
 B.forEach(([k,a,b,img],n)=>{
  if(k==='junto'){const l=resto(n),h=alturaSigs(l)+l.reduce((s,[t,x])=>s+(t==='p'?quebra(x,W,11.5,'normal').length*4.95+2:t==='h'?8:0),0);cabe(h);return}
  if(k==='sig'){sigs.push([a,b,img]);return}
  if(k==='quebra'){assinaturas();nova();return}
  if(k==='dir'){cabe(8);fonte(11,'italic');p.text(limpa(a),R,y,{align:'right'});y+=8;return}
  if(k==='aviso'){fonte(12,'bold',[185,40,40]);p.text(limpa(a),105,y,{align:'center'});y+=8;return}
  if(k==='title'){quebra(a,W,17,'bold').forEach(l=>{fonte(17,'bold',NAVY);p.text(l,105,y,{align:'center'});y+=7})}
  else if(k==='sub'){y-=1;const ls=quebra(a,W,11,'italic');fonte(11,'italic',MUDO);ls.forEach((l,i)=>p.text(l,105,y+i*4.6,{align:'center'}));y+=(ls.length-1)*4.6+3.5;risco(96,114,y,OURO,.4);y+=8}
  else if(k==='h'){const m=a.match(/^(CLÁUSULA \S+) — (.*)$/),x=m?L+(fonte(10,'bold'),larg(m[1],10))+3:L,ls=quebra(m?m[2]:a.toUpperCase(),R-x,10,'bold');
    cabe(20+(ls.length-1)*4.4);y+=2.5;fonte(10,'bold',AZUL);if(m){p.text(m[1],L,y);fonte(10,'bold',NAVY)}ls.forEach((l,i)=>p.text(l,x,y+i*4.4));y+=(ls.length-1)*4.4+5.5}
  else if(k==='p'){par(a);y+=2}
  else if(k==='kv'){a.forEach(([rot,val],i)=>{const ls=quebra(val,W-37,10.5,'normal'),lr=quebra(String(rot).toUpperCase(),29,8,'bold'),h=Math.max(ls.length*4.6,lr.length*3.6)+3;cabe(h);
    p.setFillColor(...CREME);p.rect(L,y-4,33,h,'F');fonte(8,'bold',AZUL);lr.forEach((l,n)=>p.text(l,L+2.5,y+n*3.6));
    fonte(10.5);ls.forEach((l,n)=>p.text(l,L+36,y+n*4.6));if(!i)risco(L,R,y-4,LINHA,.2);risco(L,R,y-4+h,LINHA,.2);y+=h});y+=3}
  else if(k==='dest'){fonte(20,'bold',NAVY);p.text(limpa(a),R,y,{align:'right'});y+=6.5}
  else if(k==='t'){cabe(18);cabTab();a.forEach(r=>{const d=quebra(r[1],88,10.5,'normal'),q=quebra(r[2],22,10.5,'normal'),h=Math.max(d.length,q.length)*4.5+2.2;if(y+h>FIM){nova();cabTab()}
    fonte(10.5);p.text(r[0],cols[0],y);d.forEach((l,n)=>p.text(l,cols[1],y+n*4.5));q.forEach((l,n)=>p.text(l,cols[2],y+n*4.5));p.text(limpa(r[3]),cols[3],y,{align:'right'});p.text(limpa(r[4]),cols[4],y,{align:'right'});y+=h;risco(L,R,y-4.2,LINHA,.2)})}
  else if(k==='fotos'){const sigsAqui=B.slice(n+1).some(x=>x[0]==='fotos')?0:alturaSigs(resto(n)),w=83,hMax=68,alt0=hMax+Math.max(...a.slice(0,2).map(f=>quebra(f[1],w,9,'italic').length))*3.8+6;cabe(alt0+8+(a.length<=2?sigsAqui:0));y+=2.5;fonte(10,'bold',AZUL);p.text(limpa(b).toUpperCase(),L,y);y+=5.5;
    for(let i=0;i<a.length;i+=2){const par=a.slice(i,i+2),legs=par.map(f=>quebra(f[1],w,9,'italic')),alt=hMax+Math.max(...legs.map(l=>l.length))*3.8+6;if(y+alt+(i+2>=a.length?sigsAqui:0)>FIM)nova();
     par.forEach(([src,,id],j)=>{const m=p.getImageProperties(src),k=Math.min(w/m.width,hMax/m.height),iw=m.width*k,ih=m.height*k,x=L+j*(w+4);p.addImage(src,'JPEG',x+(w-iw)/2,y+(hMax-ih)/2,iw,ih,'f'+id,'FAST');fonte(9,'italic',MUDO);legs[j].forEach((l,q)=>p.text(l,x+w/2,y+hMax+4+q*3.8,{align:'center'}))});y+=alt}}
  else if(k==='tot'){cabe(a.length*5.2+3);a.forEach(x=>{const T=x[0].startsWith('TOTAL');if(T){risco(R-70,R,y-3.6,NAVY,.4);y+=1}fonte(T?13:10.5,T?'bold':'normal',T?NAVY:MUDO);p.text(limpa(x[0]),R-36,y,{align:'right'});p.text(limpa(x[1]),R-2,y,{align:'right'});y+=5.2});y+=2}
 });
 assinaturas();
 const E=S.empresa,N=p.getNumberOfPages();
 for(let i=1;i<=N;i++){p.setPage(i);risco(12,198,277,CLARO,.35);fonte(8.5,'normal',MUDO);
  p.text(limpa(`${E.fantasia}  ·  CNPJ ${E.cnpj}  ·  PIX ${E.pix}`),105,281.5,{align:'center'});
  p.text(limpa([E.email,'WhatsApp '+E.fone,E.endereco,E.cidade].filter(Boolean).join('  ·  ')),105,285.3,{align:'center',maxWidth:W});
  fonte(8,'normal',AZUL);p.text(`Página ${i} de ${N}`,105,292,{align:'center'})}
 p.paginas=ops;return p;
}
/* registra cada desenho do PDF para repetir igual na prévia */
function grava(p){
 const pags=[[]];let at=0;const st={fill:'#000',draw:'#000',txt:'#000',size:10,est:'normal',lw:.2};
 const hex=a=>'rgb('+(a.length<3?[a[0],a[0],a[0]]:a.slice(0,3)).join(',')+')';
 const w=(n,f)=>{const o=p[n].bind(p);p[n]=(...a)=>{f(a);return o(...a)}};
 w('setFontSize',a=>st.size=a[0]);w('setFont',a=>st.est=a[1]||'normal');w('setLineWidth',a=>st.lw=a[0]);w('setTextColor',a=>st.txt=hex(a));w('setFillColor',a=>st.fill=hex(a));w('setDrawColor',a=>st.draw=hex(a));
 w('addPage',()=>{pags.push([]);at=pags.length-1});w('setPage',a=>at=a[0]-1);
 for(const n of['text','rect','line','addImage'])w(n,a=>pags[at].push([n,a,{...st}]));
 return pags;
}
const imagens={};
const carrega=src=>imagens[src]||(imagens[src]=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src}));
let fontesOk;
const carregaFontes=()=>fontesOk||(fontesOk=Promise.all(Object.entries(window.ASSETS.fontes).map(([est,d])=>new FontFace('EBG','url(data:font/ttf;base64,'+d+')',{weight:est==='bold'?'700':'400',style:est==='italic'?'italic':'normal'}).load().then(f=>document.fonts.add(f)))));
async function previa(B,alvo){
 await carregaFontes();
 const pags=pdf(B).paginas,K=1240/210,telas=[];
 for(const ops of pags){
  const c=document.createElement('canvas');c.width=1240;c.height=1754;c.className='folha';const g=c.getContext('2d');g.scale(K,K);
  for(const[n,a,st]of ops){
   if(n==='addImage')g.drawImage(await carrega(a[0]),a[2],a[3],a[4],a[5]);
   else if(n==='rect'){g.fillStyle=st.fill;g.fillRect(a[0],a[1],a[2],a[3])}
   else if(n==='line'){g.strokeStyle=st.draw;g.lineWidth=st.lw;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.stroke()}
   else{const h=st.size*25.4/72;g.fillStyle=st.txt;g.font=`${st.est==='italic'?'italic ':st.est==='bold'?'bold ':''}${h}px EBG,serif`;g.fontKerning='none';g.textAlign=a[3]?.align||'left';[].concat(a[0]).forEach((t,i)=>g.fillText(t,a[1],a[2]+i*h*1.15))}
  }
  telas.push(c);
 }
 alvo.replaceChildren(...telas);alvo.style.display='block';
}
async function baixar(nome,blob){
 if(dl){try{await dl.save({filename:nome,data:blob});return true}catch{msg('O download não foi concluído.');return false}}
 if(window.claude?.use){msg('Esta visualização não permite baixar arquivos.');return false}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return true;
}
let parcelasNovas=0;
const avisoParcelas=()=>parcelasNovas?` ${parcelasNovas} mensalidades lançadas no Financeiro.`:'';
async function salvarDoc(){
 const e=validar(D);if(e){msg(e);return false}
 /* mensalidade que não está no Financeiro: o recibo diria uma parcela e o dinheiro ficaria em outra */
 /* recibo de outro cliente não dá baixa no contrato do primeiro */
 if(D.tipo==='rec'&&D.ctrId){const de=String(S.documentos[D.ctrId]?.clienteNome||'').trim().toLowerCase(),para=D.semCliente?'':D.clienteNome.trim().toLowerCase();if(de&&para&&de!==para)D.ctrId=''}
 if(D.tipo==='rec'&&D.modal==='mensal'&&D.ctrId&&S.documentos[D.ctrId]?.mens){const p=Math.max(1,Math.round(num(D.parcela))||1);if(!S.lanc[D.ctrId+'m'+p]){msg(`A mensalidade ${p} desse contrato não está no Financeiro. Confira o número da parcela.`);return false}}
 /* a baixa da mensalidade só existe no servidor: sem ele, o recibo mudaria e o Financeiro não */
 if(D.tipo==='rec'&&D.modal==='mensal'&&D.ctrId&&db&&typeof Offline!=='undefined'&&!await Offline.alcanca()){msg('Recibo de mensalidade precisa de internet e de tudo enviado. Tente de novo em instantes.');return false}
  if(!D.numero||!D.numero.startsWith(TIPOS[D.tipo][0])||Object.entries(S.documentos).some(([i,x])=>i!==D.id&&x.numero===D.numero)){
  if(db){try{const q=await db.collection('documentos').get();q.docs.forEach(x=>S.documentos[x.id]=normaliza({...x.data()}))}catch{msg('Sem conexão para numerar o documento. Tente de novo.');return false}}
  D.numero=proximo(D.tipo,D.data||hoje())}
 D.status=S.documentos[D.id]?.status||'';if(S.documentos[D.id])D.apelido=S.documentos[D.id].apelido||'';
 const anterior=S.documentos[D.id]?.numero,jaLancado=S.documentos[D.id]?.mens||null;D.mens=jaLancado;parcelasNovas=0;
 try{await gravar('documentos',D.id,structuredClone(D))}catch(x){if(D.numero!==anterior)D.numero='';lsSet(DR,D);throw x}
 const t=termos(D);
 if(t||jaLancado){parcelasNovas=await lancaParcelas(D.id,jaLancado,t);D.mens=t;await gravar('documentos',D.id,structuredClone(D))}
 if(D.tipo==='rec'&&(D.modal!=='mensal'||!D.ctrId)&&S.lanc[D.id]?.ref)await gravar('lanc',D.id,null);
 if(D.tipo==='rec'&&!await baixaParcela(D))await gravar('lanc',D.id,lancLimpo({desc:D.numero+' · '+D.refRec,valor:D.valorRec,data:D.data,pago:true,cliente:D.semCliente?'':D.clienteNome.trim(),cat:S.lanc[D.id]?.cat||'Serviço'}));
 /* o servidor protege a aprovação do cliente: mostra a situação que ficou de verdade */
 if(db&&D.tipo==='orc')try{const x=await db.doc('documentos/'+D.id).get();if(x.exists){const v=x.data();S.documentos[D.id]=normaliza({...v});D.status=S.documentos[D.id].status;if(v.aprovacao)D.aprovacao=v.aprovacao}}catch{}
 if(D.semCliente||!D.clienteNome.trim()){lsSet(DR,D);return true}
 const k=Object.keys(S.clientes).find(i=>S.clientes[i].nome.trim().toLowerCase()===D.clienteNome.trim().toLowerCase())||uid();
 const v0=S.clientes[k]||{},c={nome:D.clienteNome.trim(),doc:D.clienteDoc||v0.doc||'',end:D.clienteEnd||v0.end||'',fone:D.clienteFone||v0.fone||'',email:D.clienteEmail||v0.email||''};
 if(JSON.stringify(S.clientes[k])!==JSON.stringify(c))await gravar('clientes',k,c);
 lsSet(DR,D);return true;
}
/* cria outro documento a partir do atual, sem sobrescrever o original */
function derivar(tipo){
 const o=structuredClone(D);delete o.aprovacao;o.origem=D.origem||D.id;o.id=uid();o.tipo=tipo;o.apelido='';o.ed={};o.numero='';o.data=hoje();
 if(tipo==='rec'){const t=total(o),s=r2(t*num(o.sinal)/100);o.valorRec=String(s>0?s:t).replace('.',',');o.refRec=`${s>0&&s<t?'sinal':'pagamento'} do ${D.tipo==='ctr'?'contrato':'orçamento'} ${D.numero}`;
  if(o.modal==='mensal'){o.valorRec=String(t).replace('.',',');o.parcela='1';o.refRec=`serviço mensal do ${D.tipo==='ctr'?'contrato':'orçamento'} ${D.numero}`}}
 if(D.tipo==='pro'&&tipo==='ctr')o.itens=[{...novoItem(),desc:o.proRef.trim(),un:o.modal==='mensal'?'mês':'un',valor:o.proValor}],o.sinal='0',o.desconto='',o.frete='';
 if(tipo==='rel'){o.relRef=D.numero;o.relServicos=usados(o).filter(i=>i.cat==='servico').map(i=>i.desc).join('\n');o.relMateriais=usados(o).filter(i=>i.cat==='insumo').map(i=>i.desc).join('\n');o.relTitulo=o.relServicos.split('\n')[0]||''}
 if(D.tipo==='orc'&&tipo==='ctr')marcaSituacao(D.id,'aprovado').catch(()=>{});
 o.status='';o.mens=null;o.ctrId=tipo==='rec'&&D.tipo==='ctr'&&o.modal==='mensal'?D.id:'';
 D=o;lsSet(DR,D);tab='doc';render();scrollTo(0,0);msg(TIPOS[tipo][1]+' criado. Confira e gere o documento.');
}
/* ---------- documento pronto ----------
   Depois de gerado, o formulário fica fechado: só muda quem pede para mudar, para um não ser escrito por cima do outro */
let alterando=lsGet('cr-alt')||'';
const altera=id=>{alterando=id;lsSet('cr-alt',id)};
const gerado=()=>!!D.numero&&D.numero.startsWith(TIPOS[D.tipo][0])&&!!S.documentos[D.id]&&alterando!==D.id;
/* cópia para virar outro documento: sem número, assinatura do cliente nem ligação com o anterior */
function copia(){
 const o=structuredClone(D);Object.assign(o,{id:uid(),numero:'',data:hoje(),status:'',mens:null,origem:'',apelido:'',ed:{},assinCli:'',assinCliNome:'',assinCliDoc:'',assinCliData:'',assinCliBase:''});
 delete o.aprovacao;return o;
}
const botoesDerivar=()=>D.tipo==='pro'?'<button class="o" data-a="derivar" data-v="ctr">Virar contrato</button>':['orc','ctr'].includes(D.tipo)?`${D.tipo==='orc'?'<button class="o" data-a="derivar" data-v="ctr">Virar contrato</button>':''}<button class="o" data-a="derivar" data-v="rel">Gerar relatório</button><button class="o" data-a="derivar" data-v="rec">Gerar recibo</button>`:'';
function telaPronto(){
 const ap=D.tipo==='apr';
 if(!ap)queueMicrotask(previaPronto);
 return`<div class="card pronto"><h2>Documento ${esc(D.numero)}</h2>${D.apelido?`<p><b>${esc(D.apelido)}</b></p>`:''}<p><b>${esc(TIPOS[D.tipo][1])}</b> · ${esc(D.semCliente?'sem cliente':D.clienteNome)} · ${dt(D.data)}</p>
 <div class="row acoes"><button class="b" data-a="zap">Enviar pelo WhatsApp</button><button class="b" data-a="pdf">Baixar PDF</button><button class="b" data-a="${ap?'pptx':'word'}">Baixar ${ap?'PowerPoint':'Word'}</button></div>
 <div class="row acoes">${ap?'<button class="o" data-a="ver">Ver prévia</button>':'<button class="o" data-a="editarTxt">Editar no documento</button>'}<button class="o" data-a="alterar">Alterar dados</button><button class="o" data-a="duplicar">Fazer uma cópia</button>${botoesDerivar()}</div>
 <button class="b grande" data-a="limpar">Novo documento</button></div>
 <div id="prev" style="display:none;margin-top:12px"></div>`;
}
async function previaPronto(){
 const p=$('#prev'),d=D;if(!p||p.dataset.feito)return;p.dataset.feito=1;
 if(d.tipo==='rel'&&!await carregaFotosRel(d))msg('Algumas fotos não carregaram.');
 if(p.isConnected&&D===d&&!p.querySelector('.editor'))await mostraPrevia();
}
const marca=(k,rot)=>`<label class="chk"><input type="checkbox" data-c="${k}"${D[k]?' checked':''}> ${rot}</label>`;
const campo=(k,rot,extra='',v=D[k])=>`<label>${rot}<input data-k="${k}" value="${esc(v)}" ${extra}></label>`;
const itemHtml=(i,n)=>`<div class="item" data-n="${n}"><div class="g2"><label>Tipo<select data-i="cat"><option value="servico"${i.cat==='servico'?' selected':''}>Serviço</option><option value="insumo"${i.cat==='insumo'?' selected':''}>Insumo</option></select></label><label>Unidade<input data-i="un" value="${esc(i.un)}"></label></div><label>Descrição<input data-i="desc" list="dlItens" value="${esc(i.desc)}"></label><div class="g3"><label>Qtd<input data-i="qtd" inputmode="decimal" value="${esc(i.qtd)}"></label><label>Valor unit. (R$)<input data-i="valor" inputmode="decimal" value="${esc(i.valor)}"></label><label>&nbsp;<button class="o del" data-a="rmItem" style="display:block;width:100%;margin-top:3px">Remover</button></label></div></div>`;
function telaDoc(){
 if(gerado())return telaPronto();
 const salvo=!!D.numero&&!!S.documentos[D.id];
 const r=D.tipo==='rec',c=D.tipo==='ctr',ap=D.tipo==='apr',rl=D.tipo==='rel',pr=D.tipo==='pro',men=D.modal==='mensal';
 return`<div class="duas"><div><div class="card"><div class="tipos" role="group" aria-label="Tipo de documento">${Object.entries(TIPOS).map(([k,v])=>`<button class="${D.tipo===k?'b':'o'}" data-a="tipo" data-v="${k}" aria-pressed="${D.tipo===k}">${v[1]}</button>`).join('')}</div><button class="o limpa" data-a="limpar">${salvo?'Novo documento':'Limpar seleção'}</button>${salvo?`<p class="aviso">Você está alterando o <b>${esc(D.numero)}</b>. Para fazer outro, toque em Novo documento.</p>`:'<p class="mu">O número sai quando você gerar o documento.</p>'}<div class="g2">${campo('data',rl?'Data de execução':'Data','type="date"')}${D.tipo==='orc'?campo('validade','Validade (dias)','inputmode="numeric"'):''}</div>${ap||rl||pr?'':telaModal()}</div>
 <div class="card"><h2>Cliente</h2>${marca('semCliente','Sem cliente (deixar linhas para preencher à mão)')}${D.semCliente?'':`<button class="b sel-cli" data-a="cliHub">Selecionar cliente cadastrado</button>${campo('clienteNome','Nome / razão social','list="dlCli"')}<div class="g2">${campo('clienteDoc','CPF / CNPJ')}${campo('clienteFone','Telefone','inputmode="tel"')}</div>${r?'':campo('clienteEnd','Endereço')+campo('clienteEmail','E-mail','type="email"')}`}</div>
 ${ap?'':`<div class="card"><h2>Assinatura</h2>${S.assinatura?marca('semAssin','Sair sem a assinatura padrão'):'<p class="mu">Nenhuma assinatura cadastrada.</p><button class="o" data-a="aba" data-v="emp">Cadastrar assinatura</button>'}</div>`}</div><div>
 ${ap?telaApr():pr?telaPro():rl?telaRel():r?`<div class="card"><h2>Recibo</h2>${campo('valorRec','Valor recebido (R$)','inputmode="decimal"')}${campo('refRec','Referente a')}${campo('forma','Forma de pagamento')}</div>`:
 `<div class="card"><h2>Serviços e insumos</h2><button class="b sel-cli" data-a="catHub">Escolher do catálogo</button><div id="itens">${D.itens.map(itemHtml).join('')}</div><div class="row" style="margin-top:8px"><button class="o" data-a="addItem">+ Item</button></div><div class="g2" style="margin-top:10px">${campo('desconto','Desconto (R$)','inputmode="decimal"')}${campo('frete','Frete / deslocamento (R$)','inputmode="decimal"')}</div><div class="tot" id="tot">Total: ${brl(total(D))}</div></div>
 <div class="card"><h2>Condições</h2><div class="g2">${men?'':campo('sinal','Sinal (%)','inputmode="numeric"')}${campo('garantia','Garantia (dias)','inputmode="numeric"')}</div>${campo('forma','Forma de pagamento')}${campo('prazo','Prazo de entrega/execução','placeholder="ex.: 10 dias úteis"')}${c?campo('inicio','Início previsto','type="date"'):''}${campo('local','Local de entrega/execução')}<label>${c?'Disposições especiais':'Observações'}<textarea data-k="obs">${esc(D.obs)}</textarea></label></div>${c?telaClausulas():''}`}
 </div></div>
 <div class="row acoes"><button class="b" data-a="gerar">${salvo?'Salvar alterações':'Gerar documento'}</button>${salvo?'<button class="o" data-a="salvarNovo">Salvar como novo</button>':''}<button class="o" data-a="ver">Ver prévia</button></div>
 <div id="prev" style="display:none;margin-top:12px"></div><datalist id="dlCli"></datalist><datalist id="dlItens"></datalist>`;
}
function atualizaListas(){const a=$('#dlCli'),b=$('#dlItens');if(a)a.innerHTML=Object.values(S.clientes).map(c=>`<option value="${esc(c.nome)}">`).join('');if(b)b.innerHTML=Object.values(S.itens).map(c=>`<option value="${esc(c.desc)}">`).join('')}
const lista=(o,fn,vazio)=>Object.entries(o).length?Object.entries(o).map(fn).join(''):`<p class="mu">${vazio}</p>`;
let renomeando='';
const nomeDoc=d=>d.apelido||(d.semCliente?'(cliente em branco)':d.clienteNome||'(sem cliente)');
const linhaNome=(id,d)=>renomeando===id?`<b>${esc(d.numero)}</b><input id="novoNome" value="${esc(nomeDoc(d))}" aria-label="Nome do documento" enterkeyhint="done" maxlength="80"><div class="row"><button class="b" data-a="nomeSalvar" data-v="${esc(id)}">Salvar nome</button><button class="o" data-a="renomear" data-v="">Cancelar</button></div>`
 :`<button class="nome-doc" data-a="renomear" data-v="${esc(id)}" aria-label="Renomear ${esc(d.numero)}"><span><b>${esc(d.numero)}</b> · ${esc(nomeDoc(d))}</span>${ico('caneta',15)}</button>${d.apelido&&!d.semCliente&&d.clienteNome?`<div class="mu">${esc(d.clienteNome)}</div>`:''}`;
async function renomeia(id){
 const d=S.documentos[id];if(!d)return;const t=$('#novoNome').value.trim().slice(0,80);
 /* em branco, ou igual ao nome do cliente, volta a acompanhar o cliente */
 const apelido=t===(d.clienteNome||'')?'':t===nomeDoc({...d,apelido:''})?'':t;
 await gravar('documentos',id,{...structuredClone(d),apelido});if(D.id===id){D.apelido=apelido;lsSet(DR,D)}
 renomeando='';render();msg('Nome alterado.');
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='novoNome'){e.preventDefault();$('[data-a=nomeSalvar]').click()}});
function telaHist(){const o=Object.fromEntries(Object.entries(S.documentos).sort((a,b)=>(b[1].data+b[1].numero).localeCompare(a[1].data+a[1].numero)));
 return resumoOrc()+`<div class="card"><h2>Documentos salvos</h2>${lista(o,([id,d])=>`<div class="lst"><div class="info">${linhaNome(id,d)}<div class="mu">${dt(d.data)} · ${d.tipo==='apr'?esc(d.aprServico||'Apresentação comercial'):d.tipo==='rel'?esc(d.relTitulo):d.tipo==='pro'?brl(num(d.proValor))+(d.modal==='mensal'?'/mês':''):brl(d.tipo==='rec'?num(d.valorRec):total(d))+(mensal(d)&&d.tipo!=='rec'?'/mês':'')}</div>${situacaoHtml(id,d)}</div><div class="row"><button class="o" data-a="abrir" data-v="${esc(id)}">Abrir</button><button class="o del" data-a="excluir" data-col="documentos" data-v="${esc(id)}">Excluir</button></div></div>`,'Nenhum documento ainda.')}</div>`}
function telaItens(){return`<div class="card"><h2>Novo item do catálogo</h2><label>Tipo<select id="nCat"><option value="servico">Serviço</option><option value="insumo">Insumo</option></select></label><label>Descrição<input id="nDesc"></label><div class="g2"><label>Unidade<input id="nUn" value="un"></label><label>Valor unit. (R$)<input id="nVal" inputmode="decimal"></label></div><button class="b" data-a="addCat">Adicionar</button></div><div class="card"><h2>Catálogo</h2>${lista(S.itens,([id,i])=>`<div class="lst"><div><b>${esc(i.desc)}</b><div class="mu">${i.cat==='insumo'?'Insumo':'Serviço'} · ${brl(num(i.valor))} / ${esc(i.un)}</div></div><button class="o del" data-a="excluir" data-col="itens" data-v="${esc(id)}">Excluir</button></div>`,'Cadastre aqui o que você vende com frequência. No documento, a descrição sugere e preenche o preço.')}</div>`}
const CE={razao:'Razão social',fantasia:'Nome fantasia',resp:'Responsável',cnpj:'CNPJ',endereco:'Endereço da empresa',cidade:'Cidade/UF',email:'E-mail',fone:'WhatsApp',banco:'Banco',agencia:'Agência',conta:'Conta',pix:'Chave PIX'};
function telaEmp(){return`<div class="card"><h2>Assinatura padrão</h2>${window.ASSIN_CIFRADA&&(!S.assinatura||!S.empresa.conta)?'<label>Código para trazer a assinatura e os dados do banco<input id="codAssin" autocapitalize="characters" autocomplete="off" placeholder="XXXX-XXXX-XXXX"></label><button class="b" data-a="ativarAssin">Trazer assinatura e banco</button><p class="mu">Digite uma vez só: fica salvo na nuvem.</p>':''}${S.assinatura?`<img class="assin" src="${esc(S.assinatura)}" alt="Assinatura cadastrada"><div class="row"><button class="o del" data-a="delAssin">Remover</button></div><p class="mu">Para trocar, desenhe ou envie outra.</p>`:''}<p class="mu">Desenhe com o dedo no quadro:</p><canvas id="pad" width="900" height="300"></canvas><div class="row"><button class="b" data-a="salvarPad">Salvar desenho</button><button class="o" data-a="limparPad">Limpar</button></div><label style="margin-top:12px">Ou envie uma foto da assinatura em papel branco<input type="file" id="fotoAssin" accept="image/*"></label></div><div class="card"><h2>Dados da empresa</h2><p class="mu">Estes dados saem no texto e no rodapé dos documentos.</p><button class="o" data-a="aba" data-v="marca" style="margin-bottom:10px">Logotipo e cor</button>${Object.entries(CE).map(([k,v])=>`<label>${v}<input data-e="${k}" value="${esc(S.empresa[k])}"></label>`).join('')}<button class="b" data-a="salvarEmp">Salvar dados</button></div>`}
/* ---------- configurações ---------- */
const PADROES={validade:['Validade do orçamento (dias)','15'],sinal:['Sinal (%)','50'],garantia:['Garantia (dias)','90'],forma:['Forma de pagamento','PIX ou transferência bancária'],prazo:['Prazo de entrega/execução',''],local:['Local de entrega/execução','']};
const temaAtual=()=>lsGet('cr-tema')||'auto';
function aplicaTema(){const t=temaAtual();if(t==='auto')delete document.documentElement.dataset.tema;else document.documentElement.dataset.tema=t}
const virgem=d=>!d.numero&&!d.clienteNome&&!d.valorRec&&!d.obs&&!d.desconto&&!d.frete&&!d.aprServico&&!d.proRef&&!d.proValor&&!d.proEscopo&&!d.proEquipe?.length&&!d.aprCases?.length&&!['relTitulo','relRef','relProblema','relServicos','relMateriais','relMedicoes','relRecom','clienteDoc','clienteEnd','clienteFone','clienteEmail'].some(k=>d[k])&&!d.relDiario&&!d.relMed?.length&&!d.fotos?.length&&!d.clausulas?.length&&!d.itens.some(i=>i.desc.trim()||i.valor);
async function salvarPref(p){if(!pronto){msg('Aguarde o carregamento.');return}
 try{if(db)await db.doc('config/preferencias').set(p);else if(!lsSet(LS,{...S,pref:p}))throw 0;S.pref=p;if(virgem(D)){D=novo(D.tipo);lsSet(DR,D)}msg('Configurações salvas.')}catch{msg('Não foi possível salvar.')}}
function telaCfg(){const t=temaAtual(),p=S.pref;return`<div class="card"><h2>Aparência</h2><div class="row">${[['auto','Automático'],['claro','Claro'],['escuro','Escuro']].map(([k,v])=>`<button class="${t===k?'b':'o'}" data-a="tema" data-v="${k}">${v}</button>`).join('')}</div><p class="mu">Vale só neste aparelho.</p></div>
<div class="card"><h2>Padrões dos documentos</h2><p class="mu">Já vêm preenchidos em cada documento novo.</p>${Object.entries(PADROES).map(([k,[r,v]])=>`<label>${r}<input data-cf="${k}" value="${esc(p[k]??v)}"></label>`).join('')}<label>Hashtags das legendas<input data-cf="hashtags" value="${esc(p.hashtags??hashPadrao())}"></label><button class="b" data-a="salvarPref">Salvar padrões</button></div>
<div class="card"><h2>Empresa e assinatura</h2><p class="mu">Dados, conta, PIX e assinatura que saem nos documentos.</p><div class="row"><button class="o" data-a="aba" data-v="emp">Abrir dados da empresa</button><button class="o" data-a="aba" data-v="marca">Logotipo e cor</button></div></div>
<div class="card"><h2>Ajuda${noSite?' e acesso':''}</h2><div class="row"><button class="o" data-a="tutorial">Ver o tutorial</button>${noSite?'<button class="o" data-a="sair">Sair</button>':''}</div></div>
<div class="card"><h2>Cópia de segurança</h2><div class="row"><button class="o" data-a="exportar">Baixar backup</button></div><label style="margin-top:10px">Restaurar backup (.json)<input type="file" id="imp" accept=".json,application/json"></label></div>`}
const ABAS={equipe:['Equipe',telaEquipe],equip:['Equipamentos',telaEquip],pix:['Cobrar com Pix',telaPix],resumo:['Contador e MEI',telaResumo],compras:['Lista de compras',telaCompras],avisos:['Avisos',telaAvisos],agenda:['Agenda',telaAgenda],margem:['Margem de lucro',telaMargem],estoque:['Estoque',telaEstoque],mod:['Modelos',telaMod],doc:['Documento',telaDoc],chk:['Checklist',telaChk],fin:['Financeiro',()=>alertaMei()+telaFin()],hist:['Histórico',telaHist],cli:['Clientes',telaCli],itens:['Catálogo',telaItens],posts:['Posts',telaPosts],emp:['Empresa',telaEmp],marca:['Minha marca',telaMarca]};
const MENU={doc:['Documento',['doc','hist','mod']],chk:['Checklist',['chk','equip','agenda','equipe','avisos']],fin:['Financeiro',['fin','pix','resumo','margem','estoque','compras']],posts:['Posts',['posts']],cad:['Cadastros',['cli','itens','emp','marca']]};
const SUB={equipe:'Equipe',equip:'Equipamentos',pix:'Pix',resumo:'Contador',compras:'Compras',avisos:'Avisos',chk:'Serviços',agenda:'Agenda',fin:'Lançamentos',margem:'Margem',estoque:'Estoque',mod:'Modelos',doc:'Novo documento',hist:'Salvos',cli:'Clientes',itens:'Catálogo',emp:'Empresa',marca:'Marca'};
function ligaPad(){const c=$('#pad');if(!c)return;const g=c.getContext('2d');g.lineWidth=5;g.lineCap=g.lineJoin='round';g.strokeStyle='#06283D';let on=false;
 const pos=e=>{const b=c.getBoundingClientRect();return[(e.clientX-b.left)*c.width/b.width,(e.clientY-b.top)*c.height/b.height]};
 c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);const[x,y]=pos(e);g.beginPath();g.moveTo(x,y)};c.onpointermove=e=>{if(!on)return;g.lineTo(...pos(e));g.stroke();c.dataset.sujo=1};c.onpointerup=c.onpointercancel=()=>on=false}
/* recorta a área escrita e deixa o papel transparente */
function recorta(fonte,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(fonte,0,0,w,h);const im=g.getImageData(0,0,w,h),d=im.data;
 const lum=i=>d[i]*.3+d[i+1]*.59+d[i+2]*.11;let papel=0,n=0;for(let i=0;i<d.length;i+=40)if(d[i+3]>200){papel+=lum(i);n++}papel=n>w*h/20?papel/n:255;
 let x0=w,y0=h,x1=0,y1=0;for(let i=0;i<d.length;i+=4){const a=d[i+3]<20?0:Math.max(0,Math.min(1,(papel-lum(i)-35)/60));d[i+3]=Math.round(a*255);if(a>.5){const x=i/4%w,y=i/4/w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
 if(x1-x0<20||y1-y0<5)return'';g.putImageData(im,0,0);const o=document.createElement('canvas'),k=Math.min(1,500/(x1-x0+1));o.width=Math.ceil((x1-x0+1)*k);o.height=Math.ceil((y1-y0+1)*k);o.getContext('2d').drawImage(c,x0,y0,x1-x0+1,y1-y0+1,0,0,o.width,o.height);return o.toDataURL('image/png')}
/* assinatura e dados bancários vão cifrados no site; só abrem com o código */
const limpaCod=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
async function abreCifrado(cod,{sal,iv,dados}){
 const b=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(limpaCod(cod)),'PBKDF2',false,['deriveKey']),k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b(sal),iterations:200000},base,{name:'AES-GCM',length:256},false,['decrypt']);
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b(iv)},k,b(dados)));
}
/* preenche só o que ainda está em branco na Empresa */
async function completaEmpresa(cod){
 try{const d=JSON.parse(await abreCifrado(cod,window.EMPRESA_CIFRADA)),e={...S.empresa};for(const[k,v]of Object.entries(d))if(!e[k])e[k]=v;
  await db.doc('config/empresa').set(e);S.empresa=e;render()}catch(x){console.error(x);msg('Não consegui preencher os dados bancários. Confira em Cadastros, Empresa.')}
}
async function ativarAssin(cod){
 if(limpaCod(cod).length!==12){msg('O código tem 12 letras e números.');return}
 let img;try{img=await abreCifrado(cod,window.ASSIN_CIFRADA)}catch{msg('Código incorreto.');return}
 await salvarAssin(img);
}
async function salvarAssin(img){if(!pronto){msg('Aguarde o carregamento.');return false}if(img&&!assinOk(img)){msg('Não consegui ler a assinatura. Tente outra foto, com fundo branco e boa luz.');return false}
 try{if(db){const r=db.doc('config/assinatura');img?await r.set({img}):await r.delete();S.assinatura=img}else{const a=S.assinatura;S.assinatura=img;if(!lsSet(LS,S)){S.assinatura=a;throw 0}}msg(img?'Assinatura salva.':'Assinatura removida.');render();return true}catch{msg('Não foi possível salvar a assinatura.');return false}}
function render(){if(tab!=='marca')rascMarca=null;if(tab==='cli'&&render.aba!=='cli'&&noSite&&pronto)setTimeout(clCarrega);
 const g=Object.keys(MENU).find(k=>MENU[k][1].includes(tab)),telas=g?MENU[g][1]:[];
 $('#nav').innerHTML=Object.entries(MENU).map(([k,[r,t]])=>`<button data-a="aba" data-v="${t[0]}" class="${k===g?'on':''}"${k===g?' aria-current="page"':''}>${ico(k,22)}<span>${r}</span></button>`).join('');
 const sub=telas.length>1?`<div class="sub">${telas.map(t=>`<button class="${t===tab?'on':''}" data-a="aba" data-v="${t}">${SUB[t]}</button>`).join('')}</div>`:'';
 $('#app').innerHTML=sub+(tab==='cfg'?telaCfg:ABAS[tab][1])();$('#cfg').classList.toggle('on',tab==='cfg');document.body.dataset.aba=tab;window.arruma?.();enfeitar();window.tiraRepetidos?.();if(render.aba!==tab){render.aba=tab;scrollTo(0,0)}atualizaListas();ligaPad();if(tab==='posts')pArte();if(tab==='mod')desenhaModelo()}
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.dataset.k){D[t.dataset.k]=t.value;if(t.dataset.k==='clienteNome'){const c=Object.values(S.clientes).find(c=>c.nome===t.value);if(c){Object.assign(D,{clienteDoc:c.doc,clienteEnd:c.end,clienteFone:c.fone,clienteEmail:c.email});for(const k of['clienteDoc','clienteEnd','clienteFone','clienteEmail']){const el=$(`[data-k=${k}]`);if(el)el.value=D[k]}}}}
 else if(t.dataset.i){const box=t.closest('.item'),it=D.itens[box.dataset.n];it[t.dataset.i]=t.value;if(t.dataset.i==='desc'){const c=Object.values(S.itens).find(c=>c.desc===t.value);if(c){Object.assign(it,{cat:c.cat,un:c.un,valor:c.valor});for(const k of['cat','un','valor'])$(`[data-i=${k}]`,box).value=it[k]}}}
 else return;
 const x=$('#tot');if(x)x.textContent='Total: '+brl(total(D));lsSet(DR,D);
});
document.addEventListener('change',async e=>{
 if(e.target.dataset.c){D[e.target.dataset.c]=e.target.checked;lsSet(DR,D);render();return}
 if(e.target.id==='fotoAssin'&&e.target.files[0]){const u=URL.createObjectURL(e.target.files[0]);try{const i=await carrega(u),k=Math.min(1,1200/Math.max(i.width,i.height));await salvarAssin(recorta(i,Math.round(i.width*k),Math.round(i.height*k))||'x')}catch{msg('Não consegui abrir essa imagem.')}finally{URL.revokeObjectURL(u);delete imagens[u]}return}
 if(e.target.id!=='imp'||!e.target.files[0])return;
 try{const j=JSON.parse(await e.target.files[0].text());if(!j.documentos||!j.clientes)throw 0;
  const fora=[];
  for(const c of['clientes','itens','documentos','cases','lanc','servicos','agenda','estoque','custos','chkmod','equip'])for(const[id,o]of Object.entries(c==='lanc'&&db?.parcelas?{}:j[c]||{})){if(/^[a-z0-9]+$/i.test(id)&&o&&typeof o==='object'){const dono=c==='documentos'&&o.numero&&S.documentos[id]?.numero!==o.numero&&Object.entries(S.documentos).find(([k,d])=>k!==id&&d.numero===o.numero)?.[1];
   if(dono){fora.push(`${o.numero} já é de ${dono.clienteNome||'um documento sem cliente'}`);continue}
   await gravar(c,id,c==='documentos'?normaliza(o):c==='lanc'?lancLimpo(o):c==='servicos'?limpaServ(o):c==='cases'?{titulo:String(o.titulo||''),texto:String(o.texto||''),fotos:fotosDe(o),criado:+o.criado||Date.now()}:o)}}
  if(db?.parcelas)await restauraLanc(j.lanc);await restauraFotos(j.fotos);
  if(j.pref&&typeof j.pref==='object')await salvarPref({...S.pref,...j.pref});await restauraEquipe(j.equipeDados);
  if(j.empresa)await salvarEmpresa({...EMP,...j.empresa});const mm=limpaMarca(j.marca);if(mm.cor||mm.logo)await salvarMarca(mm);if(assinOk(j.assinatura))await salvarAssin(j.assinatura);msg(fora.length?`Restaurado, menos: ${fora.join('; ')}.`:'Backup restaurado.');render()}catch{msg('Arquivo de backup inválido ou restauração incompleta.')}
});
/* salva o documento e gera o arquivo pedido */
async function gera(a){if(await salvarDoc()){
    if(D.tipo==='rel'&&!await carregaFotosRel(D)){render();msg('Não consegui carregar todas as fotos. Confira a internet e tente de novo.')}
    else{const ext={pdf:'.pdf',word:'.docx',pptx:'.pptx',zap:'.pdf'}[a],n=`${D.numero} ${D.apelido?D.apelido:D.tipo==='apr'?D.clienteNome||D.aprServico:D.semCliente?'em branco':D.clienteNome}`.normalize('NFD').replace(/[^\w -]/g,'').trim().slice(0,70)+ext;
     msg('Gerando arquivo…');try{const blob=a==='word'?await wordDoc(blocos(D)):a==='pptx'?await pptxSlides(D):D.tipo==='apr'?await pdfSlides(D):pdf(blocos(D)).output('blob');render();if(a==='zap'){telaEnvio(structuredClone(D),blob,n);if(avisoParcelas())msg(avisoParcelas().trim())}else if(await baixar(n,blob))msg('Arquivo gerado: '+n+'.'+avisoParcelas())}catch(x){console.error(x);msg('Não consegui gerar o arquivo. Confira a internet e tente de novo.')}}}}
let ocupado=false;
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;if(a==='aba'){tab=v;if(v==='chk')chkAberto='';render();return}if(ocupado)return;ocupado=true;
 try{
  if(a==='tipo'){if(v!==D.tipo){if(S.documentos[D.id]){Object.assign(D,{origem:D.origem||D.id,id:uid(),numero:'',apelido:'',assinCli:'',assinCliNome:'',assinCliDoc:'',assinCliData:'',assinCliBase:''})}D.tipo=v;D.ed={};D.ctrId='';D.mens=null;lsSet(DR,D);render()}}
  else if(a==='tema'){lsSet('cr-tema',v);aplicaTema();render()}
  else if(a==='salvarPref'){await salvarPref({...S.pref,...Object.fromEntries([...document.querySelectorAll('[data-cf]')].map(x=>[x.dataset.cf,x.value.trim()]))})}
  else if(a==='aprPadrao'){if(!pronto)msg('Aguarde o carregamento.');else{const p={...S.pref,...Object.fromEntries(APR_K.map(k=>[k,D[k]]))};try{if(db)await db.doc('config/preferencias').set(p);else if(!lsSet(LS,{...S,pref:p}))throw 0;S.pref=p;msg('Textos padrão salvos.')}catch{msg('Não foi possível salvar.')}}}
  else if(a==='ativarAssin'){const c=$('#codAssin').value;await ativarAssin(c);if(db&&S.assinatura)await completaEmpresa(c)}
  else if(a==='tutorial'){tutorial()}
  else if(a==='sair'){sair()}
  else if(a==='caseNovo'){caseForm('')}
  else if(a==='caseEditar'){caseForm(v)}
  else if(a==='cliHub'){cliHub()}
  else if(a==='catHub'){catHub()}
  else if(a==='cliSalvar'){await cliSalvar()}
  else if(a==='cliEditar'){cliEdit=v;render();scrollTo(0,0)}
  else if(a==='cliCancelar'){cliEdit='';render()}
  else if(a==='limpar'){D=novo(D.tipo);altera('');lsSet(DR,D);render();scrollTo(0,0)}
  else if(a==='alterar'){altera(D.id);render();scrollTo(0,0)}
  else if(a==='duplicar'){D=copia();altera('');lsSet(DR,D);render();scrollTo(0,0);msg('Cópia criada. Ajuste o que mudar e toque em Gerar documento.')}
  else if(a==='gerar'||a==='salvarNovo'){const antes=D;if(a==='salvarNovo'){D=copia();D.data=antes.data}
   const salvou=await salvarDoc().catch(x=>{D=antes;throw x});
   if(salvou){altera('');render();scrollTo(0,0);msg(D.numero+' pronto.'+avisoParcelas())}else D=antes}
  else if(a==='addItem'){D.itens.push(novoItem());render()}
  else if(a==='rmItem'){D.itens.splice(b.closest('.item').dataset.n,1);if(!D.itens.length)D.itens.push(novoItem());lsSet(DR,D);render()}
  else if(acaoRel(a,v)){}
  else if(acaoPro(a,v)){}
  else if(await acaoCampo(a,v)){}
  else if(await acaoChk(a,v)){}
  else if(a==='modal'){D.modal=v;lsSet(DR,D);render()}
  else if(a==='addCl'){D.clausulas.push({t:'',x:''});lsSet(DR,D);render()}
  else if(a==='rmCl'){D.clausulas.splice(+v,1);lsSet(DR,D);render()}
  else if(a==='rmFoto'){D.fotos.splice(+v,1);lsSet(DR,D);render()}
  else if(a==='ver'){const er=validar(D);if(er)msg(er);else{const p=$('#prev');if(D.tipo==='apr'){const{telas}=await desenhaSlides(D);p.replaceChildren(...telas);p.style.display='block'}else{if(D.tipo==='rel'&&!await carregaFotosRel(D))msg('Algumas fotos não carregaram.');await mostraPrevia()}p.scrollIntoView({behavior:'smooth'})}}
  else if(a==='editarTxt')mostraEditor();
  else if(a==='aplicarTxt')await aplicaEditor();
  else if(a==='cancelarTxt')await mostraPrevia();
  else if(a==='originalTxt'){D.ed={};lsSet(DR,D);if(S.documentos[D.id])await salvarDoc();await mostraPrevia()}
  else if(a==='modVer'){modTipo=v;render()}
  else if(a==='modNovo'){D=novo(modTipo);lsSet(DR,D);tab='doc';render()}
  else if(a==='pdf'||a==='word'||a==='pptx'||a==='zap'){await gera(a)}
  else if(a==='derivar'){if(await salvarDoc()&&!(v==='rel'&&await relDoServico()))derivar(v)}
  else if(a==='renomear'){renomeando=v;render();$('#novoNome')?.select()}
  else if(a==='nomeSalvar')await renomeia(v);
  else if(a==='abrir'){altera('');D=normaliza(structuredClone(S.documentos[v]));lsSet(DR,D);tab='doc';render();if(D.tipo==='rel'){const d=D;await carregaFotosRel(d);if(D===d&&tab==='doc')render()}}
  else if(a==='usar'){const c=S.clientes[v];D=novo('orc');Object.assign(D,{clienteNome:c.nome,clienteDoc:c.doc,clienteEnd:c.end,clienteFone:c.fone,clienteEmail:c.email});tab='doc';render()}
  else if(a==='excluir'){const rec=b.dataset.col==='documentos'&&S.documentos[v]?.tipo==='rec'&&!!S.lanc[v];if(b.dataset.ok){const m=b.dataset.col==='documentos'&&S.documentos[v]?.mens;if(m)await lancaParcelas(v,m,null);if(rec)await gravar('lanc',v,null);await gravar(b.dataset.col,v,null);render()}else{b.dataset.ok=1;b.textContent=rec?'Apaga o recebimento. Toque de novo':'Toque de novo'}}
  else if(a==='addCat'){const d=$('#nDesc').value.trim(),val=$('#nVal').value;if(!d||num(val)<=0)msg('Informe descrição e valor.');else{await gravar('itens',uid(),{cat:$('#nCat').value,desc:d,un:$('#nUn').value||'un',valor:val});render()}}
  else if(a==='limparPad'){const c=$('#pad');c.getContext('2d').clearRect(0,0,c.width,c.height);delete c.dataset.sujo}
  else if(a==='salvarPad'){const c=$('#pad');if(!c.dataset.sujo)msg('Desenhe a assinatura primeiro.');else await salvarAssin(recorta(c,c.width,c.height)||'x')}
  else if(a==='delAssin'){if(b.dataset.ok)await salvarAssin('');else{b.dataset.ok=1;b.textContent='Toque de novo'}}
  else if(a==='salvarEmp'){const o={...S.empresa};document.querySelectorAll('[data-e]').forEach(i=>o[i.dataset.e]=i.value.trim());await salvarEmpresa(o)}
  else if(a==='exportar'){await baixar(`backup-claython-${hoje()}.json`,new Blob([JSON.stringify({...S,fotos:await fotosBackup(),equipeDados:await equipeBackup()})],{type:'application/json'}))}
 }catch(err){if(err)console.error(err)}finally{ocupado=false}
});
$('#marca').src=window.ASSETS.emblema;
aplicaTema();if(!window.claude?.use){const s=lsGet(LS);if(s?.pref)S.pref=s.pref}D=normaliza(lsGet(DR)||{id:uid()});render();carregaFontes().catch(()=>{});iniciarPosts();iniciar().then(abreDoLink).then(async()=>{if(D.tipo==='rel'&&D.fotos.length){await carregaFotosRel(D);if(tab==='doc')render()}});
