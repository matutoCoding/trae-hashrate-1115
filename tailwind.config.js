/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        ink: {
          50: "#f4f7f5",
          100: "#e6ede8",
          200: "#cddcd3",
          300: "#a7c2b1",
          400: "#79a289",
          500: "#548468",
          600: "#3e6a51",
          700: "#315542",
          800: "#1d4e3e",
          900: "#14352b",
          950: "#0a1d17",
        },
        amber: {
          50: "#fbf6eb",
          100: "#f3e7c9",
          200: "#e9d291",
          300: "#dfbb59",
          400: "#c9a961",
          500: "#b48a3f",
          600: "#966e32",
          700: "#785529",
          800: "#604421",
          900: "#4a3419",
        },
        sand: {
          50: "#faf8f4",
          100: "#f5f1ea",
          200: "#ebe3d3",
          300: "#ddd0b7",
          400: "#cab694",
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Source Han Serif SC"', 'serif'],
        sans: ['"Noto Sans SC"', '"Source Han Sans SC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Cascadia Code"', 'monospace'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(29, 78, 62, 0.08)',
        'lift': '0 8px 30px -4px rgba(29, 78, 62, 0.12)',
        'gold': '0 0 0 1px rgba(201, 169, 97, 0.3), 0 4px 20px -2px rgba(201, 169, 97, 0.15)',
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'ripple': {
          '0%': { transform: 'scale(0.8)', opacity: '0.8' },
          '100%': { transform: 'scale(2)', opacity: '0' },
        },
        'pulse-ring': {
          '0%': { boxShadow: '0 0 0 0 rgba(201, 169, 97, 0.4)' },
          '70%': { boxShadow: '0 0 0 10px rgba(201, 169, 97, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(201, 169, 97, 0)' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.5s ease-out both',
        'ripple': 'ripple 0.6s ease-out',
        'pulse-ring': 'pulse-ring 1.5s ease-out infinite',
      },
    },
  },
  plugins: [],
};
