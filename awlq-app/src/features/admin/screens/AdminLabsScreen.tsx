"use client";

import { LAB_DIFFICULTY_LABEL } from "@/features/labs/lib/labs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LabDiagram } from "@/features/labs/components/LabDiagram";
import { LabMarkdown } from "@/features/labs/components/LabMarkdown";
import { LabFacts, LabCertifications } from "@/features/labs/components/LabFacts";
import { LAB_CERTIFICATIONS } from "@/features/labs/lib/labs";
import { labDiagramSchema, type LabDiagram as Diagram } from "@/features/labs/lib/lab-diagram";
import { parseLabBody } from "@/features/labs/lib/lab-body";

type Lab = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: "easy" | "medium" | "hard";
  status: "draft" | "published" | "archived";
  source: string;
  estimatedMinutes: number;
  estimatedCost: string;
  certifications: string[];
  services: string[];
  diagram: Diagram;
  body: string;
  _count?: { progress: number };
};
const STATUS_LABEL = { draft: "Rascunho", published: "Publicado", archived: "Arquivado" };
const blank = {
  slug: "",
  title: "",
  summary: "",
  difficulty: "easy",
  estimatedMinutes: 30,
  estimatedCost: "Menos de US$ 0,01",
  certifications: ["SAA"],
  services: ["S3"],
  diagram: {
    groups: [{ id: "aws", label: "AWS Cloud", kind: "cloud" }],
    nodes: [
      { id: "usuario", label: "Usuário", service: "Cliente", icon: "user", col: 0, row: 0 },
      { id: "s3", label: "Bucket", service: "S3", icon: "s3", col: 1, row: 0, group: "aws" },
    ],
    edges: [{ from: "usuario", to: "s3", label: "Acessa o bucket com segurança." }],
  },
  body: "## Objetivo\n\nDescreva o objetivo.\n\n## Pré-requisitos\n\n- Conta AWS.\n\n## Etapa: Configurar o serviço\n\nConfigure o recurso.\n\n### Console\n\nDescreva os passos no console.\n\n### CLI\n\n```bash\naws sts get-caller-identity\n```\n\n### Conferir\n\nConfira o resultado.\n\n## Etapa: Validar o acesso\n\nValide o acesso.\n\n### Console\n\nConfira a política.\n\n### CLI\n\n```bash\naws s3 ls\n```\n\n### Conferir\n\nConfirme o acesso esperado.\n\n## Limpeza\n\n### Console\n\nRemova os recursos.\n\n### CLI\n\n```bash\n# remova os recursos criados\n```\n\n## Fontes\n\n- https://docs.aws.amazon.com/",
};

