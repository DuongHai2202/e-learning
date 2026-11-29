/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', '"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', '"Be Vietnam Pro"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Warm Editorial Palette (Print magazine & human-crafted warmth)
        editorial: {
          cream: '#F7F4EF',       // Warm cotton paper canvas (Light mode)
          creamSoft: '#FAF8F5',   // Subtle soft surface
          dark: '#0E141E',        // Deep midnight navy (Dark mode)
          darkSoft: '#141D2B',    // Dark card surface
          ink: '#1A2332',         // Deep Oxford navy primary text
          inkMuted: '#526071',    // Secondary body text
          sand: '#E5DED5',        // Fine 1px hairline border
          sandDark: '#222F42',    // Fine dark hairline border
        },
        // Brand Action Accent: Warm Terracotta / Amber (Human, intellectual, non-AI)
        accent: {
          50: '#FDF6F3',
          100: '#FAECE6',
          200: '#F5D8CD',
          500: '#C86945',         // Primary Terracotta Action
          600: '#B85C3A',         // Hover state
          700: '#994829',
        },
        // Growth & Correctness (Refined Sage & Forest Green)
        growth: {
          50: '#F2F7F4',
          100: '#E1EDE5',
          500: '#2D6A4F',
          600: '#1B4D3E',
        },
        // Motivation & Streak (Warm Ochre / Gold)
        streak: {
          50: '#FFFDF5',
          100: '#FEF9E3',
          500: '#D48B16',
          600: '#B57209',
        },
        // Diagnostic Alert (Muted Coral)
        pitfall: {
          50: '#FDF3F2',
          100: '#FBE4E3',
          500: '#C24D47',
          600: '#A83B36',
        }
      },
      boxShadow: {
        'editorial': '0 2px 8px -2px rgba(26, 35, 50, 0.05), 0 1px 3px 0 rgba(26, 35, 50, 0.03)',
        'editorial-hover': '0 12px 30px -6px rgba(26, 35, 50, 0.08), 0 4px 10px -2px rgba(26, 35, 50, 0.04)',
      }
    },
  },
  plugins: [],
}
