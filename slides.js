'use strict';
/* Apresentação comercial em slides 16:9: cada slide é desenhado como imagem, para sair igual em qualquer leitor de PDF */
const SW=1600,SH=900,C={navy:'#06283D',az:'#0B7A99',ac:'#14C9B0',cl:'#6FE3D2',bg:'#F3F9F9',tx:'#1B2430',mu:'#566374',br:'#FFFFFF',wpp:'#1FA855'};
const serif=(g,s,b=700)=>g.font=`${b} ${s}px EBG,serif`,sans=(g,s,b=400)=>g.font=`${b} ${s}px Outfit,sans-serif`;
/* escreve dentro de uma caixa, reduzindo a letra até caber; devolve o y final */
function texto(g,t,x,y,w,{s=30,b=400,cor=C.tx,fam=sans,linhas:max=3,al='left',lh=1.25}={}){
 let ls;for(;;s-=2){fam(g,s,b);ls=pLinhas(g,t,w);if(s<=16||(ls.length<=max&&ls.every(l=>g.measureText(l).width<=w)))break}
 if(ls.length>max){ls=ls.slice(0,max);ls[max-1]+='…'}
 g.fillStyle=cor;g.textAlign=al;g.textBaseline='alphabetic';ls.forEach(l=>{y+=s*lh;g.fillText(l,x,y-s*.25)});return y;
}
const caixa=(g,x,y,w,h,r,cor)=>{g.fillStyle=cor;pRet(g,x,y,w,h,r);g.fill()};
const parte=l=>{const i=l.indexOf(':');return i>0?[l.slice(0,i).trim(),l.slice(i+1).trim()]:[l,'']};
function foto(g,img,x,y,w,h){g.save();pRet(g,x,y,w,h,20);g.clip();const k=Math.max(w/img.width,h/img.height),dw=img.width*k,dh=img.height*k;g.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);g.restore()}
function visto(g,x,y){g.fillStyle=C.ac;g.beginPath();g.arc(x,y,22,0,7);g.fill();g.strokeStyle=C.navy;g.lineWidth=5;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(x-10,y);g.lineTo(x-3,y+8);g.lineTo(x+11,y-8);g.stroke()}

