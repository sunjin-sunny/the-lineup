// TOP TURN 14.1: the single canonical public URL for The Lineup — Vercel is
// now the official/shared deployment (GitHub Pages remains a working
// fallback, but nothing in the app should point users there anymore).
// Everything that shows or shares this URL (Compete With Friends' share/
// clipboard, the Result Card footer, the export PNG footer) reads from
// here so there is exactly one place to update if the public URL ever
// changes again.
export const LINEUP_PUBLIC_URL = 'https://the-lineup-woad.vercel.app/'

// Protocol-free form for display-only contexts (e.g. the Result Card
// footer), derived from LINEUP_PUBLIC_URL rather than hardcoded a second
// time so the two can never drift apart.
export const LINEUP_PUBLIC_URL_DISPLAY = LINEUP_PUBLIC_URL.replace(/^https?:\/\//, '')
