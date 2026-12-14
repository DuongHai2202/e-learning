/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-display)', 'var(--font-body)', 'system-ui', 'sans-serif'],
        reading: ['var(--font-reading)', 'var(--font-body)', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // ECU palette: UTT navy, campus blue and a clear cyan action colour.
        editorial: {
          cream: '#F4F7FB',
          creamSoft: '#FFFFFF',
          dark: '#07142E',
          darkSoft: '#0E1C39',
          ink: '#0B1830',
          inkMuted: '#5F718E',
          sand: '#D7E2F0',
          sandDark: '#24385A',
        },
        // Brand action: campus blue with cyan highlights from the ECU mark.
        accent: {
          50: '#EFF7FF',
          100: '#DCEEFF',
          200: '#B8D9F7',
          300: '#8BC0EC',
          400: '#4EA3E2',
          500: '#1177C8',
          600: '#0A5FA8',
          700: '#084B87',
          800: '#073B6B',
          900: '#092F55',
          950: '#061F3B',
        },
        // Growth & correctness.
        growth: {
          50: '#EFFBF9',
          100: '#D6F3EE',
          500: '#178C88',
          600: '#08726F',
          700: '#075B59',
        },
        // Motivation & streak.
        streak: {
          50: '#FFF9ED',
          100: '#FBECCB',
          500: '#B7771B',
          600: '#8E5A12',
        },
        // Diagnostic alert.
        pitfall: {
          50: '#FFF4F4',
          100: '#F8DCDC',
          500: '#B84D5A',
          600: '#963B48',
        },
        // Compatibility aliases for older screens. They intentionally map to
        // the same refined palette so legacy modules do not lose their colour.
        oxford: {
          50: '#EFF7FF',
          100: '#DCEEFF',
          200: '#B8D9F7',
          300: '#8BC0EC',
          400: '#4EA3E2',
          500: '#1177C8',
          600: '#0A5FA8',
          700: '#084B87',
        },
        mint: {
          50: '#EFFBF9',
          100: '#D6F3EE',
          300: '#8CD6C9',
          400: '#50B7AC',
          500: '#178C88',
          600: '#08726F',
        },
        midnight: {
          800: '#24385A',
          900: '#07142E',
          950: '#040C1C',
        },
      },
      boxShadow: {
        'editorial': '0 8px 24px -16px rgba(7, 20, 46, 0.28), 0 1px 2px rgba(7, 20, 46, 0.06)',
        'editorial-hover': '0 18px 36px -18px rgba(7, 20, 46, 0.34), 0 4px 10px -6px rgba(7, 20, 46, 0.12)',
        'soft': '0 10px 28px -18px rgba(7, 20, 46, 0.30), 0 1px 2px rgba(7, 20, 46, 0.08)',
        'soft-sm': '0 4px 12px -7px rgba(7, 20, 46, 0.22)',
        'soft-lg': '0 22px 45px -20px rgba(7, 20, 46, 0.34), 0 5px 14px -8px rgba(7, 20, 46, 0.12)',
      }
    },
  },
  plugins: [],
}
