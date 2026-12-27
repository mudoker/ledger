'use client';

import { useMemo } from 'react';

export type V2BackdropView =
  | 'landing'
  | 'editor'
  | 'summary'
  | 'settings'
  | 'group'
  | 'app-settings'
  | 'auth'
  | 'status';

type AuroraPalette = {
  orb1: string;
  orb2: string;
  orb3: string;
};

function getViewPalette(view: V2BackdropView): AuroraPalette {
  switch (view) {
    case 'editor':
      return {
        orb1: 'var(--v2-aurora-editor-1)',
        orb2: 'var(--v2-aurora-editor-2)',
        orb3: 'var(--v2-aurora-editor-3)',
      };
    case 'summary':
      return {
        orb1: 'var(--v2-aurora-summary-1)',
        orb2: 'var(--v2-aurora-summary-2)',
        orb3: 'var(--v2-aurora-summary-3)',
      };
    case 'group':
      return {
        orb1: 'var(--v2-aurora-group-1)',
        orb2: 'var(--v2-aurora-group-2)',
        orb3: 'var(--v2-aurora-group-3)',
      };
    case 'settings':
    case 'app-settings':
      return {
        orb1: 'var(--v2-aurora-settings-1)',
        orb2: 'var(--v2-aurora-settings-2)',
        orb3: 'var(--v2-aurora-settings-3)',
      };
    default:
      return {
        orb1: 'var(--v2-aurora-landing-1)',
        orb2: 'var(--v2-aurora-landing-2)',
        orb3: 'var(--v2-aurora-landing-3)',
      };
  }
}

/**
 * View-aware GPU-composited architectural lighting & horological backdrop.
 * Combines a studio light beam, softened sapphire/platinum/champagne wells,
 * concentric drafting arcs, a subtle satin perimeter vignette, and optical grain.
 */
export function AuroraMesh({ view }: { view: V2BackdropView }) {
  const palette = useMemo(() => getViewPalette(view), [view]);

  return (
    <>
      <div className="v2-aurora-stage" aria-hidden="true">
        <span className="v2-studio-beam" />
        <span
          className="v2-aurora-orb v2-aurora-orb-1"
          style={{ background: palette.orb1 }}
        />
        <span
          className="v2-aurora-orb v2-aurora-orb-2"
          style={{ background: palette.orb2 }}
        />
        <span
          className="v2-aurora-orb v2-aurora-orb-3"
          style={{ background: palette.orb3 }}
        />
        <span className="v2-studio-vignette" />
        <svg
          className="v2-arc-svg"
          viewBox="0 0 1440 960"
          preserveAspectRatio="xMaxYMin slice"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="1220" cy="140" r="190" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.75" />
          <circle cx="1220" cy="140" r="320" stroke="currentColor" strokeOpacity="0.14" strokeWidth="0.75" strokeDasharray="3 7" />
          <circle cx="1220" cy="140" r="460" stroke="currentColor" strokeOpacity="0.12" strokeWidth="0.75" />
          <circle cx="1220" cy="140" r="610" stroke="currentColor" strokeOpacity="0.09" strokeWidth="0.75" />
          <circle cx="1220" cy="140" r="780" stroke="currentColor" strokeOpacity="0.065" strokeWidth="0.75" strokeDasharray="2 10" />
          <circle cx="120" cy="860" r="340" stroke="currentColor" strokeOpacity="0.09" strokeWidth="0.75" />
          <circle cx="120" cy="860" r="520" stroke="currentColor" strokeOpacity="0.06" strokeWidth="0.75" strokeDasharray="4 9" />
          <line x1="1220" y1="0" x2="1220" y2="960" stroke="currentColor" strokeOpacity="0.10" strokeWidth="0.75" />
          <line x1="0" y1="140" x2="1440" y2="140" stroke="currentColor" strokeOpacity="0.10" strokeWidth="0.75" />
          <line x1="1220" y1="140" x2="420" y2="940" stroke="currentColor" strokeOpacity="0.06" strokeWidth="0.75" />
          <circle cx="1220" cy="140" r="3" fill="currentColor" fillOpacity="0.28" />
          <circle cx="894" cy="466" r="2" fill="currentColor" fillOpacity="0.22" />
          <line x1="1210" y1="460" x2="1230" y2="460" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.75" />
          <line x1="1210" y1="600" x2="1230" y2="600" stroke="currentColor" strokeOpacity="0.15" strokeWidth="0.75" />
          <line x1="760" y1="132" x2="760" y2="148" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.75" />
          <line x1="610" y1="132" x2="610" y2="148" stroke="currentColor" strokeOpacity="0.15" strokeWidth="0.75" />
        </svg>
      </div>
      <div className="v2-noise" aria-hidden="true" />
    </>
  );
}
