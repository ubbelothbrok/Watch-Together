/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // WatchTogether brand palette
        brand: {
          50: '#f0eaff',
          100: '#d4c5ff',
          200: '#b89eff',
          300: '#9b77ff',
          400: '#8055ff',
          500: '#6633ff',   // Primary purple
          600: '#5529d9',
          700: '#4420b3',
          800: '#33178c',
          900: '#220f66',
        },
        accent: {
          50: '#e8f0ff',
          100: '#c5d9ff',
          200: '#9fc0ff',
          300: '#78a7ff',
          400: '#5591ff',
          500: '#337aff',   // Primary blue
          600: '#2963d9',
          700: '#1f4db3',
          800: '#17398c',
          900: '#0f2666',
        },
        surface: {
          50: '#f5f5f7',
          100: '#e4e4e9',
          200: '#c8c8d0',
          300: '#9e9eab',
          400: '#6b6b7b',
          500: '#45455a',
          600: '#2d2d3f',
          700: '#1e1e2e',   // Card backgrounds
          800: '#151521',   // Main background
          900: '#0d0d16',   // Deepest background
          950: '#08080f',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.25rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
};
