/* Armazenamento (Blob privado da Vercel) e sessão. Arquivos com "_" não viram rota. */
const crypto = require('crypto');
const { get, put, BlobPreconditionFailedError, BlobNotFoundError } = require('@vercel/blob');

const COOKIE = 'cr_s', DIAS = 30;

/* arquivo maior volta comprimido, com etag "fraco" (W/), que o ifMatch nunca aceita */
const forte = e => (e ? e.replace(/^W\//, '') : e);

async function ler(caminho) {
  let r;
  try { r = await get(caminho, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } }); }
  catch (e) { if (e instanceof BlobNotFoundError) return { dado: null, etag: null }; throw e; }
  if (!r || !r.stream) return { dado: null, etag: null };
  return { dado: JSON.parse(await new Response(r.stream).text()), etag: forte(r.blob.etag) };
}

/* lê, altera e grava; se outro aparelho gravou no meio, tenta de novo */
async function alterar(caminho, fn) {
  let visto = null;
  for (let i = 0; i < 6; i++) {
    const { dado, etag } = await ler(caminho);
    visto = etag;
    const novo = fn(dado);
    if (novo === undefined) return dado;
    try {
      await put(caminho, JSON.stringify(novo), {
        access: 'private', contentType: 'application/json', addRandomSuffix: false,
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
      });
      return novo;
    } catch (e) {
      const disputa = e instanceof BlobPreconditionFailedError || /already exists/i.test(e.message);
      if (!disputa) throw e;
      await new Promise(ok => setTimeout(ok, 120 * (i + 1)));
    }
  }
  console.error('disputa', caminho, visto);
  throw new Error('gravação em disputa');
}

const assina = (texto, segredo) => crypto.createHmac('sha256', segredo).update(texto).digest('hex');
const iguais = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

function cookie(res, valor, segundos) {
  res.setHeader('Set-Cookie', `${COOKIE}=${valor}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${segundos}`);
}
function abrirSessao(res, conta) {
  const base = `${Date.now() + DIAS * 864e5}.${conta.versao}`;
  cookie(res, `${base}.${assina(base, conta.segredo)}`, DIAS * 86400);
}
const fecharSessao = res => cookie(res, '', 0);

function sessaoValida(req, conta) {
  if (!conta?.hash) return false;
  const m = new RegExp(`(?:^|; )${COOKIE}=(\\d+)\\.(\\d+)\\.([0-9a-f]{64})`).exec(req.headers.cookie || '');
  if (!m) return false;
  const [, validade, versao, mac] = m;
  return +validade > Date.now() && +versao === conta.versao && iguais(mac, assina(`${validade}.${versao}`, conta.segredo));
}

/* só aceita chamadas do próprio site */
function mesmaOrigem(req) {
  const o = req.headers.origin;
  if (!o) return req.method === 'GET';
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

module.exports = { ler, alterar, abrirSessao, fecharSessao, sessaoValida, mesmaOrigem, iguais };
