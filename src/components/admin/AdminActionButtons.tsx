"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  adminDeleteListingAction,
  adminDeleteRatingAction,
  adminRestoreListingAction,
  adminTakedownListingAction,
  adminToggleSellerActiveAction,
} from "@/app/actions/admin";
import type { ListingStatus } from "@/lib/constants";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

export function AdminListingButtons({
  listingId,
  judul,
  status,
  mobileLayout = false,
}: {
  listingId: string;
  judul: string;
  status: ListingStatus;
  mobileLayout?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<"takedown" | "delete" | null>(
    null
  );

  function confirmTakedown() {
    setError(null);
    startTransition(async () => {
      const res = await adminTakedownListingAction(listingId);
      setModalMode(null);
      if (!res.ok) setError(res.error ?? "Gagal menurunkan listing.");
      router.refresh();
    });
  }

  function handleRestore() {
    setError(null);
    startTransition(async () => {
      const res = await adminRestoreListingAction(listingId);
      if (!res.ok) setError(res.error ?? "Gagal memulihkan listing.");
      router.refresh();
    });
  }

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const res = await adminDeleteListingAction(listingId);
      setModalMode(null);
      if (!res.ok) setError(res.error ?? "Gagal menghapus listing.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-1">
      <div
        className={
          mobileLayout
            ? "grid grid-cols-2 gap-2"
            : "flex flex-wrap items-center gap-1.5"
        }
      >
        {status !== "diturunkan" ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() => setModalMode("takedown")}
            className={`${
              mobileLayout ? "min-h-[40px] py-2 px-3" : "px-2.5 py-1"
            } rounded-[8px] bg-pastel-orange text-ink text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
          >
            Turunkan
          </button>
        ) : (
          <button
            type="button"
            disabled={isPending}
            onClick={handleRestore}
            className={`${
              mobileLayout ? "min-h-[40px] py-2 px-3" : "px-2.5 py-1"
            } rounded-[8px] bg-pastel-green text-ink text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
          >
            Aktifkan
          </button>
        )}

        <button
          type="button"
          disabled={isPending}
          onClick={() => setModalMode("delete")}
          className={`${
            mobileLayout ? "min-h-[40px] py-2 px-3" : "px-2.5 py-1"
          } rounded-[8px] border border-danger/40 text-danger text-xs font-semibold hover:opacity-80 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
        >
          Hapus
        </button>
      </div>
      {error && <p className="text-[11px] text-danger">{error}</p>}

      {/* Modal Konfirmasi Turunkan Listing */}
      <ConfirmModal
        open={modalMode === "takedown"}
        onClose={() => setModalMode(null)}
        onConfirm={confirmTakedown}
        loading={isPending}
        variant="warning"
        title="Turunkan Listing dari Publik?"
        confirmLabel="Ya, Turunkan"
        cancelLabel="Batal"
        description={
          <p>
            Barang <strong className="text-ink">&ldquo;{judul}&rdquo;</strong>{" "}
            akan disembunyikan dari beranda, halaman jelajah, dan halaman detail
            publik.
          </p>
        }
      />

      {/* Modal Bahaya Hapus Listing */}
      <ConfirmModal
        open={modalMode === "delete"}
        onClose={() => setModalMode(null)}
        onConfirm={confirmDelete}
        loading={isPending}
        variant="danger"
        title="Hapus Listing Permanen?"
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        description={
          <p>
            Anda akan menghapus listing{" "}
            <strong className="text-ink">&ldquo;{judul}&rdquo;</strong> beserta
            seluruh fotonya dari Pasa Prelove. Tindakan ini tidak dapat
            dibatalkan.
          </p>
        }
      />
    </div>
  );
}

export function AdminSellerButton({
  sellerId,
  nama,
  isActive,
  disabled,
  mobileLayout = false,
}: {
  sellerId: string;
  nama: string;
  isActive: boolean;
  disabled?: boolean;
  mobileLayout?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  function confirmToggle() {
    setError(null);
    startTransition(async () => {
      const res = await adminToggleSellerActiveAction(sellerId, !isActive);
      setModalOpen(false);
      if (!res.ok) setError(res.error ?? "Gagal mengubah status penjual.");
      router.refresh();
    });
  }

  if (disabled) {
    return (
      <span className="inline-block text-xs text-muted">Terlindungi</span>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={isPending}
        onClick={() => setModalOpen(true)}
        className={`${
          mobileLayout ? "w-full min-h-[40px] py-2 px-3" : "px-2.5 py-1"
        } rounded-[8px] text-xs font-semibold disabled:opacity-50 transition-opacity duration-150 cursor-pointer ${
          isActive
            ? "border border-danger/40 text-danger hover:opacity-80"
            : "bg-pastel-green text-ink hover:opacity-90"
        }`}
      >
        {isActive ? "Nonaktifkan" : "Aktifkan"}
      </button>
      {error && <p className="text-[11px] text-danger">{error}</p>}

      <ConfirmModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={confirmToggle}
        loading={isPending}
        variant={isActive ? "danger" : "primary"}
        title={isActive ? "Nonaktifkan Akun Penjual?" : "Aktifkan Kembali Penjual?"}
        confirmLabel={isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
        cancelLabel="Batal"
        description={
          isActive ? (
            <p>
              Akun penjual <strong className="text-ink">&ldquo;{nama}&rdquo;</strong>{" "}
              akan dinonaktifkan dan seluruh listing aktif miliknya otomatis
              diturunkan dari halaman publik.
            </p>
          ) : (
            <p>
              Akun penjual <strong className="text-ink">&ldquo;{nama}&rdquo;</strong>{" "}
              akan diaktifkan kembali di Pasa Prelove.
            </p>
          )
        }
      />
    </div>
  );
}

export function AdminDeleteRatingButton({
  ratingId,
  sellerNama,
  listingJudul,
  mobileLayout = false,
}: {
  ratingId: string;
  sellerNama: string;
  listingJudul?: string;
  mobileLayout?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const res = await adminDeleteRatingAction(ratingId);
      setModalOpen(false);
      if (!res.ok) setError(res.error ?? "Gagal menghapus rating.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={isPending}
        onClick={() => setModalOpen(true)}
        className={`${
          mobileLayout ? "w-full min-h-[40px] py-2 px-3" : "px-2.5 py-1"
        } rounded-[8px] border border-danger/40 text-danger text-xs font-semibold hover:opacity-80 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
      >
        Hapus
      </button>
      {error && <p className="text-[11px] text-danger">{error}</p>}

      <ConfirmModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={confirmDelete}
        loading={isPending}
        variant="danger"
        title="Hapus Rating & Ulasan?"
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        description={
          <p>
            Anda akan menghapus ulasan bintang untuk penjual{" "}
            <strong className="text-ink">&ldquo;{sellerNama}&rdquo;</strong>
            {listingJudul ? (
              <>
                {" "}
                pada barang{" "}
                <strong className="text-ink">&ldquo;{listingJudul}&rdquo;</strong>
              </>
            ) : null}
            . Tindakan ini tidak dapat dibatalkan.
          </p>
        }
      />
    </div>
  );
}
