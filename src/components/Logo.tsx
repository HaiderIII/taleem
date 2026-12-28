/** Le logo : une pousse qui sort d'un livre ouvert (choisi par les bénévoles le 28/12/2026). Il suit le jour et la nuit. */
export default function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path className="fill-accent" d="M30.6 42.6C15.6 40.4 7.6 27 11 7.6C24.8 13.4 34 26.6 30.6 42.6Z" />
      <path className="fill-logo-or" d="M34.8 42.6C33 30.6 40 19.6 55.6 16.8C57 31.4 48.4 41.4 34.8 42.6Z" />
      <path className="fill-accent" d="M32 60.3C26 53.8 17 51.8 6 52.8V45.8C17 44.8 27 46.3 32 51.3C37 46.3 47 44.8 58 45.8V52.8C47 51.8 38 53.8 32 60.3Z" />
    </svg>
  )
}
