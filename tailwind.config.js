/**
 * WebMorph design tokens.
 *
 * Every colour, radius, shadow and font in the product comes from this file.
 * Widgets never invent their own hex codes - they use these names. That is what
 * keeps the five different interface modes looking like one product.
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Neutral surfaces: a warm paper canvas with white cards on top.
        canvas: '#F2F0EC',
        surface: '#FFFFFF',
        raised: '#FAF9F7',
        border: '#E3E0DA',
        'border-strong': '#C8C4BB',

        // Text colours, from strongest to weakest.
        ink: '#141414',
        'ink-muted': '#5E5B55',
        'ink-faint': '#8E8A82',
        'ink-invert': '#FAF9F7',

        // The accent is black. Everything the user acts on - focus rings,
        // primary buttons, the selected chip, the data in a chart - is black
        // on paper, so colour is left free to mean status and nothing else.
        brand: {
          50: '#EFEDE8',
          100: '#DDD9D2',
          200: '#B9B5AC',
          300: '#8A867D',
          400: '#3A3833',
          500: '#000000',
          // 600 is LIGHTER than 500 on purpose: a black button cannot darken
          // on hover, so it lifts instead.
          600: '#333330',
          700: '#1A1A17',
          800: '#000000',
        },

        // Status colours. These map 1:1 to transaction and severity states.
        success: { bg: '#E7F6EE', fg: '#09764A', line: '#0F9D6E' },
        warning: { bg: '#FEF3DC', fg: '#92400E', line: '#D97706' },
        danger: { bg: '#FDECEA', fg: '#9A1C13', line: '#D92D20' },
        info: { bg: '#EFEDE8', fg: '#4A4842', line: '#8A867D' },

        // The incident console inverts the whole shell, so it needs its own ramp.
        console: {
          base: '#141414',
          panel: '#1E1E1C',
          line: '#323230',
          text: '#EAEAE7',
          muted: '#9D9A93',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        // A small, deliberate type scale. "metric" sizes are for big numbers.
        micro: ['11px', { lineHeight: '16px', letterSpacing: '0.04em' }],
        tiny: ['12px', { lineHeight: '18px' }],
        small: ['13px', { lineHeight: '20px' }],
        base: ['14px', { lineHeight: '22px' }],
        lead: ['16px', { lineHeight: '24px' }],
        'metric-sm': ['20px', { lineHeight: '26px', letterSpacing: '-0.01em' }],
        'metric-md': ['26px', { lineHeight: '32px', letterSpacing: '-0.02em' }],
        'metric-lg': ['38px', { lineHeight: '44px', letterSpacing: '-0.025em' }],
        'metric-xl': ['52px', { lineHeight: '56px', letterSpacing: '-0.03em' }],
      },
      borderRadius: {
        card: '2px',
        control: '2px',
      },
      boxShadow: {
        card: 'none',
        raised: '0 4px 12px -2px rgba(0, 0, 0, 0.10), 0 2px 4px -2px rgba(0, 0, 0, 0.06)',
        panel: '-8px 0 32px -8px rgba(0, 0, 0, 0.18)',
        focus: '0 0 0 3px rgba(0, 0, 0, 0.18)',
      },
      spacing: {
        gutter: '20px',
      },
    },
  },
  plugins: [],
};
