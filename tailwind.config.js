/** @type {import('tailwindcss').Config} */

// Charte Taleem : règles du site Fineec (association/site), couleurs « le manuscrit ».
// Voir docs/charte.md. Toutes les couleurs passent par des variables CSS (src/index.css).
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'system-ui', '-apple-system', 'sans-serif'],
      },

      colors: {
        bg:     v('bg'),
        card:   v('card'),
        sunken: v('sunken'),
        ink:    v('ink'),
        muted:  v('muted'),
        subtle: v('subtle'),
        line:   v('line'),

        // Bleu canard : agir.
        accent:      v('accent'),
        'on-accent': v('on-accent'),
        // Le texte posé sur une couleur pleine (vert, rouge, encre…) : blanc le jour, foncé la nuit.
        'sur-plein': v('sur-plein'),
        // Le voile derrière un panneau ouvert.
        voile: v('voile'),
        // Vert olive : acquis, fait.
        success: v('success'),
        // Or : aujourd'hui, maintenant.
        now:       v('now'),
        'now-ink': v('now-ink'),
        // La feuille dorée du logo.
        'logo-or': v('logo-or'),
        // Le texte posé sur l'or plein : foncé, jour et nuit.
        'sur-now': 'rgb(24 40 45 / <alpha-value>)',
        // Rouge brique : attention.
        attention: v('attention'),
        // Aubergine : les jeux.
        jeu: v('jeu'),

        // Code couleur du comportement (toujours accompagné du mot).
        vert:   v('vert'),
        orange: v('orange'),
        rouge:  v('rouge'),
      },

      // Rien sous 14 px, 16 px pour le texte courant (règle Fineec).
      fontSize: {
        micro:     ['0.875rem',  { lineHeight: '1.2rem'  }], // 14 px — pastilles, métadonnées
        label:     ['0.875rem',  { lineHeight: '1.25rem' }], // 14 px — libellés, onglets
        'body-sm': ['0.9375rem', { lineHeight: '1.4rem'  }], // 15 px
        body:      ['1rem',      { lineHeight: '1.55rem' }], // 16 px
        title:     ['1.25rem',   { lineHeight: '1.6rem', letterSpacing: '-0.01em' }],
        heading:   ['1.875rem',  { lineHeight: '2.15rem', letterSpacing: '-0.03em' }],
        display:   ['2.75rem',   { lineHeight: '2.9rem', letterSpacing: '-0.035em' }],
      },

      borderRadius: {
        sm: '3px', DEFAULT: '6px', lg: '6px', xl: '8px', '2xl': '12px',
      },

      boxShadow: {
        card: '0 1px 2px rgb(var(--ink) / 0.06)',
        lg:   '0 8px 28px rgb(var(--ink) / 0.12)',
      },

      // Durées et courbe de Fineec.
      transitionDuration: { court: '160ms', moyen: '280ms', long: '560ms' },
      transitionTimingFunction: { doux: 'cubic-bezier(.2, .7, .2, 1)' },

      // Marge Fineec : 32 px sur téléphone, 80 px sur ordinateur ; colonne de 80rem.
      spacing: { marge: 'clamp(2rem, 5.6vw, 5rem)' },
      maxWidth: { colonne: '80rem' },
    },
  },
  plugins: [],
}
