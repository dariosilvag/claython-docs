const crypto = require('crypto');
const L = require('./_loja');

/* resumo (scrypt) do código de recuperação; o código em si não fica no repositório */
const CODIGO = 'ae1a37e5691d4b04c97fb8fce8c93be4:4367210819ce5737079ec05fbe938456bbd338b74e942ef599b1146404f916f8';
/* só estes e-mails podem ser administradores; cada um cria a própria senha no primeiro acesso */
const ADMINS = ['claythonrobert@gmail.com', 'dariogloria1@gmail.com'];
/* a conta criada antes (um e-mail só) continua valendo como administrador */
const atualiza = c => c?.hash && c.email && !c.usuarios ? { ...c, hash: 'sim', sal: undefined, email: undefined, usuarios: { [c.email]: { sal: c.sal, hash: c.hash } } } : c;
const faltaAdmin = c => ADMINS.some(e => !c?.usuarios?.[e]);
const MAX_FALHAS = 5, ESPERA = 15 * 60e3;
const scrypt = (texto, sal) => crypto.scryptSync(texto, sal, 32).toString('hex');

/* conta a tentativa ANTES de conferir, para não dar para testar várias em paralelo.
   A trava é por endereço de quem tenta: um estranho errando a senha não tranca o dono.
   Há também um teto geral, para quem troca de endereço. */
const TETO = 60;
const origemDe = req => crypto.createHash('sha256').update(String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'local').split(',')[0].trim()).digest('hex').slice(0, 16);
async function reservaTentativa(ip) {
  let livre = true;
  await L.alterar('conta.json', c => {
    c = c || {};
    const agora = Date.now();
    const vivas = Object.fromEntries(Object.entries(c.tentativas || {}).filter(([, t]) => t.ate > agora));
    const eu = vivas[ip] || { n: 0 }, geral = vivas.geral || { n: 0 };
    livre = eu.n < MAX_FALHAS && geral.n < TETO;
    if (!livre) return undefined;
    vivas[ip] = { n: eu.n + 1, ate: agora + ESPERA };
    vivas.geral = { n: geral.n + 1, ate: geral.ate || agora + ESPERA };
    const { falhas, bloqueadoAte, ...resto } = c;
    return { ...resto, tentativas: vivas };
  });
  return livre;
}
/* quem entrou não fica com tentativas contadas */
const limpa = (c, ip) => { const { [ip]: _, ...tentativas } = c.tentativas || {}; return { ...c, tentativas }; };

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const fim = (status, corpo) => res.status(status).json(corpo);
  try {
    if (!L.mesmaOrigem(req)) return fim(403, { erro: 'Origem não permitida.' });
    const conta = atualiza((await L.ler('conta.json')).dado);
    if (req.method === 'GET') {
      const dentro = L.sessaoValida(req, conta);
      /* só quem entrou recebe o código que abre a assinatura e os dados do banco */
      return fim(200, { temConta: !!conta?.hash, falta: faltaAdmin(conta), dentro, ...(dentro && process.env.CR_CODIGO ? { kit: process.env.CR_CODIGO } : {}) });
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
    const ip = origemDe(req);
    if (!await reservaTentativa(ip)) return fim(429, { erro: 'Muitas tentativas. Espere 15 minutos.' });

    if (acao === 'entrar') {
      const c = atualiza((await L.ler('conta.json')).dado);
      const u = c.usuarios?.[email];
      if (!u || !L.iguais(scrypt(senha, u.sal), u.hash)) return fim(401, { erro: 'E-mail ou senha incorretos.' });
      const ok = await L.alterar('conta.json', a => limpa(atualiza(a), ip));
      L.abrirSessao(res, ok);
      return fim(200, {});
    }
        if (!ADMINS.includes(email)) return fim(403, { erro: 'Este e-mail não é de um administrador.' });
    const atual = atualiza((await L.ler('conta.json')).dado);
    const jaTem = !!atual?.usuarios?.[email];
    /* saber o e-mail não basta: criar ou trocar senha exige o código, senão qualquer um criaria o acesso antes do dono */
    const [sal, hash] = CODIGO.split(':');
    const c = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!L.iguais(scrypt(c, sal), hash)) return fim(401, { erro: 'Código de acesso incorreto.' });
    const salSenha = crypto.randomBytes(16).toString('hex');
    let tomado = false;
    const nova = await L.alterar('conta.json', a => {
      a = atualiza(a);
      tomado = !jaTem && !!a?.usuarios?.[email];
      if (tomado) return undefined;
      return {
        hash: 'sim', segredo: a?.segredo || crypto.randomBytes(32).toString('hex'),
        /* trocar uma senha encerra as sessões abertas */
        versao: (a?.versao || 0) + (jaTem || !a?.versao ? 1 : 0),
        usuarios: { ...a?.usuarios, [email]: { sal: salSenha, hash: scrypt(senha, salSenha) } },
      };
    });
    if (tomado) return fim(409, { erro: 'Este e-mail já tem senha.' });
    L.abrirSessao(res, nova);
    return fim(200, {});
  } catch (e) {
    console.error('conta', e);
    return fim(500, { erro: 'Falha no servidor. Tente de novo.' });
  }
};
