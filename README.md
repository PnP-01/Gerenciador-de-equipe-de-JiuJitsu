# Gestão da Equipe de Jiu-Jitsu

Monorepo com `backend` (Node + Express + Prisma + PostgreSQL) e `frontend` (React + TypeScript + Tailwind).

**Estado atual:** Etapas 0 a 5, mais Minha conta (dados e foto) e Aprovações (estrutura, banco, login e permissões, usuários, alunos, graduações, certificado em PDF, presenças, mensalidades, conta e aprovações).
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

## Como testar a Etapa 2

A Etapa 2 não muda o banco nem as dependências: não precisa de nova migração nem de `npm install`.

1. Entre como administrador, abra **Alunos** e clique em **Novo aluno**.
2. Cadastre um aluno marcando **Criar acesso ao sistema** (e-mail e senha).
3. Tente cadastrar o mesmo nome com a mesma data de nascimento, ou o mesmo CPF: o sistema recusa.
4. Use a busca e os filtros de situação e faixa na listagem.
5. Abra o perfil, edite um dado e confira que a alteração foi salva.
6. Saia e entre como o aluno: o menu mostra **Meu perfil**, sem observações internas, e abrir `/alunos` leva de volta ao início.
7. Entre como professor: ele edita alunos, mas o botão **Excluir** não aparece (somente o administrador exclui).

## Atualizar para a Etapa 3 (sem perder dados)

A Etapa 3 adiciona uma biblioteca (para gerar o PDF) e **uma coluna nova** no banco. Os dados existentes são mantidos.

```powershell
# 0. (Opcional, recomendado) backup do banco antes de migrar
docker compose exec db pg_dump -U postgres -f /tmp/backup.sql jiujitsu
docker compose cp db:/tmp/backup.sql .\backup-antes-etapa3.sql

# 1. Instalar a nova dependência (na raiz)
npm install

# 2. Aplicar a migração (dentro de backend)
cd backend
npx prisma migrate dev --name senha_provisoria
cd ..

# 3. Rodar
npm run dev
```

Se o Prisma disser que precisa **resetar** o banco (`reset`), responda **não** e me avise.
Nunca rode `prisma migrate reset` nem `docker compose down -v`: ambos apagam os dados.

## Como testar a Etapa 3

1. Em **Graduações → Critérios e metas**, configure uma meta (ex.: Adulto, faixa Branca: 30 presenças e 12 meses).
2. Em **Alunos**, cadastre um aluno marcando **Criar acesso**: a senha inicial é o nome completo dele.
3. Saia e entre como esse aluno com o e-mail e o nome completo: o sistema pede para trocar a senha antes de qualquer outra tela.
4. Depois da troca, a faixa e os graus aparecem no canto superior direito.
5. Em **Graduações** (aluno), veja o progresso e clique em **Emitir certificado da faixa atual**: baixa um PDF.
6. Como professor, abra o aluno em **Graduações**, registre uma nova faixa e confira o histórico, a faixa no topo e o certificado dessa graduação.
7. Como aluno, tente abrir a graduação de outro aluno (`/api/graduations/students/<id>`): retorna 403.

## Atualização: listra nas faixas infantis e faixa preta até 6 graus

Esta atualização adiciona colunas novas no banco (com valor padrão, sem apagar nada) e **não** precisa de `npm install`.

```powershell
# Opcional, recomendado: backup antes de migrar
docker compose exec db pg_dump -U postgres -f /tmp/backup.sql jiujitsu
docker compose cp db:/tmp/backup.sql .\backup-antes-listra.sql

cd backend
npx prisma migrate dev --name listra_faixa
cd ..
npm run dev
```

Se o Prisma pedir para **resetar** o banco, responda **não** e avise.

Como testar:
1. Cadastre um aluno com faixa **Cinza**: aparece o campo **Listra** (sem listra, branca ou preta). Com faixa Branca ou Azul, o campo some.
2. Em **Graduações**, abra um aluno de faixa cinza, escolha **Listra branca** e registre: a tela volta para a lista de Graduações.
3. Confira a listra no desenho da faixa, no histórico e no certificado em PDF.
4. Registre uma graduação para **Preta** e escolha até o **6º grau**. Nas demais faixas o máximo é 4.

## Atualização: Minha conta, foto e Aprovações

Adiciona colunas de contato em usuários e uma tabela para a foto de perfil. Não apaga nada e não precisa de `npm install`.
Pare o `npm run dev` antes (no Windows, o Prisma não consegue atualizar seus arquivos com o servidor rodando).

