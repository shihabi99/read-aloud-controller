// The signs, as small drawings. A drawing cannot take the text's color, so each
// holds one for dark and one for light, and follows the app's theme by itself.

type Ink = 'text' | 'off' | 'dim' | 'warn'
const INKS: Record<Ink, { light: string; dark: string }> = {
  text: { light: '#181818', dark: '#f0f0f0' },
  off: { light: '#a6a6a2', dark: '#72716d' },
  dim: { light: '#666663', dark: '#aaa9a4' },
  warn: { light: '#b3342b', dark: '#f0938a' },
}

const page = (wide: number, high: number, style: string, drawn: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}" viewBox="0 0 ${wide} ${high}"><style>${style}</style>${drawn}</svg>`

const both = (rule: (side: 'light' | 'dark') => string) => `${rule('light')}@media(prefers-color-scheme:dark){${rule('dark')}}`

const lines = (ink: Ink) =>
  both(k => `g{fill:none;stroke:${INKS[ink][k]};stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.f{fill:${INKS[ink][k]}}`)

const PATHS = {
  play: '<path class="f" d="M5 3v10l8-5z"/>',
  pause: '<path d="M5.2 3.2v9.6M10.8 3.2v9.6" stroke-width="2.8"/>',
  back: '<path d="M3 8.2a5 5 0 1 0 1.7-3.8"/><path d="M4.4 1.6v3h3"/>',
  forward: '<path d="M13 8.2a5 5 0 1 1-1.7-3.8"/><path d="M11.6 1.6v3h-3"/>',
  save: '<path d="M8 2.5v7M5 6.8l3 3 3-3M3 13.2h10"/>',
  more: '<path d="M3.4 8h.01M8 8h.01M12.6 8h.01" stroke-width="2.4"/>',
  size: '<path d="M8 2.6v10.8M5 5.4l3-3 3 3M5 10.6l3 3 3-3"/>',
  speed: '<path d="M2.6 8h10.8M5.4 5l-3 3 3 3M10.6 5l3 3-3 3"/>',
  mic: '<path d="M8 2.2a2 2 0 0 1 2 2v3.4a2 2 0 0 1-4 0V4.2a2 2 0 0 1 2-2zM3.8 7.6a4.2 4.2 0 0 0 8.4 0M8 11.8v2"/>',
  // Two arrows: with one it would look like the 10 seconds back and forward.
  reload: '<path d="M3.1 6.3a5.2 5.2 0 0 1 8.6-2l2.7 2.5M14.4 3.4v3.4h-3.4M12.9 9.7a5.2 5.2 0 0 1-8.6 2L1.6 9.2M1.6 12.6V9.2H5"/>',
  // A place on a map: there is where the voice is.
  go: '<path d="M12.4 8a4.4 4.4 0 1 1-8.8 0a4.4 4.4 0 0 1 8.8 0M8 1.4v2.2M8 12.4v2.2M1.4 8h2.2M12.4 8h2.2"/><path d="M8 8h.01" stroke-width="2.4"/>',
  retry: '<path d="M13.2 8a5.2 5.2 0 1 1-1.6-3.8M13.4 1.8v3h-3"/>',
}
export type Sign = keyof typeof PATHS

const made = new Map<string, string>()
const once = (name: string, make: () => string): string => {
  const known = made.get(name) ?? make()
  made.set(name, known)

  return known
}

export const signOf = (sign: Sign, ink: Ink): string =>
  once(`${sign} ${ink}`, () =>
    page(16, 16, `path[stroke-width="2.8"]{stroke-width:2.8}path[stroke-width="2.4"]{stroke-width:2.4}${lines(ink)}`, `<g>${PATHS[sign]}</g>`))
