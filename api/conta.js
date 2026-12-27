const crypto = require('crypto');
const L = require('./_loja');

/* resumo (scrypt) do código de recuperação; o código em si não fica no repositório */
const CODIGO = 'ae1a37e5691d4b04c97fb8fce8c93be4:4367210819ce5737079ec05fbe938456bbd338b74e942ef599b1146404f916f8';
/* o primeiro acesso só aceita o e-mail da empresa */
const DONO = 'claythonrobert@gmail.com';
const MAX_FALHAS = 5, ESPERA = 15 * 60e3;
const scrypt = (texto, sal) => crypto.scryptSync(texto, sal, 32).toString('hex');

/* conta a tentativa ANTES de conferir, para não dar para testar várias em paralelo */
async function reservaTentativa() {
  let livre = true;
  await L.alterar('conta.json', c => {
    c = c || {};
    livre = true;
    if (c.bloqueadoAte > Date.now()) { livre = false; return undefined; }
    const falhas = (c.bloqueadoAte ? 0 : c.falhas || 0) + 1;
    return { ...c, falhas, bloqueadoAte: falhas >= MAX_FALHAS ? Date.now() + ESPERA : 0 };
  });
  return livre;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const fim = (status, corpo) => res.status(status).json(corpo);
  try {
    if (!L.mesmaOrigem(req)) return fim(403, { erro: 'Origem não permitida.' });
    const { dado: conta } = await L.ler('conta.json');
    if (req.method === 'GET') {
      const dentro = L.sessaoValida(req, conta);
      /* só quem entrou recebe o código que abre a assinatura e os dados do banco */
      return fim(200, { temConta: !!conta?.hash, dentro, ...(dentro && process.env.CR_CODIGO ? { kit: process.env.CR_CODIGO } : {}) });
    }
    if (req.method !== 'POST') return fim(405, { erro: 'Método não permitido.' });

    const { acao, senha, codigo } = req.body || {};
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (acao === 'sair') { L.fecharSessao(res); return fim(200, {}); }
    if (acao !== 'entrar' && acao !== 'criar') return fim(400, { erro: 'Pedido inválido.' });
    if (typeof senha !== 'string' || senha.length > 200) return fim(400, { erro: 'Digite a senha.' });
    if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fim(400, { erro: 'Digite um e-mail válido.' });
    if (acao === 'criar' && senha.length < 8) return fim(400, { erro: 'Use pelo menos 8 caracteres na senha.' });
    if (acao === 'entrar' && !conta?.hash) return fim(409, { erro: 'Ainda não há conta. Recarregue a página.' });
    if (!await reservaTentativa()) return fim(429, { erro: 'Muitas tentativas. Espere 15 minutos.' });

    if (acao === 'entrar') {
      const { dado: c } = await L.ler('conta.json');
      if (!L.iguais(scrypt(senha, c.sal), c.hash) || (c.email && c.email !== email)) return fim(401, { erro: 'E-mail ou senha incorretos.' });
      const ok = await L.alterar('conta.json', a => ({ ...a, falhas: 0, bloqueadoAte: 0 }));
      L.abrirSessao(res, ok);
      return fim(200, {});
    }
    /* primeiro acesso: só o e-mail da empresa. Senha esquecida: exige o código. */
    const { dado: atual } = await L.ler('conta.json');
    if (atual?.hash) {
      const [sal, hash] = CODIGO.split(':');
      const c = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!L.iguais(scrypt(c, sal), hash)) return fim(401, { erro: 'Código de recuperação incorreto.' });
    } else if (email !== DONO) return fim(403, { erro: 'Use o e-mail da empresa.' });
    const salSenha = crypto.randomBytes(16).toString('hex');
    const nova = await L.alterar('conta.json', a => ({
      email, sal: salSenha, hash: scrypt(senha, salSenha), segredo: crypto.randomBytes(32).toString('hex'),
      versao: (a?.versao || 0) + 1, falhas: 0, bloqueadoAte: 0,
    }));
    L.abrirSessao(res, nova);
    return fim(200, {});
  } catch (e) {
    console.error('conta', e);
    return fim(500, { erro: 'Falha no servidor. Tente de novo.' });
  }
};
