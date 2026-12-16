# Deploy — Instituto Mais Transplantes

Tudo roda com Docker Compose num servidor Linux (VPS), em 3 containers:

| Serviço | O que é | Exposto à internet? |
|---|---|---|
| `web` | Caddy: entrega o front, faz o HTTPS e repassa `/api` ao backend | Sim (portas 80 e 443) |
| `backend` | API Spring Boot | Não |
| `db` | PostgreSQL 18 | Não |

Arquivos: [`docker-compose.yml`](../docker-compose.yml), [`.env.example`](../.env.example),
[`Caddyfile`](Caddyfile), [`backend/Dockerfile`](../backend/Dockerfile),
[`frontend/Dockerfile`](../frontend/Dockerfile).

## Primeira instalação

1. **Servidor**: VPS com Ubuntu, 2 GB de RAM ou mais. No painel do provedor, libere
   as portas **22** (SSH), **80** e **443**.
2. **Domínio**: crie um registro **A** do domínio (ex.: `sistema.maistransplantes.org.br`)
   apontando para o IP do servidor. Espere propagar (`ping` no domínio responde com o IP).
3. **Docker** (no servidor):
   ```bash
   curl -fsSL https://get.docker.com | sh
   ```
4. **Código**:
   ```bash
   git clone <url-do-repositorio> imt && cd imt
   cp .env.example .env
   nano .env        # preencha DOMINIO, senhas, JWT_SEGREDO e o administrador inicial
   ```
   Para gerar senhas: `openssl rand -base64 32`.
5. **Subir**:
   ```bash
   docker compose up -d --build
   docker compose logs -f backend   # acompanhe; Ctrl+C sai do log (o sistema continua)
   ```
   Na primeira vez o Flyway cria as tabelas e o `AdminInicial` cria o administrador.
6. **Acessar** `https://seu-dominio`, entrar com `ADMIN_INICIAL_LOGIN`/`ADMIN_INICIAL_SENHA`,
   trocar a senha e cadastrar os outros usuários na tela **Usuários**.

## Atualizar (depois de cada mudança na `main`)

```bash
cd imt
./deploy/backup.sh               # sempre antes, principalmente se houver migration nova
git pull
docker compose up -d --build     # recompila e troca só o que mudou
```

Quem estiver com o sistema aberto vê o aviso "Nova versão disponível → Atualizar".

## Backups

Agende o backup diário (às 3h) no cron do servidor:

```bash
chmod +x deploy/backup.sh
crontab -e
# adicione a linha:
0 3 * * * /root/imt/deploy/backup.sh >> /root/imt/backups/backup.log 2>&1
```

Os arquivos ficam em `backups/` **no próprio servidor**: se o servidor for perdido, eles
vão junto. Copie-os periodicamente para outro lugar (seu computador, Google Drive
do instituto via `rclone`, etc.).

**Restaurar** um backup do banco (apaga os dados atuais e põe os do arquivo):

```bash
docker compose stop backend
docker compose exec -T db psql -U mais_transplantes -d postgres \
  -c "DROP DATABASE sistema_imt WITH (FORCE);" -c "CREATE DATABASE sistema_imt;"
gunzip -c backups/banco_AAAA-MM-DD_HHMM.sql.gz \
  | docker compose exec -T db psql -U mais_transplantes -d sistema_imt
docker compose start backend
```

## Comandos úteis

| Para… | Comando |
|---|---|
| ver o que está rodando | `docker compose ps` |
| ver logs do backend | `docker compose logs -f backend` |
| reiniciar só o backend | `docker compose restart backend` |
| parar tudo (dados ficam) | `docker compose down` |
| **nunca** em produção | `docker compose down -v` (apaga o banco!) |

## Testar no seu computador (opcional)

Com o Docker Desktop instalado, na raiz do repositório: `.env` com
`DOMINIO=http://localhost`, depois `docker compose up -d --build` e abra
`http://localhost`. Pare antes o backend do `mvnw` (porta 8080 não conflita, mas a
porta 80 precisa estar livre).
