/** @type {import('tailwindcss').Config} */
// v3 "Hybrid site" tokens, taken from the design canvas (real-page scale).
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Themed: values live in index.css (:root = dark, .light = light). "black" is the page, "white" the ink,
        // so bg-white text-black buttons invert in either mode.
        black: 'rgb(var(--c-bg) / <alpha-value>)',
        white: 'rgb(var(--c-fg) / <alpha-value>)',
        red: { DEFAULT: 'rgb(var(--c-red) / <alpha-value>)', ink: '#C4261D' }, // the one accent; ink = red text on paper (fixed)
        fg: {
          2: 'rgb(var(--c-fg-2) / <alpha-value>)', // serif body copy
          3: 'rgb(var(--c-fg-3) / <alpha-value>)', // secondary text
          4: 'rgb(var(--c-fg-4) / <alpha-value>)', // meta, captions
          5: 'rgb(var(--c-fg-5) / <alpha-value>)' // faint labels, placeholders
        },
        line: {
          DEFAULT: 'rgb(var(--c-line) / <alpha-value>)', // rules and grid gaps
          soft: 'rgb(var(--c-line-soft) / <alpha-value>)', // row dividers
          strong: 'rgb(var(--c-line-strong) / <alpha-value>)', // folder edges
          input: 'rgb(var(--c-line-input) / <alpha-value>)' // buttons and fields
        },
        panel: 'rgb(var(--c-panel) / <alpha-value>)', // folder body
        well: 'rgb(var(--c-well) / <alpha-value>)', // code panes, inputs
        raise: 'rgb(var(--c-raise) / <alpha-value>)', // hover rows
        // Paper stays paper in both modes.
        sheet: '#E8E8E8', // paper peeking out of a folder
        paper: '#FFFFFF', // photo frames
        ink: '#0A0A0A', // text on paper
      },
      fontFamily: {
        sans: ['"Inter Tight Variable"', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader Variable"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
        arabic: ['"IBM Plex Sans Arabic"', 'sans-serif']
      },
      fontSize: {
        // Display sizes shared across pages; one-off page titles use arbitrary values.
        hero: ['clamp(56px, 8vw, 128px)', { lineHeight: '0.84', letterSpacing: '-0.05em' }],
        section: ['clamp(36px, 4.2vw, 60px)', { lineHeight: '0.9', letterSpacing: '-0.045em' }],
        contact: ['clamp(40px, 6vw, 92px)', { lineHeight: '0.95', letterSpacing: '-0.05em' }]
      }
    }
  },
  plugins: []
}
