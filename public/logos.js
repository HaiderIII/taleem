const r = document.documentElement
document.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.c) r.dataset.p = b.dataset.c; else delete r.dataset.p
  document.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b)))
}))
const n = document.querySelector('[data-nuit]')
n.addEventListener('click', () => { const nuit = r.dataset.t !== 'nuit'; if (nuit) r.dataset.t = 'nuit'; else delete r.dataset.t; n.setAttribute('aria-pressed', String(nuit)) })
