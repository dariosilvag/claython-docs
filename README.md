# Claython Robert - Documentos

Orçamentos, contratos, recibos, apresentação comercial, financeiro e artes para redes sociais.
Sem build: arquivos estáticos + duas funções em `api/`.

- Login: e-mail e senha. O primeiro acesso só aceita o e-mail da empresa; o código fica para recuperar a senha e trazer assinatura e banco.
- Dados: Vercel Blob privado (`claython-dados`), lido e gravado só pelas funções, com sessão em cookie HttpOnly.
- Banco, agência e conta não ficam no código: preencher em Cadastros, Empresa.
