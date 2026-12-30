/* Páginas do cliente: sem login, só com o código longo do link, e só o necessário. */
const L = require('./_loja');
const E = require('./_equipe');
const C = require('./_cadastro');
const LIMITE = 4_000_000; /* o mesmo teto por coleção de dados.js */
const { txt, tem } = E;
const ler = async c => (await L.ler(c)).dado || {};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const fim = (status, corpo) => res.status(status).json(corpo);
  try {
    if (req.method !== 'POST') return fim(405, { erro: 'Método não permitido.' });
    if (!L.mesmaOrigem(req)) return fim(403, { erro: 'Origem não permitida.' });
    const b = req.body || {}, t = b.t;
    const invalido = () => fim(404, { erro: 'Este link não vale mais. Peça um novo à empresa.' });
    if (typeof t !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(t)) return invalido();
    const links = await ler(E.LNK);
    const l = Object.prototype.hasOwnProperty.call(links, t) ? links[t] : null;
    if (!l || l.expira < Date.now()) return invalido();
    const empresa = await E.empresa();

    /* auto-cadastro: a página não recebe nenhum dado, nem o que ela mesma enviou */
    if (l.tipo === 'cadastro') {
      if (b.acao !== 'cadastrar') return fim(200, { tipo: 'cadastro', empresa, enviado: !!l.resposta });
      const { cliente, erro, campo } = C.confere(b);
      if (erro) return fim(400, { erro, campo });
      /* primeiro reserva o link (vale uma vez só, mesmo com dois envios juntos); depois grava */
      const quando = new Date().toISOString();
      let livre = false;
      await L.alterar(E.LNK, todos => {
        const n = { ...(todos || {}) };
        livre = !!n[t] && !n[t].resposta;
        if (!livre) return undefined;
        n[t] = { ...n[t], resposta: { nome: cliente.nome, quando } };
        return n;
      });
      if (!livre) return fim(409, { erro: 'Este cadastro já foi enviado.' });
      const solta = () => L.alterar(E.LNK, todos => {
        if (!todos?.[t]) return undefined;
        const { resposta, ...resto } = todos[t];
        return { ...todos, [t]: resto };
      });
      let cheio = false;
      try {
        /* sempre um cliente novo: quem vem de fora nunca altera um cadastro que já existe */
        await L.alterar('dados/clientes.json', atual => {
          const todos = { ...(atual || {}), [C.idDoLink(t)]: { ...cliente, origem: 'link' } };
          cheio = Buffer.byteLength(JSON.stringify(todos)) > LIMITE;
          return cheio ? undefined : todos;
        });
      } catch (e) { await solta(); throw e; }
      if (cheio) { await solta(); return fim(413, { erro: 'Não foi possível concluir o cadastro. Avise a empresa.' }); }
      return fim(200, {});
    }

    if (l.tipo === 'acomp') {
      const ordens = await ler(E.ORD), o = tem(ordens, l.ref) && ordens[l.ref];
      if (!o) return invalido();
      if (b.foto !== undefined) {
        if (!o.fotos.some(f => f.id === b.foto)) return fim(404, { erro: 'Foto não encontrada.' });
        return fim(200, { img: (await ler(E.foto(b.foto))).img || '' });
      }
      return fim(200, { tipo: 'acomp', empresa, servico: { titulo: o.titulo, data: o.data, hora: o.hora, status: o.status,
        itens: o.itens.map(i => ({ t: i.t, feito: i.feito })), fotos: o.fotos.map(f => ({ id: f.id, fase: f.fase })) } });
    }

    if (l.tipo !== 'aprovacao' || l.substituido) return invalido();
    const mudou = d => !d || d.numero !== l.dados.numero || E.selo(E.retrato(d)) !== E.selo(l.dados);
    if (b.acao === 'responder') {
      const decisao = b.decisao, nome = txt(b.nome, 100), recado = txt(b.texto, 500);
      if (!['aprovado', 'ajuste'].includes(decisao) || nome.split(/\s+/).length < 2) return fim(400, { erro: 'Escreva seu nome completo.' });
      if (decisao === 'ajuste' && !recado) return fim(400, { erro: 'Conte o que precisa mudar.' });
      const quando = new Date().toISOString();
      /* primeiro reserva a resposta no link: de dois envios juntos, só um chega a mexer no orçamento */
      let ok = false, antes;
      await L.alterar(E.LNK, todos => {
        const n = { ...(todos || {}) };
        ok = !!n[t] && !n[t].substituido && n[t].resposta?.decisao !== 'aprovado';
        if (!ok) return undefined;
        antes = n[t].resposta;
        n[t] = { ...n[t], resposta: { decisao, nome, texto: recado, quando } };
        return n;
      });
      if (!ok) return fim(409, { erro: 'Este orçamento já foi aprovado.' });
      if (decisao === 'aprovado') {
        const solta = () => L.alterar(E.LNK, todos => {
          if (todos?.[t]?.resposta?.quando !== quando || todos[t].resposta.nome !== nome) return undefined;
          const { resposta, ...resto } = todos[t];
          return { ...todos, [t]: antes ? { ...resto, resposta: antes } : resto };
        });
        /* só aprova se o orçamento ainda for o mesmo que o cliente está vendo */
        let velho = false;
        try {
          await L.alterar('dados/documentos.json', docs => {
            const d = docs?.[l.ref];
            velho = mudou(d);
            return velho ? undefined : { ...docs, [l.ref]: { ...d, status: 'aprovado', aprovacao: { nome, quando, total: l.dados.total } } };
          });
        } catch (e) { await solta(); throw e; }
        if (velho) { await solta(); return fim(409, { erro: 'O orçamento mudou depois deste link. Peça um novo à empresa.' }); }
      }
      return fim(200, {});
    }
    const r = l.resposta;
    const velho = r?.decisao !== 'aprovado' && mudou((await ler('dados/documentos.json'))[l.ref]);
    return fim(200, { tipo: 'aprovacao', empresa, orcamento: l.dados, mudou: velho, resposta: r ? { decisao: r.decisao, nome: r.nome, quando: r.quando } : null });
  } catch (e) {
    console.error('publico', e);
    return fim(500, { erro: 'Falha no servidor. Tente de novo.' });
  }
};
