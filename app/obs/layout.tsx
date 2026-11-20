import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "OBS Overlay · Tornei Lega del Razzo",
  robots: { index: false, follow: false },
};

/**
 * Layout dedicato alla rotta /obs:
 * espone il marker [data-obs-root] per forzare lo sfondo trasparente su html/body
 * ed isola il viewport senza scrollbar o interazioni per OBS Studio.
 */
export default function ObsLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-obs-root=""
      className="pointer-events-none fixed inset-0 overflow-hidden bg-transparent select-none"
    >
      {children}
    </div>
  );
}
