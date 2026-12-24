export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2.5 px-4 sm:px-6">
        <img src="/favicon.svg" alt="" className="size-6" />
        <span className="font-display text-lg font-extrabold">GBP Audit</span>
      </div>
    </header>
  );
}
