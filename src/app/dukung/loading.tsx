export default function DukungLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-pulse">
      <div className="rounded-[24px] bg-surface border border-line p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-[14px] bg-line shrink-0" />
          <div className="space-y-2">
            <div className="h-7 w-56 rounded bg-line" />
            <div className="h-4 w-72 max-w-full rounded bg-line/70" />
          </div>
        </div>
        <div className="h-12 w-full rounded-[14px] bg-line/60" />
        <div className="h-64 w-full rounded-[16px] bg-line/60" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="h-24 rounded-[14px] bg-line/60" />
          <div className="h-24 rounded-[14px] bg-line/60" />
          <div className="h-24 rounded-[14px] bg-line/60" />
        </div>
      </div>
    </div>
  );
}
