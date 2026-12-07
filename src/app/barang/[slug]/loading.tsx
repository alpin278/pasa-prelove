export default function DetailBarangLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6 animate-pulse">
      {/* Breadcrumb Skeleton */}
      <div className="h-4 w-52 rounded bg-line" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Galeri Skeleton */}
        <div className="lg:col-span-7 space-y-3">
          <div className="aspect-[4/3] rounded-[20px] bg-surface border border-line" />
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/3] rounded-[10px] bg-line/70"
              />
            ))}
          </div>
        </div>

        {/* Kartu Harga & Penjual Skeleton */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-surface border border-line rounded-[20px] p-5 space-y-4">
            <div className="flex gap-2">
              <div className="h-6 w-24 rounded-full bg-line" />
              <div className="h-6 w-20 rounded-full bg-line" />
            </div>
            <div className="space-y-2">
              <div className="h-9 w-44 rounded bg-line" />
              <div className="h-6 w-full rounded bg-line" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
              <div className="h-4 w-28 rounded bg-line/70" />
              <div className="h-4 w-24 rounded bg-line/70" />
              <div className="h-4 w-28 rounded bg-line/70" />
              <div className="h-4 w-20 rounded bg-line/70" />
            </div>
            <div className="h-12 w-full rounded-[12px] bg-line" />
          </div>

          <div className="bg-surface border border-line rounded-[20px] p-5 flex items-center justify-between gap-3">
            <div className="space-y-2 flex-1">
              <div className="h-3 w-16 rounded bg-line" />
              <div className="h-5 w-40 rounded bg-line" />
              <div className="h-3 w-32 rounded bg-line" />
            </div>
            <div className="h-9 w-24 rounded-[12px] bg-line" />
          </div>
        </div>
      </div>

      {/* Deskripsi Skeleton */}
      <section className="bg-surface border border-line rounded-[20px] p-6 space-y-3">
        <div className="h-6 w-40 rounded bg-line" />
        <div className="h-4 w-full rounded bg-line/70" />
        <div className="h-4 w-5/6 rounded bg-line/70" />
        <div className="h-4 w-2/3 rounded bg-line/70" />
      </section>
    </div>
  );
}
