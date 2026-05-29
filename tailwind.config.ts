import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Jaiga brand — Teal
        teal: {
          50: '#E1F5EE',
          100: '#9FE1CB',
          200: '#5DCAA5',
          400: '#1D9E75',
          600: '#0F6E56',
          800: '#085041',
          900: '#04342C',
        },
        // Safety semantic colors
        safety: {
          safe: '#3B6D11',
          'safe-bg': '#EAF3DE',
          caution: '#854F0B',
          'caution-bg': '#FAEEDA',
          alert: '#A32D2D',
          'alert-bg': '#FCEBEB',
          unknown: '#185FA5',
          'unknown-bg': '#E6F1FB',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'map': '12px',
      },
      spacing: {
        'sidebar': '240px',
        'panel': '360px',
        'nav-mobile': '56px',
        'nav-desktop': '64px',
      },
      zIndex: {
        'map': '0',
        'map-controls': '10',
        'panel': '20',
        'nav': '30',
        'modal': '40',
        'toast': '50',
      },
    },
  },
  plugins: [],
}

export default config