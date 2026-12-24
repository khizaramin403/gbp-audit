import { TopBar } from "@/components/layout/TopBar";

/** Dark title band and content column for the smaller pages. */
export function PageShell({ title, intro, children, className }) {
  return (
    <>
      <header className="on-dark bg-panel text-white">
        <div className="mx-auto max-w-7xl px-5 pt-5 pb-10 sm:px-8 sm:pb-12">
          <TopBar />
          <h1 className="mt-10 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          {intro && <p className="mt-2 max-w-prose text-panel-muted">{intro}</p>}
        </div>
      </header>
      <main className="mx-auto min-h-[45vh] max-w-7xl px-5 py-8 sm:px-8">
        <div className={className}>{children}</div>
      </main>
    </>
  );
}
