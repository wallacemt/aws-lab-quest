"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchAdminCertificationDetail,
  updateAdminCertification,
  uploadExamGuide,
  type ExamGuideUploadConflict,
} from "@/features/admin/services/admin-api";
import type { AdminCertificationDetail } from "@/features/admin/types";

type Props = {
  certificationId: string;
};

export function AdminCertificationDetailScreen({ certificationId }: Props) {
  const router = useRouter();
  const [data, setData] = useState<AdminCertificationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [examMinutes, setExamMinutes] = useState(90);
  const [passingScorePercent, setPassingScorePercent] = useState(70);
  const [active, setActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [badgeImageFile, setBadgeImageFile] = useState<File | null>(null);
  const [badgeImagePreview, setBadgeImagePreview] = useState<string | null>(null);
  const [badgeUploading, setBadgeUploading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editMsg, setEditMsg] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const [examGuideFile, setExamGuideFile] = useState<File | null>(null);
  const [manualText, setManualText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ExamGuideUploadConflict | null>(null);

  async function loadDetail() {
    setLoading(true);
    setError(null);
    try {
      const detail = await fetchAdminCertificationDetail(certificationId);
      setData(detail);
      setName(detail.name);
      setDescription(detail.description);
      setExamMinutes(detail.examMinutes);
      setPassingScorePercent(detail.passingScorePercent);
      setActive(detail.active);
      setDisplayOrder(detail.displayOrder);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar certificacao.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [certificationId]);

  async function handleSaveEdit() {
    setEditSaving(true);
    setEditError(null);
    setEditMsg(null);
    try {
      let badgeImageUrl = data?.badgeImageUrl;
      if (badgeImageFile) {
        setBadgeUploading(true);
        const formData = new FormData();
        formData.set("image", badgeImageFile);
        const response = await fetch("/api/user/badge-image", { method: "POST", credentials: "include", body: formData });
        const result = await response.json() as { imageUrl?: string; error?: string };
        if (!response.ok || !result.imageUrl) throw new Error(result.error ?? "Falha ao enviar imagem.");
        badgeImageUrl = result.imageUrl;
      }
      await updateAdminCertification(certificationId, { name, description, examMinutes, passingScorePercent, active, displayOrder, ...(badgeImageFile ? { badgeImageUrl } : {}) });
      setBadgeImageFile(null);
      setBadgeImagePreview(null);
      setEditMsg("Certificacao atualizada.");
      await loadDetail();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setBadgeUploading(false);
      setEditSaving(false);
    }
  }

  async function submitExamGuide(overwriteConfirmed: boolean) {
    if (!data) return;
    setUploading(true);
    setUploadError(null);
    setUploadMsg(null);
    setConflict(null);
    try {
      const result = await uploadExamGuide({
        certificationCode: data.code,
        file: examGuideFile ?? undefined,
        manualText: manualText.trim() || undefined,
        overwriteConfirmed,
      });
      setUploadMsg(`${result.message} (${result.characters} caracteres)`);
      setExamGuideFile(null);
      setManualText("");
      await loadDetail();
    } catch (err) {
      const conflictErr = err as Error & { conflict?: ExamGuideUploadConflict };
      if (conflictErr.conflict) {
        setConflict(conflictErr.conflict);
      }
      setUploadError(err instanceof Error ? err.message : "Erro ao enviar Exam Guide.");
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="font-mono text-xs uppercase text-[#94a3b8] animate-pulse">Carregando...</p>
      </div>
    );
  }

  if (error || !data) {
    return <p className="font-mono text-xs uppercase text-[#fca5a5]">{error ?? "Certificacao nao encontrada."}</p>;
  }

  return (
    <main className="space-y-5">
      <header>
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-2 border border-[#334155] px-3 py-1 text-xs uppercase text-[#94a3b8]"
        >
          ← Voltar
        </button>
        <p className="font-mono text-xs uppercase text-[#f97316]">Admin / Certificacoes</p>
        <h1 className="font-mono text-sm uppercase text-[#f8fafc]">
          {data.code} — {data.name}
        </h1>
      </header>

      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase text-[#f97316]">Visao geral</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Duracao (min)", value: String(data.examMinutes) },
          { label: "Nota de corte", value: `${data.passingScorePercent}%` },
          { label: "Exam Guide", value: data.hasExamGuide ? "Enviado" : "Pendente" },
        ].map(({ label, value }) => (
          <div key={label} className="border border-[#1e293b] bg-[#111827] p-3 text-center">
            <p className="font-mono text-[10px] uppercase text-[#94a3b8]">{label}</p>
            <p className="mt-1 font-mono text-lg text-[#f8fafc]">{value}</p>
          </div>
        ))}
      </div>

      {/* Edit form */}
      <div className="border border-[#1e293b] bg-[#111827] p-4 space-y-3">
        <p className="font-mono text-[10px] uppercase text-[#94a3b8]">Editar certificacao</p>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase text-[#64748b]">Nome</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            className="w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm text-[#e2e8f0] outline-none"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase text-[#64748b]">Descricao</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            rows={3}
            className="w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm text-[#e2e8f0] outline-none"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-4">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[#64748b]">Duracao da prova (min)</span>
            <input
              type="number"
              min={1}
              value={examMinutes}
              onChange={(e) => setExamMinutes(Number(e.target.value))}
              className="w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm text-[#e2e8f0] outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[#64748b]">Nota de corte (% de acertos)</span>
            <input type="number" min={1} max={100} value={passingScorePercent} onChange={(e) => setPassingScorePercent(Number(e.target.value))} className="w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm text-[#e2e8f0] outline-none" />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[#64748b]">Ordem de exibicao</span>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
              className="w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm text-[#e2e8f0] outline-none"
            />
          </label>
          <label className="flex items-center gap-2 pt-5 font-mono text-xs uppercase text-[#e2e8f0]">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-green-400" />
            Ativa
          </label>
        </div>

        <div className="flex items-center gap-3">
          {badgeImagePreview || data.badgeImageUrl ? <img src={badgeImagePreview ?? data.badgeImageUrl ?? ""} alt={`Badge ${data.name}`} className="h-16 w-16 object-contain" /> : <span className="grid h-16 w-16 place-items-center border border-[#334155] font-mono text-[9px] text-[#64748b]">Sem badge</span>}
          <label className="space-y-1">
            <span className="block font-mono text-[10px] uppercase text-[#64748b]">Imagem do badge (JPEG, PNG ou WebP, até 4 MB)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] ?? null; if (file && (file.size > 4 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))) { setEditError("Imagem deve ser JPEG, PNG ou WebP e ter no maximo 4 MB."); event.target.value = ""; return; } setBadgeImageFile(file); setBadgeImagePreview(file ? URL.createObjectURL(file) : null); }} className="block text-xs text-[#e2e8f0]" />
          </label>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handleSaveEdit()}
            disabled={editSaving}
            className="border border-[#f97316] px-3 py-1.5 font-mono text-xs uppercase text-[#f97316] hover:bg-[#f97316]/10 disabled:opacity-50"
          >
            {editSaving || badgeUploading ? "Salvando..." : "Salvar alteracoes"}
          </button>
          {editMsg && <p className="font-mono text-xs text-[#86efac]">{editMsg}</p>}
          {editError && <p className="font-mono text-xs text-[#fca5a5]">{editError}</p>}
        </div>
      </div>

      {/* Exam guide upload */}
      <div className="border border-[#1e293b] bg-[#111827] p-4 space-y-3">
        <p className="font-mono text-[10px] uppercase text-[#94a3b8]">Exam Guide</p>

        {data.latestExamGuideUpload && (
          <p className="text-xs text-[#64748b]">
            Ultimo envio: {data.latestExamGuideUpload.fileName} em{" "}
            {new Date(data.latestExamGuideUpload.createdAt).toLocaleString("pt-BR")}
            {data.latestExamGuideUpload.uploadedBy && ` por ${data.latestExamGuideUpload.uploadedBy.name}`}
          </p>
        )}

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase text-[#64748b]">Arquivo PDF</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => setExamGuideFile(e.target.files?.[0] ?? null)}
            className="w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm text-[#e2e8f0] outline-none"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase text-[#64748b]">Ou cole o texto do guia manualmente</span>
          <textarea
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            rows={4}
            placeholder="Topicos e percentuais do exam guide..."
            className="w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm text-[#e2e8f0] outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void submitExamGuide(false)}
            disabled={uploading || (!examGuideFile && !manualText.trim())}
            className="border border-[#f97316] px-3 py-1.5 font-mono text-xs uppercase text-[#f97316] hover:bg-[#f97316]/10 disabled:opacity-50"
          >
            {uploading ? "Processando..." : "Enviar Exam Guide"}
          </button>
          {uploadMsg && <p className="font-mono text-xs text-[#86efac]">{uploadMsg}</p>}
          {uploadError && <p className="font-mono text-xs text-[#fca5a5]">{uploadError}</p>}
        </div>

        {conflict && (
          <div className="border border-yellow-700 bg-yellow-900/20 p-3 space-y-2">
            <p className="font-mono text-xs text-yellow-300">
              Ja existe um Exam Guide salvo para {conflict.certificationName} (atualizado em{" "}
              {new Date(conflict.updatedAt).toLocaleString("pt-BR")}). Confirme para sobrescrever.
            </p>
            <button
              type="button"
              onClick={() => void submitExamGuide(true)}
              disabled={uploading}
              className="border border-yellow-500 px-3 py-1 font-mono text-[10px] uppercase text-yellow-300 hover:bg-yellow-900/40"
            >
              Confirmar sobrescrita
            </button>
          </div>
        )}
      </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase text-[#f97316]">Simulados</h2>
        <div className="border border-[#1e293b] bg-[#111827] p-4">
          {data.simuladoPacks.length ? <ul className="divide-y divide-[#1e293b]">
            {data.simuladoPacks.map((pack) => <li key={pack.id} className="flex flex-wrap justify-between gap-2 py-2 text-xs text-[#e2e8f0]">
              <span>{pack.name} {!pack.active && <span className="text-[#64748b]">(inativo)</span>}</span>
              <span className="font-mono text-[#94a3b8]">{pack.questionCount} questoes · dificuldade {pack.difficultyScore}</span>
            </li>)}
          </ul> : <p className="text-xs text-[#64748b]">Nenhum simulado vinculado.</p>}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase text-[#f97316]">Questoes &amp; performance</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Questoes", value: String(data._count.questions) },
            { label: "Taxa media de acerto", value: data.questionPerformance.averageCorrectRate === null ? "Sem dados" : `${(data.questionPerformance.averageCorrectRate * 100).toFixed(1)}%` },
            { label: "Flagadas para revisao", value: String(data.questionPerformance.flaggedForReviewCount) },
          ].map(({ label, value }) => <div key={label} className="border border-[#1e293b] bg-[#111827] p-3 text-center">
            <p className="font-mono text-[10px] uppercase text-[#94a3b8]">{label}</p>
            <p className="mt-1 font-mono text-lg text-[#f8fafc]">{value}</p>
          </div>)}
        </div>
        <div className="border border-[#1e293b] bg-[#111827] p-4 text-xs text-[#94a3b8]">
          <p className="font-mono uppercase text-[#e2e8f0]">Ultimo relatorio de area fraca</p>
          {data.latestWeakAreaReport ? <div className="mt-2 space-y-1">
            <p>Gerado em {new Date(data.latestWeakAreaReport.analyzedAt).toLocaleString("pt-BR")} · janela de {data.latestWeakAreaReport.windowDays} dias · {data.latestWeakAreaReport.sessionsAnalyzed} sessoes analisadas</p>
            <pre className="whitespace-pre-wrap break-words font-sans">{JSON.stringify(data.latestWeakAreaReport.weakAreas, null, 2)}</pre>
          </div> : <p className="mt-2">Nenhum relatorio gerado.</p>}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase text-[#f97316]">Usuarios</h2>
        <div className="border border-[#1e293b] bg-[#111827] p-4 text-center">
          <p className="font-mono text-[10px] uppercase text-[#94a3b8]">Usuarios alvo</p>
          <p className="mt-1 font-mono text-lg text-[#f8fafc]">{data._count.userProfiles}</p>
        </div>
      </section>
    </main>
  );
}
