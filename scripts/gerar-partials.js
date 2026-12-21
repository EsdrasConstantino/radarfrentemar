// Gera api/_lib/partials.js (cabeçalho e rodapé) a partir de public/projeto.html,
// para as páginas do blog usarem exatamente o mesmo topo e rodapé do site.
// Rode depois de mudar o menu ou o rodapé:  npm run partials
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'projeto.html'), 'utf8');
const corte = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const header = corte('  <!-- ===== HEADER ===== -->', '  <main id="projeto">');
const footer = corte('  <!-- ===== FOOTER ===== -->', '  <script src="/js/icons.js"></script>');
if (!header || !footer) throw new Error('Marcadores não encontrados em projeto.html');
const out = `// Gerado por scripts/gerar-partials.js a partir de public/projeto.html. Não edite à mão.\nmodule.exports = ${JSON.stringify({ header, footer }, null, 2)};\n`;
fs.writeFileSync(path.join(__dirname, '..', 'api', '_lib', 'partials.js'), out);
console.log('partials.js gerado');
