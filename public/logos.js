const r = document.documentElement
r.dataset.p = 'petrole'
document.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
  r.dataset.p = b.dataset.c
  document.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b)))
}))
const n = document.querySelector('[data-nuit]')
n.addEventListener('click', () => { const nuit = r.dataset.t !== 'nuit'; if (nuit) r.dataset.t = 'nuit'; else delete r.dataset.t; n.setAttribute('aria-pressed', String(nuit)) })
