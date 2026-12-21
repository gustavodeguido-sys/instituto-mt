# Importação do histórico de hóspedes (uma única vez)

Passa a planilha **CONTROLE DE HOSPEDAGEM 2026** (estadias desde out/2025) para o banco
de produção. O script [`importar_hospedes.py`](importar_hospedes.py) só usa a biblioteca
padrão do Python 3: não há nada para instalar.

> **Dados de pacientes (LGPD).** A planilha, os CSVs e o SQL gerado ficam numa pasta de
> trabalho **fora do repositório** e nunca vão para o git. Depois da importação, apague o
> SQL do servidor.

## Antes de começar

- A migration **V7** precisa já estar em produção: ela libera quarto e situação vazios nas
  estadias antigas e cria `uf` e `data_nascimento`. Ou seja, faça o deploy da versão com
  a V7 antes de importar.
- O SQL só roda num banco **sem nenhum paciente nem hospedagem** (trava contra duplicar).

## 1. Gerar os arquivos de conferência

```bash
python importar_hospedes.py conferir "C:/…/CONTROLE DE HOSPEDAGEM 2026.xlsx" "C:/…/importacao-sistema"
```

Gera, na pasta de trabalho:

- **`pacientes.csv`**: um paciente por linha (`P01`, `P02`…), com cidade e UF separadas,
  telefone (da aba Cadastro) e uma coluna `observacoes` com o que merece atenção
  (origens diferentes entre as abas, anotações como "TX").
- **`estadias.csv`**: uma estadia por linha. Linhas da planilha que se sobrepõem (troca
  de acompanhante sem o paciente sair da casa) viram **uma** estadia: o primeiro
  acompanhante fica ligado a ela e os outros ficam em `outros_acompanhantes`. A coluna
  `linhas_planilha` diz de quais linhas da aba Pacientes ela veio; `alertas`, o que conferir.

## 2. Revisar no Excel

Abra os dois CSVs no Excel e corrija o que for preciso. Depois salve como **CSV**, no
mesmo lugar e com o mesmo nome.

- **Toda estadia com alerta "SEM SAÍDA"**: se a pessoa já saiu, preencha `saida`. Se ainda
  está na casa, preencha `quarto` (01 a 04) e `situacao` (`pre-transplante`,
  `pos-transplante` ou `internado-hc`), e o `tipo_transplante` do paciente.
- **Origem**: confira `cidade`/`uf` dos pacientes com observação de "outras origens".
- `tipo_transplante` aceita só: `fígado`, `rim`, `intestino`, `pâncreas` ou `múltiplo`
  (mais de um órgão), com ou sem acento.
- `data_nascimento` (DD/MM/AAAA) e `tipo_transplante` são opcionais nas estadias
  encerradas: podem ser preenchidos aqui ou depois, no sistema.
- Não altere as colunas `id` / `paciente_id`: são elas que ligam as estadias ao paciente.

## 3. Gerar o SQL

```bash
python importar_hospedes.py sql "C:/…/importacao-sistema" "C:/…/importacao-sistema/importacao.sql"
```

O script confere tudo antes (datas, UF, quartos, vagas, campos obrigatórios). Se houver
problema, ele lista e **não** gera o SQL: corrija os CSVs e rode de novo.

## 4. Rodar no servidor

```bash
# na sua máquina: envia o arquivo
scp "C:/…/importacao-sistema/importacao.sql" root@<servidor>:/root/imt/

# no servidor
cd /root/imt
./deploy/backup.sh
docker compose exec -T db psql -U mais_transplantes -d sistema_imt -v ON_ERROR_STOP=1 < importacao.sql
shred -u importacao.sql     # apaga o arquivo com os dados
```

O SQL roda dentro de uma transação: ou entra tudo, ou nada. No fim ele mostra a contagem
de pacientes, acompanhantes e hospedagens, que deve bater com o que o passo 3 mostrou.
Se der erro, nada foi gravado: corrija e repita.
