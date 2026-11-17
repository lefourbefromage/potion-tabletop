// Usage : node outils/build.js  → régénère simulateur-potion.html à partir de ui.html + engine.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
const u = fs.readFileSync(path.join(dir, 'ui.html'), 'utf8');
const e = fs.readFileSync(path.join(dir, 'engine.js'), 'utf8');
if (!u.includes('/*ENGINE*/')) throw new Error('marqueur /*ENGINE*/ absent de ui.html');
fs.writeFileSync(path.join(dir, 'simulateur-potion.html'), u.split('/*ENGINE*/').join(e));
console.log('simulateur-potion.html régénéré');
