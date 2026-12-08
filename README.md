# Gestão da Equipe de Jiu-Jitsu

Monorepo com `backend` (Node + Express + Prisma + PostgreSQL) e `frontend` (React + TypeScript + Tailwind).

**Estado atual:** Etapas 0 e 1 (estrutura, banco, login e permissões por perfil, gestão de usuários).
Os demais módulos aparecem no menu como "Será entregue na Etapa N".

## Requisitos

- Node.js 20 ou superior
- PostgreSQL 14+ (instalado, **ou** via Docker usando o `docker-compose.yml`)

## Instalação (PowerShell)

```powershell
# 1. Dependências (na pasta raiz do projeto)
npm install

# 2. Banco de dados
#    Opção A: Docker
docker compose up -d
#    Opção B: PostgreSQL instalado
psql -U postgres -c "CREATE DATABASE jiujitsu;"

# 3. Configuração do backend
Copy-Item backend\.env.example backend\.env
#    Abra backend\.env e ajuste:
#    - DATABASE_URL (usuário/senha do seu Postgres)
#    - JWT_SECRET   (gere com o comando abaixo)
#    - SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD (primeiro administrador)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 4. Criar as tabelas e o primeiro administrador
npm run db:migrate
npm run db:seed

# 5. Rodar (API em :3333 e site em :5173)
npm run dev
```

Acesse http://localhost:5173 e entre com o e-mail e a senha definidos em `SEED_ADMIN_*`.
Depois do primeiro login, troque a senha em **Minha conta**.

Se o `db:migrate` pedir um nome para a migração, use `init`.

## Como testar a Etapa 1

1. Entre como administrador e abra **Usuários**.
2. Crie um professor e um aluno.
3. Saia, entre como o professor: o menu não mostra Usuários nem Configurações.
4. Com o professor logado, abra http://localhost:5173/usuarios: você é levado de volta ao início.
5. Com o professor logado, `GET http://localhost:3333/api/users` retorna 403.
6. Desative o professor como administrador: a sessão dele deixa de valer na próxima requisição.

## Estrutura

```
backend/   prisma/ (schema e seed)  src/modules/<módulo>/ (routes, service, schema)
frontend/  src/pages  src/components  src/contexts  src/api
```

## Paleta

Definida em `frontend/tailwind.config.js` (`brand.black`, `brand.red`, `surface`).
Nome da equipe: `frontend/src/config/team.ts`.
