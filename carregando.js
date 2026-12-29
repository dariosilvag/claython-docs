/* Tela de carregamento: abertura do sistema e selo "Carregando" em esperas longas.
   Incluir como script no início do <body>. Não bloqueia toques durante as esperas. */
(()=>{
const ico='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#fff" d="M12 4h17l11 11v26a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/><path fill="#14C9B0" d="M29 4l11 11H29z"/><path class="cg-v" fill="none" stroke="#0B7A99" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M16 29l6 6 11-12"/></svg>';
const css=`#cg,#cg-mini{font-family:inherit;color:#fff}
#cg{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:linear-gradient(135deg,#0B7A99,#06283D);transition:opacity .3s}
#cg.fim{opacity:0;pointer-events:none}
.cg-anel{width:112px;height:112px;display:grid;place-items:center;position:relative}
.cg-anel:before{content:"";position:absolute;inset:0;border-radius:50%;border:5px solid rgba(255,255,255,.18);border-top-color:#14C9B0;animation:cg-g .9s linear infinite}
.cg-anel svg{width:58px;height:58px}
.cg-v{stroke-dasharray:26;animation:cg-t 1.8s ease-in-out infinite}
#cg b{font-size:22px}
#cg-mini{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9998;display:flex;align-items:center;gap:10px;background:#06283D;border-radius:99px;padding:9px 18px;font-size:14px;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.25)}
#cg-mini i{width:14px;height:14px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:#14C9B0;animation:cg-g .9s linear infinite}
#cg-mini[hidden]{display:none}
@keyframes cg-g{to{transform:rotate(360deg)}}
@keyframes cg-t{0%{stroke-dashoffset:26}55%,100%{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.cg-anel:before,#cg-mini i{animation-duration:3s}.cg-v{animation:none}}`;
const s=document.createElement('style');s.textContent=css;document.head.append(s);
document.body.insertAdjacentHTML('beforeend',`<div id="cg" role="status">${'<div class="cg-anel">'+ico+'</div>'}<b>Carregando</b></div><div id="cg-mini" role="status" hidden><i></i>Carregando</div>`);
const cg=document.getElementById('cg'),mini=document.getElementById('cg-mini');
let n=0,t=0,aberto=true,pronto=false;
const fechar=()=>{if(!aberto)return;aberto=false;cg.classList.add('fim');setTimeout(()=>cg.remove(),350)};
const talvez=()=>{if(pronto&&!n)fechar()};
const orig=window.fetch.bind(window);
window.fetch=(...a)=>{const u=String(a[0]&&a[0].url||a[0]);if(!/(^|\/)api\//.test(u))return orig(...a);
  n++;if(n===1)t=setTimeout(()=>{if(!aberto)mini.hidden=false},500);
  return orig(...a).finally(()=>{if(--n===0){clearTimeout(t);mini.hidden=true;setTimeout(talvez,150)}})};
addEventListener('load',()=>setTimeout(()=>{pronto=true;talvez()},400));
setTimeout(fechar,8000); // nunca deixa o sistema preso atrás da tela
})();