async function desenhaSlides(d){
 await Promise.all([pFontes(),carregaFontes()]);
 const E=S.empresa,[clara,escura,emblema]=await Promise.all([carrega(window.MARCA.clara),carrega(window.MARCA.escura),carrega(window.ASSETS.emblema)]);
 const cases=[];for(const id of d.aprCases){const c=S.cases[id];if(c)cases.push({...c,imgs:await Promise.all(fotosDe(c).map(carrega))})}
 const telas=[],links=[],servico=d.aprServico.trim()||'Serviços e insumos',cliente=!d.semCliente&&d.clienteNome.trim();
 const slide=(fundo)=>{const c=document.createElement('canvas');c.width=SW;c.height=SH;c.className='folha';const g=c.getContext('2d');g.fillStyle=fundo;g.fillRect(0,0,SW,SH);telas.push(c);links.push([]);return g};
 const pagina=(olho,titulo,escuro)=>{const g=slide(escuro?C.navy:C.bg);
  g.fillStyle=C.ac;g.fillRect(96,86,70,7);
  sans(g,24,800);g.fillStyle=escuro?C.cl:C.az;g.textAlign='left';g.textBaseline='alphabetic';g.fillText(olho.toUpperCase(),96,138);
  texto(g,titulo,96,152,1400,{s:64,b:700,fam:serif,cor:escuro?C.br:C.navy,linhas:1});
  g.drawImage(emblema,96,818,52,52);sans(g,21,600);g.fillStyle=escuro?C.cl:C.mu;g.textAlign='left';g.fillText('Claython Robert · Serviços & Insumos',164,852);g.textAlign='right';g.fillText(String(telas.length),1504,852);
  return g};
 /* capa */
 {const g=slide(C.navy),capa=cases.find(c=>c.imgs.length)?.imgs[0],w=capa?820:1400;
  if(capa){g.save();g.beginPath();g.rect(1000,0,600,SH);g.clip();const k=Math.max(600/capa.width,SH/capa.height);g.drawImage(capa,1300-capa.width*k/2,SH/2-capa.height*k/2,capa.width*k,capa.height*k);g.restore();g.fillStyle=C.ac;g.fillRect(1000,0,10,SH)}
  const lh=170,lw=lh*clara.width/clara.height;g.drawImage(clara,90,90,lw,lh);
  texto(g,'CLAYTHON ROBERT',90+lw+24,128,w-lw-30,{s:50,b:700,fam:serif,cor:C.br,linhas:1});texto(g,'SERVIÇOS & INSUMOS',90+lw+24,196,w-lw-30,{s:24,b:600,cor:C.cl,linhas:1});
  sans(g,24,800);g.fillStyle=C.cl;g.textAlign='left';g.fillText('APRESENTAÇÃO COMERCIAL',96,370);
  let y=texto(g,servico,96,388,w,{s:92,b:700,fam:serif,cor:C.br,linhas:3,lh:1.08});
  g.fillStyle=C.ac;g.fillRect(96,y+22,120,8);
  y=texto(g,d.aprTexto.trim(),96,y+52,w,{s:32,cor:'#D5EEF0',linhas:3});
  texto(g,[cliente&&'Preparada para '+cliente,`${E.cidade}, ${dtExt(d.data)}`].filter(Boolean).join('  ·  '),96,798,w,{s:24,b:600,cor:C.cl,linhas:1});}
 /* problema */
 const prob=linhas(d.aprProblema).slice(0,4);
 if(prob.length){const g=pagina('O problema','O que costuma dar errado',true);
  prob.forEach((l,i)=>{const[t,x]=parte(l),cx=96+(i%2)*716,cy=290+Math.floor(i/2)*250;caixa(g,cx,cy,692,222,22,'#0E3A55');g.fillStyle=C.ac;pRet(g,cx+32,cy+34,56,8,4);g.fill();
   const y=texto(g,t,cx+32,cy+60,628,{s:36,b:800,cor:C.br,linhas:2});texto(g,x,cx+32,y+10,628,{s:27,cor:'#C4E4E8',linhas:2})})}
 /* etapas */
 const et=linhas(d.aprEtapas).slice(0,4);
 if(et.length){const g=pagina('A solução','Como resolvemos'),n=et.length,w=(1408-(n-1)*28)/n;
  g.fillStyle=C.cl;g.fillRect(96+w/2,366,(n-1)*(w+28),6);
  et.forEach((l,i)=>{const[t,x]=parte(l),cx=96+i*(w+28);caixa(g,cx,420,w,320,22,C.br);g.fillStyle=C.az;g.beginPath();g.arc(cx+w/2,369,52,0,7);g.fill();sans(g,44,800);g.fillStyle=C.br;g.textAlign='center';g.textBaseline='middle';g.fillText(String(i+1),cx+w/2,372);
   const y=texto(g,t,cx+w/2,460,w-44,{s:36,b:800,cor:C.navy,linhas:2,al:'center'});texto(g,x,cx+w/2,y+18,w-44,{s:27,cor:C.mu,linhas:4,al:'center'})})}
 /* serviços e diferenciais */
 const grade=(olho,titulo,itens)=>{for(let p=0;p<itens.length;p+=8){const g=pagina(olho,titulo),lote=itens.slice(p,p+8),col=lote.length>4?2:1,w=col===2?692:1408;
   lote.forEach((l,i)=>{const cx=96+Math.floor(i/4)*716,cy=282+(i%4)*128;caixa(g,cx,cy,w,108,18,C.br);visto(g,cx+54,cy+54);const unico=w-130;sans(g,32,600);const duas=g.measureText(l).width>unico;texto(g,l,cx+100,cy+(duas?16:32),unico,{s:32,b:600,cor:C.navy,linhas:2,lh:1.2})})}};
 grade('O que fazemos','Serviços que você pode contratar',linhas(d.aprServicos));
 /* cases */
 cases.forEach((c,i)=>{const g=pagina(`Trabalho realizado ${i+1} de ${cases.length}`,c.titulo),n=c.imgs.length;
  if(!n){caixa(g,96,290,1408,460,22,C.br);texto(g,c.texto,150,340,1300,{s:40,cor:C.tx,linhas:7})}
  else if(n===1){texto(g,c.texto,96,292,480,{s:34,cor:C.tx,linhas:11});foto(g,c.imgs[0],624,272,880,510)}
  else{foto(g,c.imgs[0],96,272,692,400);foto(g,c.imgs[1],812,272,692,400);texto(g,c.texto,96,690,1408,{s:30,cor:C.tx,linhas:3})}});
 grade('Por que contratar','O que você tem com a gente',linhas(d.aprDif));
 /* investimento */
 {const g=pagina('Investimento',d.aprValor.trim()?'Valor do serviço':'Proposta sob medida',true);caixa(g,300,310,1000,380,30,C.br);
  texto(g,servico,800,350,900,{s:40,b:600,cor:C.az,linhas:2,al:'center'});
  texto(g,d.aprValor.trim()||'Orçamento sem complicação',800,465,900,{s:d.aprValor.trim()?100:56,b:700,fam:serif,cor:C.navy,linhas:1,al:'center'});
  texto(g,d.aprValor.trim()?'Condições e prazo confirmados no orçamento.':'O valor é definido no orçamento, de acordo com o serviço.',800,600,900,{s:28,cor:C.mu,linhas:2,al:'center'});}
 /* contato */
 {const g=slide(C.navy),nome=(E.resp||E.fantasia).trim();let fone=String(E.fone||'').replace(/\D/g,'');if(fone&&fone.length<=11)fone='55'+fone;
  const msgW=`Olá, ${nome.split(/\s+/)[0]}! Vi a apresentação sobre ${servico} e quero um orçamento.`;
  g.drawImage(emblema,1080,230,380,380);
  texto(g,'Vamos conversar',96,70,900,{s:80,b:700,fam:serif,cor:C.br,linhas:1});
  texto(g,nome,96,190,900,{s:34,b:600,cor:C.cl,linhas:1});
  if(fone){texto(g,'Toque no botão para falar comigo',96,280,900,{s:28,cor:'#C4E4E8',linhas:1});
   caixa(g,96,340,860,124,62,C.wpp);g.strokeStyle=C.br;g.lineWidth=6;g.lineCap=g.lineJoin='round';g.beginPath();g.arc(166,400,30,0,7);g.stroke();g.beginPath();g.moveTo(143,420);g.lineTo(134,440);g.lineTo(158,429);g.stroke();
   texto(g,'Chamar no WhatsApp',222,348,600,{s:38,b:800,cor:C.br,linhas:1});texto(g,E.fone,222,402,600,{s:28,b:600,cor:C.br,linhas:1});
   g.beginPath();g.moveTo(880,402);g.lineTo(920,402);g.moveTo(904,386);g.lineTo(920,402);g.lineTo(904,418);g.stroke();
   links.at(-1).push([96,340,860,124,`https://wa.me/${fone}?text=${encodeURIComponent(msgW)}`]);
   caixa(g,96,494,860,126,22,'#0E3A55');texto(g,'A mensagem já vai escrita:',126,510,800,{s:22,b:600,cor:C.cl,linhas:1});texto(g,msgW,126,546,800,{s:26,cor:C.br,linhas:2,lh:1.2})}
  if(E.email){g.strokeStyle=C.cl;g.lineWidth=3;pRet(g,96,660,860,84,42);g.stroke();texto(g,'E-mail: '+E.email,526,682,800,{s:30,b:600,cor:C.br,linhas:1,al:'center'});
   links.at(-1).push([96,660,860,84,`mailto:${E.email}?subject=${encodeURIComponent('Orçamento: '+servico)}`])}
  texto(g,[E.fantasia,'CNPJ '+E.cnpj,E.cidade].filter(Boolean).join('  ·  '),96,820,1400,{s:22,cor:'#9CC9CF',linhas:1});}
 return{telas,links};
}

async function pdfSlides(d){
 const{telas,links}=await desenhaSlides(d),{jsPDF}=window.jspdf,W=320,H=180,k=W/SW;
 const p=new jsPDF({unit:'mm',format:[W,H],orientation:'landscape',compress:true});
 telas.forEach((c,i)=>{if(i)p.addPage([W,H],'landscape');p.addImage(c.toDataURL('image/jpeg',.9),'JPEG',0,0,W,H,'slide'+i,'FAST');for(const[x,y,w,h,url]of links[i])p.link(x*k,y*k,w*k,h*k,{url})});
 return p.output('blob');
}
