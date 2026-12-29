'use strict';
/* Grupo 2: Pix com QR code, limite do MEI e contador, garantia, lista de compras, contratos a vencer */
document.head.insertAdjacentHTML('beforeend','<style>.sub{flex-wrap:wrap}.sub button{flex:1 1 30%}.pixqr{display:block;width:100%;max-width:240px;margin:12px auto;background:#fff;border-radius:8px;image-rendering:pixelated}.din-txt{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 system-ui;border:1px solid var(--ln);border-radius:10px;padding:10px;margin:8px 0}.pixcod{overflow-wrap:anywhere;font-size:12px}a.btn-l{display:inline-flex;align-items:center;gap:6px;min-height:42px;border:1px solid var(--ln);border-radius:8px;padding:8px 12px;font:600 13px system-ui;color:var(--ac);text-decoration:none}</style>');
const MEI_TETO=81000;
let pixValor='',pixDesc='',contMes='';
const diasDe=(data,n)=>{const d=new Date(data+'T12:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
const prefSalva=async o=>{await salvarPref({...S.pref,...o});render()};
const zapTexto=(t,fone)=>{let f=String(fone||'').replace(/\D/g,'');if(f.length>=10&&f.length<=11)f='55'+f;return`https://wa.me/${f.length>=12?f:''}?text=${encodeURIComponent(t)}`};
const botZap=(t,fone,r='WhatsApp')=>`<a class="btn-l zap" href="${esc(zapTexto(t,fone))}" target="_blank" rel="noopener">${ico('zap',16)}${r}</a>`;
const botMail=(assunto,t)=>`<a class="btn-l" href="${esc('mailto:?subject='+encodeURIComponent(assunto)+'&body='+encodeURIComponent(t))}">E-mail</a>`;
const botCopiar=(t,r='Copiar texto')=>`<button class="o" data-din="copiar" data-v="${esc(t)}">${r}</button>`;
const fonteCli=nome=>Object.values(S.clientes).find(c=>semAcento(c.nome.trim())===semAcento(String(nome||'').trim()))?.fone||'';

/* ---------- Pix (BR Code estático) ---------- */
const cpfOk=s=>{const dig=n=>{let a=0;for(let i=0;i<n;i++)a+=s[i]*(n+1-i);return a*10%11%10};return!/^(\d)\1+$/.test(s)&&dig(9)===+s[9]&&dig(10)===+s[10]};
function chavePix(k){
 k=String(k||'').trim();
 if(k.includes('@'))return k.toLowerCase();
 if(/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(k))return k.toLowerCase();
 const n=k.replace(/\D/g,'');
 if(k.startsWith('+')||k.includes('('))return'+'+(n.length<=11?'55'+n:n);
 if(/[.\/]/.test(k))return n; /* escrito como CPF ou CNPJ */
 if(/^55[1-9]{2}\d{8,9}$/.test(n))return'+'+n;
 /* telefone sem parênteses: fixo (10 números) ou celular (DDD + 9), a não ser que seja um CPF válido */
 if(/^[1-9]{2}\d{8}$/.test(n)||/^[1-9]{2}9\d{8}$/.test(n)&&(/^\d{2}[\s-]+9/.test(k)||!cpfOk(n)))return'+55'+n;
 return n;
}
const crc16=s=>{let c=0xFFFF;for(const ch of s){c^=ch.charCodeAt(0)<<8;for(let i=0;i<8;i++)c=c&0x8000?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')};
const ascii=(s,n)=>semAcento(s).toUpperCase().replace(/[^A-Z0-9 ]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
function pixCodigo(chave,valor,nome,cidade){
 const c=(id,v)=>id+String(v.length).padStart(2,'0')+v;
 const s=c('00','01')+c('26',c('00','br.gov.bcb.pix')+c('01',chave))+c('52','0000')+c('53','986')+(valor>0?c('54',valor.toFixed(2)):'')+c('58','BR')+c('59',ascii(nome,25)||'RECEBEDOR')+c('60',ascii(String(cidade).split('/')[0],15)||'BRASIL')+c('62',c('05','***'))+'6304';
 return s+crc16(s);
}
const pixAtual=()=>{const E=S.empresa,k=chavePix(E.pix);return k&&k.length<=77?pixCodigo(k,r2(num(pixValor)),E.razao.replace(/^[\d\s.\/-]+/,'')||E.fantasia,E.cidade):''};
function pixDesenha(){
 const box=$('#pixBox');if(!box)return;const cod=pixAtual();
 if(!cod){box.innerHTML='<p class="mu">Cadastre a chave Pix em Cadastros, Empresa.</p>';return}
 const q=qrcode(0,'M');q.addData(cod);q.make();const n=q.getModuleCount(),m=4,e=6,cv=document.createElement('canvas');cv.width=cv.height=(n+m*2)*e;cv.className='pixqr';cv.setAttribute('aria-label','QR code do Pix');
 const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+m)*e,(y+m)*e,e,e);
 const v=r2(num(pixValor)),t=`${S.empresa.fantasia}: pagamento por Pix${v>0?' de '+brl(v):''}${pixDesc?' referente a '+pixDesc:''}.\n\nCopie o código abaixo e cole no app do banco, na opção Pix copia e cola:\n\n${cod}`;
 box.innerHTML=`<p style="text-align:center"><b style="font-size:24px">${v>0?brl(v):'Valor livre'}</b><br><span class="mu">Chave: ${esc(chavePix(S.empresa.pix))}</span></p>`;
 box.append(cv);
 box.insertAdjacentHTML('beforeend',`<div class="row">${botCopiar(cod,'Copiar código Pix')}${botZap(t,'','Enviar no WhatsApp')}</div><p class="mu pixcod">${esc(cod)}</p><p class="mu">Antes de enviar, confira no app do banco se o nome e a chave são os seus.</p>`);
}
function telaPix(){
 setTimeout(pixDesenha);
 return`<div class="card"><h2>Cobrar com Pix</h2><div class="g2"><label>Valor (R$)<input id="pixValor" inputmode="decimal" value="${esc(pixValor)}" placeholder="vazio = livre"></label><label>Referente a<input id="pixDesc" value="${esc(pixDesc)}"></label></div><div id="pixBox"></div></div>`;
}

/* ---------- MEI e contador ---------- */
const recebidoEm=pre=>somaV(lancs().filter(([,l])=>l.tipo==='entrada'&&l.pago&&l.data.startsWith(pre)));
const teto=()=>num(S.pref.meiTeto)||MEI_TETO;
function meiInfo(){const ano=hoje().slice(0,4),v=recebidoEm(ano),t=teto();return{ano,v,t,pct:Math.round(v/t*100)}}
const meiBarra=m=>`<span class="prog"><i style="width:${Math.min(100,m.pct)}%"></i></span><p><b>${brl(m.v)}</b> de ${brl(m.t)} em ${m.ano} (${m.pct}%)<br><span class="${m.pct>=80?'sai':'mu'}">${m.v>m.t?'Passou do limite. Fale com o contador.':m.pct>=80?'Perto do limite: faltam '+brl(r2(m.t-m.v))+'. Fale com o contador.':'Faltam '+brl(r2(m.t-m.v))+' para o limite.'}</span></p>`;
const alertaMei=()=>{if(S.pref.meiOff)return'';const m=meiInfo();return m.pct>=80?`<div class="card"><h2>Limite do MEI</h2>${meiBarra(m)}</div>`:''};
function resumoContador(mes){
 const t=lancs().filter(([,l])=>l.pago&&l.data.startsWith(mes)),m=meiInfo();
 const grupo=tipo=>{const x=t.filter(([,l])=>l.tipo===tipo);const c=x.reduce((a,[,l])=>(a[l.cat]=r2((a[l.cat]||0)+num(l.valor)),a),{});return`${brl(somaV(x))}${Object.entries(c).map(([k,v])=>`\n- ${k}: ${brl(v)}`).join('')}`};
 return`${S.empresa.razao} - CNPJ ${S.empresa.cnpj}
${MESES[+mes.slice(5)-1]} de ${mes.slice(0,4)} (valores recebidos e pagos)

Receitas: ${grupo('entrada')}

Despesas: ${grupo('saida')}

Recebido no ano ${m.ano}: ${brl(m.v)} (${m.pct}% de ${brl(m.t)})`;
}
function telaResumo(){
 const mes=contMes||somaMes(hoje().slice(0,7),-1),c=resumoContador(mes);
 return`<div class="card"><h2>Para o contador</h2><label>Mês<input type="month" id="contMes" value="${mes}"></label><div class="din-txt">${esc(c)}</div><div class="row">${botZap(c)}${botMail('Resumo do mês - '+S.empresa.fantasia,c)}${botCopiar(c)}<button class="o" data-din="planilha" data-v="${mes}">Baixar planilha do mês</button></div></div>
 <div class="card"><h2>Limite do MEI</h2>${meiBarra(meiInfo())}<details><summary>Ajustar limite</summary><label>Limite anual (R$)<input id="meiTeto" inputmode="decimal" value="${paraCentavos(teto())}"></label><p class="mu">Confirme o valor do ano com o contador. A conta usa o que foi marcado como recebido.</p><div class="row"><button class="b" data-din="teto">Salvar limite</button><button class="o" data-din="meiOff">${S.pref.meiOff?'Ligar o alerta no Financeiro':'Não sou MEI: desligar alerta'}</button></div></details></div>`;
}

/* ---------- garantia e contratos ---------- */
function garantias(){
 const h=hoje();
 return Object.entries(S.documentos).filter(([,d])=>d.tipo==='rel'&&d.relTitulo?.trim()&&ehData(d.data)).map(([id,d])=>{
  const orc=d.relRef&&Object.values(S.documentos).find(o=>o.numero===d.relRef);
  const dias=Math.max(0,Math.round(num(d.garantia||orc?.garantia||S.pref.garantia||90))),fim=diasDe(d.data,dias);
  return{id,d,dias,fim,vale:fim>=h};
 }).filter(g=>g.dias>0).sort((a,b)=>String(b.d.data).localeCompare(a.d.data));
}
function termo(g){
 const E=S.empresa,d=g.d,L='____________________________',B=[['title','TERMO DE GARANTIA'],['sub',`Referente ao relatório ${d.numero}`]];
 B.push(['kv',[['Cliente',d.semCliente?'':d.clienteNome],['Serviço',d.relTitulo],['Local',d.local],['Entrega',dt(d.data)],['Prazo',g.dias+' dias'],['Válida até',dt(g.fim)]].filter(x=>x[1])]);
 B.push(['h','Serviços cobertos'],['p',linhas(d.relServicos).map((l,i)=>`${i+1}. ${l}`).join('\n')||d.relTitulo]);
 B.push(['h','Condições'],['p',`${E.razao}, CNPJ ${E.cnpj}, garante os serviços acima por ${g.dias} dias a contar da entrega. A garantia não cobre mau uso, danos causados por terceiros ou por eventos da natureza, nem alterações feitas por outra pessoa. Esta garantia contratual não reduz os direitos previstos no Código de Defesa do Consumidor.`],['p','Para acionar a garantia, entre em contato pelo WhatsApp '+E.fone+'.'],['p',`${E.cidade}, ${dtExt(d.data)}.`]);
 B.push(['sig',String(E.resp||E.razao).toUpperCase(),'CNPJ '+E.cnpj,d.semAssin?'':S.assinatura],['sig',d.clienteNome||L,'Cliente']);
 return B;
}
const contratos=()=>Object.entries(S.documentos).filter(([,d])=>d.tipo==='ctr'&&d.modal==='mensal'&&ehData(d.data)).map(([id,d])=>({id,d,fim:mesDia(ehData(d.inicio)?d.inicio:d.data,nMeses(d))}))
 .filter(x=>x.fim>=diasDe(hoje(),-30)&&x.fim<=diasDe(hoje(),60)).sort((a,b)=>a.fim.localeCompare(b.fim));
function telaAvisos(){
 const c=contratos(),g=garantias(),h=hoje(),E=S.empresa;
 return`<div class="card"><h2>Contratos a vencer</h2>${c.length?c.map(({id,d,fim})=>{const t=`Olá${d.clienteNome?', '+d.clienteNome:''}! Aqui é da ${E.fantasia}. Nosso contrato ${d.numero} ${fim<h?'venceu':'vence'} em ${dt(fim)}. Vamos renovar?`;
  return`<div class="fin-l"><div class="fin-c"><b class="fin-t">${esc(d.apelido||d.clienteNome||d.numero)}</b><b>${dt(fim)}</b></div><div class="mu"><span class="tag ${fim<h?'ruim':''}">${fim<h?'Venceu':'Vence em breve'}</span> ${esc(d.numero)} · ${brl(total(d))} por mês</div><div class="row">${botZap(t,d.clienteFone||fonteCli(d.clienteNome),'Falar em renovar')}<button class="o" data-a="abrir" data-v="${esc(id)}">Abrir contrato</button></div></div>`}).join(''):'<p class="mu">Nenhum contrato mensal vencendo nos próximos 60 dias.</p>'}</div>
 <div class="card"><h2>Garantias</h2><p class="mu">Cada relatório de entrega gera o termo sozinho.</p>${g.length?g.slice(0,40).map(x=>{const d=x.d,t=`Olá${d.clienteNome?', '+d.clienteNome:''}! Aqui é da ${E.fantasia}. O serviço "${d.relTitulo}", entregue em ${dt(d.data)}, tem garantia até ${dt(x.fim)}.`;
  return`<div class="fin-l"><div class="fin-c"><b class="fin-t">${esc(d.relTitulo)}</b><b>${dt(x.fim)}</b></div><div class="mu"><span class="tag ${x.vale?'ok':''}">${x.vale?'Em garantia':'Encerrada'}</span> ${esc(d.clienteNome||'Sem cliente')}</div><div class="row"><button class="b" data-din="termo" data-v="${esc(x.id)}">Baixar termo</button>${botZap(t,d.clienteFone||fonteCli(d.clienteNome),'Avisar cliente')}</div></div>`}).join(''):'<p class="mu">Ainda não há relatórios de entrega.</p>'}</div>`;
}

/* ---------- lista de compras ---------- */
const paraComprar=()=>{const ja=S.pref.comprados||[];return Object.entries(S.documentos).filter(([id,d])=>d.tipo==='orc'&&d.status==='aprovado'&&!ja.includes(id)&&usados(d).some(i=>i.cat==='insumo'))};
function compras(){
 const m=new Map();
 for(const[,d]of paraComprar())for(const i of usados(d).filter(i=>i.cat==='insumo')){
  const k=semAcento(i.desc.trim())+'|'+semAcento(i.un),x=m.get(k)||{desc:i.desc.trim(),un:i.un,qtd:0,de:new Set()};x.qtd+=num(i.qtd);x.de.add(d.numero);m.set(k,x)}
 return[...m.values()].map(x=>{
  const e=Object.values(S.estoque).find(e=>semAcento(String(e.nome).trim())===semAcento(x.desc)&&semAcento(e.un)===semAcento(x.un)),tem=e?num(e.qtd):0;
  return{...x,tem,falta:Math.max(0,Math.round((x.qtd-tem)*1000)/1000)}});
}
const qt=v=>String(Math.round(v*1000)/1000).replace('.',',');
function telaCompras(){
 const docs=paraComprar(),l=compras(),falta=l.filter(x=>x.falta>0);
 const t=`Olá! Pode me passar o preço destes itens?\n\n${falta.map(x=>`- ${qt(x.falta)} ${x.un} - ${x.desc}`).join('\n')}\n\nObrigado, ${S.empresa.fantasia}.`;
 return`<div class="card"><h2>Lista de compras</h2><p class="mu">Vem dos insumos dos orçamentos aprovados, já descontando o estoque.</p>${l.length?l.map(x=>`<div class="fin-l"><div class="fin-c"><b class="fin-t">${esc(x.desc)}</b><b>${x.falta?qt(x.falta)+' '+esc(x.un):'Tem no estoque'}</b></div><div class="mu">Precisa de ${qt(x.qtd)} ${esc(x.un)}${x.tem?' · no estoque '+qt(x.tem):''} · ${[...x.de].map(esc).join(', ')}</div></div>`).join(''):'<p class="mu">Nada para comprar. Marque um orçamento como Aprovado em Documento, Salvos.</p>'}
 ${falta.length?`<div class="row">${botZap(t,'','Enviar ao fornecedor')}${botCopiar(t,'Copiar lista')}</div>`:''}</div>
 ${docs.length?`<div class="card"><h2>Já comprou?</h2>${docs.map(([id,d])=>`<div class="fin-l"><b class="fin-t">${esc(d.numero)} · ${esc(d.apelido||d.clienteNome||'Sem cliente')}</b><div class="row"><button class="o" data-din="comprado" data-v="${esc(id)}">Marcar como comprado</button></div></div>`).join('')}</div>`:''}
 ${(S.pref.comprados||[]).length?'<button class="o" data-din="desfazer">Desfazer a última marcação</button><p class="mu">A despesa lançada continua no Financeiro.</p>':''}`;
}
function compradoForm(id){
 const d=S.documentos[id];
 finDialogo('Marcar como comprado',`<p><b>${esc(d.numero)}</b> <span class="mu">${esc(d.clienteNome||'')}</span></p><label>Quanto pagou (opcional)<input name="v" inputmode="decimal" placeholder="R$"></label><p class="mu">Se informar, o valor entra como despesa e na margem deste serviço.</p>`,
 async v=>{const q=r2(num(v('v')));if(q<0)return'O valor não pode ser negativo.';
  if(q>0){await gravar('custos',id,{itens:[...custosDe(id),{desc:'Compra de materiais',valor:paraCentavos(q)}]});
   await gravar('lanc',uid(),lancLimpo({tipo:'saida',desc:'Materiais - '+d.numero,valor:paraCentavos(q),data:hoje(),pago:true,cat:'Material',cliente:d.clienteNome}))}
  await salvarPref({...S.pref,comprados:[...(S.pref.comprados||[]).filter(x=>x!==id),id]})});
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-din]');if(!b)return;const a=b.dataset.din,v=b.dataset.v;
 try{
  if(a==='copiar'){try{await navigator.clipboard.writeText(v);msg('Copiado.')}catch{msg('Não consegui copiar. Selecione o texto e copie.')}}
  else if(a==='pixLanc'){const l=lancLimpo(S.lanc[v]);pixValor=paraCentavos(num(l.valor));pixDesc=l.desc;tab='pix';render()}
  else if(a==='planilha'){finMes=v;await finCsv()}
  else if(a==='teto'){const t=num($('#meiTeto').value);if(t<=0)msg('Informe o limite.');else await prefSalva({meiTeto:t})}
  else if(a==='meiOff')await prefSalva({meiOff:!S.pref.meiOff});
  else if(a==='termo'){const g=garantias().find(x=>x.id===v);if(g&&await baixar(`Garantia ${g.d.numero}.pdf`,pdf(termo(g)).output('blob')))msg('Termo gerado.')}
  else if(a==='comprado')compradoForm(v);
  else if(a==='desfazer')await prefSalva({comprados:(S.pref.comprados||[]).slice(0,-1)});
 }catch(x){if(x){console.error(x);msg('Não foi possível concluir.')}}
});
document.addEventListener('input',e=>{if(e.target.id==='pixValor'){pixValor=e.target.value;pixDesenha()}else if(e.target.id==='pixDesc'){pixDesc=e.target.value;pixDesenha()}});
document.addEventListener('change',e=>{if(e.target.id==='contMes'&&e.target.value){contMes=e.target.value;render()}});
