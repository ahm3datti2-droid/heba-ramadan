import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: "#FDFBF7",
        cream: "#FAF6EE",
        gold: {
          DEFAULT: "#C9A227",
          light: "#E3C766",
          dark: "#A8861B",
        },
        burgundy: {
          DEFAULT: "#7A1F2B",
          dark: "#5C1620",
          light: "#9A3040",
        },
        rose: {
          DEFAULT: "#C98A7D",
          light: "#EFC9BC",
          soft: "#F7E8E2",
        },
      },
      fontFamily: {
        sans: ["var(--font-cairo)", "system-ui", "sans-serif"],
        serif: ["var(--font-amiri)", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
