/* v15.15 · Teste do SERVIDOR — troca obrigatória de senha a cada X dias (config/seguranca) com Postgres real.
   Dados FICTÍCIOS. Uso: bash tests/preparar-banco.sh && NETLIFY_DB_URL=… node tests/servidor-local.mjs 8890 & … node tests/teste-senha-servidor-1515.mjs */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { gerar } from '../netlify/lib/senha.mjs';
import { diasPolitica, estadoSenha, problemasSenha, PADRAO_DIAS } from '../netlify/lib/seguranca.mjs';
const U = process.env.URL_SERVIDOR || 'http://localhost:8890', OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1200) : '')); };
const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL }), sql = (t, p) => db.query(t, p).then(r => r.rows);
const doc = async (caminho, dados) => { const i = caminho.lastIndexOf('/'); await sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1, $2, $3, $4) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`, [caminho, caminho.slice(0, i), caminho.slice(i + 1), JSON.stringify(dados)]); };
const dias = n => new Date(Date.now() - n * 86400000).toISOString();
const SENHA = 'Teste2026Ab', NOVA = 'NovaSenha9X', NOVA2 = 'OutraSenha7Y';
const usuario = (id, perfil, cpf, extra = {}) => doc('usuarios/' + id, { perfil, nome: 'Teste ' + id, cpf, ativo: true, permissoes: { fcx: 'ler' }, trocarSenha: false, senha: gerar(SENHA, 'sal-' + id), ...extra });
const raw = async (met, rota, ck, corpo) => { const r = await fetch(U + rota, { method: met, headers: { ...(ck ? { cookie: ck } : {}), 'content-type': 'application/json', 'x-painel': '1' }, body: corpo ? JSON.stringify(corpo) : undefined }); let j = {}; try { j = await r.json(); } catch { } return { s: r.status, j, ck: (r.headers.get('set-cookie') || '').split(';')[0] }; };
const entrar = (cpf, senha = SENHA) => raw('POST', '/api/sessao', null, { cpf, senha });
const dado = async id => (await sql(`SELECT dados FROM documentos WHERE caminho = $1`, ['usuarios/' + id]))[0]?.dados;
const semPolitica = () => sql(`DELETE FROM documentos WHERE caminho = 'config/seguranca'`);
const politica = n => doc('config/seguranca', { senhaExpiraDias: n });

/* ---------- 1 · unidade: regras da política ---------- */
chk('1.1 política: sem documento = 90 dias (padrão); 0 = desligada; acima de 365 vira 365; negativo ou texto inválido volta ao padrão 90 (nunca desliga a segurança por engano); texto numérico vira número', PADRAO_DIAS === 90 && diasPolitica(null) === 90 && diasPolitica({}) === 90 && diasPolitica({ senhaExpiraDias: 0 }) === 0 && diasPolitica({ senhaExpiraDias: 45 }) === 45 && diasPolitica({ senhaExpiraDias: 9999 }) === 365 && diasPolitica({ senhaExpiraDias: -5 }) === 90 && diasPolitica({ senhaExpiraDias: 'abc' }) === 90 && diasPolitica({ senhaExpiraDias: '60' }) === 60);
const t0 = Date.parse('2026-12-10T12:00:00Z'), e1 = estadoSenha({ senha_alterada_em: '2026-09-11T12:00:00Z' }, 90, t0), e2 = estadoSenha({ senha_alterada_em: '2026-09-12T12:00:00Z' }, 90, t0), e3 = estadoSenha({}, 90, t0), e4 = estadoSenha({ senhaAlteradaEm: '2026-01-01T00:00:00Z' }, 0, t0);
chk('1.2 estado: 90 dias exatos = expirada; 89 = vence em 1 dia; sem carimbo = "sem registro" (nunca expira sozinho); política 0 nunca expira; aceita também senhaAlteradaEm (camelCase antigo)', e1.expirada && e1.idade === 90 && !e2.expirada && e2.restantes === 1 && e3.semRegistro && !e3.expirada && !e4.expirada && e4.restantes === null, { e1, e2, e3, e4 });
chk('1.3 senha forte (servidor): mínimo 8, maiúscula, minúscula, número e diferente do CPF', problemasSenha('abc', '').length >= 3 && problemasSenha('NovaSenha9X', '12345678909').length === 0 && problemasSenha('12345678909', '12345678909').length >= 1 && problemasSenha('semnumeroAA', '').length === 1 && problemasSenha('SEMMINUSCULA1', '').length === 1);

/* ---------- 2 · login: senha vencida / vencendo / sem carimbo ---------- */
await semPolitica();
await usuario('usr-master', 'MASTER', '52998224725');
await usuario('usr-venc', 'OPERACIONAL', '11144477735', { senha_alterada_em: dias(100) });
await usuario('usr-novo', 'OPERACIONAL', '39053344705', { senha_alterada_em: dias(30) });
await usuario('usr-legado', 'OPERACIONAL', '86288366757');
await usuario('usr-camel', 'OPERACIONAL', '12345678909', { senhaAlteradaEm: dias(120) });
await usuario('usr-1acesso', 'OPERACIONAL', '16899535009', { trocarSenha: true, senha: gerar('16899535009', 'sal-usr-1acesso') });
const v = await entrar('11144477735'), n = await entrar('39053344705'), l = await entrar('86288366757'), c = await entrar('12345678909'), p = await entrar('16899535009', '16899535009');
chk('2.1 senha com 100 dias (política padrão 90, sem config/seguranca) → login devolve trocar=true, motivoTroca "expirada", senhaExpiraDias 90 e idade ≥ 100', v.s === 200 && v.j.trocar === true && v.j.motivoTroca === 'expirada' && v.j.senhaExpiraDias === 90 && v.j.senhaIdadeDias >= 100, v.j);
chk('2.2 senha com 30 dias → entra normalmente (trocar=false) e informa "vence em 60 dias"', n.s === 200 && n.j.trocar === false && !n.j.motivoTroca && n.j.senhaRestantesDias === 60 && n.j.senhaIdadeDias === 30, n.j);
const stL = (await dado('usr-legado')).senha_alterada_em;
chk('2.3 usuário antigo SEM carimbo: entra (não é bloqueado de surpresa) e a contagem começa agora — o servidor grava senha_alterada_em no 1º login', l.s === 200 && l.j.trocar === false && stL && Math.abs(Date.now() - Date.parse(stL)) < 60000 && l.j.senhaRestantesDias === 90, [l.j, stL]);
chk('2.4 o carimbo antigo em camelCase (senhaAlteradaEm) também vale: 120 dias → expirada', c.s === 200 && c.j.trocar === true && c.j.motivoTroca === 'expirada', c.j);
chk('2.5 primeiro acesso (trocarSenha) continua pedindo a nova senha, com motivo "primeiro_acesso" (não confunde com expiração)', p.s === 200 && p.j.trocar === true && p.j.motivoTroca === 'primeiro_acesso', p.j);

/* ---------- 3 · sessão vencida só serve para trocar a senha ---------- */
const g = await raw('GET', '/api/sessao', v.ck), d1 = await raw('GET', '/api/docs?colecao=fcx', v.ck), d2 = await raw('GET', '/api/docs?caminho=usuarios/usr-venc', v.ck), d3 = await raw('GET', '/api/docs?colecao=funcionarios', v.ck), d4 = await raw('GET', '/api/docs?caminho=config/seguranca', v.ck);
chk('3.1 GET /api/sessao da sessão vencida: logado=true, trocar=true, motivoTroca "expirada" (a tela de senha vencida reaparece ao recarregar a página)', g.s === 200 && g.j.logado && g.j.trocar === true && g.j.motivoTroca === 'expirada', g.j);
chk('3.2 com a senha vencida o painel NÃO abre: outras coleções (FCX, funcionários) e outros documentos são negados; só o próprio cadastro é legível', [d1, d3, d4].every(x => x.s === 403 || x.s === 401) && d2.s === 200, [d1.s, d3.s, d4.s, d2.s]);
const f1 = await raw('PUT', '/api/sessao', v.ck, { senhaAtual: 'Errada123Zz', senhaNova: NOVA }), f2 = await raw('PUT', '/api/sessao', v.ck, { senhaAtual: SENHA, senhaNova: 'curta' }), f3 = await raw('PUT', '/api/sessao', v.ck, { senhaAtual: SENHA, senhaNova: '11144477735' }), f4 = await raw('PUT', '/api/sessao', v.ck, { senhaAtual: SENHA, senhaNova: SENHA }), f5 = await raw('PUT', '/api/sessao', v.ck, { senhaAtual: SENHA }), f6 = await raw('PUT', '/api/sessao', null, { senhaAtual: SENHA, senhaNova: NOVA });
chk('3.3 PUT /api/sessao recusa: senha atual errada (401), nova fraca (400 + lista do que falta), nova = CPF (400), nova igual à atual (400 "igual"), campo ausente (400), sem sessão (401)', f1.s === 401 && f2.s === 400 && f2.j.problemas?.length >= 1 && f3.s === 400 && f4.s === 400 && f4.j.motivo === 'igual' && f5.s === 400 && f6.s === 401, [f1.s, f2.s, f3.s, f4.s, f4.j.motivo, f5.s, f6.s]);
const hashAntes = (await dado('usr-venc')).senha.hash;
const w1 = await raw('PUT', '/api/docs?caminho=usuarios/usr-venc', v.ck, { dados: { ...(await dado('usr-venc')), senha: gerar(NOVA, 'sal-x'), trocarSenha: false } });
chk('3.4 pelo caminho comum de documentos NÃO dá para trocar a senha vencida (403 "expirada"): a troca exige a senha atual (PUT /api/sessao) — a senha no banco não mudou', w1.s === 403 && w1.j.motivo === 'expirada' && (await dado('usr-venc')).senha.hash === hashAntes, [w1.s, w1.j]);

/* ---------- 4 · troca bem-sucedida ---------- */
const v2 = await entrar('11144477735'); /* segunda sessão (outro aparelho) */
const ok = await raw('PUT', '/api/sessao', v.ck, { senhaAtual: SENHA, senhaNova: NOVA }), apos = await dado('usr-venc');
chk('4.1 troca válida (atual + nova forte): 200, trocar=false, carimbo renovado (agora) em senha_alterada_em e senhaAlteradaEm, trocarSenha=false', ok.s === 200 && ok.j.trocar === false && Math.abs(Date.now() - Date.parse(apos.senha_alterada_em)) < 60000 && apos.senhaAlteradaEm === apos.senha_alterada_em && apos.trocarSenha === false && apos.senha.hash !== hashAntes, [ok.j, apos.senha_alterada_em]);
const u1 = await raw('GET', '/api/docs?colecao=fcx', v.ck), u2 = await raw('GET', '/api/sessao', v2.ck), o1 = await entrar('11144477735'), o2 = await entrar('11144477735', NOVA);
chk('4.2 a sessão que trocou passa a funcionar na hora (FCX liberado), as OUTRAS sessões da mesma pessoa são encerradas, a senha antiga não entra mais e a nova entra sem pedir troca (vence em 90 dias)', u1.s === 200 && u2.j.logado === false && o1.s === 401 && o2.s === 200 && o2.j.trocar === false && o2.j.senhaRestantesDias === 90, [u1.s, u2.j, o1.s, o2.s, o2.j]);
const aud = await sql(`SELECT count(*)::int n FROM mudancas WHERE caminho = 'usuarios/usr-venc'`);
chk('4.3 a troca fica registrada na trilha de mudanças do servidor (tabela mudancas) — sem guardar senha em texto', aud[0].n >= 1 && !JSON.stringify(apos).includes(NOVA));

/* ---------- 5 · política configurável ---------- */
await politica(0); const z = await entrar('120.456.789-09'.replace(/\D/g, '')), z0 = await entrar('12345678909');
chk('5.1 política 0 = desligada: a mesma conta de 120 dias entra sem trocar, e o login informa senhaExpiraDias 0', z0.s === 200 && z0.j.trocar === false && z0.j.senhaExpiraDias === 0, z0.j);
await politica(30); const y = await entrar('39053344705');
chk('5.2 política de 30 dias: a conta de 30 dias vence na hora', y.j.trocar === true && y.j.motivoTroca === 'expirada' && y.j.senhaExpiraDias === 30, y.j);
await politica(45); const y2 = await entrar('39053344705');
chk('5.3 política de 45 dias: a mesma conta volta a entrar e "vence em 15 dias"', y2.j.trocar === false && y2.j.senhaRestantesDias === 15, y2.j);
await politica(90);
const M = await entrar('52998224725'), A = await entrar('39053344705');
const lerOp = await raw('GET', '/api/docs?caminho=config/seguranca', A.ck), gravaOp = await raw('PUT', '/api/docs?caminho=config/seguranca', A.ck, { dados: { senhaExpiraDias: 0 } }), gravaM = await raw('PUT', '/api/docs?caminho=config/seguranca', M.ck, { dados: { senhaExpiraDias: 60, atualizadoPor: 'Master Teste' } });
chk('5.4 só o Master grava a política (Operacional lê mas recebe 403 ao gravar); a gravação do Master vale na hora', gravaOp.s === 403 && gravaM.s === 200 && (await entrar('39053344705')).j.senhaExpiraDias === 60 && lerOp.s === 200, [lerOp.s, gravaOp.s, gravaM.s]);
await politica(90);

/* ---------- 6 · o carimbo é do servidor ---------- */
const M2 = await entrar('52998224725'), base = await dado('usr-novo');
const m1 = await raw('PUT', '/api/docs?caminho=usuarios/usr-novo', M2.ck, { dados: { ...base, senha_alterada_em: '2001-01-01T00:00:00.000Z', senhaAlteradaEm: '2001-01-01T00:00:00.000Z', nome: 'Teste renomeado' } });
const a2 = await dado('usr-novo');
chk('6.1 o Master não consegue (nem por engano) forjar/recuar o carimbo: sem mudar a senha, a data guardada é preservada', m1.s === 200 && a2.nome === 'Teste renomeado' && a2.senha_alterada_em === base.senha_alterada_em, [a2.senha_alterada_em, base.senha_alterada_em]);
const r1 = await raw('PUT', '/api/docs?caminho=usuarios/usr-novo', M2.ck, { dados: { ...a2, senha: gerar('16899535009', 'sal-usr-novo'), trocarSenha: true, senha_alterada_em: '2001-01-01T00:00:00.000Z' } }), a3 = await dado('usr-novo');
chk('6.2 reset pelo Master (senha volta ao CPF + trocarSenha): o carimbo vira "agora" (o servidor ignora a data enviada)', r1.s === 200 && Math.abs(Date.now() - Date.parse(a3.senha_alterada_em)) < 60000 && a3.trocarSenha === true, a3.senha_alterada_em);
const cr = await raw('PUT', '/api/docs?caminho=usuarios/usr-criado', M2.ck, { dados: { perfil: 'OPERACIONAL', nome: 'Criado', cpf: '73526184062', ativo: true, permissoes: {}, trocarSenha: true, senha: gerar('73526184062', 'sal-c'), senha_alterada_em: '2001-01-01T00:00:00.000Z' } }), a4 = await dado('usr-criado');
chk('6.3 usuário criado pelo Master nasce com carimbo = agora', cr.s === 200 && Math.abs(Date.now() - Date.parse(a4.senha_alterada_em)) < 60000, [cr.s, a4?.senha_alterada_em]);
const vi = await entrar('86288366757'), pOp = await raw('PUT', '/api/docs?caminho=usuarios/usr-legado', vi.ck, { dados: { ...(await dado('usr-legado')), senha_alterada_em: '2001-01-01T00:00:00.000Z', nome: 'Teste usr-legado' } });
chk('6.4 um Operacional que grava o próprio cadastro (ex.: tema, último acesso) não mexe no carimbo', pOp.s === 200 && (await dado('usr-legado')).senha_alterada_em === stL, [pOp.s, (await dado('usr-legado')).senha_alterada_em, stL]);

/* ---------- 7 · limite de tentativas na troca ---------- */
await usuario('usr-tent', 'OPERACIONAL', '25049606012', { senha_alterada_em: dias(200) }); /* CPF fictício válido */
const t = await entrar('25049606012'); let ult = 0; for (let i = 0; i < 6; i++) ult = (await raw('PUT', '/api/sessao', t.ck, { senhaAtual: 'ErradaAA11bb', senhaNova: NOVA2 })).s;
chk('7.1 tentativas erradas de senha atual na troca contam no limite: depois de 5 erros seguidos a resposta é 429 (não dá para adivinhar a senha pela tela de troca)', ult === 429, ult);

/* ---------- fim ---------- */
await semPolitica(); await db.end();
console.log(`\n${OK.length} ok · ${FAIL.length} falhas`); process.exit(FAIL.length ? 1 : 0);
