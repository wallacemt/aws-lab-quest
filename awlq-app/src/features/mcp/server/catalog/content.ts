import { z } from "zod";
import type { AdminToolDef } from "./types";

const id = z.string().min(1);
const empty = z.object({}).strict();
const chainId = z.object({ chainId: id }).strict();
const stageIds = z.object({ chainId: id, stageId: id }).strict();
const releaseId = z.object({ releaseId: id }).strict();
const contentId = z.object({ contentId: id }).strict();
const sourceId = z.object({ sourceId: id }).strict();
const certId = z.object({ certificationId: id }).strict();
const trailCreate = z
  .object({
    name: z.string(),
    description: z.string().optional(),
    certificationPresetId: z.string().optional(),
    displayOrder: z.number().optional(),
  })
  .strict();
const trailUpdate = z
  .object({
    chainId: id,
    name: z.string().optional(),
    description: z.string().optional(),
    active: z.boolean().optional(),
    displayOrder: z.number().optional(),
    certificationPresetId: z.string().nullable().optional(),
  })
  .strict();
const stageCreate = z
  .object({
    chainId: id,
    title: z.string(),
    position: z.number(),
    awsServiceId: z.string().optional(),
    topic: z.string().optional(),
    unlockRule: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
const stageUpdate = z
  .object({
    chainId: id,
    stageId: id,
    title: z.string().optional(),
    position: z.number().optional(),
    awsServiceId: z.string().nullable().optional(),
    topic: z.string().nullable().optional(),
    unlockRule: z.record(z.string(), z.unknown()).nullable().optional(),
  })
  .strict();
const suggest = z.object({ count: z.number().optional() }).strict();
const certCreate = z
  .object({
    code: z.string(),
    name: z.string(),
    description: z.string(),
    examMinutes: z.number().int().positive().optional(),
    passingScorePercent: z.number().int().min(1).max(100).optional(),
    displayOrder: z.number().int().optional(),
  })
  .strict();
const certUpdate = z
  .object({
    certificationId: id,
    name: z.string().optional(),
    description: z.string().optional(),
    examMinutes: z.number().int().positive().nullable().optional(),
    passingScorePercent: z.number().int().min(1).max(100).nullable().optional(),
    active: z.boolean().optional(),
    displayOrder: z.number().int().optional(),
  })
  .strict();
const libraryFields = {
  type: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  category: z.string(),
  certificationPresetId: z.string().nullable().optional(),
  awsServiceId: z.string().nullable().optional(),
  questChainId: z.string().nullable().optional(),
  bodyMarkdown: z.string().nullable().optional(),
  authorName: z.string(),
  authorUrl: z.string().nullable().optional(),
  authorContact: z.string().nullable().optional(),
  published: z.boolean().optional(),
};
const libraryCreate = z.object(libraryFields).strict();
const libraryUpdate = z
  .object({
    contentId: id,
    ...Object.fromEntries(Object.entries(libraryFields).map(([k, v]) => [k, v.optional()])),
  })
  .strict();
const releaseUpdate = z
  .object({
    releaseId: id,
    published: z.boolean().optional(),
    adminSummary: z.string().nullable().optional(),
    highlight: z.boolean().optional(),
    bodyMarkdown: z.string().nullable().optional(),
  })
  .strict();
const entryAdd = z.object({ releaseId: id, category: z.string(), text: z.string() }).strict();
const entryRemove = z.object({ releaseId: id, entryId: id }).strict();
const sourceCreate = z
  .object({
    name: z.string(),
    feedUrl: z.string(),
    category: z.string().optional(),
    active: z.boolean().optional(),
  })
  .strict();
const sourceUpdate = z
  .object({
    sourceId: id,
    name: z.string().optional(),
    feedUrl: z.string().optional(),
    category: z.string().optional(),
    active: z.boolean().optional(),
  })
  .strict();
const homeConfig = z
  .object({
    apps: z.array(
      z
        .object({
          id: z.string(),
          enabled: z.boolean(),
          order: z.number(),
          highlighted: z.boolean(),
        })
        .strict(),
    ),
  })
  .strict();
const labId = z.object({ labId: id }).strict();
const labFields = {
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  estimatedMinutes: z.number().int().positive(),
  estimatedCost: z.string(),
  certifications: z.array(z.string()),
  services: z.array(z.string()),
  diagram: z.record(z.string(), z.unknown()),
  body: z.string(),
};
const labCreate = z.object(labFields).strict();
const labUpdate = z
  .object({
    labId: id,
    ...Object.fromEntries(
      Object.entries(labFields).map(([key, value]) => [key, (value as z.ZodType).optional()]),
    ),
  })
  .strict();
const labAction = z
  .object({ labId: id, action: z.enum(["publish", "archive", "unpublish"]) })
  .strict();
const labGenerate = z
  .object({
    services: z.array(z.string()).min(1),
    certification: z.string(),
    difficulty: z.enum(["easy", "medium", "hard"]),
  })
  .strict();

export const CONTENT_TOOLS: AdminToolDef[] = [
  {
    name: "labs_list",
    title: "Listar labs",
    description: "Lista labs e seus status, com filtros opcionais.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "labs",
    inputSchema: z
      .object({
        q: z.string().optional(),
        status: z.enum(["draft", "published", "archived"]).optional(),
        difficulty: z.enum(["easy", "medium", "hard"]).optional(),
        certification: z.string().optional(),
      })
      .strict(),
    queryParams: ["q", "status", "difficulty", "certification"],
    handler: async () => (await import("@/app/api/admin/labs/route")).GET as never,
  },
  {
    name: "lab_get",
    title: "Consultar lab",
    description: "Busca um lab pelo ID.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "labs/[labId]",
    inputSchema: labId,
    pathParams: ["labId"],
    handler: async () => (await import("@/app/api/admin/labs/[labId]/route")).GET as never,
  },
  {
    name: "lab_create",
    title: "Criar lab",
    description: "Cria um lab como rascunho.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "labs",
    inputSchema: labCreate,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/labs/route")).POST as never,
  },
  {
    name: "lab_update",
    title: "Atualizar lab",
    description: "Atualiza os campos de um lab.",
    domain: "content",
    tier: "write",
    method: "PUT",
    path: "labs/[labId]",
    inputSchema: labUpdate,
    pathParams: ["labId"],
    buildBody: ({ labId: _id, ...body }) => body,
    handler: async () => (await import("@/app/api/admin/labs/[labId]/route")).PUT as never,
  },
  {
    name: "lab_publish",
    title: "Publicar ou arquivar lab",
    description: "Publica, despublica ou arquiva um lab.",
    domain: "content",
    tier: "write",
    method: "PATCH",
    path: "labs/[labId]",
    inputSchema: labAction,
    pathParams: ["labId"],
    buildBody: ({ labId: _id, ...body }) => body,
    handler: async () => (await import("@/app/api/admin/labs/[labId]/route")).PATCH as never,
  },
  {
    name: "lab_archive",
    title: "Arquivar lab",
    description: "Arquiva um lab preservando seu histórico.",
    domain: "content",
    tier: "write",
    method: "PATCH",
    path: "labs/[labId]",
    inputSchema: z.object({ labId: id }).strict(),
    pathParams: ["labId"],
    buildBody: () => ({ action: "archive" }),
    handler: async () => (await import("@/app/api/admin/labs/[labId]/route")).PATCH as never,
  },
  {
    name: "lab_delete",
    title: "Remover lab",
    description:
      "Remove um lab sem progresso; labs com progresso são arquivados para preservar o histórico.",
    domain: "content",
    tier: "danger",
    method: "DELETE",
    path: "labs/[labId]",
    inputSchema: labId,
    pathParams: ["labId"],
    handler: async () => (await import("@/app/api/admin/labs/[labId]/route")).DELETE as never,
  },
  {
    name: "lab_generate",
    title: "Gerar lab com IA",
    description:
      "Gera um lab validado como rascunho a partir de serviços, certificação e dificuldade.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "labs/generate",
    inputSchema: labGenerate,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/labs/generate/route")).POST as never,
  },
  {
    name: "trails_list",
    title: "Listar trilhas",
    description: "Lista trilhas de estudo.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "trails",
    inputSchema: empty,
    handler: async () => (await import("@/app/api/admin/trails/route")).GET as never,
  },
  {
    name: "trail_stages_list",
    title: "Listar etapas da trilha",
    description: "Lista etapas de uma trilha.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "trails/[chainId]/stages",
    inputSchema: chainId,
    pathParams: ["chainId"],
    handler: async () =>
      (await import("@/app/api/admin/trails/[chainId]/stages/route")).GET as never,
  },
  {
    name: "trail_create",
    title: "Criar trilha",
    description: "Cria uma trilha.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "trails",
    inputSchema: trailCreate,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/trails/route")).POST as never,
  },
  {
    name: "trail_update",
    title: "Atualizar trilha",
    description: "Atualiza uma trilha.",
    domain: "content",
    tier: "write",
    method: "PUT",
    path: "trails/[chainId]",
    inputSchema: trailUpdate,
    pathParams: ["chainId"],
    buildBody: ({ chainId: _id, ...body }) => body,
    handler: async () => (await import("@/app/api/admin/trails/[chainId]/route")).PUT as never,
  },
  {
    name: "trail_suggest",
    title: "Sugerir trilhas",
    description: "Gera sugestões de trilhas.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "trails/suggest",
    inputSchema: suggest,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/trails/suggest/route")).POST as never,
  },
  {
    name: "trail_stage_create",
    title: "Criar etapa",
    description: "Adiciona etapa a uma trilha.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "trails/[chainId]/stages",
    inputSchema: stageCreate,
    pathParams: ["chainId"],
    buildBody: ({ chainId: _id, ...body }) => body,
    handler: async () =>
      (await import("@/app/api/admin/trails/[chainId]/stages/route")).POST as never,
  },
  {
    name: "trail_stage_update",
    title: "Atualizar etapa",
    description: "Atualiza uma etapa.",
    domain: "content",
    tier: "write",
    method: "PUT",
    path: "trails/[chainId]/stages/[stageId]",
    inputSchema: stageUpdate,
    pathParams: ["chainId", "stageId"],
    buildBody: ({ chainId: _c, stageId: _s, ...body }) => body,
    handler: async () =>
      (await import("@/app/api/admin/trails/[chainId]/stages/[stageId]/route")).PUT as never,
  },
  {
    name: "trail_delete",
    title: "Excluir trilha",
    description: "Exclui trilha e etapas.",
    domain: "content",
    tier: "danger",
    method: "DELETE",
    path: "trails/[chainId]",
    inputSchema: chainId,
    pathParams: ["chainId"],
    handler: async () => (await import("@/app/api/admin/trails/[chainId]/route")).DELETE as never,
  },
  {
    name: "trail_stage_delete",
    title: "Excluir etapa",
    description: "Exclui uma etapa.",
    domain: "content",
    tier: "danger",
    method: "DELETE",
    path: "trails/[chainId]/stages/[stageId]",
    inputSchema: stageIds,
    pathParams: ["chainId", "stageId"],
    handler: async () =>
      (await import("@/app/api/admin/trails/[chainId]/stages/[stageId]/route")).DELETE as never,
  },
  {
    name: "certifications_list",
    title: "Listar certificações",
    description: "Lista certificações.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "certifications",
    inputSchema: empty,
    handler: async () => (await import("@/app/api/admin/certifications/route")).GET as never,
  },
  {
    name: "certification_get",
    title: "Consultar certificação",
    description: "Busca certificação por ID.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "certifications/[certificationId]",
    inputSchema: certId,
    pathParams: ["certificationId"],
    handler: async () =>
      (await import("@/app/api/admin/certifications/[certificationId]/route")).GET as never,
  },
  {
    name: "certification_create",
    title: "Criar certificação",
    description: "Cria certificação.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "certifications",
    inputSchema: certCreate,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/certifications/route")).POST as never,
  },
  {
    name: "certification_update",
    title: "Atualizar certificação",
    description: "Atualiza certificação.",
    domain: "content",
    tier: "write",
    method: "PATCH",
    path: "certifications/[certificationId]",
    inputSchema: certUpdate,
    pathParams: ["certificationId"],
    buildBody: ({ certificationId: _id, ...body }) => body,
    handler: async () =>
      (await import("@/app/api/admin/certifications/[certificationId]/route")).PATCH as never,
  },
  {
    name: "library_list",
    title: "Listar biblioteca",
    description: "Lista conteúdos.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "library",
    inputSchema: empty,
    handler: async () => (await import("@/app/api/admin/library/route")).GET as never,
  },
  {
    name: "library_get",
    title: "Consultar conteúdo",
    description: "Busca conteúdo por ID.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "library/[contentId]",
    inputSchema: contentId,
    pathParams: ["contentId"],
    handler: async () => (await import("@/app/api/admin/library/[contentId]/route")).GET as never,
  },
  {
    name: "library_create",
    title: "Criar conteúdo",
    description: "Cria conteúdo na biblioteca.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "library",
    inputSchema: libraryCreate,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/library/route")).POST as never,
  },
  {
    name: "library_update",
    title: "Atualizar conteúdo",
    description: "Atualiza conteúdo.",
    domain: "content",
    tier: "write",
    method: "PUT",
    path: "library/[contentId]",
    inputSchema: z.object({ contentId: id, ...libraryFields }).strict(),
    pathParams: ["contentId"],
    buildBody: ({ contentId: _id, ...body }) => body,
    handler: async () => (await import("@/app/api/admin/library/[contentId]/route")).PUT as never,
  },
  {
    name: "library_delete",
    title: "Excluir conteúdo",
    description: "Exclui conteúdo.",
    domain: "content",
    tier: "danger",
    method: "DELETE",
    path: "library/[contentId]",
    inputSchema: contentId,
    pathParams: ["contentId"],
    handler: async () =>
      (await import("@/app/api/admin/library/[contentId]/route")).DELETE as never,
  },
  {
    name: "changelog_list",
    title: "Listar changelog",
    description: "Lista versões publicadas e rascunhos.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "changelog",
    inputSchema: empty,
    handler: async () => (await import("@/app/api/admin/changelog/route")).GET as never,
  },
  {
    name: "changelog_update",
    title: "Atualizar release",
    description: "Atualiza release do changelog.",
    domain: "content",
    tier: "write",
    method: "PUT",
    path: "changelog/[releaseId]",
    inputSchema: releaseUpdate,
    pathParams: ["releaseId"],
    buildBody: ({ releaseId: _id, ...body }) => body,
    handler: async () => (await import("@/app/api/admin/changelog/[releaseId]/route")).PUT as never,
  },
  {
    name: "changelog_entries_add",
    title: "Adicionar entrada",
    description: "Adiciona entrada a um release.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "changelog/[releaseId]/entries",
    inputSchema: entryAdd,
    pathParams: ["releaseId"],
    buildBody: ({ releaseId: _id, ...body }) => body,
    handler: async () =>
      (await import("@/app/api/admin/changelog/[releaseId]/entries/route")).POST as never,
  },
  {
    name: "changelog_entries_remove",
    title: "Remover entrada",
    description: "Remove entrada pelo ID.",
    domain: "content",
    tier: "write",
    method: "DELETE",
    path: "changelog/[releaseId]/entries",
    inputSchema: entryRemove,
    pathParams: ["releaseId"],
    queryParams: ["entryId"],
    handler: async () =>
      (await import("@/app/api/admin/changelog/[releaseId]/entries/route")).DELETE as never,
  },
  {
    name: "changelog_sync",
    title: "Sincronizar changelog",
    description: "Enfileira sincronização.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "changelog/sync",
    inputSchema: empty,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/changelog/sync/route")).POST as never,
  },
  {
    name: "changelog_delete",
    title: "Excluir release",
    description: "Exclui release e entradas.",
    domain: "content",
    tier: "danger",
    method: "DELETE",
    path: "changelog/[releaseId]",
    inputSchema: releaseId,
    pathParams: ["releaseId"],
    handler: async () =>
      (await import("@/app/api/admin/changelog/[releaseId]/route")).DELETE as never,
  },
  {
    name: "news_sources_list",
    title: "Listar fontes",
    description: "Lista fontes de notícias.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "news-sources",
    inputSchema: empty,
    handler: async () => (await import("@/app/api/admin/news-sources/route")).GET as never,
  },
  {
    name: "news_source_create",
    title: "Criar fonte",
    description: "Cria fonte de notícias.",
    domain: "content",
    tier: "write",
    method: "POST",
    path: "news-sources",
    inputSchema: sourceCreate,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/news-sources/route")).POST as never,
  },
  {
    name: "news_source_update",
    title: "Atualizar fonte",
    description: "Atualiza fonte.",
    domain: "content",
    tier: "write",
    method: "PUT",
    path: "news-sources/[sourceId]",
    inputSchema: sourceUpdate,
    pathParams: ["sourceId"],
    buildBody: ({ sourceId: _id, ...body }) => body,
    handler: async () =>
      (await import("@/app/api/admin/news-sources/[sourceId]/route")).PUT as never,
  },
  {
    name: "news_source_delete",
    title: "Excluir fonte",
    description: "Exclui fonte.",
    domain: "content",
    tier: "danger",
    method: "DELETE",
    path: "news-sources/[sourceId]",
    inputSchema: sourceId,
    pathParams: ["sourceId"],
    handler: async () =>
      (await import("@/app/api/admin/news-sources/[sourceId]/route")).DELETE as never,
  },
  {
    name: "home_config_get",
    title: "Consultar configuração inicial",
    description: "Retorna configuração da home.",
    domain: "content",
    tier: "read",
    method: "GET",
    path: "home-config",
    inputSchema: empty,
    handler: async () => (await import("@/app/api/admin/home-config/route")).GET as never,
  },
  {
    name: "home_config_update",
    title: "Atualizar configuração inicial",
    description: "Atualiza aplicativos da home.",
    domain: "content",
    tier: "write",
    method: "PATCH",
    path: "home-config",
    inputSchema: homeConfig,
    buildBody: (input) => input,
    handler: async () => (await import("@/app/api/admin/home-config/route")).PATCH as never,
  },
];
