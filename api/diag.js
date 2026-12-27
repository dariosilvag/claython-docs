const L = require('./_loja');
module.exports = async (req, res) => {
  try {
    const p = 'teste/diag.json', passos = [];
    for (let i = 0; i < 3; i++) { const r = await L.alterar(p, a => ({ n: (a?.n || 0) + 1 })); passos.push(r.n); }
    const lido = await L.ler(p);
    await require('@vercel/blob').del(p);
    res.status(200).json({ passos, lido: lido.dado, temEtag: !!lido.etag, depois: (await L.ler(p)).dado });
  } catch (e) { res.status(500).json({ erro: e.name + ': ' + e.message }); }
};
