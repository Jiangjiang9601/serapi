/* Stage optional dictionaries for NSIS installer only. */
const fs = require('node:fs');
const path = require('node:path');

const electronDir = path.join(__dirname, '..');
const src = path.join(electronDir, '..', 'dictionaries');
const dest = path.join(electronDir, 'build', 'dictionaries');

if (!fs.existsSync(src)) {
  console.error('dictionaries directory missing:', src);
  process.exit(1);
}
fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.cpSync(src, dest, { recursive: true });
let bytes = 0;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else bytes += fs.statSync(full).size;
  }
};
walk(dest);
console.log(`installer dictionaries staged: ${(bytes / (1024 * 1024)).toFixed(1)} MB`);
