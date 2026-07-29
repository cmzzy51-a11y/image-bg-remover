import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: "#C9A96E",
        "primary-dark": "#B8944F",
        beige: {
          50: "#FDFBF7",
          100: "#F5F0EB",
          150: "#EDE6DB",
          200: "#E5DDD0",
          300: "#D5C9B5",
          400: "#C5B59A",
          500: "#B5A17F",
          600: "#A08D6E",
          700: "#8B7A5D",
          800: "#76674C",
          900: "#61543B",
        },
        warm: {
          50: "#FAF8F5",
          100: "#F0EDE5",
          200: "#E0D9CC",
          300: "#D0C5B2",
          400: "#BFB199",
          500: "#AF9D80",
          600: "#9A896A",
          700: "#857555",
          800: "#706140",
          900: "#5B4E2B",
        },
      },
    },
  },
  plugins: [],
};

export default config;