'use strict';
/* Banco na nuvem do site, com a mesma cara do banco usado dentro do Claude */
const Nuvem=(()=>{
 async function api(rota,corpo){
  let r;try{r=await fetch('/api/'+rota,corpo?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)}:{cache:'no-store'})}catch{throw new Error('Sem conexão com a internet.')}
  const j=await r.json().catch(()=>({}));
  if(!r.ok){if(r.status===401&&rota.startsWith('dados'))location.reload();throw new Error(j.erro||'Falha no servidor. Tente de novo.')}
  return j;
 }
 const lidas={};
 const colecao=c=>lidas[c]||(lidas[c]=api('dados?col='+c).then(j=>j.docs));
 const enviar=async(caminho,obj)=>{const[col,id]=caminho.split('/');await api('dados',{col,id,obj});delete lidas[col]};
 const db={
  parcelas:async corpo=>{const r=await api('dados',corpo);delete lidas.lanc;return r},
  lote:async(col,ops,restaurar)=>{await api('dados',{col,ops,restaurar});delete lidas[col]},
  collection:c=>({get:async()=>(delete lidas[c],{docs:Object.entries(await colecao(c)).map(([id,d])=>({id,data:()=>d}))})}),
  doc:caminho=>caminho.startsWith('fotos/')?{
   get:async()=>{const j=await api('dados?foto='+caminho.slice(6));return{exists:!!j.img,data:()=>j}},
   set:o=>api('dados',{foto:caminho.slice(6),img:o.img})}:({
   get:async()=>{const[col,id]=caminho.split('/'),d=(await colecao(col))[id];return{exists:!!d,data:()=>d}},
   set:o=>enviar(caminho,o),delete:()=>enviar(caminho,null)})
 };
 return{api,db};
})();
