/* Editor do texto na prévia. Cada trecho alterado é guardado pelo texto original:
   se os dados mudarem e o trecho for refeito, vale o texto novo (nunca um valor antigo). */
const chaveEd=(k,a,b)=>k==='kv'?`kv|${a}|${b}`:`${k}|${a}`;
function aplicaEdicao(d,B){
 const ed=d.ed||{},tem=c=>Object.prototype.hasOwnProperty.call(ed,c),r=[];
 for(const x of B){
  const[k,a]=x;
  if(k==='p'||k==='h'||k==='title'){const c=chaveEd(k,a);if(!tem(c))r.push(x);else if(ed[c].trim())r.push([k,ed[c]])}
  else if(k==='kv'){const l=[];for(const[rot,val]of a){const c=chaveEd('kv',rot,val);if(!tem(c))l.push([rot,val]);else if(ed[c].trim())l.push([rot,ed[c]])}r.push(['kv',l])}
  else r.push(x);
 }
 return r;
}
function trechos(B){
 const r=[];
 for(const[k,a]of B){
  if(k==='title')r.push({c:chaveEd(k,a),t:a,rot:'Título'});
  else if(k==='h')r.push({c:chaveEd(k,a),t:a,rot:'Subtítulo'});
  else if(k==='p')r.push({c:chaveEd(k,a),t:a,rot:'Texto'});
  else if(k==='kv')for(const[rot,val]of a)r.push({c:chaveEd('kv',rot,val),t:val,rot});
 }
 return r;
}
let edTrechos=[];
async function mostraPrevia(){
 const p=$('#prev');await previa(blocos(D),p);
 const n=Object.keys(D.ed||{}).length;
 p.insertAdjacentHTML('afterbegin',`<p class="mu">Toque no documento para editar o texto.</p><div class="row acoes">${gerado()&&tab==='doc'?'':'<button class="b" data-a="editarTxt">Editar no documento</button>'}${n?'<button class="o" data-a="originalTxt">Voltar ao texto original</button>':''}</div>`);enfeitar();
}
/* o documento aberto como folha: cada texto é editado no próprio lugar */
/* o que não é texto corrido aparece como está; muda em Alterar dados */
const fixo=(k,a)=>k==='t'?`<div class="e-fixo">${a.map(r=>`<p>${esc(r[0]+'. '+r[1]+' · '+r[2]+' · '+r[4])}</p>`).join('')}</div>`
 :k==='tot'?`<div class="e-fixo">${a.map(r=>`<p>${esc(r[0]+': '+r[1])}</p>`).join('')}</div>`
 :k==='dest'||k==='dir'||k==='sub'?`<p class="e-sub">${esc(a)}</p>`
 :k==='fotos'?'<p class="e-fixo">Fotos (mude em Alterar dados)</p>':k==='sig'?'<p class="e-fixo">Assinatura</p>':'';
function mostraEditor(){
 const p=$('#prev'),B=blocosBase(D);edTrechos=trechos(B);let i=0;
 const campo=(cls,rot)=>{const x=edTrechos[i],v=D.ed?.[x.c]??x.t;return`<div class="${cls}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(rot)}" data-ed="${i++}">${esc(v)}</div>`};
 const corpo=B.map(([k,a])=>k==='title'?campo('e-tit','Título'):k==='h'?campo('e-h','Subtítulo'):k==='p'?campo('e-p','Texto'):k==='kv'?a.map(([rot])=>`<div class="e-kv"><b>${esc(rot)}</b>${campo('e-v',rot)}</div>`).join(''):fixo(k,a)).join('');
 p.innerHTML=`<div class="editor"><p class="mu">Toque em qualquer texto e escreva. Apague tudo de um trecho para tirá-lo do documento.</p><div class="papel">${corpo}</div><div class="row acoes barra-ed"><button class="b" data-a="aplicarTxt">Salvar texto</button><button class="o" data-a="cancelarTxt">Cancelar</button></div></div>`;
 p.style.display='block';enfeitar();p.scrollIntoView();
}
/* tocar na folha da prévia abre a edição */
document.addEventListener('click',e=>{if(e.target.matches('#prev canvas.folha')&&D.tipo!=='apr')mostraEditor()});
/* colar entra como texto puro */
document.addEventListener('paste',e=>{if(!e.target.closest?.('.papel [data-ed]'))return;e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))});
async function aplicaEditor(){
 const ed={};
 document.querySelectorAll('[data-ed]').forEach(t=>{const x=edTrechos[t.dataset.ed],v=t.innerText.replace(/\u00a0/g,' ').replace(/\n$/,'');if(v!==x.t)ed[x.c]=v});
 D.ed=ed;lsSet(DR,D);
 if(S.documentos[D.id]){if(!await salvarDoc())return;msg('Texto alterado e salvo.')}else msg('Texto alterado. Toque em Gerar documento para guardar.');
 await mostraPrevia();$('#prev').scrollIntoView();
}

