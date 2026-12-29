'use strict';
/* Cores da marca da empresa. Sem cor escolhida, valem exatamente as cores originais do sistema.
   Usado pelo sistema e pelas páginas simples (cliente e técnico). */
const COR_PADRAO='#0B7A99';
const corOk=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
const logoOk=l=>typeof l==='string'&&l.length<=150000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(l);
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hexDe=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
const mistura=(a,b,k)=>{const x=rgb(a),y=rgb(b);return hexDe(x.map((v,i)=>v+(y[i]-v)*k))};
const contrasteBranco=h=>{const[r,g,b]=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return 1.05/(.2126*r+.7152*g+.0722*b+.05)};
/* cor clara demais para letra branca é escurecida até dar para ler */
function corLegivel(c){let x=c.toUpperCase();for(let i=0;i<40&&contrasteBranco(x)<4.5;i++)x=mistura(x,'#000000',.06);return x}
function paleta(cor){
 if(!corOk(cor))return{m1:'#0B7A99',m2:'#06283D',m3:'#14C9B0',m4:'#6FE3D2',meio:'#0E345C',creme:'#EAF6F7',linha:'#CCE5E9',caixa:'#0E3A55',suave:'#C4E4E8',suave2:'#D5EEF0',suave3:'#9CC9CF',suave4:'#C5E3E8',fundo:'#F3F9F9',rodape:'#031A29'};
 const m1=corLegivel(cor),B='#FFFFFF',P='#000000',m2=mistura(m1,P,.55);
 return{m1,m2,m3:mistura(m1,B,.5),m4:mistura(m1,B,.72),meio:mistura(m1,P,.3),creme:mistura(m1,B,.93),linha:mistura(m1,B,.8),caixa:mistura(m2,B,.1),suave:mistura(m1,B,.8),suave2:mistura(m1,B,.85),suave3:mistura(m1,B,.6),suave4:mistura(m1,B,.8),fundo:mistura(m1,B,.96),rodape:mistura(m2,P,.35)};
}
/* troca as variáveis de cor da página; sem cor, volta às do CSS */
function aplicaCores(cor){
 const s=document.documentElement.style,p=paleta(cor),v={'--m1':p.m1,'--m2':p.m2,'--m3':p.m3,'--m4':p.m4,'--m3a':p.m3+'2b','--m3b':p.m3+'1f','--m3c':p.m3+'14','--m2a':p.m2+'aa','--m2b':p.m2+'12','--m2c':p.m2+'cc'};
 for(const[k,x]of Object.entries(v))corOk(cor)?s.setProperty(k,x):s.removeProperty(k);
}
