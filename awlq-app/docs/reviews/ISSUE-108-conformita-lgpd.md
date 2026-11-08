# Issue #108 — Revisão LGPD e privacidade da superfície MCP

**Escopo:** leitura do mascarador, executor, catálogo (106 tools distribuídas em 9 módulos de domínio), tokens, interfaces de escopo, auditoria e rota MCP. Revisão estática; não houve alteração de código. Não foram auditadas as regras internas de todas as rotas administrativas nem contratos com operadores de IA.

## Resumo

O executor chama `maskPersonalData()` sobre toda resposta de handler, seja JSON ou texto, antes de serializar e devolver ao MCP. O mascarador reduz exposição de email e de alguns campos de pessoas, mas não constitui uma política completa de minimização: depende de chaves e estruturas específicas, e não mascara identificadores indiretos, texto arbitrário ou URLs/imagens. Há PII direta que escapa em retornos conhecidos. Além disso, as entradas são mascaradas na camada de persistência de auditoria, mas o limite de 4 KiB falha em aberto para conteúdo grande: o código retorna marcador compacto, porém esse limite só é aplicado depois de truncar cada string e mascarar dados, então casos correntes de HTML customizado podem exceder o limite (neste caso retorna marcador); os próprios campos ficam retidos quando menores que o limite.

## Achados

### LGPD-01 — Médio: campos pessoais fora da lista de redação

`ALWAYS_REDACTED_KEYS` cobre `ip`, `userAgent`, `phone`, `cpf`, `birthDate`, `image`, `avatarUrl` e razão de decisão, mas não `imageUrl`, `packArtworkUrl`, `badgeImageUrl` nem `uploadedBy`/campos equivalentes. Em `questions_reports_list`, `imageUrl` é derivado de avatar e segue sem mascaramento porque o objeto se chama `reporter` (marca corretamente `person`), mas a regra só elimina `image`/`avatarUrl`; em resposta o avatar é exposto. `users_get` retorna `packArtworkUrl`, e os endpoints de desafio retornam `badgeImageUrl`. URLs podem conter identificadores ou credenciais embutidas, embora a evidência de credenciais reais não tenha sido verificada.

**Cenário:** um agente com leitura de questões ou usuários recebe URL de avatar ou arte que pode permitir identificar um membro ou expor tokens em URLs assinadas.

**Recomendação:** revisar os nomes efetivamente retornados e aplicar allowlist de saída por ferramenta ou ampliar chaves de imagem/URL; separar URLs públicas de URLs assinadas e remover parâmetros de consulta sensíveis. Não presumir que ocultar somente a chave `image` cobre aliases.

### LGPD-02 — Médio: mascaramento de nome/username só ocorre em objetos reconhecidos como pessoa

Nomes e usernames são abreviados apenas quando o objeto já está em `PERSON_VALUE_KEYS` ou contém `email`. A cobertura inclui associações comuns (`user`, `reporter`, `author`, etc.) e os usuários listados têm email, mas objetos de resposta planos ou com associações de nomes não enumeradas não são reconhecidos. `weekly_challenge` transforma entrada em `{userId, name, email}` e mascara o email, mas não as iniciais do nome porque o objeto da entrada não tem email; sua associação `user` foi achatada pela rota. `metrics/users` também retorna nome de usuário em estrutura de ranking sem email. Além disso `name` e `username` dentro de objetos pessoais com email são abreviados, não anonimizados; IDs permanecem intencionalmente intactos.

**Cenário:** leituras de desafio semanal/métricas exibem nomes completos de participantes; correlação por IDs estáveis continua possível nas demais ferramentas.

**Recomendação:** marcar explicitamente campos de identidade na projeção de cada resposta (ou usar serialização minimizada por tool); não inferir identidade somente por presença de email/chave relacional. Determinar se agentes precisam mesmo de IDs individuais.

### LGPD-03 — Médio: dados pessoais e conteúdo livre persistem em auditoria de tool por até 180 dias