/* ---------- modelos de exemplo (cliente fictício, sem assinatura, marcados como sem validade) ---------- */
let modTipo='orc';
const MOD_TIPOS=['orc','pro','ctr','rec','rel'];
function fotoExemplo(fase){
 const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');
 const ret=(x,y,w,h,cor,r=10)=>{g.fillStyle=cor;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const bola=(x,y,r,cor)=>{g.fillStyle=cor;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 ret(0,0,800,600,'#dfe7ea',0);ret(0,470,800,130,'#9aa7ad',0);
 const limpo=fase==='depois';
 ret(170,150,460,320,limpo?'#f7f9fa':'#c9c3b6',24);ret(200,190,230,230,'#2c3947',115);
 for(let i=100;i>=20;i-=20){g.strokeStyle=limpo?'#9fe0d4':'#8d8474';g.lineWidth=7;g.beginPath();g.arc(315,305,i,0,7);g.stroke()}
 ret(460,190,140,40,'#2c3947',8);bola(485,210,9,limpo?'#22b573':'#d64545');
 for(let i=0;i<6;i++)ret(460,260+i*28,140,12,'#8a97a0',6);
 if(fase==='antes')for(let i=0;i<70;i++)bola(180+(i*137)%440,160+(i*89)%300,4+(i%5)*3,'#6e604a88');
 if(fase==='durante'){ret(600,330,46,190,'#e0a030',14);ret(586,296,74,56,'#5b6670',12);ret(80,430,150,80,'#b23b3b',12);ret(120,410,70,26,'#5b6670',8)}
 const rot='Foto de exemplo · '+FASES[fase];g.font='700 28px system-ui,sans-serif';ret(24,24,g.measureText(rot).width+40,54,'#06283D',12);g.fillStyle='#fff';g.fillText(rot,44,61);
 return c.toDataURL('image/jpeg',.85);
}
function exemplo(tipo){
 const base={id:'exemplo'+tipo,tipo,numero:'EXEMPLO',data:hoje(),semAssin:true,clienteNome:'Condomínio Residencial Exemplo',clienteDoc:'00.000.000/0000-00',clienteEnd:'Rua Exemplo, 100, Manaus/AM',clienteFone:'(92) 90000-0000',clienteEmail:'sindico@exemplo.com',
  itens:[{cat:'servico',desc:'Manutenção preventiva de ar-condicionado split',un:'un',qtd:'4',valor:'180,00'},{cat:'insumo',desc:'Gás refrigerante R410A',un:'kg',qtd:'2',valor:'95,00'}],
  forma:'PIX',prazo:'5 dias úteis',local:'Rua Exemplo, 100',garantia:'90',sinal:'50'};
 if(tipo==='pro')Object.assign(base,{modal:'mensal',meses:'12',proAc:'Maria Exemplo — Síndica',proRef:'Manutenção predial e de ar-condicionado',proEscopo:'Fornecimento de mão de obra para manutenção preventiva e corretiva do condomínio.',proValor:'3.200,00',proEquipe:[{f:'Técnico de manutenção',n:'1',e:'5x2',h:'08h às 17h',a:'Reparos civis, elétricos e hidráulicos e limpeza de filtros de ar-condicionado'}]});
 if(tipo==='rec')Object.assign(base,{valorRec:'455,00',refRec:'sinal do contrato EXEMPLO'});
 if(tipo==='rel'){Object.assign(base,{relTitulo:'Manutenção de ar-condicionado',relServicos:'Limpeza das serpentinas e filtros\nTroca do capacitor\nCarga de gás refrigerante',relMateriais:'Capacitor 35 uF\n2 kg de gás R410A',relProblema:'Aparelho ligava, mas não gelava, e estava com os filtros obstruídos.',relSituacao:'Equipamento testado e funcionando normalmente.',
   relMed:[{o:'Temperatura de saída do ar',a:'22 °C',d:'11 °C'}],
   fotos:[{id:'exantes',fase:'antes',leg:'Serpentina e filtros com sujeira acumulada'},{id:'exdurante',fase:'durante',leg:'Limpeza e troca do capacitor'},{id:'exdepois',fase:'depois',leg:'Equipamento limpo e funcionando'}]});
  for(const f of base.fotos)FOTOS[f.id]=FOTOS[f.id]||fotoExemplo(f.fase)}
 return normaliza(base);
}
function telaMod(){
 return`<div class="card"><h2>Modelos</h2><p class="mu">Exemplos de como cada documento sai. Cliente fictício, sem assinatura e sem validade.</p><div class="tipos" role="group" aria-label="Modelo">${MOD_TIPOS.map(k=>`<button class="${modTipo===k?'b':'o'}" data-a="modVer" data-v="${k}" aria-pressed="${modTipo===k}">${TIPOS[k][1]}</button>`).join('')}</div><button class="o limpa" data-a="modNovo">Fazer ${modTipo==='pro'?'uma':'um'} ${TIPOS[modTipo][1].toLowerCase()} ${modTipo==='pro'?'minha':'meu'}</button></div><div id="modPrev"></div>`;
}
async function desenhaModelo(){
 const alvo=$('#modPrev'),tipo=modTipo;if(!alvo)return;
 const d=exemplo(tipo),B=blocos(d);B.unshift(['aviso','MODELO DE EXEMPLO · SEM VALIDADE']);
 const tmp=document.createElement('div');await previa(B,tmp);
 if(modTipo===tipo&&$('#modPrev')===alvo)alvo.replaceChildren(...tmp.children);
}
