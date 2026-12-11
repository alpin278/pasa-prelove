"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { compressListingImage } from "@/lib/imageCompression";
import {
  KECAMATAN_PADANG,
  extractPureDigits,
  isValidWhatsapp,
  normalizeWhatsapp,
} from "@/lib/constants";
import {
  KOS_CAMPUSES,
  KOS_FACILITIES,
  KOS_TYPE_OPTIONS,
  MAX_KOS_PHOTOS,
  parseGoogleMapsUrl,
  type KosBathroom,
  type KosElectricity,
  type KosType,
} from "@/lib/kos";
import { resolveKosPhotoUrl } from "@/lib/kosQueries";
import type { KecamatanItem } from "@/lib/types";
import { createKosAction, updateKosAction } from "@/app/actions/kos";
import { CurrencyInput } from "@/components/CurrencyInput";
import { CustomSelect } from "@/components/ui/CustomSelect";

interface PhotoItem {
  id: string;
  storagePath: string;
  previewUrl: string;
  sizeKb?: number;
}

interface KosFormProps {
  mode: "create" | "edit";
  userId: string;
  kecamatanList?: KecamatanItem[];
  defaultKecamatan?: string;
  defaultWhatsapp?: string;
  initialData?: {
    id: string;
    title: string;
    description: string;
    price_monthly: number;
    kos_type: KosType;
    address: string;
    kecamatan: string;
    nearest_campus: string;
    latitude: number | null;
    longitude: number | null;
    google_maps_url: string | null;
    facilities: string[];
    bathroom: KosBathroom;
    electricity: KosElectricity;
    rules: string;
    whatsapp: string;
    photos: string[];
    rooms_total?: number | null;
    rooms_available?: number | null;
  };
}

