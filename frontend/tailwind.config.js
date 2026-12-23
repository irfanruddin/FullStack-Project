/** Brand colors use the shared UrbanCart palette variables. */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "rgb(var(--uc-ink) / <alpha-value>)",
        gold: {
          DEFAULT: "rgb(var(--uc-gold) / <alpha-value>)",
          dark: "rgb(var(--uc-gold-dark) / <alpha-value>)",
        },
        mist: "rgb(var(--uc-mist) / <alpha-value>)",
        card: "rgb(var(--uc-card) / <alpha-value>)",
        line: "rgb(var(--uc-line) / <alpha-value>)",
        muted: "rgb(var(--uc-muted) / <alpha-value>)",
        body: "rgb(var(--uc-body) / <alpha-value>)",
        sand: "rgb(var(--uc-sand) / <alpha-value>)",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["DM Sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
