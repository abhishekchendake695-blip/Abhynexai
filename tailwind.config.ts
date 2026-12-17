import type { Config } from "tailwindcss";

const rgb = (n: string) => `rgb(var(--${n}) / <alpha-value>)`;
const scale = (name: string, keys: number[]) => Object.fromEntries(keys.map((k) => [k, rgb(`${name}-${k}`)]));

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Colours come from CSS variables (src/styles/index.css) so light and dark themes can differ.
      colors: {
        slate: scale("slate", [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
        indigo: scale("indigo", [50, 100, 200, 300, 400, 500, 600, 700, 900, 950]),
        sky: scale("sky", [200, 500, 900]),
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"], display: ["Sora", "Inter", "sans-serif"] },
      boxShadow: { soft: "0 6px 24px rgba(15,23,42,.07)", glow: "0 10px 40px rgba(250,204,21,.25)" },
    },
  },
  plugins: [],
} satisfies Config;
