// Apenas a reconstrução histórica usa o índice anterior à publicação do caderno.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');

function lerAntesDoCaderno(rel) {
  if (!/^(?:m[1-9]\/|[123]\/)?index\.html$/.test(rel)) return fs.readFileSync(path.join(root, rel), 'utf8');
  return execFileSync('python3', ['scripts/caderno_modulo.py', '--historico', rel], {
    cwd: root, encoding: 'utf8'
  });
}

module.exports = {lerAntesDoCaderno};
