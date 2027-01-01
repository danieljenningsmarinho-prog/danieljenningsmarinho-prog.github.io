CREATE TABLE pessoas (
  id TEXT PRIMARY KEY,
  bsuid TEXT,            -- id do WhatsApp para quem esconde o número
  conversa_id TEXT,
  ultima_msg INTEGER NOT NULL DEFAULT 0  -- abre a janela de 24h do WhatsApp
);

CREATE TABLE lembretes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  texto TEXT NOT NULL,
  criador TEXT NOT NULL,
  para TEXT NOT NULL,                         -- id da pessoa ou 'ambos'
  inicio TEXT NOT NULL,                       -- hora local, AAAA-MM-DDTHH:MM
  repeticao TEXT NOT NULL DEFAULT 'nenhuma',  -- nenhuma | semanal | mensal | anual
  dias TEXT NOT NULL DEFAULT '[]',            -- semanal: 0=domingo ... 6=sábado
  avisos TEXT NOT NULL,                       -- minutos antes, ex. [30,15,0]; [] = recado imediato
  evento INTEGER,                             -- hora do compromisso (ms UTC)
  proximo INTEGER,                            -- hora do próximo aviso (ms UTC)
  status TEXT NOT NULL DEFAULT 'ativo',       -- ativo | enviado | feito | cancelado | falhou
  avisado_em INTEGER,
  entregue TEXT NOT NULL DEFAULT '[]',        -- quem já recebeu o aviso atual
  tentativas INTEGER NOT NULL DEFAULT 0,
  reservado_ate INTEGER NOT NULL DEFAULT 0    -- impede dois envios ao mesmo tempo
);
CREATE INDEX lembretes_proximo ON lembretes (status, proximo);

CREATE TABLE eventos (id TEXT PRIMARY KEY, em INTEGER NOT NULL);
CREATE TABLE mensagens (pessoa TEXT NOT NULL, autor TEXT NOT NULL, texto TEXT NOT NULL, em INTEGER NOT NULL);
CREATE INDEX mensagens_pessoa ON mensagens (pessoa, em);
