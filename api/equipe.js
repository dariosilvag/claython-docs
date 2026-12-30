const crypto = require('crypto');
const L = require('./_loja');
const E = require('./_equipe');
const { txt, tem, idOk, novoId, retrato } = E;

const DIAS = 7, MAX_FALHAS = 5, ESPERA = 15 * 60e3;
const scrypt = (t, sal) => crypto.scryptSync(t, sal, 32).toString('hex');
const hmac = (t, s) => crypto.createHmac('sha256', s).update(t).digest('hex');
const ler = async c => (await L.ler(c)).dado || {};
const cookie = (res, v, s) => res.setHeader('Set-Cookie', `cr_t=${v}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${s}`);

/* sessão do técnico: outro cookie e outra assinatura, nunca vale como sessão do dono */
async function tecnico(req, conta) {
  const m = /(?:^|; )cr_t=(\d+)\.([a-z0-9]+)\.(\d+)\.([0-9a-f]{64})/.exec(req.headers.cookie || '');
  if (!m || !conta?.hash) return null;
  const [, val, id, versao, mac] = m;
  if (+val < Date.now() || !L.iguais(mac, hmac(`tec.${val}.${id}.${versao}`, conta.segredo))) return null;
  const u = await ler(E.USU);
  return tem(u, id) && u[id].ativo && u[id].versao === +versao ? { id, nome: u[id].nome } : null;
}

async function mudaOrdem(id, podeSer, fn) {
  let erro = 'Serviço não encontrado.';
  await L.alterar(E.ORD, todos => {
    const t = { ...(todos || {}) };
    if (!tem(t, id) || !podeSer(t[id])) { erro = 'Serviço não encontrado.'; return undefined; }
    const o = structuredClone(t[id]);
    erro = fn(o) || '';
    if (erro) return undefined;
    o.atualizado = new Date().toISOString();
    t[id] = o;
    return t;
  });
  return erro;
}
/* qualquer mudança no que foi feito derruba a assinatura do cliente */
/* e sobe a versão: quem ainda vê o serviço antigo em outro aparelho não consegue assinar */
const mexeu = o => { o.assin = null; o.status = 'andamento'; o.versao = (o.versao || 0) + 1; };

