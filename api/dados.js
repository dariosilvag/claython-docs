const L = require('./_loja');
const COLECOES = ['clientes', 'itens', 'documentos', 'cases', 'lanc', 'config'];
const LIMITE = 4_000_000; /* cada coleção precisa caber na resposta de uma função */

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const fim = (status, corpo) => res.status(status).json(corpo);
  try {
    if (!L.mesmaOrigem(req)) return fim(403, { erro: 'Origem não permitida.' });
    const { dado: conta } = await L.ler('conta.json');
    if (!L.sessaoValida(req, conta)) return fim(401, { erro: 'Entre de novo.' });

    if (req.method === 'GET') {
      const col = req.query.col;
      if (!COLECOES.includes(col)) return fim(400, { erro: 'Coleção inválida.' });
      const { dado } = await L.ler(`dados/${col}.json`);
      return fim(200, { docs: dado || {} });
    }
    if (req.method !== 'POST') return fim(405, { erro: 'Método não permitido.' });

    const { col, id, obj } = req.body || {};
    if (!COLECOES.includes(col) || typeof id !== 'string' || !/^[a-z0-9]{1,60}$/i.test(id) || id in Object.prototype) return fim(400, { erro: 'Pedido inválido.' });
    if (obj !== null && (typeof obj !== 'object' || Array.isArray(obj))) return fim(400, { erro: 'Pedido inválido.' });
    let cheio = false;
    await L.alterar(`dados/${col}.json`, atual => {
      const todos = { ...(atual || {}) };
      if (obj === null) delete todos[id]; else todos[id] = obj;
      cheio = obj !== null && Buffer.byteLength(JSON.stringify(todos)) > LIMITE;
      return cheio ? undefined : todos;
    });
    if (cheio) return fim(413, { erro: 'Espaço cheio nesta área. Apague itens antigos (ou fotos de cases).' });
    return fim(200, {});
  } catch (e) {
    console.error('dados', e);
    return fim(500, { erro: 'Falha no servidor. Tente de novo.' });
  }
};
