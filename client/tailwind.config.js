/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // MMC Logo Exact Color Palette (Neat, Warm & Attractive)
        cream: '#FFFDF5',    // Logo background warm ivory
        sand: '#F5E6D3',     // Soft warm beige (cards / borders / inputs)
        latte: '#D35400',    // Burnt orange / terracotta (buttons & accents)
        mocha: '#7A2E0E',    // Deep rich chestnut brown (circle & primary)
        espresso: '#4A1803', // Darkest roasted brown (sharp readable text)
        gold: '#F5A623',     // Sunrise yellow-gold (highlights & ribbons)
      },
      boxShadow: {
        soft: '0 8px 24px -10px rgba(74, 24, 3, 0.16)',
        card: '0 12px 32px -12px rgba(122, 46, 14, 0.22)',
        glow: '0 0 24px -4px rgba(245, 166, 35, 0.45)', // Warm sunrise glow
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        // --- Smooth Core Animations ---
        fadeUp: {
          '0%': { opacity: 0, transform: 'translateY(16px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
        scaleIn: {
          '0%': { opacity: 0, transform: 'scale(0.94)' },
          '100%': { opacity: 1, transform: 'scale(1)' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        slideUp: {
          '0%': { opacity: 0, transform: 'translateY(28px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        // --- MMC Signature Smooth Animations ---
        sunGlow: {
          '0%, 100%': { boxShadow: '0 0 12px rgba(245, 166, 35, 0.28)' },
          '50%': { boxShadow: '0 0 28px rgba(211, 84, 0, 0.55)' },
        },
        bounceSoft: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        // cubic-bezier(0.16, 1, 0.3, 1) -> Ultra-smooth Apple/iOS style motion
        'fade-up': 'fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fadeIn 0.35s ease-out both',
        'scale-in': 'scaleIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in': 'slideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-up': 'slideUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both',
        float: 'float 6s ease-in-out infinite',
        'sun-glow': 'sunGlow 3s ease-in-out infinite',
        'bounce-soft': 'bounceSoft 2.8s ease-in-out infinite',
        shimmer: 'shimmer 2.6s linear infinite',
      },
    },
  },
  plugins: [],
};