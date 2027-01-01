/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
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
          secondary: 'var(--df-secondary)',
          success: 'var(--df-success)',
          warning: 'var(--df-warning)',
          danger: 'var(--df-danger)',
        },
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
        elevated: '0 8px 30px rgba(0,0,0,0.18)',
      },
    },
  },
  plugins: [],
};
