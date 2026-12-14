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
        // Refined sea-glass palette: quiet surfaces, deep ink, one clear action colour.
        editorial: {
          cream: '#F4F8F7',
          creamSoft: '#FBFCFC',
          dark: '#0F1C20',
          darkSoft: '#17282B',
          ink: '#183033',
          inkMuted: '#5D7073',
          sand: '#DCE8E5',
          sandDark: '#2A3C3F',
        },
        // Brand action: calm sea-glass teal.
        accent: {
          50: '#EDF7F5',
          100: '#DBEEEA',
          200: '#B8DBD3',
          300: '#8FC5B9',
          400: '#63A99B',
          500: '#3A8075',
          600: '#2E6C63',
          700: '#24564F',
          800: '#1D4742',
          900: '#153B37',
          950: '#0E2F2B',
        },
        // Growth & correctness.
        growth: {
          50: '#F0F7F3',
          100: '#DDEEE3',
          500: '#39765B',
          600: '#2B5E49',
          700: '#234D3D',
        },
        // Motivation & streak.
        streak: {
          50: '#FFF9EF',
          100: '#FCEED7',
          500: '#BE7A25',
          600: '#985E16',
        },
        // Diagnostic alert.
        pitfall: {
          50: '#FBF4F3',
          100: '#F4E3E1',
          500: '#B65A58',
          600: '#944643',
        },
        // Compatibility aliases for older screens. They intentionally map to
        // the same refined palette so legacy modules do not lose their colour.
        oxford: {
          50: '#EDF7F5',
          100: '#DBEEEA',
          200: '#B8DBD3',
          300: '#8FC5B9',
          400: '#63A99B',
          500: '#3A8075',
          600: '#2E6C63',
          700: '#24564F',
        },
        mint: {
          50: '#F0F7F3',
          100: '#DDEEE3',
          300: '#9BC8AA',
          400: '#6EA980',
          500: '#39765B',
          600: '#2B5E49',
        },
        midnight: {
          800: '#2A3C3F',
          900: '#0F1C20',
          950: '#0B1518',
        },
      },
      boxShadow: {
        'editorial': '0 8px 24px -16px rgba(24, 48, 51, 0.28), 0 1px 2px rgba(24, 48, 51, 0.06)',
        'editorial-hover': '0 18px 36px -18px rgba(24, 48, 51, 0.34), 0 4px 10px -6px rgba(24, 48, 51, 0.12)',
        'soft': '0 10px 28px -18px rgba(24, 48, 51, 0.30), 0 1px 2px rgba(24, 48, 51, 0.08)',
        'soft-sm': '0 4px 12px -7px rgba(24, 48, 51, 0.22)',
        'soft-lg': '0 22px 45px -20px rgba(24, 48, 51, 0.34), 0 5px 14px -8px rgba(24, 48, 51, 0.12)',
      }
    },
  },
  plugins: [],
}
