-- Tipo de transplante: de texto livre para uma lista fixa, com os órgãos atendidos pela
-- casa (divisão de transplantes dos órgãos do aparelho digestivo, mais rim). Com texto
-- livre, "Fígado", "Figado" e "Transplante hepático" viravam três tipos nas estatísticas.
-- Valores gravados = nome do enum TipoTransplante do Java. MULTIPLO = mais de um órgão.

-- Converte o que já existe: reconhece o órgão no texto (sem acento e sem maiúsculas).
-- Mais de um órgão citado, ou "multi..." (ex.: multivisceral), vira MULTIPLO. O que não
-- for reconhecido vira NULL ("não informado") e aparece como pendência no Histórico.
WITH normalizado AS (
    SELECT id,
           translate(lower(tipo_transplante),
                     'áàâãäéèêëíìîïóòôõöúùûüç',
                     'aaaaaeeeeiiiiooooouuuuc') AS t
    FROM paciente
    WHERE tipo_transplante IS NOT NULL
), orgaos AS (
    SELECT id,
           (t LIKE '%figado%' OR t LIKE '%hepat%')::int AS figado,
           (t LIKE '%rim%' OR t LIKE '%renal%')::int    AS rim,
           (t LIKE '%intestin%')::int                    AS intestino,
           (t LIKE '%pancrea%')::int                     AS pancreas,
           (t LIKE '%multi%')::int                       AS multiplo
    FROM normalizado
)
UPDATE paciente p
SET tipo_transplante = CASE
        WHEN o.multiplo = 1 OR o.figado + o.rim + o.intestino + o.pancreas > 1 THEN 'MULTIPLO'
        WHEN o.figado = 1    THEN 'FIGADO'
        WHEN o.rim = 1       THEN 'RIM'
        WHEN o.intestino = 1 THEN 'INTESTINO'
        WHEN o.pancreas = 1  THEN 'PANCREAS'
        ELSE NULL
    END
FROM orgaos o
WHERE o.id = p.id;

-- Daqui em diante só valores da lista (NULL continua valendo "não informado").
ALTER TABLE paciente ADD CONSTRAINT ck_paciente_tipo_transplante
    CHECK (tipo_transplante IN ('FIGADO', 'RIM', 'INTESTINO', 'PANCREAS', 'MULTIPLO'));
