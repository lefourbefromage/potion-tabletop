// Icônes du design (traits 24 × 24, couleur = currentColor).
const P: Record<string, string> = {
  H: '<path d="M5 19c0-8.5 5.5-14 15-14 0 9.5-5.5 15-15 14z"/><path d="M5 19 13 11"/>',
  M: '<path d="M12 2.5 18.5 9 12 21.5 5.5 9z"/><path d="M5.5 9h13M9 9l3 12.5L15 9"/>',
  O: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  L: '<path d="m12 2.8 2.7 5.6 6.1.8-4.4 4.3 1.1 6.1L12 16.7l-5.5 2.9 1.1-6.1-4.4-4.3 6.1-.8z"/>',
  att: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  dc: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6z"/>',
  dp: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6z"/><path d="M12 8v7M8.5 11.5h7"/>',
  ut: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  flame: '<path d="M12 21c4 0 7-2.8 7-6.8 0-3.5-2.5-5.6-4-8.2-.5 2-1.5 3-3 3.5.3-2.8-1-5.5-3-7 0 3.5-4 6-4 11.7C5 18.2 8 21 12 21z"/>',
  snow: '<path d="M12 2v20M4.2 7l15.6 10M19.8 7 4.2 17M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  log: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  chest: '<rect x="3.5" y="9" width="17" height="11" rx="1.5"/><path d="M3.5 9c0-3 2-5 8.5-5s8.5 2 8.5 5M3.5 13h17M11 12h2v3h-2z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01"/>',
  robot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9.5 13h.01M14.5 13h.01M9.5 16h5"/>',
  deck: '<rect x="7" y="3" width="12" height="16" rx="2"/><path d="M4 6.5V19a2 2 0 0 0 2 2h9"/>',
  cauldron: '<path d="M4 9h16"/><path d="M5 9c0 6 2.5 10 7 10s7-4 7-10"/><path d="M7 19l-1 2M17 19l1 2M9.5 6c0-1 1-1.5 1-2.5M13.5 6c0-1 1-1.5 1-2.5"/>',
  loupe: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  son: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  muet: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};

export type IconKey = keyof typeof P;

export function Icon({ k, size = 18, color = 'currentColor', sw = 1.8 }: { k: string; size?: number; color?: string; sw?: number }) {
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}
      dangerouslySetInnerHTML={{ __html: P[k] ?? '' }}
    />
  );
}
