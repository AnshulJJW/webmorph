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
        // Neutral surfaces: a cool grey canvas with white cards on top.
        canvas: '#F2F0EC',
        surface: '#FFFFFF',
        raised: '#FAFBFC',
        border: '#E2E5EA',
        'border-strong': '#CBD1DA',

        // Text colours, from strongest to weakest.
        ink: '#131A24',
        'ink-muted': '#5A6678',
        'ink-faint': '#8A94A4',
        'ink-invert': '#F7F9FB',

        // Brand accent - a deep navy. Used for focus, links and primary buttons.
        brand: {
          50: '#EEF1F7',
          100: '#D4DCEA',
          200: '#A8B8D4',
          300: '#6B83AE',
          400: '#3D5684',
          500: '#1E3A5F',
          600: '#182F4D',
          700: '#12243B',
          800: '#0C1826',
        },

        // Status colours. These map 1:1 to transaction and severity states.
        success: { bg: '#E7F6EE', fg: '#09764A', line: '#0F9D6E' },
        warning: { bg: '#FEF3DC', fg: '#92400E', line: '#D97706' },
        danger: { bg: '#FDECEA', fg: '#9A1C13', line: '#D92D20' },
        info: { bg: '#E8F0FE', fg: '#1A4FBF', line: '#2563EB' },

        // The incident console inverts the whole shell, so it needs its own ramp.
        console: {
          base: '#15191F',
          panel: '#1C222B',
          line: '#2C3540',
          text: '#E6EAF0',
          muted: '#98A3B3',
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
        pill: '999px',
      },
      boxShadow: {
        card: 'none',
        raised: '0 4px 12px -2px rgba(19, 26, 36, 0.10), 0 2px 4px -2px rgba(19, 26, 36, 0.06)',
        panel: '-8px 0 32px -8px rgba(19, 26, 36, 0.18)',
        focus: '0 0 0 3px rgba(30, 58, 95, 0.25)',
      },
      spacing: {
        gutter: '20px',
      },
    },
  },
  plugins: [],
};
