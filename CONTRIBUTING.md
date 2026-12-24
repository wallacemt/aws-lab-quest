# Contribuindo com o AWS Lab Quest

Leia o [Código de Conduta](CODE_OF_CONDUCT.md) e procure uma [issue existente](https://github.com/wallacemt/aws-lab-quest/issues) antes de abrir outra. Para uma primeira contribuição, procure a label [`good first issue`](https://github.com/wallacemt/aws-lab-quest/labels/good%20first%20issue). Use o formulário de bug, proposta, documentação ou ajuda. O mantenedor usa `bug` e `proposal` para triagem e pode sinalizar tarefas de entrada com `good first issue`. Comente na issue antes de começar uma mudança que exija alinhamento de escopo.

Para vulnerabilidades, use a [política de segurança](SECURITY.md). O canal principal é [GitHub Private Vulnerability Reporting](https://github.com/wallacemt/aws-lab-quest/security/advisories/new), com [wallacesantanak0@gmail.com](mailto:wallacesantanak0@gmail.com) como alternativa.

## Ambiente local

Use **Bun 1.4.0**, **Node.js 22 atualizado** para as ferramentas que executam em Node e Docker com Compose v2 para a infraestrutura de desenvolvimento. O app e o worker compartilham o workspace e o lockfile da raiz. A landing tem um lockfile próprio.

Faça um fork de [wallacemt/aws-lab-quest](https://github.com/wallacemt/aws-lab-quest), clone seu fork e execute a partir da raiz:

```bash
git remote add upstream https://github.com/wallacemt/aws-lab-quest.git
git fetch upstream main
git switch -c feat/minha-contribuicao upstream/main
bun install --frozen-lockfile
(cd awlq-landing && bun install --frozen-lockfile)
cp .env.example .env
```

Edite o `.env` conforme a [tabela de variáveis do README](README.md#variáveis-de-ambiente). Gere valores locais para `BETTER_AUTH_SECRET` com `openssl rand -base64 32` e para `ENCRYPTION_KEY` com `openssl rand -hex 32`. Troque a senha de exemplo do admin. Para explorar a aplicação sem as integrações de Storage e Realtime, mantenha os valores fictícios de Supabase do exemplo. O comando de seed abaixo desativa o upload de imagens apenas durante a execução.

```bash
docker network inspect rt-network >/dev/null 2>&1 || docker network create rt-network
docker compose -f docker-compose.yml -f docs/examples/compose.local.yml up -d --wait postgres redis
cp .env awlq-app/.env
cp .env awlq-worker/.env
(cd awlq-app && bun run db:generate && bun run db:migrate:deploy)
(cd awlq-app && SUPABASE_URL= SUPABASE_SERVICE_ROLE_KEY= bun run db:seed)
```

O override cria Postgres com pgvector e Redis locais com os endereços de `.env.example`. Em terminais separados, execute `bun run dev` nas pastas `awlq-app` (porta 3000), `awlq-worker` e `awlq-landing` (porta 5173). No modo dev, o Vite encaminha `/api/public/landing` ao app e usa `http://localhost:3000` para os links do produto. Para executar os três serviços em containers, siga o [guia de Compose do README](README.md#deploy-com-docker).

## Prisma e migrations

O [schema compartilhado](packages/db/prisma/schema.prisma) fica em `packages/db/prisma/`, junto das migrations. Execute `bun run db:migrate --name nome_da_mudanca` em `awlq-app/` contra **um banco local de desenvolvimento** para criar e aplicar uma nova migration. Revise o SQL e inclua a migration junto do schema no PR. Preserve migrations já publicadas. Para aplicar migrations existentes sem gerar uma nova, use `bun run db:migrate:deploy`.

`bun run db:generate` no app e `bun run prisma:generate` no worker usam o mesmo schema e escrevem no mesmo diretório gerado, `packages/db/generated/client/`. Gere novamente após alterar o schema. Leve ao PR o schema e os arquivos da migration.

## Idioma e uso de IA

Escreva textos de interface, mensagens para usuários, documentação e exemplos em **pt-BR**. Mantenha identificadores, nomes de arquivos e termos técnicos em inglês. Para novos textos, siga a organização da feature e reaproveite os padrões da interface para manter o idioma consistente. Na landing, atualize as traduções dos idiomas já atendidos em `src/i18n/`.

Contribuições assistidas por IA são bem-vindas. Revise o diff, confirme que você consegue explicar a mudança e execute as validações aplicáveis. Preserve a confidencialidade de credenciais e dados de usuários ao usar ferramentas de IA. O [AGENTS.md](AGENTS.md) é o ponto de entrada para agentes.

## Validações antes do PR

Instale as dependências e gere o client Prisma antes de rodar os checks do app ou do worker. Execute os comandos na pasta indicada.

| Pasta           | Checks                                                               | Comandos                                                                                                                   |
| --------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `awlq-app/`     | `lint-app`, `typecheck-app`, `test-app`, `build-app`                 | `bun run lint`, `bun run --bun tsc --noEmit`, `bun run test`, `bun run build`                                              |
| `awlq-worker/`  | `typecheck-worker`, `test-worker`, `build-worker`                    | `bun run --bun tsc --noEmit`, `bun run test`, `bun run build`                                                              |
| `awlq-landing/` | `lint-landing`, `typecheck-landing`, `test-landing`, `build-landing` | `bun run lint`, `bun run --bun tsc --noEmit`, `bun test scripts/landing.test.ts`, `bun run build`                          |
| Raiz            | `format-check`, `docker-build`                                       | `bun run format:check caminho/do/arquivo`, `docker compose -f docker-compose.yml -f docs/examples/compose.local.yml build` |
| Cada serviço    | `audit`                                                              | `bun audit --audit-level=high --ignore GHSA-vfj7-8cjw-p6xm`                                                                |

Use `bun run format caminho/do/arquivo` para formatar os arquivos do seu PR. A lista completa de checks, incluindo os executados pelo GitHub (`secret-scan`, `dependency-review`, `pr-title` e `codeql`), está no [guia de proteção da main](docs/BRANCH-PROTECTION.md).

## Branch, commits e revisão

- Use uma branch a partir de `upstream/main` e abra o PR contra `main`. Exemplos de nomes são `feat/filtro-de-questoes`, `fix/timer-simulado` e `docs/setup-local`.
- Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/) nos commits e no título do PR, por exemplo `fix(simulado): corrige o timer`. A descrição pode ser em pt-BR e o escopo é opcional.
- Preencha o template, vincule a issue quando houver, descreva o comportamento alterado e registre os testes. Se a interface mudou, inclua uma captura que ajude na revisão.
- O mantenedor faz a triagem e a revisão, com solicitação aos responsáveis do [CODEOWNERS](.github/CODEOWNERS). A meta de primeira resposta a issues e PRs é de **até 1 semana**, sem garantia de prazo. Resolva as conversas de revisão e mantenha a branch atualizada antes do squash merge.
