"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { usePreserveScrollOnChange } from "@/components/usePreserveScroll";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  KOS_CAMPUSES,
  KOS_FACILITIES,
  KOS_MAX_PRICE_OPTIONS,
  KOS_SORT_OPTIONS,
  KOS_TYPE_OPTIONS,
} from "@/lib/kos";
import type { KecamatanItem } from "@/lib/types";
import { getKelurahanByKecamatan } from "@/lib/constants";

interface KosFilterBarProps {
  kecamatanList: KecamatanItem[];
  initialFilters: {
    tipe: string;
    kecamatan: string;
    kelurahan: string;
    kampus: string;
    maxHarga: string;
    fasilitas: string[];
    urutan: string;
    onlyAvailable: boolean;
  };
}

export function KosFilterBar({
  kecamatanList,
  initialFilters,
}: KosFilterBarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const captureScroll = usePreserveScrollOnChange(
    JSON.stringify(initialFilters)
  );

  const [tipe, setTipe] = useState(initialFilters.tipe);
  const [kecamatan, setKecamatan] = useState(initialFilters.kecamatan);
  const [kelurahan, setKelurahan] = useState(initialFilters.kelurahan);
  const kelurahanOptions = getKelurahanByKecamatan(kecamatan);
  const [kampus, setKampus] = useState(initialFilters.kampus);
  const [maxHarga, setMaxHarga] = useState(initialFilters.maxHarga);
  const [urutan, setUrutan] = useState(initialFilters.urutan || "terbaru");
  const [fasilitas, setFasilitas] = useState<string[]>(
    initialFilters.fasilitas
  );
  const [showAllFacilities, setShowAllFacilities] = useState(false);
  const [onlyAvailable, setOnlyAvailable] = useState(
    initialFilters.onlyAvailable
  );

  // Sinkronkan state saat URL berubah dari luar, misalnya tombol back,
  // supaya chip dan pilihan yang tampil selalu sama dengan hasil daftarnya.
  const fasilitasKey = initialFilters.fasilitas.join(",");
  useEffect(() => {
    setTipe(initialFilters.tipe);
    setKecamatan(initialFilters.kecamatan);
    setKelurahan(initialFilters.kelurahan);
    setKampus(initialFilters.kampus);
    setMaxHarga(initialFilters.maxHarga);
    setUrutan(initialFilters.urutan || "terbaru");
    setFasilitas(fasilitasKey ? fasilitasKey.split(",") : []);
    setOnlyAvailable(initialFilters.onlyAvailable);
  }, [
    initialFilters.tipe,
    initialFilters.kecamatan,
    initialFilters.kelurahan,
    initialFilters.kampus,
    initialFilters.maxHarga,
    initialFilters.urutan,
    initialFilters.onlyAvailable,
    fasilitasKey,
  ]);

  function pushFilters(next: {
    tipe: string;
    kecamatan: string;
    kelurahan: string;
    kampus: string;
    maxHarga: string;
    fasilitas: string[];
    urutan: string;
    onlyAvailable: boolean;
  }) {
    const params = new URLSearchParams();
    if (next.tipe) params.set("tipe", next.tipe);
    if (next.kecamatan) params.set("kecamatan", next.kecamatan);
    if (next.kelurahan) params.set("kelurahan", next.kelurahan);
    if (next.kampus) params.set("kampus", next.kampus);
    if (next.maxHarga) params.set("maxHarga", next.maxHarga);
    if (next.fasilitas.length > 0) {
      params.set("fasilitas", next.fasilitas.join(","));
    }
    if (next.urutan && next.urutan !== "terbaru") {
      params.set("urutan", next.urutan);
    }
    if (!next.onlyAvailable) {
      params.set("tersedia", "0");
    }

    const qs = params.toString();
    captureScroll();
    startTransition(() => {
      router.push(qs ? `/kos?${qs}` : "/kos", { scroll: false });
    });
  }

  function handleSelectChange(
    key: "tipe" | "kecamatan" | "kelurahan" | "kampus" | "maxHarga" | "urutan",
    val: string
  ) {
    const next = {
      tipe,
      kecamatan,
      kelurahan,
      kampus,
      maxHarga,
      fasilitas,
      urutan,
      onlyAvailable,
      [key]: val,
    };
    if (key === "tipe") setTipe(val);
    if (key === "kecamatan") {
      setKecamatan(val);
      setKelurahan("");
      next.kelurahan = "";
    }
    if (key === "kelurahan") setKelurahan(val);
    if (key === "kampus") setKampus(val);
    if (key === "maxHarga") setMaxHarga(val);
    if (key === "urutan") setUrutan(val);
    pushFilters(next);
  }

  function toggleFacility(facKey: string) {
    const nextFac = fasilitas.includes(facKey)
      ? fasilitas.filter((k) => k !== facKey)
      : [...fasilitas, facKey];
    setFasilitas(nextFac);
    pushFilters({
      tipe,
      kecamatan,
      kelurahan,
      kampus,
      maxHarga,
      fasilitas: nextFac,
      urutan,
      onlyAvailable,
    });
  }

  function toggleOnlyAvailable(checked: boolean) {
    setOnlyAvailable(checked);
    pushFilters({
      tipe,
      kecamatan,
      kelurahan,
      kampus,
      maxHarga,
      fasilitas,
      urutan,
      onlyAvailable: checked,
    });
  }

  function resetAll() {
    setTipe("");
    setKecamatan("");
    setKelurahan("");
    setKampus("");
    setMaxHarga("");
    setUrutan("terbaru");
    setFasilitas([]);
    setOnlyAvailable(true);
    captureScroll();
    startTransition(() => {
      router.push("/kos", { scroll: false });
    });
  }

  const hasActiveFilter = Boolean(
    tipe ||
      kecamatan ||
      kelurahan ||
      kampus ||
      maxHarga ||
      fasilitas.length > 0 ||
      !onlyAvailable ||
      (urutan && urutan !== "terbaru")
  );

  const visibleFacilities = showAllFacilities
    ? KOS_FACILITIES
    : KOS_FACILITIES.slice(0, 8);

  return (
    <section
      aria-label="Saringan Info Kos"
      className={`rounded-[20px] bg-surface border border-line p-4 md:p-5 space-y-4 transition-opacity duration-150 ${
        isPending ? "opacity-75" : "opacity-100"
      }`}
    >
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <div>
          <label className="block text-xs font-semibold text-muted mb-1">
            Tipe Kos
          </label>
          <CustomSelect
            className="[&_button]:px-2 [&_button]:text-[13px] sm:[&_button]:px-3 sm:[&_button]:text-sm"
            value={tipe}
            onChange={(val) => handleSelectChange("tipe", val)}
            placeholder="Semua Tipe"
            defaultIcon="bi-house-door"
            options={[
              { value: "", label: "Semua Tipe", icon: "bi-house-door" },
              ...KOS_TYPE_OPTIONS.map((opt) => ({
                value: opt.value,
                label: `Kos ${opt.label}`,
                icon: opt.icon,
              })),
            ]}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted mb-1">
            Harga Maksimum
          </label>
          <CustomSelect
            className="[&_button]:px-2 [&_button]:text-[13px] sm:[&_button]:px-3 sm:[&_button]:text-sm"
            value={maxHarga}
            onChange={(val) => handleSelectChange("maxHarga", val)}
            placeholder="Semua Harga"
            defaultIcon="bi-cash"
            options={KOS_MAX_PRICE_OPTIONS.map((opt) => ({
              value: opt.value,
              label: opt.label,
              icon: "bi-cash",
            }))}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted mb-1">
            Kecamatan
          </label>
          <CustomSelect
            className="[&_button]:px-2 [&_button]:text-[13px] sm:[&_button]:px-3 sm:[&_button]:text-sm"
            value={kecamatan}
            onChange={(val) => handleSelectChange("kecamatan", val)}
            placeholder="Semua"
            defaultIcon="bi-geo-alt"
            options={[
              { value: "", label: "Semua", icon: "bi-geo-alt" },
              ...kecamatanList.map((k) => ({
                value: k.nama,
                label: k.nama,
                icon: "bi-geo-alt",
              })),
            ]}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted mb-1">
            Kelurahan
          </label>
          <CustomSelect
            className="[&_button]:px-2 [&_button]:text-[13px] sm:[&_button]:px-3 sm:[&_button]:text-sm"
            value={kelurahan}
            onChange={(val) => handleSelectChange("kelurahan", val)}
            placeholder={
              kecamatan ? "Semua" : "Pilih kecamatan"
            }
            defaultIcon="bi-pin-map"
            options={[
              { value: "", label: "Semua", icon: "bi-pin-map" },
              ...kelurahanOptions.map((nama) => ({
                value: nama,
                label: nama,
                icon: "bi-pin-map",
              })),
            ]}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted mb-1">
            Kampus Terdekat
          </label>
          <CustomSelect
            className="[&_button]:px-2 [&_button]:text-[13px] sm:[&_button]:px-3 sm:[&_button]:text-sm"
            value={kampus}
            onChange={(val) => handleSelectChange("kampus", val)}
            placeholder="Semua"
            defaultIcon="bi-mortarboard"
            options={[
              { value: "", label: "Semua", icon: "bi-mortarboard" },
              ...KOS_CAMPUSES.map((c) => ({
                value: c.value,
                label: c.label,
                icon: "bi-mortarboard",
              })),
            ]}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted mb-1">
            Urutkan
          </label>
          <CustomSelect
            className="[&_button]:px-2 [&_button]:text-[13px] sm:[&_button]:px-3 sm:[&_button]:text-sm"
            value={urutan}
            onChange={(val) => handleSelectChange("urutan", val)}
            defaultIcon="bi-arrow-down-up"
            options={KOS_SORT_OPTIONS.map((opt) => ({
              value: opt.value,
              label: opt.label,
              icon: opt.icon,
            }))}
          />
        </div>
      </div>

      {/* Ketersediaan kamar */}
      <label className="flex items-center gap-2.5 cursor-pointer select-none w-fit">
        <input
          type="checkbox"
          checked={onlyAvailable}
          onChange={(e) => toggleOnlyAvailable(e.target.checked)}
          className="w-4 h-4 rounded accent-[#3AA3AE] cursor-pointer"
        />
        <span className="text-sm font-semibold text-ink">
          Hanya kamar tersedia
        </span>
        <span className="text-xs text-muted">Kos penuh disembunyikan</span>
      </label>

      {/* Fasilitas multi-pilih */}
      <div className="space-y-2 pt-2 border-t border-line/70">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted">
            Fasilitas
            {fasilitas.length > 0 ? ` (${fasilitas.length} dipilih)` : ""}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAllFacilities((prev) => !prev)}
              className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
            >
              {showAllFacilities ? "Ringkas" : "Lihat semua fasilitas"}
            </button>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAll}
                className="text-xs font-semibold text-danger hover:underline cursor-pointer"
              >
                Atur Ulang
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {visibleFacilities.map((fac) => {
            const active = fasilitas.includes(fac.key);
            return (
              <button
                key={fac.key}
                type="button"
                onClick={() => toggleFacility(fac.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-full text-xs font-semibold border transition-colors duration-150 cursor-pointer ${
                  active
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-page text-ink border-line hover:border-brand-500"
                }`}
              >
                <i className={`bi ${fac.icon}`} aria-hidden="true" />
                <span>{fac.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
