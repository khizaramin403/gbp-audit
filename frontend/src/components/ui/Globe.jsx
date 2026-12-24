import { useEffect, useRef } from "react";
import createGlobe from "cobe";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const CONFIG = {
  devicePixelRatio: 2,
  phi: 4.2,
  theta: 0.25,
  dark: 1,
  diffuse: 1.6,
  mapSamples: 14000,
  mapBrightness: 5,
  baseColor: [0.16, 0.46, 0.53],
  markerColor: [0.6, 0.97, 1],
  glowColor: [0.05, 0.24, 0.29],
  markers: [
    { location: [29.7604, -95.3698], size: 0.08 },
    { location: [40.7128, -74.006], size: 0.05 },
    { location: [34.0522, -118.2437], size: 0.05 },
    { location: [51.5072, -0.1276], size: 0.05 },
    { location: [25.2048, 55.2708], size: 0.05 },
    { location: [29.3956, 71.6836], size: 0.06 },
    { location: [-33.8688, 151.2093], size: 0.05 },
  ],
};

/**
 * Slowly turning globe, decorative only. Adapted from Magic UI "Globe" (MIT, https://magicui.design).
 * Changes: JSX, theme colors, no dragging, and it stands still when the user prefers reduced motion.
 */
export default function Globe({ className }) {
  const canvasRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas.getContext("webgl2") && !canvas.getContext("webgl")) return undefined;

    let phi = CONFIG.phi;
    let size = canvas.offsetWidth * 2;
    const observer = new ResizeObserver(() => {
      size = canvas.offsetWidth * 2;
    });
    observer.observe(canvas);

    const globe = createGlobe(canvas, {
      ...CONFIG,
      width: size,
      height: size,
      onRender: (state) => {
        if (!reduceMotion) phi += 0.002;
        state.phi = phi;
        state.width = size;
        state.height = size;
      },
    });
    return () => {
      observer.disconnect();
      globe.destroy();
    };
  }, [reduceMotion]);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none aspect-square", className)}>
      <canvas ref={canvasRef} className="size-full contain-[layout_paint_size]" />
    </div>
  );
}
