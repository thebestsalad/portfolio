/** @type {import('tailwindcss').Config} */
// v3 "Hybrid site" tokens, taken from the design canvas (real-page scale).
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        red: { DEFAULT: '#FF3B30', ink: '#C4261D' }, // the one accent; ink = red text on white
        fg: {
          2: '#CFCFCF', // serif body copy
          3: '#BDBDBD', // secondary text
          4: '#9A9A9A', // meta, captions
          5: '#8A8A8A' // faint labels, placeholders
        },
        line: {
          DEFAULT: '#262626', // rules and grid gaps
          soft: '#1C1C1C', // row dividers
          strong: '#333333', // folder edges
          input: '#3A3A3A' // buttons and fields
        },
        panel: '#111111', // folder body
        well: '#0A0A0A', // code panes, inputs
        sheet: '#E8E8E8', // paper peeking out of a folder
        tag: {
          RED: '#FF3B30',
          BLUE: '#5AB0FF',
          HW: '#B794F6',
          DFIR: '#F5A524',
          BUILD: '#3DDC84'
        }
      },
      fontFamily: {
        sans: ['"Inter Tight"', 'system-ui', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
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
