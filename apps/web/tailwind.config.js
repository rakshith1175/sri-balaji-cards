export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { ink: "#050505", char: "#1a1918", gold: "#c9a96e", "gold-lo": "#8c7344", ivory: "#f3eee3" },
    fontFamily: { serif: ['"Cormorant Garamond"', "Georgia", "serif"], sans: ['"Hanken Grotesk"', "system-ui", "sans-serif"] }
  } },
  plugins: []
};
