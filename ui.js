'use strict';
/* Ícones vetoriais e acabamento da interface */
const ICO={
 zap:'M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5zM9 8.8c0 3.5 2.7 6.2 6.2 6.2',
 slides:'M3 4.5h18M4.5 4.5v10h15v-10M12 14.5v3M8.5 20l3.5-2.5 3.5 2.5',
 cad:'M4 5h16v14H4zM9 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 16c.4-1.7 1.6-2.5 3-2.5s2.6.8 3 2.5M14 9h4M14 13h4',
 fin:'M3 6h18v12H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 12h.01M17.5 12h.01',
 doc:'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 13h6M9 17h6',
 hist:'M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5M3.5 4v4.5H8M12 8v4.5l3 2',
 cli:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-5.5 6.5-5.5s6.5 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.3M18 14.8c2.2.6 3.5 2.3 3.5 5.2',
 itens:'M12 3l8.5 4.5v9L12 21l-8.5-4.5v-9zM3.5 7.5L12 12l8.5-4.5M12 12v9',
 posts:'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9 10.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM4 17l5-4.5 3.5 3 3-2.5 4.5 4',
 emp:'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 10h4a1 1 0 0 1 1 1v10M2.5 21h19M8 8h3M8 12h3M8 16h3',
 pdf:'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14',
 salvar:'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
 ver:'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
 mais:'M12 5v14M5 12h14',
 copiar:'M9 9h11v11H9zM5 15H4V4h11v1',
 lixo:'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13',
 trocar:'M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4',
 brilho:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
 caneta:'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19zM14 7l3 3',
 dinheiro:'M3 6h18v12H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 12h.01M17.5 12h.01',
 cfg:'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM10.3 3h3.4l.5 2.6 1.7.9 2.5-.8 1.7 3-2 1.8v2.9l2 1.8-1.7 3-2.5-.8-1.7.9-.5 2.6h-3.4l-.5-2.6-1.7-.9-2.5.8-1.7-3 2-1.8v-2.9l-2-1.8 1.7-3 2.5.8 1.7-.9z',
 chk:'M10 6h10M10 12h10M10 18h10M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5',
 certo:'M5 12.5l4.5 4.5L19 7.5',
 menos:'M5 12h14',
 lista:'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01'
};
const ico=(n,t=18)=>`<svg class="ic" viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICO[n]}"/></svg>`;
const ICO_H2={'Equipe':'cli','Minha marca':'brilho','Cadastro pelo cliente':'zap','Serviços da equipe':'chk','Aprovação por link':'zap','Técnicos':'cli','Agenda':'hist','Ficaram para trás':'hist','Pós-venda':'trocar','Estoque':'itens','Margem de lucro':'dinheiro','Financeiro':'dinheiro','Checklist':'chk','Checklist dos serviços':'chk','Novo serviço':'mais','O que foi feito':'chk','Fotos do serviço':'posts','Confira com o contratante':'ver','Assinatura do contratante':'caneta','Assinado':'caneta','Fotos':'posts','Relatório de entrega':'doc','Novo lançamento':'mais','Em aberto':'hist','Lançamentos':'lista','Cobrar agora':'dinheiro','Despesas por categoria':'lista','Apresentação':'doc','Cases de serviços':'posts','Novo case':'mais','Editar case':'caneta','Cliente':'cli','Assinatura':'caneta','Assinatura padrão':'caneta','Recibo':'dinheiro','Serviços e insumos':'itens','Condições':'lista','Clientes':'cli','Novo cliente':'mais','Editar cliente':'caneta','Novo item do catálogo':'mais','Catálogo':'itens','Histórico':'hist','Tipo de publicação':'lista','Foto':'posts','Arte':'brilho','Legenda':'doc','Aparência':'brilho','Padrões dos documentos':'cfg','Empresa e assinatura':'emp','Cópia de segurança':'salvar','Dados da empresa':'emp'};
const ICO_B={gerar:'doc',salvarNovo:'copiar',alterar:'caneta',duplicar:'copiar',chkNovo:'mais',chkAdd:'mais',chkRm:'lixo',chkRmFoto:'lixo',chkAssinar:'caneta',chkReassinar:'trocar',pdf:'pdf',zap:'zap',word:'doc',pptx:'slides',editarTxt:'caneta',originalTxt:'trocar',aplicarTxt:'salvar',modNovo:'mais',salvar:'salvar',ver:'ver',addItem:'mais',addCat:'mais',limpar:'doc',excluir:'lixo',delAssin:'lixo',salvarPad:'salvar',derivar:'trocar',baixar:'pdf',copiar:'copiar',outra:'trocar',refaz:'trocar',ia:'brilho',tirar:'lixo',cliHub:'cli',catHub:'itens',cliSalvar:'salvar',cliEditar:'caneta',salvarPref:'salvar',salvarEmp:'salvar',exportar:'pdf'};
function enfeitar(){
 document.querySelectorAll('#app h2').forEach(h=>{const t=h.textContent.trim(),n=ICO_H2[t]||(t.startsWith('O ano em')?'fin':'doc');if(!h.querySelector('svg'))h.insertAdjacentHTML('afterbegin',ico(n,17))});
 document.querySelectorAll('#app button[data-a],#app button[data-pa]').forEach(b=>{const n=ICO_B[b.dataset.pa||b.dataset.a];if(n&&!b.querySelector('svg')&&!b.textContent.trim().startsWith('+'))b.insertAdjacentHTML('afterbegin',ico(n,16));else if(n==='mais'&&!b.querySelector('svg')){b.textContent=b.textContent.replace(/^\+\s*/,'');b.insertAdjacentHTML('afterbegin',ico(n,16))}});
}
document.querySelector('#cfg').innerHTML=ico('cfg',20);
