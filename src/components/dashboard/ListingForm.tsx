"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { compressListingImage } from "@/lib/imageCompression";
import {
  KECAMATAN_PADANG,
  KONDISI_OPTIONS,
  MAX_LISTING_IMAGES,
  extractPureDigits,
  type Kondisi,
} from "@/lib/constants";
import type { Category, KecamatanItem } from "@/lib/types";
import {
  createListingAction,
  updateListingAction,
} from "@/app/actions/listings";
import { CurrencyInput } from "@/components/CurrencyInput";

interface PhotoItem {
  id: string;
  url: string;
  sizeKb?: number;
  originalSizeKb?: number;
}

interface ListingFormProps {
  mode: "create" | "edit";
  userId: string;
  categories: Category[];
  kecamatanList?: KecamatanItem[];
  defaultKecamatan?: string;
  initialData?: {
    id: string;
    judul: string;
    category_id: string;
    harga: number;
    bisa_nego: boolean;
    kondisi: Kondisi;
    kecamatan: string;
    deskripsi: string;
    imageUrls: string[];
  };
}

export function ListingForm({
  mode,
  userId,
  categories,
  kecamatanList,
  defaultKecamatan,
  initialData,
}: ListingFormProps) {
  const router = useRouter();
  const kecamatanOptions =
    kecamatanList && kecamatanList.length > 0
      ? kecamatanList
      : KECAMATAN_PADANG.map((k, idx) => ({ id: `kec-${idx}`, ...k }));

  const [judul, setJudul] = useState(initialData?.judul ?? "");
  const [categoryId, setCategoryId] = useState(
    initialData?.category_id ?? categories[0]?.id ?? ""
  );
  const [harga, setHarga] = useState(
    initialData?.harga !== undefined ? String(initialData.harga) : ""
  );
  const [bisaNego, setBisaNego] = useState(initialData?.bisa_nego ?? true);
  const [kondisi, setKondisi] = useState<Kondisi>(
    initialData?.kondisi ?? "Bekas Baik"
  );
  const [kecamatan, setKecamatan] = useState(
    initialData?.kecamatan ?? defaultKecamatan ?? "Padang Barat"
  );
  const [deskripsi, setDeskripsi] = useState(initialData?.deskripsi ?? "");

  const [photos, setPhotos] = useState<PhotoItem[]>(
    (initialData?.imageUrls ?? []).map((url, idx) => ({
      id: `existing-${idx}`,
      url,
    }))
  );
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (selected.length === 0) return;

    setError(null);
    setUploadNotice(null);

    const remainingSlots = MAX_LISTING_IMAGES - photos.length;
    if (remainingSlots <= 0) {
      setError(`Maksimal ${MAX_LISTING_IMAGES} foto per listing.`);
      return;
    }

    const filesToProcess = selected.slice(0, remainingSlots);
    setUploading(true);

    try {
      const supabase = createClient();
      const uploadedItems: PhotoItem[] = [];

      for (let i = 0; i < filesToProcess.length; i++) {
        const rawFile = filesToProcess[i];
        setUploadNotice(
          `Mengompresi & mengunggah foto ${i + 1} dari ${filesToProcess.length}...`
        );

        const compressed = await compressListingImage(rawFile);
        const ext = compressed.file.type === "image/webp" ? "webp" : "jpg";
        const filePath = `${userId}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("listing-images")
          .upload(filePath, compressed.file, {
            contentType: compressed.file.type,
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`Gagal unggah foto: ${uploadError.message}`);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("listing-images").getPublicUrl(filePath);

        uploadedItems.push({
          id: filePath,
          url: publicUrl,
          sizeKb: Math.round(compressed.compressedSize / 1024),
          originalSizeKb: Math.round(compressed.originalSize / 1024),
        });
      }

      setPhotos((prev) => [...prev, ...uploadedItems]);
      setUploadNotice(
        `${uploadedItems.length} foto berhasil dikompresi (< 300 KB) dan diunggah.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi galat saat mengunggah foto."
      );
    } finally {
      setUploading(false);
    }
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  }

  function movePhotoAsCover(index: number) {
    if (index === 0) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const pureHarga = extractPureDigits(harga);
    const parsedHarga = Number(pureHarga);
    if (!pureHarga || !Number.isFinite(parsedHarga) || parsedHarga < 0) {
      setError("Harga dalam Rupiah wajib diisi dengan angka valid.");
      return;
    }

    if (photos.length === 0) {
      setError("Unggah minimal 1 foto barang.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        judul,
        category_id: categoryId,
        harga: parsedHarga,
        bisa_nego: bisaNego,
        kondisi,
        kecamatan,
        deskripsi,
        imageUrls: photos.map((p) => p.url),
      };

      const result =
        mode === "create"
          ? await createListingAction(payload)
          : await updateListingAction(initialData!.id, payload);

      if (!result.ok) {
        setError(result.error ?? "Gagal menyimpan barang.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi galat saat menyimpan."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-[12px] bg-danger/10 border border-danger/30 text-danger text-sm">
          {error}
        </div>
      )}

      {/* Bagian Foto */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor="photo-upload"
            className="block text-sm font-semibold text-ink"
          >
            Foto Barang ({photos.length}/{MAX_LISTING_IMAGES})
          </label>
          <span className="text-xs text-muted">
            Otomatis dikompresi di bawah 300 KB. Foto pertama jadi sampul.
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
          {photos.map((photo, index) => (
            <div
              key={photo.id}
              className="relative border border-line rounded-[12px] overflow-hidden bg-page"
            >
              <div className="relative w-full aspect-[4/3]">
                <Image
                  src={photo.url}
                  alt={`Foto ${index + 1}`}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  loading="lazy"
                  className="object-cover"
                />
              </div>
              {index === 0 && (
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-brand-600 text-white text-[11px] font-semibold">
                  Sampul
                </span>
              )}
              {photo.sizeKb !== undefined && (
                <span className="absolute bottom-9 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] tabular-nums">
                  {photo.sizeKb} KB
                </span>
              )}
              <div className="p-1.5 flex items-center justify-between gap-1 bg-surface border-t border-line">
                {index > 0 ? (
                  <button
                    type="button"
                    onClick={() => movePhotoAsCover(index)}
                    className="text-xs text-brand-700 hover:underline cursor-pointer"
                  >
                    Jadikan sampul
                  </button>
                ) : (
                  <span className="text-xs text-muted">Utama</span>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  aria-label="Hapus foto"
                  className="text-xs text-danger hover:underline cursor-pointer"
                >
                  <i className="bi bi-trash" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}

          {photos.length < MAX_LISTING_IMAGES && (
            <label
              htmlFor="photo-upload"
              className="flex flex-col items-center justify-center aspect-[4/3] border-2 border-dashed border-line rounded-[12px] text-center p-3 cursor-pointer hover:border-brand-500 hover:opacity-90 transition-opacity duration-150"
            >
              <i
                className="bi bi-camera text-2xl text-brand-600 mb-1"
                aria-hidden="true"
              />
              <span className="text-xs font-medium text-ink">
                {uploading ? "Mengunggah..." : "Tambah Foto"}
              </span>
              <span className="text-[11px] text-muted">JPG, PNG, WebP</span>
              <input
                id="photo-upload"
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>
          )}
        </div>

        {uploadNotice && (
          <p className="text-xs text-brand-700 mt-2">{uploadNotice}</p>
        )}
      </div>

      {/* Judul */}
      <div>
        <label htmlFor="judul" className="block text-sm font-semibold text-ink mb-1">
          Judul Barang
        </label>
        <input
          id="judul"
          type="text"
          required
          minLength={3}
          maxLength={120}
          value={judul}
          onChange={(e) => setJudul(e.target.value)}
          placeholder="Contoh: iPhone 11 128GB Mulus Fullset"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Kategori & Kecamatan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="category_id"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Kategori
          </label>
          <select
            id="category_id"
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="" disabled>
              Pilih kategori...
            </option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nama}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="kecamatan"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Kecamatan (Kota Padang)
          </label>
          <select
            id="kecamatan"
            required
            value={kecamatan}
            onChange={(e) => setKecamatan(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {kecamatanOptions.map((kec) => (
              <option key={kec.slug} value={kec.nama}>
                {kec.nama}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Harga Terformat Otomatis & Kondisi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="harga"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Harga (Rupiah)
          </label>
          <CurrencyInput
            id="harga"
            name="harga"
            value={harga}
            onChange={setHarga}
            placeholder="1.000.000"
            required
          />
          <p className="text-xs text-muted mt-1">
            Tampil terformat otomatis saat diketik, tersimpan sebagai angka murni.
          </p>
        </div>

        <div>
          <label
            htmlFor="kondisi"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Kondisi Barang
          </label>
          <select
            id="kondisi"
            required
            value={kondisi}
            onChange={(e) => setKondisi(e.target.value as Kondisi)}
            className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {KONDISI_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <input
          id="bisa_nego"
          type="checkbox"
          checked={bisaNego}
          onChange={(e) => setBisaNego(e.target.checked)}
          className="w-4 h-4 accent-brand-600 rounded"
        />
        <label htmlFor="bisa_nego" className="text-sm font-medium text-ink">
          Harga bisa dinego
        </label>
      </div>

      {/* Deskripsi */}
      <div>
        <label
          htmlFor="deskripsi"
          className="block text-sm font-semibold text-ink mb-1"
        >
          Deskripsi Barang
        </label>
        <textarea
          id="deskripsi"
          rows={5}
          required
          minLength={5}
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          placeholder="Jelaskan kondisi barang, kelengkapan, minus (jika ada), dan area COD yang disarankan di Kota Padang."
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting || uploading}
          className="px-5 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white font-semibold transition-[transform,opacity] duration-150 cursor-pointer"
        >
          {submitting
            ? "Menyimpan..."
            : mode === "create"
            ? "Tayangkan Sekarang"
            : "Simpan Perubahan"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2.5 rounded-[12px] border border-line text-sm font-medium text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
