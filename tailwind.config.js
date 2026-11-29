/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class'],
  theme: {
    extend: {
      screens: {
        xs: '480px',
        '3xl': '1680px',
      },
      colors: {
        bg: 'color-mix(in srgb, var(--bg) calc(<alpha-value> * 100%), transparent)',
        surface: 'color-mix(in srgb, var(--surface) calc(<alpha-value> * 100%), transparent)',
        surface2: 'color-mix(in srgb, var(--secondary) calc(<alpha-value> * 100%), transparent)',
        line: 'color-mix(in srgb, var(--line) calc(<alpha-value> * 100%), transparent)',
        ink: 'color-mix(in srgb, var(--text) calc(<alpha-value> * 100%), transparent)',
        ink2: 'color-mix(in srgb, var(--text-2) calc(<alpha-value> * 100%), transparent)',
        ink3: 'color-mix(in srgb, var(--text-3) calc(<alpha-value> * 100%), transparent)',
        accent: 'color-mix(in srgb, var(--accent) calc(<alpha-value> * 100%), transparent)',
        'accent-hover': 'color-mix(in srgb, var(--accent-hover) calc(<alpha-value> * 100%), transparent)',
        'accent-soft': 'color-mix(in srgb, var(--accent-soft) calc(<alpha-value> * 100%), transparent)',
        'on-accent': 'color-mix(in srgb, var(--on-accent) calc(<alpha-value> * 100%), transparent)',
        pass: 'color-mix(in srgb, var(--pass) calc(<alpha-value> * 100%), transparent)',
        borderline: 'color-mix(in srgb, var(--borderline) calc(<alpha-value> * 100%), transparent)',
        fail: 'color-mix(in srgb, var(--fail) calc(<alpha-value> * 100%), transparent)',
        line2: 'color-mix(in srgb, var(--line-2) calc(<alpha-value> * 100%), transparent)',
      },
      fontFamily: {
        sans: ['IBM Plex Sans', 'system-ui', 'sans-serif'],
        display: ['IBM Plex Sans', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
      fontWeight: { normal: '400', medium: '500', semibold: '500', bold: '500' },
      fontSize: {
        // Type roles from the brief. No functional copy below 12/18.
        '2xs': ['12px', '18px'], // metadata
        xs: ['12px', '18px'], // metadata
        sm: ['14px', '20px'], // field label
        base: ['14px', '22px'], // body
        md: ['16px', '24px'], // panel heading
        lg: ['20px', { lineHeight: '28px', letterSpacing: '-0.01em' }], // section heading
        xl: ['28px', { lineHeight: '36px', letterSpacing: '-0.02em' }], // page title
        '2xl': ['36px', { lineHeight: '42px', letterSpacing: '-0.04em' }],
        '3xl': ['42px', { lineHeight: '48px', letterSpacing: '-0.045em' }],
        '4xl': ['48px', { lineHeight: '52px', letterSpacing: '-0.05em' }],
        hero: ['56px', { lineHeight: '60px', letterSpacing: '-0.055em' }],
      },
      borderRadius: {
        DEFAULT: '8px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '16px',
      },
      boxShadow: {
        glow: 'var(--focus-ring)',
        card: 'var(--shadow)',
        pop: 'var(--shadow-lg)',
      },
    },
  },
  plugins: [],
}
