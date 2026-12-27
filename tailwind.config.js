/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#1B2827", muted: "#56625F" },
        paper: { DEFAULT: "#FFFFFF", warm: "#FAF8F4", sunk: "#F2EFE8" },
        line: { DEFAULT: "#E6E1D7", strong: "#CFC8BA" },
        ocean: { DEFAULT: "#0B5A60", dark: "#08464B", tint: "#E3EFEF" },
        terra: { DEFAULT: "#AE4525", tint: "#FBECE3" },
        amber: { DEFAULT: "#D98A1F" },
      },
      fontFamily: {
        sans: ["'Hanken Grotesk Variable'", "system-ui", "sans-serif"],
        display: ["'Newsreader Variable'", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgb(27 40 39 / 0.05), 0 6px 20px -8px rgb(27 40 39 / 0.14)",
        float: "0 2px 6px rgb(27 40 39 / 0.08), 0 16px 40px -12px rgb(27 40 39 / 0.25)",
      },
    },
  },
  plugins: [],
};
