/* Cadastro feito pelo próprio cliente: tudo que chega é texto de desconhecido e é conferido aqui. */
const crypto = require('crypto');

const CAMPOS = { nome: ['Nome ou razão social', 100], doc: ['CPF ou CNPJ', 18], fone: ['Telefone', 20], end: ['Endereço', 200], email: ['E-mail', 120] };

/* CPF: 11 números. CNPJ: 12 letras ou números (formato novo) e 2 dígitos. */
function digito(s, pesos) {
  const r = pesos.reduce((a, p, i) => a + (s.charCodeAt(i) - 48) * p, 0) % 11;
  return r < 2 ? 0 : 11 - r;
}
function documento(v) {
  const s = v.toUpperCase().replace(/[.\-\/\s]/g, '');
  if (/^(.)\1+$/.test(s)) return '';
  if (/^\d{11}$/.test(s)) {
    const p = n => Array.from({ length: n }, (_, i) => n + 1 - i);
    return digito(s, p(9)) === +s[9] && digito(s, p(10)) === +s[10] ? s.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : '';
  }
  if (/^[0-9A-Z]{12}\d{2}$/.test(s)) {
    const p = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    return digito(s, p.slice(1)) === +s[12] && digito(s, p) === +s[13] ? s.replace(/(.{2})(.{3})(.{3})(.{4})(.{2})/, '$1.$2.$3/$4-$5') : '';
  }
  return '';
}
/* devolve { cliente } pronto para gravar ou { erro, campo }. Campos fora da lista são ignorados. */
function confere(b) {
  const c = {};
  for (const [k, [rotulo, max]] of Object.entries(CAMPOS)) {
    const bruto = b?.[k] ?? '';
    if (typeof bruto !== 'string') return { erro: `${rotulo}: valor inválido.`, campo: k };
    /* tira quebras de linha, caracteres de controle e os que invertem a direção do texto */
    const v = bruto.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (v.length > max) return { erro: `${rotulo}: no máximo ${max} caracteres.`, campo: k };
    if (!v && k !== 'email') return { erro: `Preencha o campo ${rotulo}.`, campo: k };
    c[k] = v;
  }
  if (c.nome.length < 3) return { erro: 'Escreva o nome completo.', campo: 'nome' };
  c.doc = documento(c.doc);
  if (!c.doc) return { erro: 'CPF ou CNPJ inválido. Confira os números.', campo: 'doc' };
  const n = c.fone.replace(/\D/g, '').length;
  if (!/^[\d\s()+.-]+$/.test(c.fone) || n < 10 || n > 13) return { erro: 'Telefone com DDD, por exemplo (92) 90000-0000.', campo: 'fone' };
  if (c.end.length < 8) return { erro: 'Informe rua, número, bairro e cidade.', campo: 'end' };
  if (c.email && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(c.email)) return { erro: 'E-mail inválido.', campo: 'email' };
  return { cliente: c };
}
const idDoLink = t => 'l' + crypto.createHash('sha256').update(t).digest('hex').slice(0, 24);
module.exports = { confere, idDoLink };
