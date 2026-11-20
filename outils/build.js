// Usage : node outils/build.js  → régénère simulateur-potion.html à partir de ui.html + engine.js + regles/donnees.json
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
require('./regles.js').ecrireDonnees(); // donnees.json à jour avec regles/regles.md
const u = fs.readFileSync(path.join(dir, 'ui.html'), 'utf8');
const e = fs.readFileSync(path.join(dir, 'engine.js'), 'utf8');
const d = fs.readFileSync(path.join(dir, 'regles', 'donnees.json'), 'utf8');
if (!u.includes('/*ENGINE*/')) throw new Error('marqueur /*ENGINE*/ absent de ui.html');
const bloc = `window.POTION_DONNEES = ${d.trim()};\n${e}`;
fs.writeFileSync(path.join(dir, 'simulateur-potion.html'), u.split('/*ENGINE*/').join(bloc));
console.log('simulateur-potion.html régénéré');
