/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          400: '#3B93FF',
          500: '#007AFF',
          600: '#0062CC',
        },
        neutral: {
          950: '#0A0A0A',
          900: '#141414',
          700: '#3F3F46',
          500: '#A1A1AA',
          400: '#E4E4E7',
        },
        success: {
          500: '#34D399',
        },
        warning: {
          500: '#FBBF24',
        },
        error: {
          500: '#F87171',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      spacing: {
        'xs': '8px',
        'sm': '16px',
        'md': '24px',
        'lg': '32px',
        'xl': '48px',
        'xxl': '64px',
      },
      borderRadius: {
        'sm': '8px',
        'md': '12px',
      },
      boxShadow: {
        'glow': '0 0 12px 2px rgba(0, 122, 255, 0.4)',
        'glow-hover': '0 0 16px 4px rgba(0, 122, 255, 0.6)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s cubic-bezier(0.25, 0.1, 0.25, 1)',
        'scale-in': 'scaleIn 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
  darkMode: 'class',
}