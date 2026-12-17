import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    bg: "#080a10", card: "#10141d", line: "#1c2330",
    ram: "#6ea8fe", disk: "#b48ef7", cpu: "#4ade80",
  } } },
  plugins: [],
};
export default config;
