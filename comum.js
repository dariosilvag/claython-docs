'use strict';
/* usado pelas duas páginas simples (técnico e cliente) */
const $=(q,e=document)=>e.querySelector(q);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dt=s=>s?s.split('-').reverse().join('/'):'';
const FASES={antes:'Antes',durante:'Durante',depois:'Depois'};
const ESTADO={aberto:'Agendado',andamento:'Em andamento',concluido:'Concluído'};
async function api(rota,corpo){
 let r;try{r=await fetch('/api/'+rota,corpo?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)}:{cache:'no-store'})}catch{throw Object.assign(new Error('Sem conexão com a internet.'),{status:0})}
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(new Error(j.erro||'Falha no servidor. Tente de novo.'),{status:r.status,campo:j.campo});
 return j;
}
/* cor e logotipo da empresa nas páginas simples */
function marcaSimples(m){
 aplicaCores(m?.cor);const i=$('#logo'),tem=logoOk(m?.logo);if(tem)i.src=m.logo;else i.removeAttribute('src');i.hidden=!tem;
}
