-- Dados para as estatísticas de hóspedes e para o histórico importado da planilha
-- "CONTROLE DE HOSPEDAGEM 2026" (estadias desde out/2025, sem quarto nem situação clínica).
-- Migration só ADITIVA: nada é apagado ou renomeado, então uma versão anterior do
-- sistema, ainda aberta em algum computador, continua funcionando com o banco novo.

-- Estado de origem do paciente (a cidade já existe em cidade_origem). A lista fecha os
-- valores possíveis: sem ela, "Sp", "S.P." e "SP" virariam três estados nas estatísticas.
ALTER TABLE paciente ADD COLUMN uf VARCHAR(2)
    CHECK (uf IN ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA',
                  'PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'));

-- Data de nascimento, e não a idade: a idade muda todo ano e é calculada na consulta.
-- Opcional: os pacientes do histórico chegam sem ela e são completados depois.
ALTER TABLE paciente ADD COLUMN data_nascimento DATE;

-- Pacientes do histórico chegam sem tipo de transplante (preenchido depois, no sistema).
ALTER TABLE paciente ALTER COLUMN tipo_transplante DROP NOT NULL;

-- Estadias antigas não registraram quarto nem situação clínica...
ALTER TABLE hospedagem ALTER COLUMN quarto_id DROP NOT NULL;
ALTER TABLE hospedagem ALTER COLUMN situacao_clinica DROP NOT NULL;

-- ...mas uma hospedagem EM ANDAMENTO (sem data de saída) continua exigindo os dois: ela
-- ocupa vaga num quarto e aparece na tela com o selo da situação. Só a encerrada pode
-- ficar sem. Assim o código das telas de hóspedes e do resumo segue sem tratar vazio.
ALTER TABLE hospedagem ADD CONSTRAINT ck_hospedagem_em_andamento_completa
    CHECK (data_saida IS NOT NULL OR (quarto_id IS NOT NULL AND situacao_clinica IS NOT NULL));

-- Saída nunca antes da entrada: o "tempo de hospedagem" das estatísticas depende disso.
ALTER TABLE hospedagem ADD CONSTRAINT ck_hospedagem_saida_apos_entrada
    CHECK (data_saida IS NULL OR data_saida >= data_entrada);

-- As estatísticas filtram as estadias por período de entrada.
CREATE INDEX idx_hospedagem_entrada ON hospedagem (data_entrada);
