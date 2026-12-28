/* Mensalidades: toda a conta é feita no servidor, numa gravação só (tudo ou nada).
   Parcela em aberto = valor contratado (total) menos o que já entrou ligado a ela (ref).
   Por isso repetir um salvamento não muda o saldo. */
/* mesma leitura de valores que o app faz (num): aceita 1.234,56 e 100.50 */
const cent = v => {
  let s = String(v ?? '').replace(/[^\d,.-]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return Math.round(parseFloat(s) * 100) || 0;
};
const txt = c => (c / 100).toFixed(2).replace('.', ',');
const mesDia = (data, n) => {
  const [a, m, d] = data.split('-').map(Number), x = new Date(Date.UTC(a, m - 1 + n, 1));
  const ultimo = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  return `${x.toISOString().slice(0, 7)}-${String(Math.min(d, ultimo)).padStart(2, '0')}`;
};
const pagamentos = (todos, k) => Object.entries(todos).filter(([id, l]) => id !== k && l.ref === k && l.pago);
const pagoEm = (todos, k) => pagamentos(todos, k).reduce((a, [, l]) => a + cent(l.valor), 0);

const livre = (todos, k) => { let n = 1; while (todos[k + 'r' + n]) n++; return k + 'r' + n; };

function acerta(todos, k) {
  let p = todos[k];
  /* apagaram um pagamento anterior de parcela quitada: o que falta volta a ficar em aberto */
  if (p?.pago && p.total !== undefined && cent(p.total) - pagoEm(todos, k) - cent(p.valor) > 0) {
    todos[livre(todos, k)] = { ...p };
    p = todos[k] = { ...p, pago: false };
  }
  if (p && !p.pago && p.total !== undefined) todos[k] = { ...p, valor: txt(Math.max(0, cent(p.total) - pagoEm(todos, k))) };
}
const marcada = (todos, k) => { const p = todos[k]; if (p && !p.ref) todos[k] = { ...p, ref: k, total: p.valor }; };

/* gravações comuns do Financeiro (receber, editar, excluir): mantém o vínculo e acerta o saldo */
function aplica(todos, ops) {
  const refs = new Set(), editadas = [];
  for (const { id, obj } of ops) {
    const velho = todos[id];
    if (velho?.ref) refs.add(velho.ref);
    if (obj === null) { delete todos[id]; continue; }
    const novo = { ...obj };
    if (velho?.ref && !novo.ref) {
      novo.ref = velho.ref;
      if (velho.rec) novo.rec = velho.rec;
      if (velho.ref === id) editadas.push(id); /* valor digitado à mão passa a ser o contratado */
      else if (velho.total !== undefined) novo.total = velho.total;
    }
    if (novo.ref) refs.add(novo.ref);
    todos[id] = novo;
  }
  for (const k of editadas) if (todos[k]) todos[k] = { ...todos[k], total: txt(cent(todos[k].valor) + pagoEm(todos, k)) };
  for (const k of refs) acerta(todos, k);
}

/* lança ou atualiza as parcelas de um contrato; termos = null tira o que está em aberto */
function contrato(todos, { id, antesN, termos: t }) {
  for (let i = 1; i <= Math.max(antesN, t?.n || 0); i++) {
    const k = id + 'm' + i;
    marcada(todos, k);
    const p = todos[k];
    if (p?.pago) continue;
    if (t && p && !cent(p.valor) && pagoEm(todos, k)) continue; /* já quitada por recibo: reajuste não reabre */
    if (!t || i > t.n) { delete todos[k]; continue; }
    if (!p && i <= antesN) continue; /* apagada à mão */
    const data = mesDia(t.p, i - 1);
    todos[k] = { tipo: 'entrada', desc: `${t.num} · mensalidade ${i}/${t.n}`, valor: '', total: txt(Math.round(t.v * 100)), ref: k, data, venc: data, pago: false, cliente: t.cli, cat: 'Serviço' };
    acerta(todos, k);
  }
}

/* recibo de mensalidade: um lançamento por recibo, sem contar duas vezes o que já foi recebido */
function recibo(todos, { id, ctr, parcela, valor, data, num }) {
  const k = ctr + 'm' + parcela;
  marcada(todos, k);
  const p = todos[k];
  if (!p) return false;
  const antigo = todos[id], v = Math.round(valor * 100);
  const base = { tipo: 'entrada', desc: `${num} · mensalidade ${parcela}`, valor: txt(v), data, venc: p.venc, pago: true, cliente: p.cliente, cat: p.cat, ref: k, rec: id };
  /* recibo novo ou corrigido: o que passar do que falta sai do que já estava registrado à mão */
  {
    const novo = !antigo || antigo.ref !== k;
    const soltos = [...pagamentos(todos, k), ...(p.pago ? [[k, p]] : [])].filter(([i, l]) => !l.rec && i !== id);
    const falta = Math.max(0, cent(p.total) - pagoEm(todos, k) + (novo ? 0 : cent(antigo.valor)) - (p.pago ? cent(p.valor) : 0));
    /* mesmo valor só vale como o mesmo dinheiro quando o recibo está entrando agora */
    const igual = novo && soltos.find(([, l]) => cent(l.valor) === v);
    /* o que já estava registrado no Financeiro vira este recibo */
    let absorver = igual ? v : Math.max(0, v - falta);
    for (const [i, l] of igual ? [igual] : soltos) {
      if (!absorver) break;
      const usa = Math.min(absorver, cent(l.valor));
      absorver -= usa;
      if (i === k) {
        todos[k] = { ...p, pago: false };
        if (usa < cent(l.valor)) todos[livre(todos, k)] = { ...p, valor: txt(cent(l.valor) - usa) };
      }
      else if (usa === cent(l.valor)) delete todos[i];
      else todos[i] = { ...l, valor: txt(cent(l.valor) - usa) };
    }
  }
  todos[id] = base;
  acerta(todos, k);
  if (antigo?.ref && antigo.ref !== k) acerta(todos, antigo.ref);
  return true;
}
module.exports = { aplica, contrato, recibo };
