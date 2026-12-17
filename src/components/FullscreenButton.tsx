"use client";

import { useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";

export function FullscreenButton({ className = "" }: { className?: string }) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser blocked or unsupported
    }
  }

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      title={
        isFullscreen
          ? "Exit Fullscreen"
          : "Enter Fullscreen (useful for counter / kitchen screen)"
      }
      className={`inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 ${className}`}
    >
      {isFullscreen ? (
        <>
          <Minimize2 className="h-3.5 w-3.5 text-orange-600" />
          <span className="hidden sm:inline">Exit Fullscreen</span>
        </>
      ) : (
        <>
          <Maximize2 className="h-3.5 w-3.5 text-stone-600" />
          <span className="hidden sm:inline">Fullscreen</span>
        </>
      )}
    </button>
  );
}
