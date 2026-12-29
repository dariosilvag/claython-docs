'use strict';
/* Carimbo de data, hora e local nas fotos do checklist. A faixa entra ABAIXO da foto (não cobre nada)
   e pode ser recortada depois, para a arte de rede social não mostrar o endereço do cliente. */
const Carimbo=(()=>{
 const K='orcai-carimbo';let ultima=null;
 const ligado=()=>{try{return localStorage.getItem(K)!=='nao'}catch{return true}};
 const liga=v=>{try{localStorage.setItem(K,v?'sim':'nao')}catch{}};
 function posicao(){
  if(!navigator.geolocation)return Promise.resolve(null);
  if(ultima&&Date.now()-ultima.em<60000)return Promise.resolve(ultima);
  return new Promise(ok=>{const t=setTimeout(()=>ok(null),20000),fim=v=>{clearTimeout(t);ok(v)};
   navigator.geolocation.getCurrentPosition(p=>fim(ultima={lat:p.coords.latitude,lon:p.coords.longitude,prec:p.coords.accuracy,em:Date.now()}),
    e=>fim(e.code===1?{negado:true}:null),{enableHighAccuracy:true,timeout:8000,maximumAge:60000})});
 }
 const abre=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
 async function aplica(img,arquivo){
  if(!ligado())return{img,car:0};
  const agora=Date.now(),feita=arquivo?.lastModified||agora,antiga=agora-feita>10*60000;
  /* foto antiga da galeria: o lugar de agora não é o lugar da foto */
  const p=antiga?null:await posicao();
  const l1=new Date(feita).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const l2=antiga?'Foto antiga: sem localização':p?.negado?'Localização não permitida':p?`${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} (${Math.round(p.prec)} m)`:'Sem localização';
  const i=await abre(img);
  for(let k=1,q=.74;k>.3;k*=.88,q=Math.max(.55,q-.05)){
   const w=Math.round(i.width*k),h=Math.round(i.height*k),f=Math.max(12,Math.round(w/34)),faixa=Math.round(f*3),c=document.createElement('canvas');
   c.width=w;c.height=h+faixa;const g=c.getContext('2d');
   g.drawImage(i,0,0,w,h);g.fillStyle='#111';g.fillRect(0,h,w,faixa);
   g.fillStyle='#fff';g.textBaseline='middle';g.font=`600 ${f}px system-ui,sans-serif`;
   g.fillText(l1,f*.6,h+f*.95,w-f*1.2);g.fillText(l2,f*.6,h+f*2.15,w-f*1.2);
   const s=c.toDataURL('image/jpeg',q);if(s.length<=90000)return{img:s,car:faixa/(h+faixa),semLocal:!p||!!p.negado};
  }
  return{img,car:0};
 }
 /* a foto sem a faixa, pronta para desenhar */
 async function limpa(img,car){
  const i=await abre(img),c=document.createElement('canvas');c.width=i.width;c.height=Math.round(i.height*(1-(car||0)));
  c.getContext('2d').drawImage(i,0,0);return c;
 }
 const opcao=()=>`<label class="chk"><input type="checkbox" data-carimbo${ligado()?' checked':''}> Carimbar data, hora e local nas fotos</label>`;
 document.addEventListener('change',e=>{if(e.target.dataset?.carimbo!==undefined)liga(e.target.checked)});
 /* tela do técnico: carimba a foto já reduzida, sem mudar tecnico.js */
 if(document.querySelector('script[src="tecnico.js"]')&&typeof window.reduz==='function'){
  const reduz=window.reduz;window.reduz=async a=>(await aplica(await reduz(a),a)).img;
 }
 return{aplica,limpa,opcao,ligado};
})();
/* tela do técnico: atualiza a lista quando os envios terminam, sem apagar o que está sendo digitado */
document.addEventListener('offline-enviado',()=>{
 if(typeof carrega!=='function'||!document.querySelector('script[src="tecnico.js"]'))return;
 if(document.activeElement?.matches('input,textarea')||document.querySelector('#pad')?.dataset.sujo)return;
 carrega();
});
