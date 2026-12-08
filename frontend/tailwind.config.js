/** Paleta da equipe: preto, branco e vermelho de faixa. Mude as cores só aqui. */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          black: "#0B0B0C",
          red: "#C8102E",
          "red-dark": "#9E0C24",
        },
        surface: "#F7F7F8",
      },
    },
  },
  plugins: [],
};
