import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        ink: {
          DEFAULT: '#1a1a1a',
          50: '#f7f7f7',
          100: '#e8e8e8',
          200: '#d1d1d1',
          300: '#a8a8a8',
          400: '#7a7a7a',
          500: '#4d4d4d',
          600: '#3a3a3a',
          700: '#2a2a2a',
          800: '#1f1f1f',
          900: '#141414',
        },
        paper: {
          DEFAULT: '#fafaf7',
          50: '#fdfcf8',
          100: '#fafaf7',
          200: '#f3f1ea',
          300: '#e8e5dc',
        },
        ember: {
          DEFAULT: '#b8412c',
          50: '#fbeee9',
          100: '#f4d3c6',
          200: '#e8a99a',
          300: '#d77e6c',
          400: '#c45d49',
          500: '#b8412c',
          600: '#9a3523',
          700: '#7a2a1c',
        },
        sage: {
          DEFAULT: '#6b7a5c',
          50: '#f1f3ed',
          100: '#dde2d4',
          200: '#bdc7ad',
          300: '#9ba988',
        },
        stone: {
          50: '#fafaf9',
          100: '#f5f5f4',
          200: '#e7e5e4',
          300: '#d6d3d1',
        },
      },
      fontFamily: {
        sans: ['var(--font-sohne)', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['var(--font-tiempos)', 'Georgia', 'serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
        xs: ['0.75rem', { lineHeight: '1.125rem' }],
        sm: ['0.875rem', { lineHeight: '1.375rem' }],
        base: ['1rem', { lineHeight: '1.625rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.875rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.375rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.75rem' }],
        '5xl': ['3rem', { lineHeight: '3.5rem' }],
      },
      letterSpacing: {
        tightest: '-0.04em',
        tighter: '-0.02em',
        tight: '-0.01em',
        normal: '0',
        wide: '0.02em',
        wider: '0.04em',
        widest: '0.08em',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
        '34': '8.5rem',
      },
      borderRadius: {
        none: '0',
        sm: '2px',
        DEFAULT: '2px',
        md: '4px',
        lg: '6px',
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(20, 20, 20, 0.04)',
        DEFAULT: '0 1px 3px 0 rgba(20, 20, 20, 0.06), 0 1px 2px -1px rgba(20, 20, 20, 0.04)',
        md: '0 4px 6px -1px rgba(20, 20, 20, 0.06), 0 2px 4px -2px rgba(20, 20, 20, 0.04)',
        lg: '0 10px 15px -3px rgba(20, 20, 20, 0.06), 0 4px 6px -4px rgba(20, 20, 20, 0.04)',
        focus: '0 0 0 2px #fafaf7, 0 0 0 4px #1a1a1a',
      },
      transitionTimingFunction: {
        'in-out-quart': 'cubic-bezier(0.76, 0, 0.24, 1)',
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}

export default config