```powershell
# Opcional, recomendado: backup antes de migrar
docker compose exec db pg_dump -U postgres -f /tmp/backup.sql jiujitsu
docker compose cp db:/tmp/backup.sql .\backup-antes-conta.sql

cd backend
npx prisma migrate dev --name minha_conta
cd ..
npm run dev
```

Se o Prisma pedir para **resetar** o banco, responda **não** e avise.
Se aparecer "O banco de dados está desatualizado" em alguma tela, é sinal de que esta migração ainda não foi aplicada.

Como testar:
1. Em **Minha conta**, clique em **Escolher foto** e envie uma imagem PNG, JPEG ou WebP: a foto aparece ali e no canto superior direito.
2. Como administrador ou professor, edite nome, telefone, WhatsApp e CPF e salve. Para trocar o e-mail de login, o sistema pede a senha atual.
3. Como aluno, edite telefone, WhatsApp e e-mail de contato: salva na hora. Edite o nome, o CPF ou a data de nascimento: aparece em **Minhas solicitações** como pendente.
4. Entre como professor ou administrador, abra **Aprovações** e aprove ou rejeite. Ao aprovar, o cadastro do aluno é atualizado.
5. Volte como aluno: a solicitação aparece como aprovada ou rejeitada. Uma pendente pode ser cancelada.
6. No perfil do aluno (equipe), a foto aparece ao lado do nome.
7. Um aluno não consegue abrir a foto de outro aluno (`/api/account/photo/<id de outro usuário>` retorna 403).

## Atualização: mensalidades (Etapa 5)

Adiciona uma tabela nova (configuração financeira). Não apaga nada e não precisa de `npm install`.

```powershell
# Opcional, recomendado: backup antes de migrar
docker compose exec db pg_dump -U postgres -f /tmp/backup.sql jiujitsu
docker compose cp db:/tmp/backup.sql .\backup-antes-financeiro.sql

cd backend
npx prisma migrate dev --name financeiro
cd ..
npm run dev
```

Se o Prisma pedir para **resetar** o banco, responda **não** e avise.

## Como testar a Etapa 5

1. Como administrador, abra **Financeiro** e clique em **Valor e vencimento**: informe o valor (ex.: 150) e o dia (ex.: 10).
2. A lista mostra todos os alunos ativos do mês. Marque a caixa de quem pagou: o aluno vira **Pago** com a data de hoje. Desmarque para voltar a pendente.
3. Clique em **Detalhes** para ajustar o valor, a data do pagamento ou escrever uma observação.
4. Use as setas para mudar de mês. Em meses passados, quem não foi marcado aparece como **Atrasado**.
5. Use os filtros Pendentes, Atrasados e Pagos e confira os totais no topo (previsto, recebido, em aberto, atrasados).
6. No perfil de um aluno, clique em **Ver mensalidades**.
7. Entre como aluno: **Financeiro** mostra só as próprias mensalidades. Como professor, o botão **Valor e vencimento** não aparece.

## Como testar a Etapa 4

A Etapa 4 não muda o banco nem as dependências: basta substituir os arquivos (sem `npm install` e sem migração).

1. Em **Frequência**, clique em **Nova chamada**. Escolha a data, o horário e, se quiser, uma turma (ex.: "Adulto 19h").
2. Marque os alunos presentes (ou use **Marcar todos presentes**) e salve. Quem não estiver marcado fica com falta.
3. Tente salvar outra chamada com a mesma data, horário e turma: o sistema recusa e pede para editar a existente.
4. Abra a chamada na lista, troque a situação de um aluno e salve. Use **Adicionar aluno** para incluir alguém que ficou de fora.
5. Em **Relatório por período**, filtre por faixa, turma e aluno e confira presenças, faltas e percentual.
6. No perfil de um aluno, clique em **Ver frequência**. Em **Graduações**, confira que o progresso agora conta as presenças.
7. Entre como aluno: **Frequência** mostra só as próprias presenças. Abrir `/api/attendance/students/<id de outro aluno>` retorna 403, e `/frequencia/nova` leva de volta ao início.

## Estrutura

```
backend/   prisma/ (schema e seed)  src/modules/<módulo>/ (routes, service, schema)
frontend/  src/pages  src/components  src/contexts  src/api
```

## Paleta

Definida em `frontend/tailwind.config.js` (`brand.black`, `brand.red`, `surface`).
Nome da equipe: `frontend/src/config/team.ts`.
