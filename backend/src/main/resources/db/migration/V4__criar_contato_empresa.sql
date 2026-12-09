CREATE TABLE contato_empresa(
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa        VARCHAR(150) NOT NULL,
    responsavel    VARCHAR(150),
    email          VARCHAR(150),
    telefone       VARCHAR(11),
    data_contato   DATE NOT NULL,
    resposta       VARCHAR(20) NOT NULL
        CHECK (resposta IN ('AGUARDANDO', 'ACEITOU', 'RECUSOU', 'SEM_RESPOSTA')),
    observacoes    TEXT 
);
CREATE INDEX idx_contato_empresa_data ON contato_empresa (data_contato);