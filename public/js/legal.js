// Comportamentos das páginas simples (legais e 404): menu, botões sem ação.
(() => {
  document.addEventListener('click', (e) => { if (e.target.closest('.noop')) e.preventDefault(); });
  const b = document.getElementById('burger');
  if (b) b.addEventListener('click', () => document.body.classList.toggle('menu-open'));
})();