/* volta da cópia de segurança: só acrescenta o que falta, nunca escreve por cima do que existe */
async function restaura(b) {
  if (b.foto !== undefined) {
    if (idOk(b.foto) && E.imgOk(b.img, 'jpeg', 95000)) await L.alterar(E.foto(b.foto), v => (v ? undefined : { img: b.img }));
    return;
  }
  const junta = (arquivo, parte, monta) => parte && L.alterar(arquivo, atual => {
    const t = { ...(atual || {}) };
    for (const [k, v] of Object.entries(parte)) {
      if (Object.prototype.hasOwnProperty.call(t, k) || !v || typeof v !== 'object') continue;
      const n = monta(k, v, t);
      if (n) t[k] = n;
    }
    return t;
  });
  /* técnico volta sem senha: o dono cria uma nova para liberar a entrada */
  await junta(E.USU, b.usuarios, (id, u, t) => {
    const login = txt(u.login, 30).toLowerCase();
    if (!idOk(id) || !/^[a-z0-9._-]{3,30}$/.test(login) || Object.values(t).some(x => x.login === login)) return null;
    return { nome: txt(u.nome, 60), login, ativo: u.ativo !== false, sal: crypto.randomBytes(16).toString('hex'), hash: '', versao: Date.now(), falhas: 0, bloqueadoAte: 0 };
  });
  await junta(E.ORD, b.ordens, (id, o) => {
    if (!idOk(id) || !Array.isArray(o.itens) || !Array.isArray(o.fotos)) return null;
    const a = o.assin;
    return { versao: Number(o.versao) || 0, titulo: txt(o.titulo, 120), cliente: txt(o.cliente, 100), local: txt(o.local, 160), data: txt(o.data, 10), hora: txt(o.hora, 5), tecId: txt(o.tecId, 50),
      itens: o.itens.slice(0, 60).map(i => ({ id: txt(i?.id, 50), t: txt(i?.t), feito: !!i?.feito, obs: txt(i?.obs, 500) })),
      fotos: o.fotos.slice(0, 30).filter(f => idOk(f?.id)).map(f => ({ id: f.id, fase: ['antes', 'durante', 'depois'].includes(f.fase) ? f.fase : 'antes' })),
      assin: a && E.imgOk(a.img, 'png', 80000) ? { img: a.img, nome: txt(a.nome, 100), doc: txt(a.doc, 30), quando: txt(a.quando, 30) } : null,
      status: ['aberto', 'andamento', 'concluido'].includes(o.status) ? o.status : 'aberto', atualizado: txt(o.atualizado, 30) };
  });
  /* dos links voltam só os já respondidos (histórico); link em aberto ou cancelado não revive */
  await junta(E.LNK, b.links, (t, l) => {
    if (!/^[A-Za-z0-9_-]{32}$/.test(t) || !l.resposta || !['aprovacao', 'cadastro'].includes(l.tipo)) return null;
    return { ...l, ...(l.tipo === 'aprovacao' && l.resposta.decisao !== 'aprovado' ? { substituido: true } : {}) };
  });
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const fim = (status, corpo) => res.status(status).json(corpo);
  try {
    if (!L.mesmaOrigem(req)) return fim(403, { erro: 'Origem não permitida.' });
    const { dado: conta } = await L.ler('conta.json');
    const dono = L.sessaoValida(req, conta);

    if (req.method === 'GET') {
      const comoTec = req.query.como === 'tecnico';
      const tec = comoTec ? await tecnico(req, conta) : null;
      if (comoTec ? !tec : !dono) return fim(401, { erro: 'Entre de novo.' });
      const ordens = await ler(E.ORD);
      /* cópia de segurança: só o dono, e nunca o resumo nem o sal das senhas */
      if (req.query.copia !== undefined && !comoTec) {
        const usuarios = Object.fromEntries(Object.entries(await ler(E.USU)).map(([id, u]) => [id, { nome: u.nome, login: u.login, ativo: u.ativo }]));
        return fim(200, { usuarios, ordens, links: await ler(E.LNK) });
      }
      if (req.query.foto !== undefined) {
        const o = tem(ordens, req.query.ordem) && ordens[req.query.ordem];
        if (!o || (tec && o.tecId !== tec.id) || !o.fotos.some(f => f.id === req.query.foto)) return fim(404, { erro: 'Foto não encontrada.' });
        return fim(200, { img: (await ler(E.foto(req.query.foto))).img || '' });
      }
      if (tec) {
        const minhas = Object.fromEntries(Object.entries(ordens).filter(([, o]) => o.tecId === tec.id)
          .map(([id, { docId, ...o }]) => [id, o]));
        const emp = await E.empresa();
        return fim(200, { eu: tec.nome, empresa: emp.nome, marca: { cor: emp.cor, logo: emp.logo }, ordens: minhas });
      }
      const usuarios = Object.fromEntries(Object.entries(await ler(E.USU)).map(([id, u]) => [id, { nome: u.nome, login: u.login, ativo: u.ativo }]));
      const links = Object.fromEntries(Object.entries(await ler(E.LNK)).map(([t, { dados, ...l }]) => [t, { ...l, rotulo: dados ? `${dados.numero} · ${dados.cliente}` : '' }]));
      return fim(200, { usuarios, ordens, links });
    }
    if (req.method !== 'POST') return fim(405, { erro: 'Método não permitido.' });
    const b = req.body || {}, { acao } = b;

    if (acao === 'entrar') {
      const login = txt(b.login, 30).toLowerCase(), senha = typeof b.senha === 'string' ? b.senha.slice(0, 200) : '';
      const negado = () => fim(401, { erro: 'Usuário ou senha incorretos.' });
      let achado = null, preso = false;
      await L.alterar(E.USU, todos => {
        const t = { ...(todos || {}) };
        const par = Object.entries(t).find(([, u]) => u.login === login && u.ativo);
        achado = null; preso = false;
        if (!par) return undefined;
        const [id, u] = par;
        if (u.bloqueadoAte > Date.now()) { preso = true; return undefined; }
        const falhas = (u.bloqueadoAte ? 0 : u.falhas || 0) + 1;
        t[id] = { ...u, falhas, bloqueadoAte: falhas >= MAX_FALHAS ? Date.now() + ESPERA : 0 };
        achado = [id, t[id]];
        return t;
      });
      if (preso) return fim(429, { erro: 'Muitas tentativas. Espere 15 minutos.' });
      if (!achado || !conta?.hash) return negado();
      const [id, u] = achado;
      if (!L.iguais(scrypt(senha, u.sal), u.hash)) return negado();
      await L.alterar(E.USU, t => ({ ...t, [id]: { ...t[id], falhas: 0, bloqueadoAte: 0 } }));
      const base = `${Date.now() + DIAS * 864e5}.${id}.${u.versao}`;
      cookie(res, `${base}.${hmac('tec.' + base, conta.segredo)}`, DIAS * 86400);
      return fim(200, {});
    }
    if (acao === 'sair') { cookie(res, '', 0); return fim(200, {}); }

    /* ---------- técnico: só as próprias ordens e só o andamento ---------- */
    if (['marcar', 'foto', 'tirarFoto', 'assinar'].includes(acao)) {
      const tec = await tecnico(req, conta);
      if (!tec) return fim(401, { erro: 'Entre de novo.' });
      const minha = o => o.tecId === tec.id;
      let erro, envioId = '';
      if (acao === 'marcar') {
        erro = await mudaOrdem(b.ordem, minha, o => {
          const i = o.itens.find(i => i.id === b.item);
          if (!i) return 'Item não encontrado.';
          const feito = !!b.feito, obs = b.obs === undefined ? i.obs : txt(b.obs, 500);
          if (feito !== i.feito || obs !== i.obs) { i.feito = feito; i.obs = obs; mexeu(o); }
        });
      } else if (acao === 'foto') {
        if (!['antes', 'durante', 'depois'].includes(b.fase) || !E.imgOk(b.img, 'jpeg', 95000)) return fim(400, { erro: 'Foto inválida.' });
        const ordens = await ler(E.ORD);
        if (!tem(ordens, b.ordem) || !minha(ordens[b.ordem])) return fim(404, { erro: 'Serviço não encontrado.' });
        /* o mesmo envio repetido (a resposta se perdeu) não vira uma segunda foto */
        const id = idOk(b.envio) ? crypto.createHash('sha256').update(`${tec.id}.${b.ordem}.${b.envio}`).digest('hex').slice(0, 20) : novoId();
        envioId = id;
        await L.alterar(E.foto(id), v => (v ? undefined : { img: b.img }));
        erro = await mudaOrdem(b.ordem, minha, o => {
          if (o.fotos.some(f => f.id === id)) return '';
          if (o.fotos.length >= 30) return 'Limite de 30 fotos neste serviço.';
          o.fotos.push({ id, fase: b.fase, ...(idOk(b.envio) ? { envio: b.envio } : {}) }); mexeu(o);
        });
      } else if (acao === 'tirarFoto') {
        erro = await mudaOrdem(b.ordem, minha, o => {
          const n = o.fotos.length;
          o.fotos = o.fotos.filter(f => f.id !== b.foto);
          if (o.fotos.length !== n) mexeu(o);
        });
      } else {
        const nome = txt(b.nome, 100), doc = txt(b.doc, 30);
        if (nome.split(/\s+/).length < 2 || doc.replace(/\W/g, '').length < 5) return fim(400, { erro: 'Informe o nome completo e o CPF ou RG.' });
        if (!E.imgOk(b.img, 'png', 80000)) return fim(400, { erro: 'Assinatura inválida.' });
        erro = await mudaOrdem(b.ordem, minha, o => {
          if ((Number(b.versao) || 0) !== (o.versao || 0)) return 'O serviço foi alterado (pela empresa ou em outro aparelho). Confira e peça a assinatura de novo.';
          o.assin = { img: b.img, nome, doc, quando: new Date().toISOString() }; o.status = 'concluido';
        });
      }
      return erro ? fim(400, { erro }) : fim(200, envioId ? { id: envioId } : {});
    }

    /* ---------- dono ---------- */
    if (!dono) return fim(401, { erro: 'Entre de novo.' });
    if (acao === 'restaurar') { await restaura(b); return fim(200, {}); }
    if (acao === 'usuario') {
      const id = b.id || novoId(), nome = txt(b.nome, 60), login = txt(b.login, 30).toLowerCase(), senha = typeof b.senha === 'string' ? b.senha : '';
      if (!idOk(id) || !nome || !/^[a-z0-9._-]{3,30}$/.test(login)) return fim(400, { erro: 'Informe o nome e um usuário com 3 letras ou mais, sem espaços.' });
      if (senha && (senha.length < 6 || senha.length > 200)) return fim(400, { erro: 'A senha precisa de 6 caracteres ou mais.' });
      let erro = '';
      await L.alterar(E.USU, todos => {
        const t = { ...(todos || {}) }, v = tem(t, id) ? t[id] : null;
        erro = Object.entries(t).some(([k, u]) => k !== id && u.login === login) ? 'Já existe alguém com esse usuário.'
          : !v && !senha ? 'Crie uma senha para o técnico.' : !v && Object.keys(t).length >= 30 ? 'Limite de 30 técnicos.' : '';
        if (erro) return undefined;
        const ativo = b.ativo !== false, sal = senha ? crypto.randomBytes(16).toString('hex') : v.sal;
        t[id] = { nome, login, ativo, sal, hash: senha ? scrypt(senha, sal) : v.hash,
          versao: (v?.versao || 0) + (senha || (v && ativo !== v.ativo) ? 1 : 0), falhas: 0, bloqueadoAte: 0 };
        return t;
      });
      return erro ? fim(400, { erro }) : fim(200, {});
    }
    if (acao === 'ordem') {
      const id = b.id || novoId(), titulo = txt(b.titulo, 120), u = await ler(E.USU);
      const linhas = (Array.isArray(b.itens) ? b.itens : []).map(t => txt(t)).filter(Boolean).slice(0, 60);
      if (!idOk(id) || !titulo || !linhas.length) return fim(400, { erro: 'Informe o serviço e pelo menos um item.' });
      if (!tem(u, b.tecId)) return fim(400, { erro: 'Escolha o técnico.' });
      await L.alterar(E.ORD, todos => {
        const t = { ...(todos || {}) }, v = tem(t, id) ? t[id] : null, sobra = [...(v?.itens || [])];
        const itens = linhas.map(l => { const k = sobra.findIndex(i => i.t === l); return k >= 0 ? sobra.splice(k, 1)[0] : { id: novoId(), t: l, feito: false, obs: '' }; });
        const mudouLista = !v || JSON.stringify(v.itens.map(i => i.t)) !== JSON.stringify(linhas);
        /* só entram estes campos: ordem de serviço não carrega valores */
        const cliente = txt(b.cliente, 100), local = txt(b.local, 160);
        /* a versão muda quando muda o que o cliente assina */
        const mudou = mudouLista || v.titulo !== titulo || v.cliente !== cliente || v.local !== local;
        t[id] = { versao: (v?.versao || 0) + (mudou ? 1 : 0), titulo, cliente, local, data: /^\d{4}-\d{2}-\d{2}$/.test(b.data) ? b.data : '',
          hora: /^\d{2}:\d{2}$/.test(b.hora) ? b.hora : '', tecId: b.tecId, itens, fotos: v?.fotos || [],
          assin: mudou ? null : v.assin, status: !v ? 'aberto' : mudou && v.status === 'concluido' ? 'andamento' : v.status,
          atualizado: new Date().toISOString() };
        return t;
      });
      return fim(200, { id });
    }
    if (acao === 'apagarOrdem') {
      await L.alterar(E.ORD, t => { const n = { ...(t || {}) }; delete n[b.id]; return n; });
      await L.alterar(E.LNK, t => Object.fromEntries(Object.entries(t || {}).filter(([, l]) => !(l.tipo === 'acomp' && l.ref === b.id))));
      return fim(200, {});
    }
    if (acao === 'link') {
      const { tipo } = b;
      /* cada link de cadastro tem referência própria: um novo não cancela os anteriores */
      const ref = tipo === 'cadastro' ? novoId() : b.ref;
      let dados = null, dias = 90;
      if (tipo === 'aprovacao') {
        const docs = await ler('dados/documentos.json');
        const d = tem(docs, ref) && docs[ref];
        if (!d || d.tipo !== 'orc') return fim(400, { erro: 'Escolha um orçamento salvo.' });
        dados = retrato(d);
        /* o link mostra os campos do orçamento, não o texto reescrito à mão: não dá para aprovar um e enviar outro */
        if (dados.ed) return fim(400, { erro: 'Este orçamento tem texto editado à mão, que o link não mostraria. Envie o PDF, ou toque em "Voltar ao texto original" e gere o link.' });
        dias = Math.min(365, Math.max(1, Math.round(+d.validade || 15)));
      } else if (tipo === 'acomp') {
        if (!tem(await ler(E.ORD), ref)) return fim(400, { erro: 'Serviço não encontrado.' });
      } else if (tipo === 'cadastro') {
        dias = 7;
        const ativos = Object.values(await ler(E.LNK)).filter(l => l.tipo === 'cadastro' && !l.resposta && l.expira > Date.now());
        if (ativos.length >= 20) return fim(400, { erro: 'Já há 20 links aguardando. Cancele algum antes.' });
      } else return fim(400, { erro: 'Pedido inválido.' });
      const t = crypto.randomBytes(24).toString('base64url');
      const criado = Date.now();
      /* para aprovação, o prazo conta da data do orçamento */
      const expira = dados ? Date.parse(dados.data + 'T23:59:59-04:00') + dias * 864e5 : criado + dias * 864e5;
      if (!(expira > criado)) return fim(400, { erro: 'Esse orçamento já venceu. Gere um novo.' });
      await L.alterar(E.LNK, todos => {
        const n = Object.fromEntries(Object.entries(todos || {}).filter(([, l]) => !(l.tipo === tipo && l.ref === ref && !l.resposta) && l.expira > criado));
        /* link novo aposenta os anteriores já respondidos com pedido de ajuste (o recado continua na lista) */
        if (tipo === 'aprovacao') for (const [k, l] of Object.entries(n)) if (l.tipo === tipo && l.ref === ref && l.resposta.decisao !== 'aprovado') n[k] = { ...l, substituido: true };
        n[t] = { tipo, ref, criado, expira, ...(dados ? { dados } : {}) };
        return n;
      });
      return fim(200, { t });
    }
    if (acao === 'revogar') {
      await L.alterar(E.LNK, t => { const n = { ...(t || {}) }; delete n[b.t]; return n; });
      return fim(200, {});
    }
    return fim(400, { erro: 'Pedido inválido.' });
  } catch (e) {
    console.error('equipe', e);
    return fim(500, { erro: 'Falha no servidor. Tente de novo.' });
  }
};
