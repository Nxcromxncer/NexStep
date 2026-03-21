/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ink: {
          950: '#0a0b0f',
          900: '#0f1117',
          800: '#161820',
          700: '#1e2130',
          600: '#262a3e',
          500: '#2e3350',
        },
        signal: {
          DEFAULT: '#6ee7b7',  // emerald accent
          dim: '#34d399',
          bright: '#a7f3d0',
        },
        amber: {
          signal: '#fbbf24',
          dim: '#f59e0b',
        },
        violet: {
          signal: '#a78bfa',
          dim: '#7c3aed',
        },
        rose: {
          signal: '#fb7185',
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease forwards',
        'fade-in': 'fadeIn 0.4s ease forwards',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'progress': 'progress 1.5s ease forwards',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        progress: {
          '0%': { width: '0%' },
          '100%': { width: 'var(--progress-width)' },
        },
      },
      backgroundImage: {
        'grid-pattern': `linear-gradient(rgba(110,231,183,0.04) 1px, transparent 1px),
                         linear-gradient(90deg, rgba(110,231,183,0.04) 1px, transparent 1px)`,
      },
      backgroundSize: {
        'grid': '32px 32px',
      },
    },
  },
  plugins: [],
}
