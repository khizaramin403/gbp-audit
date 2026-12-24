import { Suspense, lazy } from "react";
import { ArrowDown } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/Button";
import { TextEffect } from "@/components/ui/TextEffect";
import { useMediaQuery } from "@/hooks/useMediaQuery";

const Globe = lazy(() => import("@/components/ui/Globe")); // WebGL code, only loaded on wide screens

export function Hero({ headingRef, onStart }) {
  const isWide = useMediaQuery("(min-width: 64rem)");

  return (
    <header className="on-dark relative isolate overflow-hidden bg-panel text-white">
      <div className="relative mx-auto max-w-7xl px-5 pt-6 pb-28 sm:px-8 lg:pb-40">
        <TopBar />
        <h1 ref={headingRef} tabIndex={-1} className="mt-12 max-w-xl text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl lg:mt-20 lg:text-6xl">
          <TextEffect>Audit a Google Business Profile</TextEffect>
        </h1>
        <p className="mt-5 max-w-md text-lg text-panel-muted">
          Enter what you see on the listing. Get a score out of 100, the fixes that matter most, and a PDF to share.
        </p>
        <Button variant="light" icon={ArrowDown} onClick={onStart} className="mt-8 min-h-11">Start an audit</Button>
        {isWide && (
          <Suspense fallback={null}>
            <Globe className="absolute top-14 -right-10 -z-10 w-[38rem]" />
          </Suspense>
        )}
      </div>
    </header>
  );
}
