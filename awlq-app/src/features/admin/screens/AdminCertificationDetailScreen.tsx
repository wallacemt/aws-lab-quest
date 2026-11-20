"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import dynamic from "next/dynamic";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fetchAdminCertificationDetail, listAdminUsers, updateAdminCertification, uploadExamGuide, type ExamGuideUploadConflict } from "@/features/admin/services/admin-api";
import type { AdminCertificationDetail, AdminUserListItem, SimuladoPackItem } from "@/features/admin/types";

type Props = { certificationId: string };
const PdfViewer = dynamic(
  () => import("@/features/library/components/PdfViewer").then((module) => module.PdfViewer),
  { ssr: false },
);

type Tab = "geral" | "guide" | "badge" | "simulados" | "usuarios" | "metricas" | "dominios";
const tabs: { id: Tab; label: string }[] = [
  { id: "geral", label: "Visao geral" }, { id: "guide", label: "Exam Guide" }, { id: "badge", label: "Badge" },
  { id: "simulados", label: "Simulados" }, { id: "usuarios", label: "Usuarios" }, { id: "metricas", label: "Metricas" },
  { id: "dominios", label: "Domínios" },
];
const fieldClass = "w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm text-[#e2e8f0] outline-none";

export function AdminCertificationDetailScreen({ certificationId }: Props) {
  const router = useRouter();
  const [data, setData] = useState<AdminCertificationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("geral");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [examMinutes, setExamMinutes] = useState(90);
  const [passingScorePercent, setPassingScorePercent] = useState(70);
  const [active, setActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [badgeFile, setBadgeFile] = useState<File | null>(null);
  const [badgePreview, setBadgePreview] = useState<string | null>(null);
  const [badgeEditing, setBadgeEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [guideEditing, setGuideEditing] = useState(false);
  const [guideFile, setGuideFile] = useState<File | null>(null);
  const [manualText, setManualText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ExamGuideUploadConflict | null>(null);
  const [guidePdfUrl, setGuidePdfUrl] = useState<string | null>(null);
  const [guidePdfLoading, setGuidePdfLoading] = useState(false);
  const [guidePdfError, setGuidePdfError] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [userPage, setUserPage] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [usersLoading, setUsersLoading] = useState(false);
  const [packs, setPacks] = useState<SimuladoPackItem[]>([]);
  const [packPage, setPackPage] = useState(1);
  const [packTotal, setPackTotal] = useState(0);
  const [packsLoading, setPacksLoading] = useState(false);
  const [domains, setDomains] = useState<{ id: string; domainName: string; weightPercent: number; questionCount: number }[]>([]);
  const [unassignedCount, setUnassignedCount] = useState(0);
  const [domainsLoading, setDomainsLoading] = useState(false);
  const [domainsError, setDomainsError] = useState<string | null>(null);

  async function loadDetail() {
    setLoading(true);
    setError(null);
    try {
      const detail = await fetchAdminCertificationDetail(certificationId);
      setData(detail); setName(detail.name); setDescription(detail.description); setExamMinutes(detail.examMinutes);
      setPassingScorePercent(detail.passingScorePercent); setActive(detail.active); setDisplayOrder(detail.displayOrder);
    } catch (err) { setError(err instanceof Error ? err.message : "Erro ao carregar certificacao."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void loadDetail(); }, [certificationId]);
  useEffect(() => {
    if (!data?.hasExamGuide || tab !== "guide") {
      setGuidePdfUrl(null);
      setGuidePdfError(null);
      return;
    }

    let cancelled = false;
    setGuidePdfLoading(true);
    setGuidePdfError(null);
    void fetch(`/api/admin/certifications/${encodeURIComponent(certificationId)}/exam-guide-url`, {
      cache: "no-store",
      credentials: "include",
    })
      .then(async (response) => {
        const result = (await response.json()) as { url?: string; error?: string };
        if (!response.ok || !result.url) throw new Error(result.error ?? "Falha ao carregar o PDF.");
        return result.url;
      })
      .then((url) => { if (!cancelled) setGuidePdfUrl(url); })
      .catch((err) => { if (!cancelled) setGuidePdfError(err instanceof Error ? err.message : "Falha ao carregar o PDF."); })
      .finally(() => { if (!cancelled) setGuidePdfLoading(false); });
    return () => { cancelled = true; };
  }, [certificationId, data?.hasExamGuide, tab]);
  useEffect(() => {
    if (!data || tab !== "usuarios") return;
    let cancelled = false;
    const loadingTimer = window.setTimeout(() => setUsersLoading(true), 0);
    void listAdminUsers({ page: userPage, pageSize: 10, certificationCode: data.code, sortBy: "lastSeen", sortOrder: "desc" })
      .then((result) => { if (!cancelled) { setUsers(result.items); setUserTotal(result.total); } })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : "Falha ao carregar usuarios."); })
      .finally(() => { if (!cancelled) setUsersLoading(false); });
    return () => { cancelled = true; window.clearTimeout(loadingTimer); };
  }, [data, tab, userPage]);
  useEffect(() => {
    if (!data || tab !== "simulados") return;
    let cancelled = false;
    const loadingTimer = window.setTimeout(() => setPacksLoading(true), 0);
    const query = new URLSearchParams({ certificationCode: data.code, page: String(packPage), pageSize: "10", sortBy: "createdAt", sortOrder: "desc" });
    void fetch(`/api/admin/simulado-packs?${query}`, { cache: "no-store", credentials: "include" })
      .then(async (response) => { if (!response.ok) throw new Error("Falha ao carregar simulados."); return response.json() as Promise<{ items: SimuladoPackItem[]; total: number }>; })
      .then((result) => { if (!cancelled) { setPacks(result.items); setPackTotal(result.total); } })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : "Falha ao carregar simulados."); })
      .finally(() => { if (!cancelled) setPacksLoading(false); });
    return () => { cancelled = true; window.clearTimeout(loadingTimer); };
  }, [data, tab, packPage]);
  useEffect(() => {
    if (tab !== "dominios") return;
    let cancelled = false;
    setDomainsLoading(true);
    setDomainsError(null);
    void fetch(`/api/admin/certifications/${encodeURIComponent(certificationId)}/domains`, { cache: "no-store", credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Falha ao carregar domínios.");
        return response.json() as Promise<{ domains: typeof domains; unassignedCount: number }>;
      })
      .then((result) => { if (!cancelled) { setDomains(result.domains); setUnassignedCount(result.unassignedCount); } })
      .catch((err) => { if (!cancelled) setDomainsError(err instanceof Error ? err.message : "Falha ao carregar domínios."); })
      .finally(() => { if (!cancelled) setDomainsLoading(false); });
    return () => { cancelled = true; };
  }, [certificationId, tab]);

  async function saveGeneral() {
    setSaving(true); setError(null); setMessage(null);
    try { await updateAdminCertification(certificationId, { name, description, examMinutes, passingScorePercent, active, displayOrder }); setEditing(false); setMessage("Certificacao atualizada."); await loadDetail(); }
    catch (err) { setError(err instanceof Error ? err.message : "Erro ao salvar."); }
    finally { setSaving(false); }
  }

  async function saveBadge() {
    if (!badgeFile || !data) return;
    setSaving(true); setError(null);
    try {
      const form = new FormData(); form.set("image", badgeFile);
      const response = await fetch("/api/user/badge-image", { method: "POST", credentials: "include", body: form });
      const result = await response.json() as { imageUrl?: string; error?: string };
      if (!response.ok || !result.imageUrl) throw new Error(result.error ?? "Falha ao enviar imagem.");
      await updateAdminCertification(certificationId, { badgeImageUrl: result.imageUrl });
      setBadgeFile(null); setBadgePreview(null); setBadgeEditing(false); setMessage("Badge atualizado."); await loadDetail();
    } catch (err) { setError(err instanceof Error ? err.message : "Erro ao atualizar badge."); }
    finally { setSaving(false); }
  }

  async function submitGuide(overwriteConfirmed: boolean) {
    if (!data) return;
    setUploading(true); setUploadError(null); setConflict(null);
    try {
      await uploadExamGuide({ certificationCode: data.code, file: guideFile ?? undefined, manualText: manualText.trim() || undefined, overwriteConfirmed });
      setGuideFile(null); setManualText(""); setGuideEditing(false); setGuidePdfUrl(null); setMessage("Exam Guide atualizado."); await loadDetail();
    } catch (err) {
      const issue = err as Error & { conflict?: ExamGuideUploadConflict };
      if (issue.conflict) setConflict(issue.conflict);
      setUploadError(err instanceof Error ? err.message : "Erro ao enviar Exam Guide.");
    } finally { setUploading(false); }
  }

  if (loading) return <p className="animate-pulse font-mono text-xs uppercase text-[#94a3b8]">Carregando...</p>;
  if (!data) return <p className="font-mono text-xs text-[#fca5a5]">{error ?? "Certificacao nao encontrada."}</p>;

  const chartData = [
    { name: "Acertos medios", valor: data.questionPerformance.averageCorrectRate === null ? 0 : Math.round(data.questionPerformance.averageCorrectRate * 100) },
    { name: "Questões sinalizadas", valor: data.questionPerformance.flaggedForReviewCount },
  ];
  const pageControl = (page: number, total: number, size: number, setPage: (next: number) => void) => (
    <footer className="flex items-center justify-between border border-[#1e293b] bg-[#111827] px-4 py-3 text-xs text-[#cbd5e1]">
      <span>Pagina {page} de {Math.max(1, Math.ceil(total / size))} · Total: {total}</span>
      <div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="border border-[#334155] px-3 py-1 disabled:opacity-40">Anterior</button><button disabled={page >= Math.ceil(total / size)} onClick={() => setPage(page + 1)} className="border border-[#334155] px-3 py-1 disabled:opacity-40">Proxima</button></div>
    </footer>
  );

  return <main className="space-y-5">
    <header>
      <button type="button" onClick={() => router.back()} className="mb-2 border border-[#334155] px-3 py-1 text-xs uppercase text-[#94a3b8]">← Voltar</button>
      <p className="font-mono text-xs uppercase text-[#f97316]">Admin / Certificacoes</p>
      <h1 className="font-mono text-sm uppercase text-[#f8fafc]">{data.code} — {data.name}</h1>
    </header>
    <nav role="tablist" aria-label="Detalhes da certificacao" className="flex flex-wrap border-b border-[#334155]">
      {tabs.map((item) => <button key={item.id} role="tab" aria-selected={tab === item.id} onClick={() => { setTab(item.id); setError(null); }} className={`border-b-2 px-3 py-2 font-mono text-xs uppercase ${tab === item.id ? "border-[#f97316] text-[#f97316]" : "border-transparent text-[#94a3b8]"}`}>{item.label}</button>)}
    </nav>
    {error && <p role="alert" className="text-xs text-[#fca5a5]">{error}</p>}{message && <p className="text-xs text-[#86efac]">{message}</p>}

    {tab === "geral" && <section className="space-y-3 border border-[#1e293b] bg-[#111827] p-4">
      <div className="flex justify-between"><h2 className="font-mono text-xs uppercase text-[#f97316]">Dados gerais</h2><button onClick={() => setEditing(!editing)} className="border border-[#334155] px-3 py-1 font-mono text-xs uppercase text-[#e2e8f0]">{editing ? "Cancelar" : "Editar"}</button></div>
      {editing ? <div className="space-y-3">
        <label className="block space-y-1 text-[10px] uppercase text-[#64748b]">Nome<input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className={fieldClass} /></label>
        <label className="block space-y-1 text-[10px] uppercase text-[#64748b]">Descricao<textarea value={description} maxLength={500} rows={3} onChange={(e) => setDescription(e.target.value)} className={fieldClass} /></label>
        <div className="grid gap-3 sm:grid-cols-4"><label className="text-[10px] uppercase text-[#64748b]">Duracao<input type="number" min={1} value={examMinutes} onChange={(e) => setExamMinutes(Number(e.target.value))} className={fieldClass} /></label><label className="text-[10px] uppercase text-[#64748b]">Nota de corte<input type="number" min={1} max={100} value={passingScorePercent} onChange={(e) => setPassingScorePercent(Number(e.target.value))} className={fieldClass} /></label><label className="text-[10px] uppercase text-[#64748b]">Ordem<input type="number" value={displayOrder} onChange={(e) => setDisplayOrder(Number(e.target.value))} className={fieldClass} /></label><label className="flex items-center gap-2 pt-5 text-xs uppercase text-[#e2e8f0]"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />Ativa</label></div>
        <button disabled={saving} onClick={() => void saveGeneral()} className="border border-[#f97316] px-3 py-1.5 font-mono text-xs uppercase text-[#f97316] disabled:opacity-50">{saving ? "Salvando..." : "Salvar alteracoes"}</button>
      </div> : <dl className="grid gap-4 sm:grid-cols-2">{[["Nome", data.name], ["Descricao", data.description], ["Duracao", `${data.examMinutes} minutos`], ["Nota de corte", `${data.passingScorePercent}%`], ["Ordem", String(data.displayOrder)], ["Status", data.active ? "Ativa" : "Inativa"]].map(([label, value]) => <div key={label}><dt className="font-mono text-[10px] uppercase text-[#64748b]">{label}</dt><dd className="mt-1 text-sm text-[#e2e8f0]">{value}</dd></div>)}</dl>}
    </section>}

    {tab === "guide" && <section className="space-y-4 border border-[#1e293b] bg-[#111827] p-4"><div className="flex items-center justify-between"><h2 className="font-mono text-xs uppercase text-[#f97316]">Exam Guide</h2><button onClick={() => setGuideEditing(!guideEditing)} className="border border-[#334155] px-3 py-1 font-mono text-xs uppercase text-[#e2e8f0]">{guideEditing ? "Cancelar" : "✎ Editar"}</button></div>
      <div className="border border-[#334155] bg-[#0b1220] p-4"><p className="font-mono text-sm text-[#e2e8f0]">{data.hasExamGuide ? "Guia disponivel" : "Nenhum guia enviado"}</p>{data.latestExamGuideUpload && <p className="mt-2 text-xs text-[#94a3b8]">{data.latestExamGuideUpload.fileName} · {new Date(data.latestExamGuideUpload.createdAt).toLocaleString("pt-BR")} · {data.latestExamGuideUpload.uploadedBy?.name ?? "Responsavel desconhecido"}</p>}</div>
      {data.hasExamGuide && <div className="border border-[#334155] bg-[#0b1220] p-3">{guidePdfLoading && <p className="text-xs text-[#94a3b8]">Carregando preview do PDF...</p>}{guidePdfError && <p role="alert" className="text-xs text-[#fca5a5]">{guidePdfError}</p>}{guidePdfUrl && <PdfViewer url={guidePdfUrl} />}</div>}
      {guideEditing && <div className="space-y-3"><label className="block space-y-1 text-[10px] uppercase text-[#64748b]">Arquivo PDF<input type="file" accept="application/pdf,.pdf" onChange={(e) => setGuideFile(e.target.files?.[0] ?? null)} className={fieldClass} /></label><label className="block space-y-1 text-[10px] uppercase text-[#64748b]">Ou cole o texto<textarea value={manualText} rows={4} onChange={(e) => setManualText(e.target.value)} placeholder="Topicos e percentuais do exam guide..." className={fieldClass} /></label><button disabled={uploading || (!guideFile && !manualText.trim())} onClick={() => void submitGuide(false)} className="border border-[#f97316] px-3 py-1.5 font-mono text-xs uppercase text-[#f97316] disabled:opacity-50">{uploading ? "Processando..." : "Enviar Exam Guide"}</button>{uploadError && <p className="text-xs text-[#fca5a5]">{uploadError}</p>}{conflict && <div className="space-y-2 border border-yellow-700 p-3 text-xs text-yellow-300"><p>Ja existe um guia para {conflict.certificationName}, atualizado em {new Date(conflict.updatedAt).toLocaleString("pt-BR")}.</p><button onClick={() => void submitGuide(true)} className="border border-yellow-500 px-3 py-1">Confirmar sobrescrita</button></div>}</div>}
    </section>}

    {tab === "badge" && <section className="space-y-4 border border-[#1e293b] bg-[#111827] p-4"><div className="flex justify-between"><h2 className="font-mono text-xs uppercase text-[#f97316]">Badge</h2><button aria-label="Editar badge" onClick={() => setBadgeEditing(!badgeEditing)} className="border border-[#334155] px-3 py-1 font-mono text-xs uppercase text-[#e2e8f0]">✎ Editar</button></div><div className="flex min-h-64 items-center justify-center border border-[#1e293b] bg-[#0b1220]">{badgePreview ? <img src={badgePreview} alt={`Badge ${data.name}`} className="h-48 w-48 object-contain" /> : data.badgeImageUrl ? <Image src={data.badgeImageUrl} alt={`Badge ${data.name}`} width={192} height={192} className="h-48 w-48 object-contain" /> : <span className="font-mono text-xs text-[#64748b]">Sem badge</span>}</div>{badgeEditing && <div className="flex flex-wrap items-center gap-3"><label className="text-xs text-[#94a3b8]">Nova imagem (JPEG, PNG ou WebP, ate 4 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] ?? null; if (file && (file.size > 4 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))) { setError("Imagem deve ser JPEG, PNG ou WebP e ter no maximo 4 MB."); event.target.value = ""; return; } setBadgeFile(file); setBadgePreview(file ? URL.createObjectURL(file) : null); }} className="ml-2 text-xs text-[#e2e8f0]" /></label><button disabled={!badgeFile || saving} onClick={() => void saveBadge()} className="border border-[#f97316] px-3 py-1.5 font-mono text-xs uppercase text-[#f97316] disabled:opacity-50">{saving ? "Salvando..." : "Salvar badge"}</button></div>}</section>}

    {tab === "simulados" && <section className="space-y-3"><div className="overflow-x-auto border border-[#1e293b] bg-[#111827]"><table className="w-full min-w-[760px] text-left text-xs"><thead className="border-b border-[#1e293b] bg-[#0f172a] uppercase text-[#94a3b8]"><tr>{["Simulado", "Certificacao", "Questoes", "Dificuldade", "Sessoes", "Status", "Criado em"].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>{!packsLoading && packs.map((pack) => <tr key={pack.id} className="border-b border-[#1e293b] text-[#e2e8f0]"><td className="px-3 py-2">{pack.name}{pack.isSkillBuilder && <span className="ml-2 text-[#f97316]">Skill Builder</span>}</td><td className="px-3 py-2">{pack.certificationCode ?? data.code}</td><td className="px-3 py-2 text-center">{pack.questionCount}</td><td className="px-3 py-2 text-center text-[#f97316]">{pack.difficultyScore === 10 ? "BOSS⚡" : `${pack.difficultyScore}/10`}</td><td className="px-3 py-2 text-center">{pack.sessionCount}</td><td className="px-3 py-2">{pack.active ? "Ativo" : "Inativo"}</td><td className="px-3 py-2">{new Date(pack.createdAt).toLocaleDateString("pt-BR")}</td></tr>)}</tbody></table>{packsLoading && <p className="p-4 text-xs text-[#94a3b8]">Carregando simulados...</p>}{!packsLoading && packs.length === 0 && <p className="p-4 text-xs text-[#64748b]">Nenhum simulado vinculado.</p>}</div>{pageControl(packPage, packTotal, 10, setPackPage)}</section>}

    {tab === "usuarios" && <section className="space-y-3"><div className="overflow-x-auto border border-[#1e293b] bg-[#111827]"><table className="w-full min-w-[760px] text-left text-xs"><thead className="border-b border-[#1e293b] bg-[#0f172a] uppercase text-[#94a3b8]"><tr>{["Usuario", "Email", "Role", "Status", "Ativo", "Labs", "Estudos", "Ultimo acesso"].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-b border-[#1e293b] text-[#e2e8f0]"><td className="px-3 py-2">{user.name}{user.username && <span className="block text-[#64748b]">@{user.username}</span>}</td><td className="px-3 py-2">{user.email}</td><td className="px-3 py-2">{user.role}</td><td className="px-3 py-2">{user.accessStatus}</td><td className="px-3 py-2">{user.active ? "Sim" : "Nao"}</td><td className="px-3 py-2 text-center">{user._count.questHistory}</td><td className="px-3 py-2 text-center">{user._count.studyHistory}</td><td className="px-3 py-2">{new Date(user.lastSeen).toLocaleDateString("pt-BR")}</td></tr>)}</tbody></table>{usersLoading && <p className="p-4 text-xs text-[#94a3b8]">Carregando usuarios...</p>}{!usersLoading && users.length === 0 && <p className="p-4 text-xs text-[#64748b]">Nenhum usuario vinculado.</p>}</div>{pageControl(userPage, userTotal, 10, setUserPage)}</section>}

    {tab === "metricas" && <section className="space-y-4"><div className="grid gap-3 sm:grid-cols-3">{[["Questoes", String(data._count.questions)], ["Taxa media de acerto", data.questionPerformance.averageCorrectRate === null ? "Sem dados" : `${(data.questionPerformance.averageCorrectRate * 100).toFixed(1)}%`], ["Sinalizadas", String(data.questionPerformance.flaggedForReviewCount)]].map(([label, value]) => <div key={label} className="border border-[#1e293b] bg-[#111827] p-3 text-center"><p className="font-mono text-[10px] uppercase text-[#94a3b8]">{label}</p><p className="mt-1 font-mono text-lg text-[#f8fafc]">{value}</p></div>)}</div><div className="border border-[#1e293b] bg-[#111827] p-4"><p className="mb-4 font-mono text-xs uppercase text-[#94a3b8]">Performance da certificacao</p>{data.questionPerformance.averageCorrectRate === null && !data.questionPerformance.flaggedForReviewCount ? <p className="py-8 text-center text-xs text-[#64748b]">Sem dados de performance.</p> : <ResponsiveContainer width="100%" height={280}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#1e293b" /><XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} /><Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155" }} /><Bar dataKey="valor" fill="#f97316" /></BarChart></ResponsiveContainer>}</div>{data.latestWeakAreaReport && <div className="border border-[#1e293b] bg-[#111827] p-4 text-xs text-[#94a3b8]"><p className="font-mono uppercase text-[#e2e8f0]">Ultimo relatorio de area fraca</p><p className="mt-2">{new Date(data.latestWeakAreaReport.analyzedAt).toLocaleString("pt-BR")} · {data.latestWeakAreaReport.windowDays} dias · {data.latestWeakAreaReport.sessionsAnalyzed} sessoes</p><pre className="mt-2 whitespace-pre-wrap break-words font-sans">{JSON.stringify(data.latestWeakAreaReport.weakAreas, null, 2)}</pre></div>}</section>}

    {tab === "dominios" && <section className="space-y-3">
      {unassignedCount > 0 && <div className="border border-[#f97316] bg-[#111827] p-3 font-mono text-xs text-[#f97316]">{unassignedCount} questões ainda sem domínio</div>}
      <div className="overflow-x-auto border border-[#1e293b] bg-[#111827]"><table className="w-full min-w-[520px] text-left text-xs"><thead className="border-b border-[#1e293b] bg-[#0f172a] uppercase text-[#94a3b8]"><tr>{["Domínio", "Peso", "Questões classificadas"].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>{!domainsLoading && domains.map((domain) => <tr key={domain.id} className="border-b border-[#1e293b] text-[#e2e8f0]"><td className="px-3 py-2">{domain.domainName}</td><td className="px-3 py-2">{domain.weightPercent}%</td><td className="px-3 py-2">{domain.questionCount}</td></tr>)}</tbody></table>
        {domainsLoading && <p className="p-4 text-xs text-[#94a3b8]">Carregando domínios...</p>}{domainsError && <p role="alert" className="p-4 text-xs text-[#fca5a5]">{domainsError}</p>}{!domainsLoading && !domainsError && domains.length === 0 && <p className="p-4 text-xs text-[#64748b]">Nenhum domínio cadastrado.</p>}
      </div>
    </section>}
  </main>;
}