`executeTool` passa o objeto `args` inteiro em `argsRedacted`; `audit-service.redactArgs()` aplica `cleanAndTruncate`, remove chaves que correspondem a `pass|secret|token|key|html`, limita strings e chama o mascarador. Isso reduz conteúdo, mas nomes como `userId`, `userIds`, destinatários e `scheduledFor` continuam; `email_send` recebe IDs de destinatários. `html` é removido pelo padrão, e `apiKey`/segredos também são removidos por `key`, portanto não são persistidos nesse campo. `subject`, texto livre e `customPrompt` sobrevivem se tiverem até 500 caracteres; strings maiores são truncadas. `accessDecisionReason` é redigida no mascarador. A auditoria registra ainda email do ator, IP e user-agent em colunas próprias e IDs de recursos. A retenção de 180 dias é tratada aqui como premissa informada no contexto da Issue #93, não foi validada no schema/processo nesta revisão.

**Cenário:** um operador com acesso aos logs ou um incidente de banco expõe histórico identificável de destinatários e conteúdo operacional por uma janela longa; mensagens de email livres podem revelar contexto pessoal mesmo sem HTML.

**Recomendação:** auditar apenas metadados necessários (contagem/IDs pseudonimizados e hash do conteúdo, se necessário); aplicar redação de campos pessoais por semântica e política de retenção explícita. Confirmar controles de acesso e expurgo automatizado aos 180 dias. Considerar que `withAdminAudit` também grava corpos de outras rotas mutantes, portanto a minimização deve ser central e consistente.

### LGPD-04 — Baixo: inferência de identificação por texto livre não é impedida

Para qualquer string, inclusive texto de report ou conteúdo de PDF já retornado em ferramenta, `maskPersonalData()` só mascara padrões simples de email. CPF em texto, telefone, endereços, dados de pagamento, nomes e outros identificadores em prosa não são detectados. Nomes abreviados em objetos não removem nomes citados em `description`, `statement`, `sourceLabText`, conteúdo importado ou outros campos textuais. Não foi localizada evidência nos retornos examinados de campos explícitos de endereço ou pagamento, mas os schemas aceitam conteúdo editorial arbitrário que pode conter esses dados.

**Cenário:** um usuário inclui telefone/CPF/endereço em uma denúncia ou material ingerido e uma tool de leitura entrega o texto integral ao agente.

**Recomendação:** tratar conteúdo livre como potencialmente pessoal; reduzir campos/volume expostos por tool e, se requisito for anonimização, usar detector/validação apropriado com revisão de falsos positivos. Não declarar os dados como anonimizados com base neste mascarador.

### LGPD-05 — Baixo: base legal, transparência e avaliação de impacto não evidenciadas no escopo técnico

O código demonstra finalidade operacional de administração e envio de dados a um agente MCP, mas esta revisão não encontrou documentação de base legal, aviso de privacidade específico, papel de controlador/operador, transferência internacional, avaliação de necessidade ou RIPD. Ausência de documentos no escopo não prova ausência de processo.

**Cenário:** titulares não são informados de que seus dados e conteúdo podem ser disponibilizados a agentes externos, ou a organização não consegue demonstrar necessidade, base legal e salvaguardas.

**Recomendação:** responsável de privacidade deve documentar finalidade/base legal, transparência, operadores e transferências, minimização, retenção e controles. Avaliar RIPD conforme risco; isso é decisão de governança e não pode ser resolvido por inspeção de código.

## Controles observados

- Toda resposta normal da rota/handler, JSON ou texto, passa por `maskPersonalData()` em `executor.ts`; não identifiquei caminho de resposta de tool que retorne o body bruto. Respostas de erro também passam pelo mascarador. Exceções lançadas não expõem mensagem/stack ao chamador MCP, apenas erro genérico. O corpo é truncado em 32.000 caracteres após mascaramento.
- `redactArgs()` é chamado na gravação tanto de evento imediato quanto pendente via `eventData()`. Falha de auditoria de escrita bloqueia a execução; a falha de leitura pode fazer a ferramenta falhar no caminho de auditoria.
- Segredos, chaves e HTML são excluídos dos argumentos por `SENSITIVE_KEY`, mas outros textos livres e identificadores persistem conforme acima.

## Limitações

Não foi feita verificação da implementação/execução do expurgo de 180 dias, da configuração do banco, permissões de leitura dos logs, contratos com provedores de IA ou documentação jurídica. As recomendações não constituem parecer jurídico.
