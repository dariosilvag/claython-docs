'use strict';
/* Apresentação comercial e cases de serviços realizados */
const APR={
 texto:'Somos a Claython Robert, empresa de Manaus dedicada à prestação de serviços e ao fornecimento de insumos. Apresentamos abaixo como podemos atender a sua necessidade e alguns trabalhos já realizados.',
 servicos:['Prestação de serviços sob medida','Fornecimento de insumos e materiais','Manutenção e reparos','Instalação e montagem','Atendimento a residências e empresas'].join('\n'),
 dif:['Orçamento detalhado antes de começar','Prazo e condições combinados por escrito','Garantia sobre o serviço entregue','Contrato e recibo em cada atendimento'].join('\n')
};
const aprPadrao=()=>({aprServico:'',aprTexto:S.pref?.aprTexto||APR.texto,aprServicos:S.pref?.aprServicos||APR.servicos,aprDif:S.pref?.aprDif||APR.dif,aprCases:[]});
const fotoOk=f=>typeof f==='string'&&f.startsWith('data:image/jpeg;base64,')&&f.length<=95000;
const fotosDe=c=>(Array.isArray(c?.fotos)?c.fotos:[]).filter(fotoOk).slice(0,2);
const casesOrdem=()=>Object.entries(S.cases).sort((a,b)=>(b[1].criado||0)-(a[1].criado||0));
const linhas=t=>String(t||'').split('\n').map(l=>l.trim()).filter(Boolean);

function telaApr(){
 const area=(k,rot,n)=>`<label>${rot}<textarea data-k="${k}" rows="${n}">${esc(D[k])}</textarea></label>`;
 const todos=casesOrdem();
 return`<div class="card"><h2>Apresentação</h2>${campo('aprServico','Serviço que você quer vender','placeholder="ex.: Manutenção de ar-condicionado"')}${area('aprTexto','Texto de abertura',5)}${area('aprServicos','O que fazemos (um item por linha)',6)}${area('aprDif','Diferenciais (um item por linha)',5)}<button class="o" data-a="aprPadrao">Salvar textos como padrão</button></div>
 <div class="card"><h2>Cases de serviços</h2><p class="mu">Marque os trabalhos que entram nesta apresentação.</p>${todos.length?todos.map(([id,c])=>`<div class="lst"><label class="chk case"><input type="checkbox" data-case="${esc(id)}"${D.aprCases.includes(id)?' checked':''}>${fotosDe(c)[0]?`<img src="${esc(fotosDe(c)[0])}" alt="">`:''}<span><b>${esc(c.titulo)}</b></span></label><div class="row"><button class="o" data-a="caseEditar" data-v="${esc(id)}">Editar</button><button class="o del" data-a="excluir" data-col="cases" data-v="${esc(id)}">Excluir</button></div></div>`).join(''):'<p class="mu">Nenhum case cadastrado ainda.</p>'}<button class="b sel-cli" data-a="caseNovo">Novo case com fotos</button></div>`;
}

function blocosApr(d){
 const E=S.empresa,B=[],H=t=>B.push(['h',t]),P=t=>B.push(['p',t]);
 B.push(['title','APRESENTAÇÃO COMERCIAL']);
 if(d.aprServico.trim())B.push(['sub',d.aprServico.trim()]);else B.push(['sub','Serviços e insumos']);
 if(!d.semCliente&&d.clienteNome.trim())P('Preparada para '+d.clienteNome.trim()+'.');
 if(d.aprTexto.trim())P(d.aprTexto.trim());
 const lista=(t,x)=>{const l=linhas(x);if(!l.length)return;H(t);P(l.map(i=>'•  '+i).join('\n'))};
 lista('O QUE FAZEMOS',d.aprServicos);lista('POR QUE CONTRATAR',d.aprDif);
 const cs=d.aprCases.map(id=>[id,S.cases[id]]).filter(x=>x[1]);
 cs.forEach(([id,c],i)=>B.push(['case',{id,titulo:c.titulo,texto:c.texto||'',fotos:fotosDe(c),primeiro:!i}]));
 H('VAMOS CONVERSAR');
 P([E.resp||E.fantasia,E.fone&&'WhatsApp '+E.fone,E.email,E.cidade].filter(Boolean).join('\n'));
 P(`${E.cidade}, ${dtExt(d.data)}.`);
 return B;
}

/* reduz a foto até caber no limite de armazenamento */
async function comprimeFoto(arquivo){
 const u=URL.createObjectURL(arquivo);
 try{
  const i=new Image();await new Promise((ok,no)=>{i.onload=ok;i.onerror=no;i.src=u});
  for(let lado=1100;lado>=300;lado=Math.round(lado*.85)){
   const k=Math.min(1,lado/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);
   const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);
   const s=c.toDataURL('image/jpeg',.74);if(s.length<=90000)return s;
  }
  throw new Error('grande');
 }finally{URL.revokeObjectURL(u)}
}

function caseForm(id){
 const c=S.cases[id]||{},fotos=fotosDe(c).slice(),d=document.createElement('dialog');d.id='hub';
 d.innerHTML=`<div class="hub-topo"><h2>${id?'Editar case':'Novo case'}</h2><button type="button" class="o" data-h="fechar">Fechar</button></div><div class="hub-lista"><label>Título do trabalho<input id="cTit" maxlength="70" value="${esc(c.titulo)}" placeholder="ex.: Reforma elétrica em loja"></label><label>O que foi feito<textarea id="cTxt" rows="4" maxlength="500">${esc(c.texto)}</textarea></label><div class="fotos"></div><label>Adicionar fotos (até 2)<input type="file" id="cFoto" accept="image/*" multiple></label></div><button type="button" class="b" data-h="salvar">Salvar case</button>`;
 document.body.append(d);d.addEventListener('close',()=>d.remove());
 const pinta=()=>d.querySelector('.fotos').innerHTML=fotos.map((f,n)=>`<figure><img src="${esc(f)}" alt="Foto ${n+1}"><button type="button" class="o del" data-h="tira" data-v="${n}">Tirar foto</button></figure>`).join('');
 pinta();let lendo=false;
 d.addEventListener('change',async e=>{
  if(e.target.id!=='cFoto')return;const arqs=[...e.target.files];e.target.value='';lendo=true;
  for(const a of arqs){if(fotos.length>=2){msg('Cada case leva até 2 fotos.');break}try{fotos.push(await comprimeFoto(a))}catch{msg('Não consegui abrir uma das fotos.')}}
  lendo=false;pinta();
 });
 d.addEventListener('click',async e=>{
  const b=e.target.closest('[data-h]');if(!b)return;const h=b.dataset.h;
  if(h==='fechar')d.close();
  if(h==='tira'){fotos.splice(+b.dataset.v,1);pinta()}
  if(h==='salvar'){
   if(lendo){msg('Aguarde as fotos carregarem.');return}
   const titulo=$('#cTit',d).value.trim();if(!titulo){msg('Dê um título ao case.');return}
   const novoId=id||uid();b.disabled=true;
   try{await gravar('cases',novoId,{titulo,texto:$('#cTxt',d).value.trim(),fotos,criado:c.criado||Date.now()})}catch{b.disabled=false;return}
   if(!id){D.aprCases.push(novoId);lsSet(DR,D)}
   d.close();render();msg('Case salvo.');
  }
 });
 d.showModal();
}
document.addEventListener('change',e=>{
 const id=e.target.dataset?.case;if(!id)return;
 D.aprCases=D.aprCases.filter(x=>x!==id);if(e.target.checked)D.aprCases.push(id);lsSet(DR,D);
});
