/* v15.15 · Política de senha: expiração a cada X dias (config/seguranca) e regra de senha forte.
   - config/seguranca = { senhaExpiraDias: 0..365 }  (0 = desativado; sem o documento vale o padrão de 90 dias)
   - usuarios/<id>.senha_alterada_em = ISO gravado SÓ pelo servidor, sempre que o hash da senha muda (criação, troca ou reset pelo Master)
   - usuário antigo, sem a data (e sem a `senhaAlteradaEm` que o painel gravava na troca): a contagem começa no 1º login depois desta versão (ninguém é barrado de surpresa) */
export const PADRAO_DIAS = 90, MAX_DIAS = 365, DIA_MS = 86400000;

/** Dias de validade da senha (0 = desligado). Aceita o documento config/seguranca ou nada (padrão 90). */
export function diasPolitica(doc) {
  if (!doc || typeof doc !== 'object' || doc.senhaExpiraDias == null || doc.senhaExpiraDias === '') return PADRAO_DIAS;
  const n = Math.floor(Number(doc.senhaExpiraDias));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, MAX_DIAS) : PADRAO_DIAS;
}
/** Data em que a senha foi criada/trocada (ISO) ou null se o usuário ainda não tem registro. */
export const alteradaEm = u => { const v = u?.senha_alterada_em || u?.senhaAlteradaEm || null; return v && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : null; };

/** Estado da senha de um usuário diante da política. `restantes` = dias inteiros até vencer (≥ 0); expirada = idade ≥ X dias. */
export function estadoSenha(u, dias, agora = Date.now()) {
  const em = alteradaEm(u);
  if (!em) return { alteradaEm: null, idade: null, restantes: null, expirada: false, semRegistro: true, dias };
  const idade = Math.max(0, Math.floor((agora - Date.parse(em)) / DIA_MS));
  if (!(dias > 0)) return { alteradaEm: em, idade, restantes: null, expirada: false, semRegistro: false, dias };
  return { alteradaEm: em, idade, restantes: Math.max(0, dias - idade), expirada: idade >= dias, semRegistro: false, dias };
}

/** Mesma regra do painel (Senha.problemas): 8+ caracteres, maiúscula, minúscula, número e diferente do CPF. */
export function problemasSenha(senha, cpf = '') {
  const s = String(senha ?? ''), p = [];
  if (s.length < 8) p.push('ter pelo menos 8 caracteres');
  if (!/[A-Z]/.test(s)) p.push('ter uma letra maiúscula');
  if (!/[a-z]/.test(s)) p.push('ter uma letra minúscula');
  if (!/\d/.test(s)) p.push('ter um número');
  if (cpf && s.replace(/\D/g, '') === String(cpf).replace(/\D/g, '')) p.push('ser diferente do CPF');
  if (s.length > 200) p.push('ter no máximo 200 caracteres');
  return p;
}
