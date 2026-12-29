const L = require('./_loja');
const P = require('./_parcelas');
const E = require('./_equipe');
const COLECOES = ['clientes', 'itens', 'documentos', 'cases', 'lanc', 'servicos', 'agenda', 'estoque', 'custos', 'chkmod','equip', 'config'];
const LIMITE = 4_000_000; /* cada coleção precisa caber na resposta de uma função */

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const fim = (status, corpo) => res.status(status).json(corpo);
  try {
    if (!L.mesmaOrigem(req)) return fim(403, { erro: 'Origem não permitida.' });
    const { dado: conta } = await L.ler('conta.json');
    if (!L.sessaoValida(req, conta)) return fim(401, { erro: 'Entre de novo.' });

    /* fotos de relatório: um arquivo por foto, fora das listas */
    const idFoto = i => typeof i === 'string' && /^[a-z0-9]{1,60}$/i.test(i);
    if (req.method === 'GET' && req.query.foto !== undefined) {
      if (!idFoto(req.query.foto)) return fim(400, { erro: 'Pedido inválido.' });
      const { dado } = await L.ler(`fotos/${req.query.foto}.json`);
      return fim(200, { img: dado?.img || '' });
    }
    if (req.method === 'POST' && req.body?.foto !== undefined) {
      const { foto, img } = req.body;
      if (!idFoto(foto) || typeof img !== 'string' || !img.startsWith('data:image/jpeg;base64,') || img.length > 95000) return fim(400, { erro: 'Foto inválida.' });
      await L.alterar(`fotos/${foto}.json`, () => ({ img }));
      return fim(200, {});
    }
    if (req.method === 'GET') {
      const col = req.query.col;
      if (!COLECOES.includes(col)) return fim(400, { erro: 'Coleção inválida.' });
      const { dado } = await L.ler(`dados/${col}.json`);
      return fim(200, { docs: dado || {} });
    }
    if (req.method !== 'POST') return fim(405, { erro: 'Método não permitido.' });

    /* mensalidades: contrato e recibo calculados sobre o saldo atual, na mesma gravação */
    if (req.method === 'POST' && (req.body?.contrato || req.body?.recibo)) {
      const { contrato: c, recibo: r } = req.body;
      const id = i => typeof i === 'string' && /^[a-z0-9]{1,50}$/i.test(i);
      const data = d => /^\d{4}-\d{2}-\d{2}$/.test(d);
      const inteiro = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
      const t = c?.termos;
      const ok = c
        ? id(c.id) && inteiro(c.antesN, 120) && (t === null || (inteiro(t?.n, 120) && t.v >= 0 && data(t.p) && typeof t.num === 'string' && typeof t.cli === 'string'))
        : id(r.id) && id(r.ctr) && inteiro(r.parcela, 120) && r.valor > 0 && data(r.data) && typeof r.num === 'string';
      if (!ok) return fim(400, { erro: 'Pedido inválido.' });
      let feito = true;
      await L.alterar('dados/lanc.json', atual => {
        const todos = { ...(atual || {}) };
        if (c) P.contrato(todos, c); else feito = P.recibo(todos, r);
        return todos;
      });
      return fim(200, { feito });
    }

    /* um ou vários itens da mesma coleção, gravados de uma vez só (tudo ou nada) */
    const { col, id, obj, ops = [{ id, obj }] } = req.body || {};
    const idOk = i => typeof i === 'string' && /^[a-z0-9]{1,60}$/i.test(i) && !(i in Object.prototype);
    const objOk = o => o === null || (typeof o === 'object' && !Array.isArray(o));
    if (!COLECOES.includes(col) || !Array.isArray(ops) || !ops.length || ops.length > 100 || !ops.every(o => o && idOk(o.id) && objOk(o.obj))) return fim(400, { erro: 'Pedido inválido.' });
    /* marca: só cor em #RRGGBB e logotipo PNG pequeno (o navegador já converte antes de enviar) */
    for (const o of col === 'config' ? ops : []) {
      if (o.id !== 'marca' || o.obj === null) continue;
      const { cor = '', logo = '' } = o.obj;
      if ((cor !== '' && !E.corOk(cor)) || (logo !== '' && !E.logoOk(logo))) return fim(400, { erro: 'Marca inválida: use uma cor e um logotipo PNG de até 150 mil caracteres.' });
      o.obj = { cor, logo };
    }
    let recusa = null;
    await L.alterar(`dados/${col}.json`, atual => {
      const todos = { ...(atual || {}) };
      recusa = null;
      const calcula = col === 'lanc' && !req.body.restaurar; /* backup entra como foi salvo */
      if (calcula) P.aplica(todos, ops);
      for (const o of calcula ? [] : ops) {
        if (o.obj === null) { delete todos[o.id]; continue; }
        const numero = col === 'documentos' && o.obj.numero;
        if (numero && todos[o.id]?.numero !== numero && Object.entries(todos).some(([k, d]) => k !== o.id && d.numero === numero)) recusa = [409, 'Esse número acabou de ser usado em outro aparelho. Toque de novo para salvar.'];
        todos[o.id] = col === 'documentos' ? E.protege(todos[o.id], o.obj) : o.obj;
      }
      if (!recusa && ops.some(o => o.obj !== null) && Buffer.byteLength(JSON.stringify(todos)) > LIMITE) recusa = [413, 'Espaço cheio nesta área. Apague itens antigos (ou fotos de cases).'];
      return recusa ? undefined : todos;
    });
    if (recusa) return fim(recusa[0], { erro: recusa[1] });
    return fim(200, {});
  } catch (e) {
    console.error('dados', e);
    return fim(500, { erro: 'Falha no servidor. Tente de novo.' });
  }
};
