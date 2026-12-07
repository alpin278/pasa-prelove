export default function DashboardProfilLoading() {
  return (
    <div className="bg-surface border border-line rounded-[20px] p-6 space-y-5 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-44 rounded bg-line" />
        <div className="h-4 w-80 max-w-full rounded bg-line/70" />
      </div>
      <div className="space-y-4 max-w-lg">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="space-y-1.5">
            <div className="h-4 w-36 rounded bg-line" />
            <div className="h-11 w-full rounded-[12px] bg-line/70" />
          </div>
        ))}
        <div className="h-11 w-36 rounded-[12px] bg-line" />
      </div>
    </div>
  );
}
