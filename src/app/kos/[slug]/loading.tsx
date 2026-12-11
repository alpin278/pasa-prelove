export default function DetailKosLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8 space-y-6 animate-pulse">
      <div className="h-4 w-48 rounded bg-line/70" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="aspect-[4/3] rounded-[20px] bg-line/60" />
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="aspect-[4/3] rounded-[10px] bg-line/60" />
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-surface border border-line rounded-[20px] p-5 space-y-4">
            <div className="flex gap-2">
              <div className="h-6 w-20 rounded-full bg-line/70" />
              <div className="h-6 w-16 rounded-full bg-line/70" />
            </div>
            <div className="space-y-2">
              <div className="h-9 w-48 rounded bg-line" />
              <div className="h-6 w-full rounded bg-line/80" />
            </div>
            <div className="space-y-2 pt-3 border-t border-line">
              <div className="h-4 w-5/6 rounded bg-line/70" />
              <div className="h-4 w-2/3 rounded bg-line/60" />
            </div>
            <div className="h-11 w-full rounded-[12px] bg-line" />
          </div>
        </div>
      </div>

      <div className="h-[320px] rounded-[20px] bg-line/60" />
    </div>
  );
}
