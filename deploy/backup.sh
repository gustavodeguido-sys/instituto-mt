#!/usr/bin/env bash
# Backup do banco e dos relatórios gerados. Roda no servidor, de qualquer pasta.
# Agendado pelo cron (ver deploy/README.md); guarda 30 dias em backups/.
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p backups
data=$(date +%Y-%m-%d_%H%M)

# pg_dump: "fotografia" completa do banco, em SQL, compactada.
docker compose exec -T db pg_dump -U mais_transplantes -d sistema_imt \
  | gzip > "backups/banco_${data}.sql.gz"

# Arquivos dos relatórios (o banco só guarda o caminho deles).
docker compose exec -T backend tar czf - -C /dados relatorios \
  > "backups/relatorios_${data}.tar.gz"

# Apaga backups com mais de 30 dias.
find backups -name '*.gz' -mtime +30 -delete

echo "Backup concluído: backups/banco_${data}.sql.gz"
