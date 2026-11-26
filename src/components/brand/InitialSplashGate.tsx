"use client";

import React, { useEffect, useState } from "react";
import { VayuHearthLoader } from "./VayuHearthLoader";

interface InitialSplashGateProps {
  children: React.ReactNode;
}

/**
 * Displays the animated VayuHearth logo splash while the application initializes,
 * then smoothly exits without blocking keyboard navigation or screen readers.
 */
export function InitialSplashGate({ children }: InitialSplashGateProps) {
  const [phase, setPhase] = useState<"loading" | "exiting" | "done">("loading");

  useEffect(() => {
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    let doneTimer: ReturnType<typeof setTimeout> | undefined;

    const startExit = () => {
      fadeTimer = setTimeout(() => {
        setPhase("exiting");
        doneTimer = setTimeout(() => {
          setPhase("done");
        }, 220);
      }, 340);
    };

    if (document.readyState === "complete") {
      startExit();
    } else {
      window.addEventListener("load", startExit, { once: true });
      const fallbackTimer = setTimeout(startExit, 900);
      return () => {
        window.removeEventListener("load", startExit);
        clearTimeout(fallbackTimer);
        if (fadeTimer) clearTimeout(fadeTimer);
        if (doneTimer) clearTimeout(doneTimer);
      };
    }

    return () => {
      if (fadeTimer) clearTimeout(fadeTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, []);

  return (
    <>
      {phase !== "done" && (
        <div
          data-testid="initial-logo-loader"
          className={`fixed inset-0 z-50 transition-[opacity,transform] duration-200 ease-out ${
            phase === "exiting"
              ? "pointer-events-none scale-[0.98] opacity-0"
              : "scale-100 opacity-100"
          }`}
        >
          <VayuHearthLoader
            fullScreen
            label="Loading VayuHearth..."
            sublabel="Initializing winter smog routines for families & communities"
          />
        </div>
      )}
      {children}
    </>
  );
}
