/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Orbitron', 'Space Grotesk', 'sans-serif'],
        sans: ['Noto Sans', 'Noto Sans Devanagari', 'Noto Sans Tamil', 'system-ui', 'sans-serif']
      },
      colors: {
        mission: {
          bg: '#040814',
          surface: '#0a1224',
          panel: 'rgba(12, 22, 44, 0.78)',
          border: 'rgba(56, 189, 248, 0.22)',
          cyan: '#22d3ee',
          emerald: '#10b981',
          amber: '#f59e0b',
          crimson: '#f43f5e'
        }
      },
      boxShadow: {
        glowCyan: '0 0 24px rgba(34, 211, 238, 0.22)',
        glowEmerald: '0 0 24px rgba(16, 185, 129, 0.22)',
        glowAmber: '0 0 24px rgba(245, 158, 11, 0.22)'
      }
    }
  },
  plugins: []
};
