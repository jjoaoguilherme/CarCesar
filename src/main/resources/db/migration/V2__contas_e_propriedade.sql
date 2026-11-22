CREATE TABLE estudante (
    id UUID PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    nome VARCHAR(150) NOT NULL,
    matricula VARCHAR(50) NOT NULL,
    telefone VARCHAR(15) NOT NULL,
    senha VARCHAR(256) NOT NULL,
    confirmado BOOLEAN NOT NULL,
    versao_acesso BIGINT NOT NULL,
    codigo VARCHAR(256),
    codigo_ate TIMESTAMP WITH TIME ZONE,
    ultimo_codigo TIMESTAMP WITH TIME ZONE,
    erros_codigo INTEGER NOT NULL,
    recuperacao VARCHAR(64) UNIQUE,
    recuperacao_ate TIMESTAMP WITH TIME ZONE,
    ultima_recuperacao TIMESTAMP WITH TIME ZONE
);

-- Relatórios anteriores sem identificação continuam preservados, sem destinatário.
ALTER TABLE finance_snapshots ADD estudante_id UUID REFERENCES estudante(id);
CREATE INDEX idx_relatorio_estudante ON finance_snapshots(estudante_id, id);
