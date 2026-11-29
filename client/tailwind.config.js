/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["DM Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["DM Serif Display", "Georgia", "serif"],
      },
      colors: {
        indigo: {
          50: "#eff8f3",
          100: "#d9efe2",
          200: "#b6dfc8",
          300: "#86caa7",
          400: "#50ad80",
          500: "#2b9167",
          600: "#197852",
          700: "#126044",
          800: "#104d38",
          900: "#0d3f30",
          950: "#06261c",
        },
      },
      boxShadow: {
        card: "0 2px 6px rgb(15 35 28 / 0.035), 0 12px 32px rgb(15 35 28 / 0.035)",
        soft: "0 20px 60px rgb(9 35 26 / 0.12)",
      },
    },
  },
  plugins: [],
};
