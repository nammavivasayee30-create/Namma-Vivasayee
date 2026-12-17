/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#14532D",
          50: "#F0FDF4",
          100: "#DCFCE7",
          600: "#16A34A",
          700: "#15803D",
          800: "#166534",
          900: "#14532D",
          950: "#0B2E1A",
        },
        fresh: "#22C55E",
        harvest: "#EAB308",
        // Young paddy: the page background — a pale green-white instead of plain cream.
        cream: "#F3F7EE",
        charcoal: "#1D2B22",
        // Field colours used by the landscape artwork (far hills → near paddy).
        paddy: { far: "#CFE3B5", mid: "#8DBF63", near: "#3F7F3A", deep: "#1F4E2C" },
        // Wet soil, for footer and furrow lines.
        soil: { DEFAULT: "#4A3423", light: "#7A5A3E" },
      },
      fontFamily: {
        // Both families carry Tamil and Latin. Headings: an editorial serif; text: a plain Indian sans.
        sans: ['"Mukta Malar"', "system-ui", "sans-serif"],
        display: ['"Noto Serif Tamil"', "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
