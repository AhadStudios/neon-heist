"use client";

import dynamic from "next/dynamic";

const NeonHeistApp = dynamic(() => import("@/components/NeonHeistApp"), {
  ssr: false,
  loading: function Loading() {
    return (
      <div
        className="studio-intro"
        aria-busy="true"
        aria-label="Loading NEON HEIST"
      >
        <div className="studio-intro__content is-ready">
          <p className="studio-intro__eyebrow">AHADSTUDIOS</p>
          <div className="studio-intro__brand">
            <span
              className="studio-intro__typed"
              style={{ fontSize: "clamp(2rem, 8vw, 4rem)" }}
            >
              NEON HEIST
            </span>
          </div>
        </div>
      </div>
    );
  }
});

export default function ClientApp() {
  return <NeonHeistApp />;
}
