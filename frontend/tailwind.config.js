/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'Cambria', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        df: {
          bg: 'var(--df-bg)',
          surface: 'var(--df-surface)',
          card: 'var(--df-card)',
          elevated: 'var(--df-elevated)',
          border: 'var(--df-border)',
          text: 'var(--df-text)',
          muted: 'var(--df-muted)',
          accent: 'var(--df-accent)',
          accentHover: 'var(--df-accent-hover)',
          accentSoft: 'var(--df-accent-soft)',
          secondary: 'var(--df-secondary)',
          success: 'var(--df-success)',
          warning: 'var(--df-warning)',
          danger: 'var(--df-danger)',
        },
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(29, 28, 25, 0.04), 0 4px 12px rgba(29, 28, 25, 0.03)',
        elevated: '0 12px 32px rgba(29, 28, 25, 0.12)',
      },
    },
  },
  plugins: [],
};
