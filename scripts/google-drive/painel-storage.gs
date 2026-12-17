/**
 * Painel de Gestão · Ponte de armazenamento com o Google Drive pessoal (v15.16)
 * ---------------------------------------------------------------------------------------------------------------
 * COMO INSTALAR (uma vez, na conta Google dona do Drive):
 *   1. Abra https://script.google.com › Novo projeto › apague o código de exemplo e cole ESTE arquivo inteiro.
 *   2. Configurações do projeto (engrenagem) › Propriedades do script › Adicionar propriedade:
 *        STORAGE_SECRET = a MESMA chave que você cadastrou no Netlify em STORAGE_SECRET (escolha uma chave longa e aleatória;
 *                         ela NÃO fica neste arquivo — só aqui, nas Propriedades do script, e nas variáveis do Netlify).
 *      (opcional) BASE_PASTA_ID = ID de uma pasta do Drive que vai guardar as pastas dos clientes. Sem isso, as pastas
 *                         (Esposende, Falco, Emporio_Tio_Paulo…) são criadas na raiz do seu Drive.
 *   3. Implantar › Nova implantação › tipo "App da Web" › Executar como: EU › Quem tem acesso: QUALQUER PESSOA › Implantar.
 *      Autorize as permissões do Drive quando o Google pedir. Copie o "URL do app da Web" (termina em /exec).
 *   4. No Netlify (Site configuration › Environment variables) de CADA site:
 *        STORAGE_WEBHOOK_URL = o URL do passo 3
 *        STORAGE_SECRET      = a chave do passo 2
 *        STORAGE_PASTA_CLIENTE = Esposende (no site da Esposende) · Falco (na Falco) · Emporio_Tio_Paulo (no Empório)
 *        STORAGE_DRIVER      = gdrive   (ou postgres para voltar ao armazenamento antigo na hora)
 *      e publique de novo o site. Teste: logado como Master, abra  https://<seu-site>/api/arquivos/teste  — deve mostrar "drive": "ok".
 *   5. Mudou este código depois? Implantar › Gerenciar implantações › editar › Nova versão (o URL continua o mesmo).
 *
 * SEGURANÇA: o URL do Web App é público, por isso TODA chamada exige o STORAGE_SECRET (comparado sem vazar tempo de resposta).
 * Sem a chave certa nada é lido, gravado nem apagado. Só são lidos/apagados arquivos que estejam em
 * <pasta do cliente>/<Contratos|Viagens|Retaguarda|Backups|Legados|Outros>/ — o Drive inteiro NÃO fica exposto.
 * Se a chave vazar: troque o valor nas Propriedades do script E no Netlify (ela só vale quando os dois batem).
 * Apagar = mandar para a lixeira do Drive (recuperável por 30 dias).
 */

var SUBPASTAS_ = ['Contratos', 'Viagens', 'Retaguarda', 'Backups', 'Legados', 'Outros', 'Auditorias', 'Historico_Frio']; // v15.21: + Auditorias e Historico_Frio (reimplante o script para valer)
var LIMITE_BYTES_ = 25 * 1024 * 1024;

function doGet() { return saida_({ ok: false, erro: 'use POST' }); }

function doPost(e) {
  try {
    var corpo = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var segredo = PropertiesService.getScriptProperties().getProperty('STORAGE_SECRET');
    if (!segredo || !iguais_(String(corpo.secret || ''), segredo)) return saida_({ ok: false, erro: 'não autorizado' });
    switch (corpo.acao) {
      case 'ping': return saida_({ ok: true, pasta: pastaCliente_(corpo.pasta).getName() });
      case 'enviar': return enviar_(corpo);
      case 'ler': return ler_(corpo);
      case 'remover': return remover_(corpo);
      default: return saida_({ ok: false, erro: 'ação desconhecida' });
    }
  } catch (err) {
    return saida_({ ok: false, erro: 'erro interno: ' + String(err && err.message || err).slice(0, 120) });
  }
}

function enviar_(c) {
  if (!c.base64 || typeof c.base64 !== 'string') return saida_({ ok: false, erro: 'sem conteúdo' });
  if (SUBPASTAS_.indexOf(c.subpasta) < 0) return saida_({ ok: false, erro: 'subpasta inválida' });
  var bytes = Utilities.base64Decode(c.base64);
  if (!bytes.length || bytes.length > LIMITE_BYTES_) return saida_({ ok: false, erro: 'tamanho inválido' });
  var hash = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
  if (c.sha256 && String(c.sha256).toLowerCase() !== hash) return saida_({ ok: false, erro: 'conteúdo corrompido na viagem (SHA-256 não confere)' });
  if (c.tamanho && Number(c.tamanho) !== bytes.length) return saida_({ ok: false, erro: 'tamanho não confere' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var pasta;
  try { pasta = subpasta_(pastaCliente_(c.pasta), c.subpasta); } finally { lock.releaseLock(); }
  var nome = String(c.nome || 'arquivo').replace(/[\\/:*?"<>|]/g, '_').slice(0, 180);
  var arq = pasta.createFile(Utilities.newBlob(bytes, String(c.mime || 'application/octet-stream'), nome));
  return saida_({ ok: true, id: arq.getId(), url: arq.getUrl(), sha256: hash, tamanho: bytes.length });
}

function ler_(c) {
  var arq = arquivoDoCliente_(c);
  if (!arq) return saida_({ ok: false, erro: 'arquivo não encontrado' });
  var blob = arq.getBlob(), bytes = blob.getBytes();
  return saida_({ ok: true, nome: arq.getName(), mime: blob.getContentType(), tamanho: bytes.length, base64: Utilities.base64Encode(bytes) });
}

function remover_(c) {
  var arq = arquivoDoCliente_(c);
  if (!arq) return saida_({ ok: false, erro: 'arquivo não encontrado' });
  arq.setTrashed(true);
  return saida_({ ok: true });
}

/** Só devolve o arquivo se ele estiver em <pasta do cliente>/<subpasta permitida>/ (nunca um arquivo qualquer do Drive). */
function arquivoDoCliente_(c) {
  var id = String(c.id || ''); if (!/^[A-Za-z0-9_-]{10,200}$/.test(id)) return null;
  var arq; try { arq = DriveApp.getFileById(id); } catch (e) { return null; }
  if (arq.isTrashed()) return null;
  var pastas = arq.getParents(); if (!pastas.hasNext()) return null;
  var sub = pastas.next(); if (SUBPASTAS_.indexOf(sub.getName()) < 0) return null;
  var avos = sub.getParents(); if (!avos.hasNext()) return null;
  var cliente = avos.next(); if (cliente.getName() !== nomePasta_(c.pasta)) return null;
  return arq;
}

function nomePasta_(n) {
  var s = String(n || '').replace(/[^A-Za-z0-9 _.\-]/g, '').trim().slice(0, 60);
  if (!s) throw new Error('pasta do cliente inválida');
  return s;
}
function pastaCliente_(n) {
  var nome = nomePasta_(n), base = baseFolder_();
  return achaOuCria_(base, nome);
}
function subpasta_(cliente, nome) { return achaOuCria_(cliente, nome); }
function baseFolder_() {
  var id = PropertiesService.getScriptProperties().getProperty('BASE_PASTA_ID');
  return id ? DriveApp.getFolderById(id) : DriveApp.getRootFolder();
}
function achaOuCria_(pai, nome) {
  var it = pai.getFoldersByName(nome);
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; }
  return pai.createFolder(nome);
}

function iguais_(a, b) { /* comparação em tempo constante */
  var r = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return r === 0;
}
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join(''); }
function saida_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
