/* Equipe e links do cliente: regras comuns. Nada daqui passa por /api/dados, que só aceita o dono. */
const crypto = require('crypto');
const L = require('./_loja');
const USU = 'equipe/usuarios.json', ORD = 'equipe/ordens.json', LNK = 'equipe/links.json';
const foto = id => `equipe/foto-${id}.json`;
const txt = (v, n = 200) => String(v ?? '').trim().slice(0, n);
const idOk = i => typeof i === 'string' && /^[a-z0-9]{1,50}$/.test(i) && !(i in Object.prototype);
const novoId = () => crypto.randomBytes(10).toString('hex');
const tem = (o, k) => idOk(k) && Object.prototype.hasOwnProperty.call(o || {}, k);
const imgOk = (i, tipo, max) => typeof i === 'string' && i.length <= max && new RegExp(`^data:image/${tipo};base64,[A-Za-z0-9+/=]+$`).test(i);
const corOk = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const logoOk = l => typeof l === 'string' && l.length <= 150000 && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(l);
async function empresa() {
  const { dado } = await L.ler('dados/config.json');
  const e = dado?.empresa || {}, m = dado?.marca || {};
  return { nome: txt(e.fantasia, 80) || 'Claython Robert', fone: txt(e.fone, 30), cor: corOk(m.cor) ? m.cor : '', logo: logoOk(m.logo) ? m.logo : '' };
}
/* mesma leitura de números do sistema */
function num(v) {
  if (typeof v === 'number') return v;
  let s = String(v || '').replace(/[^\d,.-]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return parseFloat(s) || 0;
}
/* o que o cliente vê e aprova fica congelado no link; sem documento, telefone, endereço ou banco */
function retrato(d) {
  const r2 = v => Math.round(v * 100 + 1e-6) / 100;
  const itens = (d.itens || []).filter(i => txt(i.desc)).map(i => ({ desc: txt(i.desc, 5000), un: txt(i.un, 10), qtd: num(i.qtd), valor: num(i.valor), total: r2(num(i.qtd) * num(i.valor)), ...(i.cat === 'insumo' ? { insumo: true } : {}) }));
  const total = r2(r2(itens.reduce((a, i) => a + i.total, 0)) - num(d.desconto) + num(d.frete));
  /* texto reescrito na folha também é condição: entra no selo só pelo resumo, e só quando existe */
  const ed = Object.entries(d.ed || {}).sort(([a], [b]) => (a < b ? -1 : 1));
  return { ...(ed.length ? { ed: crypto.createHash('sha256').update(JSON.stringify(ed)).digest('hex') } : {}), numero: txt(d.numero, 30), data: txt(d.data, 10), validade: txt(d.validade, 4) || '15', cliente: d.semCliente ? '' : txt(d.clienteNome, 100),
    itens, desconto: num(d.desconto), frete: num(d.frete), total, mensal: d.modal === 'mensal', meses: txt(d.meses, 3),
    forma: txt(d.forma, 1000), prazo: txt(d.prazo, 1000),
    ...(txt(d.local) ? { local: txt(d.local, 1000) } : {}), ...(d.modal === 'mensal' ? { vence: Math.min(28, Math.max(1, Math.round(num(d.diaVenc)) || 10)) } : {}), sinal: txt(d.sinal, 5), garantia: txt(d.garantia, 5), obs: txt(d.obs, 8000) };
}

/* o que o cliente aprovou: preço e condições (a data e a validade não contam) */
const selo = ({ data, validade, ...r }) => JSON.stringify(r);
/* A aprovação dada pelo cliente é do servidor: uma gravação do dono com cópia antiga não apaga o registro
   nem a situação. Se o preço ou as condições mudarem, o registro fica e o orçamento volta a "enviado". */
function protege(antes, novo) {
  const a = antes?.aprovacao;
  if (!a) return novo;
  const ciente = JSON.stringify(novo.aprovacao) === JSON.stringify(a);
  if (antes.status === 'aprovado' && selo(retrato(novo)) !== selo(retrato(antes))) return { ...novo, status: 'enviado', aprovacao: { ...a, alterado: true } };
  return { ...novo, status: ciente ? novo.status : antes.status, aprovacao: a };
}
module.exports = { USU, ORD, LNK, foto, txt, idOk, novoId, tem, imgOk, corOk, logoOk, empresa, num, retrato, selo, protege };
