const paths: Record<string, string> = {
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4.2 10.5l4.1-1.1-1.1-4.1m9.6 13.4-1.1-4.1 4.1-1.1M4.2 13.5l4.1 1.1-1.1 4.1m9.6-13.4-1.1 4.1 4.1 1.1"/>',
  muted: '<path d="M10.5 5 5.8 9H3v6h2.8l4.7 4zM16 9l6 6m0-6-6 6"/>',
  volume: '<path d="M10.5 5 5.8 9H3v6h2.8l4.7 4zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  camera:
    '<path d="M4 7h3l2-3h6l2 3h3a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 7z"/><circle cx="12" cy="13" r="3.4"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  shake:
    '<g transform="rotate(-12 12 12)"><path d="M8 15a6.2 6.2 0 1 1 8 0M7.8 15.2h8.4l1.1 4.1H6.7z"/></g><path d="M2.8 7a10 10 0 0 0-.1 6m18.4-6a10 10 0 0 1 .1 6"/>',
  hand: '<path d="M8 13V6a1.4 1.4 0 0 1 2.8 0v5-7a1.4 1.4 0 0 1 2.8 0v7-5a1.4 1.4 0 0 1 2.8 0v6-3a1.4 1.4 0 0 1 2.8 0v5c0 3-1.5 7-5.6 7h-1.4c-2 0-3.6-1.1-5-3l-3.4-4.8a1.5 1.5 0 0 1 2-2z"/>',
  pine: '<path d="m12 2 5 7h-3l5 6h-4l4 4H5l4-4H5l5-6H7zM12 19v3"/>',
};
export function icon(name: string) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (paths[name] ?? '') +
    '</svg>'
  );
}