export function AdminLabsScreen() {
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [cert, setCert] = useState("");
  const [editing, setEditing] = useState<Lab | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>(blank);
  const [diagramText, setDiagramText] = useState(JSON.stringify(blank.diagram, null, 2));
  const [preview, setPreview] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [services, setServices] = useState("S3, IAM");
  const [generationCert, setGenerationCert] = useState("SAA");
  const [generationDifficulty, setGenerationDifficulty] = useState("medium");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q, status, difficulty, certification: cert });
      const response = await fetch(`/api/admin/labs?${params}`, { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Falha ao carregar labs.");
      setLabs(data.labs ?? []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar labs.");
    } finally {
      setLoading(false);
    }
  }, [q, status, difficulty, cert]);
  useEffect(() => {
    void load();
  }, [load]);
  const diagramResult = useMemo(() => {
    try {
      return labDiagramSchema.safeParse(JSON.parse(diagramText));
    } catch {
      return {
        success: false as const,
        error: { issues: [{ message: "JSON do diagrama inválido." }] },
      };
    }
  }, [diagramText]);
  const startCreate = () => {
    setEditing(null);
    setForm(blank);
    setDiagramText(JSON.stringify(blank.diagram, null, 2));
    setPreview(false);
    setError("");
  };
  const startEdit = (lab: Lab) => {
    setEditing(lab);
    setForm({ ...lab });
    setDiagramText(JSON.stringify(lab.diagram, null, 2));
    setPreview(false);
    setError("");
  };
  const save = async () => {
    if (!diagramResult.success) {
      setError(`Diagrama inválido: ${diagramResult.error.issues.map((i) => i.message).join(" ")}`);
      return;
    }
    const payload = { ...form, diagram: diagramResult.data };
    const response = await fetch(editing ? `/api/admin/labs/${editing.id}` : "/api/admin/labs", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.problems?.join(" ") ?? data.error ?? "Falha ao salvar.");
      return;
    }
    setNotice(editing ? "Lab atualizado." : "Lab criado como rascunho.");
    setEditing(null);
    void load();
  };
  const action = async (lab: Lab, method: string, body?: unknown) => {
    const response = await fetch(`/api/admin/labs/${lab.id}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      credentials: "include",
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (!response.ok) setError(data.problems?.join(" ") ?? data.error ?? "Falha na operação.");
    else {
      setNotice(data.message ?? "Operação concluída.");
      setError("");
      void load();
    }
  };
  const generate = async () => {
    setGenerating(true);
    setError("");
    try {
      const response = await fetch("/api/admin/labs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          services: services
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          certification: generationCert,
          difficulty: generationDifficulty,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.problems?.join(" ") ?? data.error ?? "Falha na geração.");
      setNotice(data.message);
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha na geração.");
    } finally {
      setGenerating(false);
    }
  };
  const field = (key: string, label: string) => (
    <label className="grid gap-1 text-xs text-slate-300">
      {label}
      <input
        value={String(form[key] ?? "")}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="border border-slate-600 bg-slate-950 p-2 text-sm"
      />
    </label>
  );
  return (
    <main className="space-y-5 text-slate-100">
      <header>
        <p className="font-mono text-xs uppercase text-orange-400">Conteúdo</p>
        <h1 className="font-mono text-lg uppercase">Gestão de labs</h1>
      </header>
      {notice && (
        <p role="status" className="text-sm text-green-300">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
      <section className="grid gap-2 border border-slate-700 bg-slate-900 p-4 md:grid-cols-5">
        <h2 className="md:col-span-5 font-mono text-xs uppercase">Gerar lab com IA</h2>
        <label className="text-xs">
          Serviços AWS
          <input
            value={services}
            onChange={(e) => setServices(e.target.value)}
            className="mt-1 w-full border border-slate-600 bg-slate-950 p-2"
          />
        </label>
        <label className="text-xs">
          Certificação
          <select
            value={generationCert}
            onChange={(e) => setGenerationCert(e.target.value)}
            className="mt-1 w-full border border-slate-600 bg-slate-950 p-2"
          >
            {Object.keys(LAB_CERTIFICATIONS).map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          Dificuldade
          <select
            value={generationDifficulty}
            onChange={(e) => setGenerationDifficulty(e.target.value)}
            className="mt-1 w-full border border-slate-600 bg-slate-950 p-2"
          >
            {(["easy", "medium", "hard"] as const).map((value) => (
              <option key={value} value={value}>
                {LAB_DIFFICULTY_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={generating}
          onClick={() => void generate()}
          className="self-end border border-orange-500 px-3 py-2 text-xs uppercase text-orange-300 disabled:opacity-50"
        >
          {generating ? "Gerando..." : "Gerar rascunho"}
        </button>
        <p className="md:col-span-5 text-xs text-slate-400">
          Conteúdo gerado entra como rascunho e precisa de revisão antes da publicação.
        </p>
      </section>
      <section className="flex flex-wrap items-end gap-2 border border-slate-700 bg-slate-900 p-3">
        <label className="text-xs">
          Busca
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="mt-1 border border-slate-600 bg-slate-950 p-2"
          />
        </label>
        <label className="text-xs">
          Situação
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-1 border border-slate-600 bg-slate-950 p-2"
          >
            <option value="">Todas</option>
            <option value="draft">Rascunho</option>
            <option value="published">Publicado</option>
            <option value="archived">Arquivado</option>
          </select>
        </label>
        <label className="text-xs">
          Dificuldade
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="mt-1 border border-slate-600 bg-slate-950 p-2"
          >
            <option value="">Todas</option>
            <option value="easy">Fácil</option>
            <option value="medium">Médio</option>
            <option value="hard">Difícil</option>
          </select>
        </label>
        <label className="text-xs">
          Certificação
          <select
            value={cert}
            onChange={(e) => setCert(e.target.value)}
            className="mt-1 border border-slate-600 bg-slate-950 p-2"
          >
            <option value="">Todas</option>
            {Object.keys(LAB_CERTIFICATIONS).map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </label>
        <button
          onClick={startCreate}
          className="border border-orange-500 px-3 py-2 text-xs uppercase text-orange-300"
        >
          + Criar lab
        </button>
      </section>
      {loading ? (
        <p>Carregando labs...</p>
      ) : (
        <div className="overflow-x-auto border border-slate-700">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-900 text-xs uppercase text-slate-400">
              <tr>
                {["Lab", "Situação", "Dificuldade", "Certificações", "Progresso", "Ações"].map(
                  (x) => (
                    <th key={x} className="p-3">
                      {x}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {labs.map((lab) => (
                <tr key={lab.id} className="border-t border-slate-800">
                  <td className="p-3">
                    <strong>{lab.title}</strong>
                    <div className="text-xs text-slate-500">{lab.slug}</div>
                  </td>
                  <td className="p-3">{STATUS_LABEL[lab.status]}</td>
                  <td className="p-3">{LAB_DIFFICULTY_LABEL[lab.difficulty]}</td>
                  <td className="p-3">{lab.certifications.join(", ")}</td>
                  <td className="p-3">{lab._count?.progress ?? 0}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => startEdit(lab)} className="underline">
                        Editar
                      </button>
                      {lab.status === "published" ? (
                        <button
                          onClick={() => void action(lab, "PATCH", { action: "unpublish" })}
                          className="underline"
                        >
                          Despublicar
                        </button>
                      ) : (
                        <button
                          onClick={() => void action(lab, "PATCH", { action: "publish" })}
                          className="underline"
                        >
                          Publicar
                        </button>
                      )}
                      <button
                        onClick={() => void action(lab, "PATCH", { action: "archive" })}
                        className="underline"
                      >
                        Arquivar
                      </button>
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              "Remover lab? Labs com progresso serão arquivados para preservar histórico e XP.",
                            )
                          )
                            void action(lab, "DELETE");
                        }}
                        className="text-red-300 underline"
                      >
                        Remover
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {labs.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-400">Nenhum lab encontrado.</p>
          )}
        </div>
      )}
      {Object.keys(form).length > 0 && (
        <section className="space-y-4 border border-orange-500/50 bg-slate-900 p-4">
          <div className="flex justify-between">
            <h2 className="font-mono text-sm uppercase">{editing ? "Editar lab" : "Novo lab"}</h2>
            <button
              onClick={() => {
                setEditing(null);
                setForm({});
              }}
              aria-label="Fechar editor"
            >
              Fechar
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {field("title", "Título")}
            {field("slug", "Slug")}
            {field("summary", "Resumo")}
            {field("estimatedMinutes", "Duração estimada em minutos")}
            {field("estimatedCost", "Custo estimado")}
            {
              <label className="grid gap-1 text-xs">
                Dificuldade
                <select
                  value={String(form.difficulty)}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className="border border-slate-600 bg-slate-950 p-2"
                >
                  <option value="easy">Fácil</option>
                  <option value="medium">Médio</option>
                  <option value="hard">Difícil</option>
                </select>
              </label>
            }
            {
              <label className="grid gap-1 text-xs">
                Certificações (separadas por vírgula)
                <input
                  value={(form.certifications as string[]).join(", ")}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      certifications: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="border border-slate-600 bg-slate-950 p-2"
                />
              </label>
            }
            <label className="grid gap-1 text-xs">
              Serviços (separados por vírgula)
              <input
                value={(form.services as string[]).join(", ")}
                onChange={(e) =>
                  setForm({
                    ...form,
                    services: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="border border-slate-600 bg-slate-950 p-2"
              />
            </label>
          </div>
          <label className="grid gap-1 text-xs">
            Diagrama JSON
            <textarea
              rows={12}
              value={diagramText}
              onChange={(e) => setDiagramText(e.target.value)}
              className="font-mono border border-slate-600 bg-slate-950 p-2"
            />
          </label>
          {!diagramResult.success && (
            <p role="alert" className="text-sm text-red-300">
              Diagrama inválido: {diagramResult.error.issues.map((i) => i.message).join(" ")}
            </p>
          )}
          <p className="text-xs text-amber-200">
            O id de cada etapa é gerado pelo slug do título. Renomear uma etapa altera o id e faz o
            progresso daquela etapa deixar de corresponder.
          </p>
          <label className="grid gap-1 text-xs">
            Corpo Markdown
            <textarea
              rows={24}
              value={String(form.body)}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className="font-mono border border-slate-600 bg-slate-950 p-2"
            />
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setPreview(!preview)}
              className="border border-slate-600 px-3 py-2 text-xs"
            >
              {preview ? "Voltar ao editor" : "Prévia como usuário"}
            </button>
            <button
              onClick={() => void save()}
              className="border border-orange-500 px-3 py-2 text-xs text-orange-300"
            >
              Salvar rascunho
            </button>
          </div>
          {preview && diagramResult.success && (
            <article className="space-y-4 border border-slate-700 bg-slate-950 p-5">
              <h2 className="text-xl font-semibold">{String(form.title || "Título do lab")}</h2>
              <p>{String(form.summary)}</p>
              <LabFacts
                difficulty={String(form.difficulty) as Lab["difficulty"]}
                estimatedMinutes={Number(form.estimatedMinutes)}
                estimatedCost={String(form.estimatedCost)}
                stepCount={parseLabBody(String(form.body)).steps.length}
              />
              <LabCertifications codes={form.certifications as string[]} />
              <LabDiagram diagram={diagramResult.data} />
              <LabMarkdown>{String(form.body)}</LabMarkdown>
            </article>
          )}
        </section>
      )}
    </main>
  );
}
