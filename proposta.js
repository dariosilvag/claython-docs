'use strict';
/* Proposta comercial e técnica: carta, sumário e seções numeradas. Seção em branco não sai. */
const PRO_TXT={
 proRev:'',proAc:'',proRef:'',proEscopo:'',proValor:'',proValidade:'30',
 proMateriais:'Os materiais e peças necessários serão por conta da Contratante.',
 proFiscal:'Periodicamente o responsável pelo contrato visitará o Contratante para acompanhar o andamento das atividades e esclarecer dúvidas sobre o contrato e os serviços.',
 proUniforme:'Os profissionais utilizarão uniformes e EPIs conforme a necessidade dos serviços e as normas aplicáveis, fornecidos pela Contratada.\nFerramentas por conta da Contratada.',
 proBeneficios:'',
 proIncluso:'No preço estão inclusos os custos de mão de obra nas condições propostas, transporte de pessoal, equipamentos de segurança, ferramentas e uniformes.',
 proPagamento:'O pagamento deverá ser realizado em até 30 (trinta) dias após a emissão da nota fiscal.',
 proReajuste:'Anualmente, de acordo com a convenção coletiva da categoria no período.',
 proConsid:'Refeição por conta do Contratante\nTransporte dos profissionais por conta da Contratada\nAndaimes e plataformas serão fornecidos pelo Contratante\nServiços que exijam intervenção do fabricante não estão inclusos\nHoras extras não estão inclusas nesta proposta\nDestinação final de resíduos a cargo do Contratante\nEquipamentos para trabalho em espaços confinados não estão inclusos'
};
const novaFuncao=()=>({f:'',n:'1',e:'',h:'',a:''});
const proPadrao=()=>({...PRO_TXT,proEquipe:[]});
function normalizaPro(d){
 for(const k in PRO_TXT)d[k]=String(d[k]??'');
 d.proEquipe=Array.isArray(d.proEquipe)?d.proEquipe.map(x=>Object.fromEntries(Object.entries(novaFuncao()).map(([k,v])=>[k,String(x?.[k]??v)]))):[];
 return d;
}
const funcoes=d=>d.proEquipe.filter(x=>x.f.trim());
function validarPro(d){
 if(!d.proRef.trim())return'Informe a referência (o serviço proposto).';
 if(!d.proEscopo.trim()&&!funcoes(d).length)return'Descreva o escopo ou adicione a equipe.';
 if(num(d.proValor)<=0)return'Informe o preço.';
 return'';
}
const itensDe=t=>String(t).split('\n').map(x=>x.trim()).filter(Boolean);
function blocosPro(d,assin){
 const E=S.empresa,B=[],H=t=>B.push(['h',t]),P=t=>B.push(['p',t]),L='______________________________';
 const men=d.modal==='mensal',v=num(d.proValor),meses=nMeses(d),ref=d.proRef.trim().replace(/\.+$/,''),dias=Math.round(num(d.proValidade))||30;
 const lista=t=>itensDe(t).map(x=>'• '+x).join('\n');
 B.push(['title','PROPOSTA TÉCNICA E COMERCIAL'],['sub',`Nº ${d.numero||'(gerado ao salvar)'}${d.proRev.trim()?'  ·  '+d.proRev.trim():''}`],['dir',`${E.cidade.split('/')[0]}, ${dtExt(d.data)}.`]);
 H('À');P(d.semCliente?L:d.clienteNome);
 const ac=[d.proAc.trim()||(d.semCliente?L:''),d.semCliente?'':d.clienteEmail].filter(Boolean);
 if(ac.length)P('A/C.: '+ac.join(' — '));
 P(`Ref.: ${ref}.`);P('Prezados,');
 P(`Atendendo à sua solicitação, encaminhamos nossa proposta técnica e comercial referente a: ${ref}.`);
 P('Esperando atender plenamente às expectativas, colocamo-nos à disposição para os esclarecimentos que se fizerem necessários.');
 P('Atenciosamente,');
 B.push(['sig',String(E.resp||E.razao).toUpperCase(),`CNPJ ${E.cnpj} · WhatsApp ${E.fone}`,assin],['quebra']);
 const sec=[],S_=(nome,fn)=>sec.push([nome,fn]);
 S_('Escopo',()=>{
  if(d.proEscopo.trim())P(d.proEscopo.trim());
  const eq=funcoes(d);if(eq.length)H('Equipe');
  for(const x of eq){const n=Math.max(1,Math.round(num(x.n))||1);H(`${x.f.trim()} — ${n} ${n>1?'profissionais':'profissional'}`);
   const l=[['Escala',x.e],['Horário',x.h],['Atividades',x.a]].filter(y=>y[1].trim()).map(([r,t])=>`• ${r}: ${t.trim().replace(/\.+$/,'')}.`);if(l.length)P(l.join('\n'))}
  for(const[t,k]of[['Materiais e peças','proMateriais'],['Fiscalização','proFiscal'],['Uniformes, EPIs e ferramentas','proUniforme']])if(d[k].trim()){H(t);P(d[k].trim())}
  if(itensDe(d.proBeneficios).length){H('Benefícios dos profissionais');P(lista(d.proBeneficios))}
 });
 S_(men?'Preço mensal':'Preço',()=>{P(men?`O valor mensal para a realização dos serviços, com base no mês de ${new Date((d.data||hoje())+'T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}, é de:`:'O valor para a realização dos serviços é de:');
  B.push(['dest',brl(v)]);P(`(${extenso(v)}${men?' por mês':''})`);if(d.proIncluso.trim())P(d.proIncluso.trim())});
 if(d.proPagamento.trim())S_('Condições de pagamento',()=>P(d.proPagamento.trim()));
 if(d.proReajuste.trim())S_('Reajustamento',()=>P(d.proReajuste.trim()));
 S_('Validade da proposta',()=>P(`Esta proposta é válida por ${dias} dias corridos, contados da data de sua apresentação.`));
 if(men)S_('Prazo contratual',()=>P(`O prazo contratual para a realização dos serviços será de ${meses} ${meses>1?'meses':'mês'}.`));
 else if(d.prazo.trim())S_('Prazo de execução',()=>P(`Prazo de execução: ${d.prazo.trim().replace(/\.+$/,'')}.`));
 if(itensDe(d.proConsid).length)S_('Considerações',()=>P(lista(d.proConsid)));
 H('Sumário');B.push(['kv',sec.map(([n],i)=>[String(i+1),n])],['quebra']);
 sec.forEach(([n,fn],i)=>{H(`${i+1} — ${n}`);fn()});
 return B;
}
/* ---------- telas ---------- */
function telaPro(){
 const men=D.modal==='mensal';
 return`<div class="card"><h2>1. Apresentação</h2>${areaD('proRef','Referência (o serviço proposto)',2,'ex.: Manutenção predial e de ar-condicionado')}<div class="g2">${campo('proAc','Aos cuidados de','placeholder="nome e cargo"')}${campo('proRev','Revisão','placeholder="ex.: REV01"')}</div></div>
 <div class="card"><h2>2. Escopo</h2>${areaD('proEscopo','Descrição do escopo',4)}<h3>Equipe</h3>${D.proEquipe.map((x,i)=>`<div class="item"><div class="g2"><label>Função<input data-eq="${i}" data-f="f" value="${esc(x.f)}" placeholder="ex.: Eletricista"></label><label>Profissionais<input data-eq="${i}" data-f="n" value="${esc(x.n)}" inputmode="numeric"></label></div><div class="g2"><label>Escala<input data-eq="${i}" data-f="e" value="${esc(x.e)}" placeholder="ex.: 5x2"></label><label>Horário<input data-eq="${i}" data-f="h" value="${esc(x.h)}" placeholder="ex.: 08h às 17h"></label></div><label>Atividades<textarea data-eq="${i}" data-f="a" rows="3">${esc(x.a)}</textarea></label><button class="o del" data-a="rmFunc" data-v="${i}">Remover função</button></div>`).join('')}<button class="o" data-a="addFunc">+ Função</button>${areaD('proMateriais','Materiais e peças',2)}${areaD('proFiscal','Fiscalização',3)}${areaD('proUniforme','Uniformes, EPIs e ferramentas',3)}<h3>Benefícios dos profissionais</h3>${listaRel('proBeneficios','ex.: Seguro de vida','+ Outro benefício')}</div>
 <div class="card"><h2>3. Preço e condições</h2>${telaModalPro()}${campo('proValor',men?'Preço mensal (R$)':'Preço total (R$)','inputmode="decimal"')}${men?campo('meses','Prazo contratual (meses)','inputmode="numeric"'):campo('prazo','Prazo de execução','placeholder="ex.: 10 dias úteis"')}${areaD('proIncluso','O que está incluso no preço',3)}${areaD('proPagamento','Condições de pagamento',2)}${areaD('proReajuste','Reajustamento',2)}${campo('proValidade','Validade da proposta (dias)','inputmode="numeric"')}</div>
 <div class="card"><h2>4. Considerações</h2>${listaRel('proConsid','ex.: Refeição por conta do Contratante','+ Outra consideração')}</div>`;
}
const telaModalPro=()=>`<div class="modal row" role="group" aria-label="Modalidade">${[['avulso','Serviço avulso'],['mensal','Mensal (contrato)']].map(([v,r])=>`<button class="${D.modal===v?'b':'o'}" data-a="modal" data-v="${v}">${r}</button>`).join('')}</div>`;
function acaoPro(a,v){
 if(a==='addFunc')D.proEquipe.push(novaFuncao());else if(a==='rmFunc')D.proEquipe.splice(+v,1);else return false;
 lsSet(DR,D);render();return true;
}
document.addEventListener('input',e=>{const t=e.target.dataset;if(t.eq===undefined)return;D.proEquipe[t.eq][t.f]=e.target.value;lsSet(DR,D)});
