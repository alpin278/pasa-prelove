import type { AdminLog } from "@/lib/types";

const ACTION_META: Record<string, { label: string; tone: string }> = {
  takedown_listing: {
    label: "Turunkan Listing",
    tone: "bg-pastel-orange text-ink",
  },
  restore_listing: {
    label: "Aktifkan Listing",
    tone: "bg-pastel-green text-ink",
  },
  delete_listing: {
    label: "Hapus Listing",
    tone: "bg-danger/15 text-danger",
  },
  deactivate_user: {
    label: "Nonaktifkan Pengguna",
    tone: "bg-danger/15 text-danger",
  },
  activate_user: {
    label: "Aktifkan Pengguna",
    tone: "bg-pastel-green text-ink",
  },
  delete_rating: {
    label: "Hapus Rating",
    tone: "bg-danger/15 text-danger",
  },
  verify_donation: {
    label: "Verifikasi Donasi",
    tone: "bg-pastel-green text-ink",
  },
  reject_donation: {
    label: "Tolak Donasi",
    tone: "bg-danger/15 text-danger",
  },
  quick_add_donation: {
    label: "Tambah Donasi",
    tone: "bg-pastel-teal text-brand-700",
  },
  bulk_import_donations: {
    label: "Impor Donasi",
    tone: "bg-pastel-teal text-brand-700",
  },
  delete_donation: {
    label: "Hapus Donasi",
    tone: "bg-danger/15 text-danger",
  },
  update_feedback_status: {
    label: "Status Saran",
    tone: "bg-pastel-blue text-ink",
  },
  delete_feedback: {
    label: "Hapus Saran",
    tone: "bg-danger/15 text-danger",
  },
};

function formatDateTimeId(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

function formatTarget(targetType: string, targetId: string | null): string {
  if (!targetId) return targetType;
  const shortId =
    targetId.length > 14 ? `${targetId.slice(0, 8)}…${targetId.slice(-4)}` : targetId;
  return `${targetType} • ${shortId}`;
}

export function AdminLogsTable({
  logs,
  tableMissing = false,
}: {
  logs: AdminLog[];
  tableMissing?: boolean;
}) {
  if (tableMissing) {
    return (
      <div className="p-4 rounded-[14px] bg-pastel-orange/60 border border-line text-xs text-ink space-y-1">
        <p className="font-semibold">Tabel admin_logs belum dibuat di Supabase.</p>
        <p className="text-muted">
          Jalankan file migrasi{" "}
          <code className="px-1 py-0.5 rounded bg-surface border border-line">
            supabase/migrations/009_admin_operator_integration.sql
          </code>{" "}
          di SQL Editor Supabase agar log audit admin &amp; operator aktif.
        </p>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <p className="text-sm text-muted py-4">
        Belum ada log aktivitas admin atau operator tercatat.
      </p>
    );
  }

  return (
    <>
      {/* Mobile (< 768px): Kartu bertumpuk */}
      <div className="md:hidden space-y-3">
        {logs.map((log) => {
          const meta = ACTION_META[log.action] ?? {
            label: log.action,
            tone: "bg-pastel-blue text-ink",
          };

          return (
            <article
              key={log.id}
              className="rounded-[14px] border border-line bg-page p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-ink break-words text-sm">
                    {log.actor}
                  </p>
                  <p className="text-[11px] text-muted mt-0.5 tabular-nums">
                    {formatDateTimeId(log.created_at)}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${meta.tone}`}
                >
                  {meta.label}
                </span>
              </div>

              <p className="text-xs font-mono text-brand-700 break-all">
                {formatTarget(log.target_type, log.target_id)}
              </p>

              {log.reason && (
                <p className="text-xs text-muted break-words leading-relaxed">
                  {log.reason}
                </p>
              )}
            </article>
          );
        })}
      </div>

      {/* Desktop (>= 768px): Tabel */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-line text-muted text-xs uppercase">
              <th className="py-2.5 pr-4">Waktu</th>
              <th className="py-2.5 pr-4">Actor</th>
              <th className="py-2.5 pr-4">Aksi</th>
              <th className="py-2.5 pr-4">Target</th>
              <th className="py-2.5">Alasan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {logs.map((log) => {
              const meta = ACTION_META[log.action] ?? {
                label: log.action,
                tone: "bg-pastel-blue text-ink",
              };

              return (
                <tr key={log.id}>
                  <td className="py-3 pr-4 whitespace-nowrap text-xs text-muted tabular-nums">
                    {formatDateTimeId(log.created_at)}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap font-semibold text-ink">
                    {log.actor}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${meta.tone}`}
                    >
                      {meta.label}
                    </span>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap font-mono text-xs text-muted">
                    {formatTarget(log.target_type, log.target_id)}
                  </td>
                  <td className="py-3 text-xs text-ink max-w-md break-words">
                    {log.reason || "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
