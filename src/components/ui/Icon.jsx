/**
 * All icons used in WebMorph, as inline SVG.
 *
 * No icon library is installed - these are a handful of 16px stroke paths, so a
 * dependency would be more code than the icons themselves. They inherit the
 * surrounding text colour through `currentColor`, which means they re-theme in
 * the dark incident console for free.
 */
const PATHS = {
  pin: 'M12 3v7m0 0 3.5 3.5H8.5L12 10Zm0 7v11',
  eyeOff: 'M3 3l18 18M10.6 5.1A9.9 9.9 0 0 1 12 5c5 0 9 4.5 9 7 0 .9-.5 2-1.4 3.1M6.3 7.3C3.9 8.8 3 10.9 3 12c0 2.5 4 7 9 7 1.6 0 3-.4 4.2-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  check: 'M4 12.5l5 5L20 6.5',
  download: 'M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16',
  arrowUp: 'M12 19V5m0 0 6 6M12 5 6 11',
  arrowDown: 'M12 5v14m0 0 6-6m-6 6-6-6',
  alert: 'M12 9v4m0 3v.5M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  chevronRight: 'M9 5l7 7-7 7',
  chevronLeft: 'M15 5l-7 7 7 7',
  close: 'M5 5l14 14M19 5 5 19',
  info: 'M12 11v6m0-9.5V8M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  refresh: 'M3 12a9 9 0 0 1 15.3-6.4L21 8M21 4v4h-4M21 12a9 9 0 0 1-15.3 6.4L3 16M3 20v-4h4',
  thumbUp: 'M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3Zm0 0 4-7a2 2 0 0 1 2 1v4h5a2 2 0 0 1 2 2.3l-1 6a2 2 0 0 1-2 1.7H7',
  thumbDown: 'M7 13V4H4a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h3Zm0 0 4 7a2 2 0 0 0 2-1v-4h5a2 2 0 0 0 2-2.3l-1-6A2 2 0 0 0 16 3H7',
  sliders: 'M4 6h10m4 0h2M4 12h2m4 0h10M4 18h14m4 0h-2M14 4v4M6 10v4M18 16v4',
  search: 'M20 20l-4.5-4.5M16 10.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  text: 'M5 7h14M5 7V5h14v2M12 5v14M9 19h6',
};

export default function Icon({ name, size = 16, className = '', strokeWidth = 1.7 }) {
  const path = PATHS[name];
  if (!path) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} />
    </svg>
  );
}
