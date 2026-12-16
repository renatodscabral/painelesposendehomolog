-- v15.16 · Off-load dos anexos e dos backups históricos para o Google Drive pessoal + economia de créditos do Netlify.
-- Migração aditiva e repetível (IF NOT EXISTS): o Netlify a aplica na publicação; o build e o botão "Executar Migrações do Banco" também podem aplicá-la. Não altera nem apaga dados.
--   · arquivos.pasta / drive_id / drive_url / drive_em: o anexo que foi para o Drive guarda aqui só o ID e o link (os bytes saem do Postgres depois da conferência);
--     anexos antigos (sem drive_id) continuam sendo lidos das partes no Postgres.
--   · painel_backups_drive: um registro por ponto de restauração que já tem cópia no Drive (a retenção só apaga do Postgres o que já tem cópia).
--   · painel_mudancas_marca: maior seq do log de mudanças já descartado pela limpeza de 3 dias (computador que ficou offline mais que isso refaz a leitura completa).
ALTER TABLE arquivos ADD COLUMN IF NOT EXISTS pasta text;
ALTER TABLE arquivos ADD COLUMN IF NOT EXISTS drive_id text;
ALTER TABLE arquivos ADD COLUMN IF NOT EXISTS drive_url text;
ALTER TABLE arquivos ADD COLUMN IF NOT EXISTS drive_em timestamptz;
CREATE INDEX IF NOT EXISTS arquivos_sem_drive_idx ON arquivos (criado_em) WHERE concluido AND drive_id IS NULL;

CREATE TABLE IF NOT EXISTS painel_backups_drive (
  ponto_id     bigint      PRIMARY KEY,
  ponto_data   timestamptz,
  tipo_backup  text,
  nome         text        NOT NULL,
  drive_id     text        NOT NULL,
  drive_url    text,
  tamanho_bytes integer,
  sha256       text,
  diario       boolean     NOT NULL DEFAULT false,
  enviado_em   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS painel_backups_drive_enviado_idx ON painel_backups_drive (enviado_em);

CREATE TABLE IF NOT EXISTS painel_mudancas_marca (
  id            smallint    PRIMARY KEY CHECK (id = 1),
  seq_purgado   bigint      NOT NULL DEFAULT 0,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
