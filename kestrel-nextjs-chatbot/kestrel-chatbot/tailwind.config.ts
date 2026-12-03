import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#FAF8F5",
        stone: {
          surface: "#F3F0EA",
          bubble: "#EFECE6",
          border: "#E5E0D8",
        },
        ink: {
          primary: "#1A1917",
          secondary: "#66615B",
          muted: "#9A948C",
        },
        terracotta: {
          DEFAULT: "#B84A27",
          hover: "#9A3B1D",
          soft: "#F7EAE5",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-newsreader)", "Georgia", "serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
