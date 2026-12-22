/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--pw-bg-main) / <alpha-value>)',
        sidebar: 'rgb(var(--pw-bg-sidebar) / <alpha-value>)',
        surface: 'rgb(var(--pw-bg-card) / <alpha-value>)',
        elevated: 'rgb(var(--pw-bg-elevated) / <alpha-value>)',
        brand: 'rgb(var(--pw-accent-primary) / <alpha-value>)',
        cyan: 'rgb(var(--pw-accent-secondary) / <alpha-value>)',
        ink: 'rgb(var(--pw-text-primary) / <alpha-value>)',
        muted: 'rgb(var(--pw-text-secondary) / <alpha-value>)',
        line: 'rgb(var(--pw-border) / <alpha-value>)',
        success: 'rgb(var(--pw-status-success) / <alpha-value>)',
        warning: 'rgb(var(--pw-status-warning) / <alpha-value>)',
        danger: 'rgb(var(--pw-status-danger) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(0, 0, 0, 0.35), 0 4px 16px -4px rgba(0, 0, 0, 0.25)',
        elevated: '0 10px 30px -10px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};
