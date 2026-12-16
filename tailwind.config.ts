import type { Config } from 'tailwindcss';
import containerQueries from '@tailwindcss/container-queries';

const config: Config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          active: 'var(--color-primary-active)',
          foreground: 'var(--color-on-primary)',
          text: 'var(--color-primary-text)',
          'text-hover': 'var(--color-primary-text-hover)',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          foreground: 'var(--color-on-secondary)',
        },
        tertiary: {
          DEFAULT: 'var(--color-tertiary)',
          foreground: 'var(--color-on-tertiary)',
        },
        background: 'var(--color-background)',
        surface: {
          DEFAULT: 'var(--color-surface)',
          subtle: 'var(--color-surface-subtle)',
          variant: 'var(--color-surface-variant)',
          header: 'var(--color-surface-header)',
        },
        ink: {
          DEFAULT: 'var(--color-on-surface)',
          secondary: 'var(--color-on-surface-secondary)',
          muted: 'var(--color-on-surface-muted)',
        },
        divider: {
          DEFAULT: 'var(--color-divider)',
          subtle: 'var(--color-divider-subtle)',
        },
        outline: {
          DEFAULT: 'var(--color-outline)',
          accent: 'var(--color-outline-accent)',
        },
        success: {
          DEFAULT: 'var(--color-success)',
          bg: 'var(--color-success-bg)',
          border: 'var(--color-success-border)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          bg: 'var(--color-warning-bg)',
          border: 'var(--color-warning-border)',
        },
        error: {
          DEFAULT: 'var(--color-error)',
          bg: 'var(--color-error-bg)',
          border: 'var(--color-error-border)',
        },
        info: {
          DEFAULT: 'var(--color-info)',
          bg: 'var(--color-info-bg)',
          border: 'var(--color-info-border)',
        },
        state: {
          hover: 'var(--state-hover)',
          active: 'var(--state-active)',
          selected: 'var(--state-selected)',
          focus: 'var(--state-focus-ring)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-sans)'],
        phonetic: ['var(--font-phonetic)'],
        slab: ['var(--font-slab)'],
        conlang: ['var(--font-conlang)'],
      },
      borderRadius: {
        xs: 'var(--radius-xs)',
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        full: 'var(--radius-full)',
      },
      boxShadow: {
        overlay: 'var(--shadow-overlay)',
        subtle: 'var(--shadow-subtle)',
      },
      transitionTimingFunction: {
        quiet: 'var(--ease-quiet)',
        spatial: 'var(--ease-expressive-spatial)',
        effects: 'var(--ease-expressive-effects)',
      },
      transitionDuration: {
        fast: 'var(--duration-fast)',
        base: 'var(--duration-base)',
        slow: 'var(--duration-slow)',
      },
    },
  },
  plugins: [containerQueries],
};

export default config;
