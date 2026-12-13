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
        comic: {
          ink: "#080808",
          charcoal: "#1B2028",
          text: "#111111",
          graphite: "#222222",
          muted: "#4A463D",
          paper: "#F4F0E7",
          "paper-bright": "#FAF7F0",
          "paper-alt": "#EAE2D0",
          red: "#C93632",
          "red-dark": "#9E2421",
          yellow: "#E6B747",
          "yellow-dark": "#C69324",
          gold: "#D4AF37",
          blue: "#315C85",
          "blue-dark": "#214161",
          green: "#259D4A",
          "green-bright": "#38C158",
        },
      },
      fontFamily: {
        display: ["var(--font-oswald)", "Impact", "Arial Narrow", "sans-serif"],
        comic: ["var(--font-bangers)", "var(--font-oswald)", "Impact", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        "comic-xs": "2px 2px 0px #080808",
        comic: "4px 4px 0px #080808",
        "comic-lg": "6px 6px 0px #080808",
        "comic-red": "4px 4px 0px #C93632",
        "comic-yellow": "4px 4px 0px #E6B747",
        "comic-gold": "5px 5px 0px #D4AF37",
      },
    },
  },
  plugins: [],
};

export default config;
