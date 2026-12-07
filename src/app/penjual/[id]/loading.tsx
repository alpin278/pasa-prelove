export default function ProfilPublikPenjualLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6 animate-pulse">
      {/* Header Profil Skeleton */}
      <section className="bg-surface border border-line rounded-[20px] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-line shrink-0" />
          <div className="space-y-2">
            <div className="h-7 w-48 rounded bg-line" />
            <div className="h-4 w-56 rounded bg-line/70" />
            <div className="h-4 w-36 rounded bg-line/70" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-14 w-24 rounded-[14px] bg-line/70" />
          <div className="h-14 w-24 rounded-[14px] bg-line/70" />
          <div className="h-14 w-24 rounded-[14px] bg-line/70" />
        </div>
      </section>

      {/* Grid Barang Aktif Skeleton */}
      <section className="space-y-4">
        <div className="h-6 w-40 rounded bg-line" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-surface border border-line rounded-[16px] overflow-hidden"
            >
              <div className="aspect-[4/3] bg-line/70" />
              <div className="p-3.5 space-y-2">
                <div className="h-5 w-28 rounded bg-line" />
                <div className="h-4 w-full rounded bg-line" />
                <div className="h-4 w-2/3 rounded bg-line" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ulasan Skeleton */}
      <section className="bg-surface border border-line rounded-[20px] p-6 space-y-3">
        <div className="h-6 w-44 rounded bg-line" />
        <div className="h-20 w-full rounded-[14px] bg-line/60" />
        <div className="h-20 w-full rounded-[14px] bg-line/60" />
      </section>
    </div>
  );
}
