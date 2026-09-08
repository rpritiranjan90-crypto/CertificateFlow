/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#6366F1',
          hover: '#4F46E5',
          light: '#818CF8',
          secondary: '#06B6D4',
          'secondary-hover': '#0891B2',
          ai: '#A855F7',
        },
        surface: {
          app: '#08090D',
          card: '#10131A',
          elevated: '#161A23',
          border: 'rgba(255, 255, 255, 0.08)',
          'border-hover': 'rgba(255, 255, 255, 0.16)',
        },
        status: {
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
          info: '#38BDF8',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'glass-sm': '0 2px 8px rgba(0, 0, 0, 0.35)',
        'glass-md': '0 8px 24px -4px rgba(0, 0, 0, 0.5)',
        'glass-lg': '0 20px 40px -8px rgba(0, 0, 0, 0.65)',
        'aurora-glow': '0 0 30px -4px rgba(99, 102, 241, 0.25)',
      },
      borderRadius: {
        'cf-sm': '8px',
        'cf-md': '12px',
        'cf-lg': '16px',
        'cf-xl': '24px',
      }
    },
  },
  plugins: [],
}
