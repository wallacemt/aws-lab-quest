"use client";

import { useEffect, useState } from "react";
import { CertificationPicker } from "@/components/ui/certification-picker";

type CertificationOption = { id: string; code: string; name: string };

type CertBadge = {
  id: string;
  badgeUrl: string;
  earnedAt: string;
  certificationPreset: { code: string; name: string; badgeImageUrl: string | null } | null;
};

type Props = {
  badge: CertBadge | null;
  certificationOptions: CertificationOption[];
  onClose: () => void;
  onSaved: (badge: CertBadge) => void;
  onDeleted: (badgeId: string) => void;
};

export function CertBadgeEditModal({ badge, certificationOptions, onClose, onSaved, onDeleted }: Props) {
  const [badgeUrl, setBadgeUrl] = useState("");
  const [certPresetId, setCertPresetId] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Populate form when badge changes
  useEffect(() => {
    if (!badge) return;
    setBadgeUrl(badge.badgeUrl);
    const presetId = certificationOptions.find(
      (c) => c.code === badge.certificationPreset?.code,
    )?.id ?? "";
    setCertPresetId(presetId);
    setConfirmDelete(false);
    setError(null);
  }, [badge, certificationOptions]);

  if (!badge) return null;

  async function handleSave() {
    if (!badge) return;
    setError(null);
    setSaving(true);
    try {
      const body = {
        badgeUrl,
        certificationPresetId: certPresetId || null,
      };

      const res = await fetch(`/api/user/cert-badges/${badge.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { badge?: CertBadge; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Falha ao salvar.");
      if (data.badge) onSaved(data.badge);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!badge) return;
    setError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/user/cert-badges/${badge.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Falha ao excluir.");
      }
      onDeleted(badge.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao excluir.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4">
      <div className="w-full max-w-md space-y-5 border border-[#334155] bg-[#111827] p-6 text-[#e2e8f0]">

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase text-[#f97316]">Editar Certificacao</p>
            <p className="mt-1 text-sm text-[#94a3b8]">
              {badge.certificationPreset?.name ?? "Certificacao AWS"}
            </p>
          </div>
          <button type="button" onClick={onClose} className="border border-[#334155] px-3 py-1 text-xs uppercase">
            Fechar
          </button>
        </div>

        {/* Badge URL */}
        <label className="block space-y-1">
          <span className="text-xs uppercase text-[#94a3b8]">Link do badge</span>
          <input
            type="url"
            value={badgeUrl}
            onChange={(e) => setBadgeUrl(e.target.value)}
            placeholder="https://www.credly.com/badges/..."
            className="w-full border border-[#334155] bg-[#0b1220] px-3 py-2 text-sm placeholder:text-[#475569]"
          />
        </label>

        {/* Certification select */}
        <label className="block space-y-1">
          <span className="text-xs uppercase text-[#94a3b8]">Certificacao</span>
          <CertificationPicker certifications={certificationOptions} value={certPresetId} onChange={setCertPresetId} emptyLabel="Nenhuma selecionada" />
        </label>

        {error && <p className="text-sm text-[#fca5a5]">{error}</p>}

        {/* Actions */}
        <div className="space-y-2 border-t border-[#1e293b] pt-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-[#334155] px-4 py-2 text-xs uppercase text-[#94a3b8]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || !badgeUrl.trim()}
              className="flex-1 border border-[#14532d] bg-green-900/20 px-4 py-2 text-xs uppercase text-green-200 disabled:opacity-60"
            >
              {saving ? "Salvando..." : "Salvar alteracoes"}
            </button>
          </div>

          {/* Delete zone */}
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full border border-[#7f1d1d]/50 px-4 py-2 font-mono text-xs uppercase text-red-500/70 transition-colors hover:border-[#7f1d1d] hover:bg-red-900/10 hover:text-red-400"
            >
              Excluir certificacao
            </button>
          ) : (
            <div className="space-y-2 border border-[#7f1d1d]/40 bg-red-900/10 p-3">
              <p className="font-mono text-[10px] text-red-400">
                Tem certeza? Esta acao nao pode ser desfeita.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 border border-[#334155] px-3 py-1.5 text-xs uppercase text-[#94a3b8]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  disabled={deleting}
                  className="flex-1 border border-[#7f1d1d] bg-red-900/20 px-3 py-1.5 text-xs uppercase text-red-300 disabled:opacity-60"
                >
                  {deleting ? "Excluindo..." : "Confirmar exclusao"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