export function KosForm({
  mode,
  userId,
  kecamatanList,
  defaultKecamatan,
  defaultWhatsapp,
  initialData,
}: KosFormProps) {
  const router = useRouter();
  const kecamatanOptions =
    kecamatanList && kecamatanList.length > 0
      ? kecamatanList
      : KECAMATAN_PADANG.map((k, idx) => ({ id: `kec-${idx}`, ...k }));

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [priceMonthly, setPriceMonthly] = useState(
    initialData?.price_monthly !== undefined
      ? String(initialData.price_monthly)
      : ""
  );
  const [kosType, setKosType] = useState<KosType>(
    initialData?.kos_type ?? "putri"
  );
  const [address, setAddress] = useState(initialData?.address ?? "");
  const [kecamatan, setKecamatan] = useState(
    initialData?.kecamatan ?? defaultKecamatan ?? "Padang Utara"
  );
  const [nearestCampus, setNearestCampus] = useState(
    initialData?.nearest_campus ?? "UNP"
  );
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    initialData?.google_maps_url ?? ""
  );
  const [latitude, setLatitude] = useState<number | null>(
    initialData?.latitude ?? null
  );
  const [longitude, setLongitude] = useState<number | null>(
    initialData?.longitude ?? null
  );
  const [facilities, setFacilities] = useState<string[]>(
    initialData?.facilities ?? []
  );
  const [bathroom, setBathroom] = useState<KosBathroom>(
    initialData?.bathroom ?? "luar"
  );
  const [electricity, setElectricity] = useState<KosElectricity>(
    initialData?.electricity ?? "termasuk"
  );
  const [rules, setRules] = useState(initialData?.rules ?? "");
  const [whatsapp, setWhatsapp] = useState(
    initialData?.whatsapp ?? defaultWhatsapp ?? ""
  );
  const [roomsTotal, setRoomsTotal] = useState(
    initialData?.rooms_total !== null && initialData?.rooms_total !== undefined
      ? String(initialData.rooms_total)
      : ""
  );
  const [roomsAvailable, setRoomsAvailable] = useState(
    initialData?.rooms_available !== null &&
      initialData?.rooms_available !== undefined
      ? String(initialData.rooms_available)
      : ""
  );

  const [photos, setPhotos] = useState<PhotoItem[]>(
    (initialData?.photos ?? []).map((p, idx) => ({
      id: `existing-${idx}`,
      storagePath: p,
      previewUrl: resolveKosPhotoUrl(p),
    }))
  );

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggleFacility(key: string) {
    setFacilities((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  function handleCheckMapsUrl() {
    setMapNotice(null);
    if (!googleMapsUrl.trim()) {
      setMapNotice("Tempelkan tautan Google Maps terlebih dahulu.");
      return;
    }

    const parsed = parseGoogleMapsUrl(googleMapsUrl);
    if (parsed) {
      setLatitude(parsed.lat);
      setLongitude(parsed.lng);
      setMapNotice(
        `Koordinat berhasil terbaca: ${parsed.lat.toFixed(6)}, ${parsed.lng.toFixed(6)}`
      );
    } else {
      setMapNotice(
        "Koordinat tidak ditemukan di tautan tersebut. Anda bisa memakai tombol Gunakan Lokasi Saya atau biarkan peta memakai alamat."
      );
    }
  }

  function handleUseMyLocation() {
    setMapNotice(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMapNotice("Peramban Anda tidak mendukung fitur geolokasi.");
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setMapNotice(`Lokasi berhasil diambil: ${lat}, ${lng}`);
        setGeoLoading(false);
      },
      (err) => {
        setMapNotice(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan izin lokasi di peramban Anda."
            : "Gagal mengambil lokasi perangkat saat ini."
        );
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (selected.length === 0) return;

    setError(null);
    setUploadNotice(null);

    const remainingSlots = MAX_KOS_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setError(`Maksimal ${MAX_KOS_PHOTOS} foto per kos.`);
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
        const storagePath = `kos/${userId}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("listing-images")
          .upload(storagePath, compressed.file, {
            contentType: compressed.file.type,
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`Gagal unggah foto: ${uploadError.message}`);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("listing-images").getPublicUrl(storagePath);

        uploadedItems.push({
          id: storagePath,
          storagePath,
          previewUrl: publicUrl,
          sizeKb: Math.round(compressed.compressedSize / 1024),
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

    if (title.trim().length < 3) {
      setError("Judul kos wajib diisi (minimal 3 karakter).");
      return;
    }

    const purePrice = extractPureDigits(priceMonthly);
    const parsedPrice = Number(purePrice);
    if (!purePrice || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Harga sewa per bulan wajib diisi dan lebih dari 0.");
      return;
    }

    if (address.trim().length < 5) {
      setError("Alamat lengkap kos wajib diisi (minimal 5 karakter).");
      return;
    }

    if (!kecamatan) {
      setError("Kecamatan wajib dipilih.");
      return;
    }

    const parsedRoomsTotal =
      roomsTotal.trim() === "" ? null : Number(roomsTotal);
    const parsedRoomsAvailable =
      roomsAvailable.trim() === "" ? null : Number(roomsAvailable);
    if (
      parsedRoomsTotal !== null &&
      (!Number.isInteger(parsedRoomsTotal) || parsedRoomsTotal < 1)
    ) {
      setError("Jumlah kamar total minimal 1, atau kosongkan bila belum tahu.");
      return;
    }
    if (
      parsedRoomsAvailable !== null &&
      (!Number.isInteger(parsedRoomsAvailable) || parsedRoomsAvailable < 0)
    ) {
      setError("Sisa kamar kosong tidak boleh negatif.");
      return;
    }
    if (
      parsedRoomsTotal !== null &&
      parsedRoomsAvailable !== null &&
      parsedRoomsAvailable > parsedRoomsTotal
    ) {
      setError("Sisa kamar kosong tidak boleh melebihi jumlah kamar total.");
      return;
    }

    const normalizedWa = normalizeWhatsapp(whatsapp);
    if (!isValidWhatsapp(normalizedWa)) {
      setError(
        "Nomor WhatsApp wajib diisi dengan format valid (contoh: 081234567890)."
      );
      return;
    }

    if (photos.length === 0) {
      setError("Unggah minimal 1 foto kos.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        price_monthly: parsedPrice,
        kos_type: kosType,
        address: address.trim(),
        kecamatan,
        nearest_campus: nearestCampus,
        latitude,
        longitude,
        google_maps_url: googleMapsUrl.trim() || null,
        facilities,
        bathroom,
        electricity,
        rules: rules.trim(),
        whatsapp: normalizedWa,
        photos: photos.map((p) => p.storagePath),
        roomsTotal: parsedRoomsTotal,
        roomsAvailable: parsedRoomsAvailable,
      };

      const result =
        mode === "create"
          ? await createKosAction(payload)
          : await updateKosAction(initialData!.id, payload);

      if (!result.ok) {
        setError(result.error ?? "Gagal menyimpan info kos.");
        return;
      }

      router.push("/dashboard/kos");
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
        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
          <label
            htmlFor="kos-photo-upload"
            className="block text-sm font-semibold text-ink"
          >
            Foto Kos ({photos.length}/{MAX_KOS_PHOTOS}) *
          </label>
          <span className="text-xs text-muted">
            Otomatis dikompresi &lt; 300 KB. Foto pertama menjadi sampul.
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
                  src={photo.previewUrl}
                  alt={`Foto kos ${index + 1}`}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  loading="lazy"
                  className="object-cover"
                />
              </div>

              {index === 0 && (
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-semibold">
                  Sampul
                </span>
              )}

              <div className="p-1.5 flex items-center justify-between gap-1 bg-surface border-t border-line">
                {index > 0 ? (
                  <button
                    type="button"
                    onClick={() => movePhotoAsCover(index)}
                    className="text-[11px] font-semibold text-brand-700 hover:underline cursor-pointer"
                  >
                    Jadikan Sampul
                  </button>
                ) : (
                  <span className="text-[10px] text-muted">
                    {photo.sizeKb ? `${photo.sizeKb} KB` : "Utama"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  aria-label={`Hapus foto ${index + 1}`}
                  className="text-xs text-danger hover:opacity-80 cursor-pointer"
                >
                  <i className="bi bi-trash" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}

          {photos.length < MAX_KOS_PHOTOS && (
            <label
              htmlFor="kos-photo-upload"
              className={`aspect-[4/3] rounded-[12px] border-2 border-dashed border-line bg-page hover:border-brand-500 flex flex-col items-center justify-center gap-1.5 text-muted hover:text-brand-700 cursor-pointer transition-colors duration-150 ${
                uploading ? "opacity-60 pointer-events-none" : ""
              }`}
            >
              <i className="bi bi-camera text-2xl" aria-hidden="true" />
              <span className="text-xs font-semibold">
                {uploading ? "Mengunggah..." : "Tambah Foto"}
              </span>
              <input
                id="kos-photo-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={handleFileSelect}
                className="sr-only"
              />
            </label>
          )}
        </div>

        {uploadNotice && (
          <p className="text-xs text-brand-700 mt-2">{uploadNotice}</p>
        )}
      </div>

      {/* Judul & Tipe */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <label
            htmlFor="kos-title"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Nama / Judul Kos *
          </label>
          <input
            id="kos-title"
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Kos Putri Melati Dekat Gerbang UNP"
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink mb-1">
            Tipe Kos *
          </label>
          <CustomSelect
            value={kosType}
            onChange={(val) => setKosType(val as KosType)}
            triggerBg="surface"
            size="md"
            options={KOS_TYPE_OPTIONS.map((opt) => ({
              value: opt.value,
              label: `Kos ${opt.label}`,
              icon: opt.icon,
            }))}
          />
        </div>
      </div>

      {/* Harga & WhatsApp */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="kos-price"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Harga Sewa per Bulan *
          </label>
          <CurrencyInput
            id="kos-price"
            value={priceMonthly}
            onChange={setPriceMonthly}
            placeholder="750.000"
            required
          />
        </div>

        <div>
          <label
            htmlFor="kos-wa"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Nomor WhatsApp Pemilik *
          </label>
          <input
            id="kos-wa"
            type="tel"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="081234567890"
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <p className="text-[11px] text-muted mt-1">
            Otomatis dinormalisasi ke format 62 saat disimpan.
          </p>
        </div>
      </div>

      {/* Ketersediaan Kamar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="kos-rooms-total"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Jumlah Kamar (Total)
          </label>
          <input
            id="kos-rooms-total"
            type="number"
            min={1}
            inputMode="numeric"
            value={roomsTotal}
            onChange={(e) => setRoomsTotal(e.target.value)}
            placeholder="Contoh: 12"
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <p className="text-[11px] text-muted mt-1">
            Total kamar yang disewakan. Kosongkan bila belum tahu.
          </p>
        </div>

        <div>
          <label
            htmlFor="kos-rooms-available"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Sisa Kamar Kosong
          </label>
          <input
            id="kos-rooms-available"
            type="number"
            min={0}
            inputMode="numeric"
            value={roomsAvailable}
            onChange={(e) => setRoomsAvailable(e.target.value)}
            placeholder="Contoh: 3"
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <p className="text-[11px] text-muted mt-1">
            Kamar yang masih kosong saat ini. Status menjadi Penuh otomatis
            bila 0, dan bisa diubah cepat dari dashboard.
          </p>
        </div>
      </div>

      {/* Kecamatan & Kampus Terdekat */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-ink mb-1">
            Kecamatan *
          </label>
          <CustomSelect
            value={kecamatan}
            onChange={setKecamatan}
            triggerBg="surface"
            size="md"
            defaultIcon="bi-geo-alt"
            options={kecamatanOptions.map((k) => ({
              value: k.nama,
              label: k.nama,
              icon: "bi-geo-alt",
            }))}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink mb-1">
            Kampus Terdekat
          </label>
          <CustomSelect
            value={nearestCampus}
            onChange={setNearestCampus}
            triggerBg="surface"
            size="md"
            defaultIcon="bi-mortarboard"
            options={KOS_CAMPUSES.map((c) => ({
              value: c.value,
              label: c.label,
              icon: "bi-mortarboard",
            }))}
          />
        </div>
      </div>

      {/* Alamat */}
      <div>
        <label
          htmlFor="kos-address"
          className="block text-sm font-semibold text-ink mb-1"
        >
          Alamat Lengkap *
        </label>
        <input
          id="kos-address"
          type="text"
          required
          minLength={5}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Contoh: Jl. Prof. Dr. Hamka Gang Melati No. 12, Air Tawar Barat"
          className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Tautan Google Maps & Koordinat */}
      <div className="rounded-[16px] bg-page border border-line p-4 space-y-3">
        <div>
          <label
            htmlFor="kos-maps-url"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Tautan Google Maps (Opsional)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="kos-maps-url"
              type="url"
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder="https://www.google.com/maps/@-0.8975,100.3504,17z"
              className="flex-1 px-3.5 py-2 rounded-[12px] bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="button"
              onClick={handleCheckMapsUrl}
              className="px-4 py-2 rounded-[12px] border border-brand-500 text-brand-700 text-xs sm:text-sm font-semibold hover:bg-pastel-teal/50 shrink-0 cursor-pointer"
            >
              <i className="bi bi-search mr-1.5" aria-hidden="true" />
              Periksa Tautan
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={geoLoading}
            onClick={handleUseMyLocation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-surface border border-line text-xs font-semibold text-ink hover:border-brand-500 disabled:opacity-50 cursor-pointer"
          >
            <i className="bi bi-crosshair text-brand-700" aria-hidden="true" />
            <span>
              {geoLoading ? "Mengambil lokasi..." : "Gunakan Lokasi Saya"}
            </span>
          </button>

          {latitude !== null && longitude !== null && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-pastel-teal text-brand-700 text-xs font-semibold">
              <i className="bi bi-geo-alt-fill" aria-hidden="true" />
              <span className="tabular-nums">
                {latitude.toFixed(6)}, {longitude.toFixed(6)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setLatitude(null);
                  setLongitude(null);
                  setMapNotice(null);
                }}
                aria-label="Hapus koordinat"
                className="text-brand-700 hover:text-danger cursor-pointer"
              >
                <i className="bi bi-x-lg text-[10px]" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {mapNotice && <p className="text-xs text-muted">{mapNotice}</p>}
      </div>

      {/* Kamar Mandi & Listrik */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-ink mb-1">
            Kamar Mandi
          </label>
          <CustomSelect
            value={bathroom}
            onChange={(val) => setBathroom(val as KosBathroom)}
            triggerBg="surface"
            size="md"
            defaultIcon="bi-droplet"
            options={[
              { value: "dalam", label: "Kamar Mandi Dalam", icon: "bi-droplet" },
              { value: "luar", label: "Kamar Mandi Luar", icon: "bi-droplet" },
            ]}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink mb-1">
            Listrik
          </label>
          <CustomSelect
            value={electricity}
            onChange={(val) => setElectricity(val as KosElectricity)}
            triggerBg="surface"
            size="md"
            defaultIcon="bi-lightning-charge"
            options={[
              {
                value: "termasuk",
                label: "Termasuk Biaya Sewa",
                icon: "bi-lightning-charge",
              },
              {
                value: "token",
                label: "Token Sendiri",
                icon: "bi-lightning-charge",
              },
            ]}
          />
        </div>
      </div>

      {/* Fasilitas */}
      <div>
        <p className="block text-sm font-semibold text-ink mb-2">
          Fasilitas Kos
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {KOS_FACILITIES.map((fac) => {
            const checked = facilities.includes(fac.key);
            return (
              <label
                key={fac.key}
                className={`flex items-center gap-2 px-3 py-2 rounded-[12px] border text-xs font-semibold cursor-pointer transition-colors duration-150 ${
                  checked
                    ? "bg-pastel-teal border-brand-500 text-brand-700"
                    : "bg-surface border-line text-ink hover:border-brand-500/60"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleFacility(fac.key)}
                  className="sr-only"
                />
                <i className={`bi ${fac.icon}`} aria-hidden="true" />
                <span className="truncate">{fac.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Deskripsi & Aturan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="kos-desc"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Deskripsi Kos
          </label>
          <textarea
            id="kos-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ceritakan ukuran kamar, lingkungan sekitar, akses jalan, jarak ke kampus..."
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div>
          <label
            htmlFor="kos-rules"
            className="block text-sm font-semibold text-ink mb-1"
          >
            Aturan Kos
          </label>
          <textarea
            id="kos-rules"
            rows={4}
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            placeholder="Contoh: Jam malam pukul 22.00 WIB, tamu lawan jenis dilarang masuk kamar, jaga kebersihan..."
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Tombol Aksi */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-line">
        <button
          type="button"
          onClick={() => router.push("/dashboard/kos")}
          className="px-4 py-2.5 rounded-[12px] border border-line text-sm font-semibold text-ink hover:opacity-80 cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting || uploading}
          className="px-6 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold disabled:opacity-50 transition-opacity duration-150 cursor-pointer"
        >
          {submitting
            ? "Menyimpan..."
            : mode === "create"
            ? "Tayangkan Info Kos"
            : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}
