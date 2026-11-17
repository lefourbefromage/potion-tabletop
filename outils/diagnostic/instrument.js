const fs = require('fs');
let s = fs.readFileSync(require('path').join(__dirname, '../../engine.js'), 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('introuvable: ' + a.slice(0, 60)); s = s.replace(a, b); };
// 1. sorts gratuits de l'Archimage défaussés
rep("const cast = !p.hand.includes(c);", "const cast = !p.hand.includes(c); G.stats.archiFree=(G.stats.archiFree||0)+1; if(!cast){G.stats.archiLost=(G.stats.archiLost||0)+1; G.stats.archiLostK=G.stats.archiLostK||{}; G.stats.archiLostK[c.k]=(G.stats.archiLostK[c.k]||0)+1; if(OFFENSIVE.includes(c.k)){const ev=Math.max(0,...P.filter(q=>q!==p).map(q=>attackValue(p,q,c.k)*(1-blockChance(p,q,c.k,false)))); if(ev>0.3) G.stats.archiLostGood=(G.stats.archiLostGood||0)+1;}}");
// 2. combo complet disponible mais non posé (après brassage), et en particulier sur la commande qui sort
rep("      brew(p);\n", "      brew(p);\n      { const h=handCount(p); const free=p.caul.some(c=>c.state==='fill'&&!c.cmd); if(free){ G.stats.turnsFree=(G.stats.turnsFree||0)+1; const ok=G.board.filter(cmd=>FAM.every(f=>need(cmd)[f]<=h[f])); if(ok.length){G.stats.missCombo=(G.stats.missCombo||0)+1; G.stats.missByProf=G.stats.missByProf||{}; G.stats.missByProf[p.pr.name]=(G.stats.missByProf[p.pr.name]||0)+1; if(ok.includes(G.board[G.board.length-1])) G.stats.missExpiring=(G.stats.missExpiring||0)+1; if(lastPhase()) G.stats.missLast=(G.stats.missLast||0)+1;} } }\n");
// 3. Légendaires défaussés par la limite de main
rep("const extra = p.hand.splice(lim);", "const extra = p.hand.splice(lim); G.stats.forcedL=(G.stats.forcedL||0)+extra.filter(c=>c.t==='ing'&&c.f==='L').length; G.stats.forcedSort=(G.stats.forcedSort||0)+extra.filter(c=>c.t==='sort').length;");
// 4. action principale tirée au hasard
rep("if (R() > p.pr.reflexion) choice = R() < 0.4;", "G.stats.mainDec=(G.stats.mainDec||0)+1; if (R() > p.pr.reflexion) { const old=choice; choice = R() < 0.4; G.stats.mainRandom=(G.stats.mainRandom||0)+1; if(old!==choice) G.stats.mainFlip=(G.stats.mainFlip||0)+1; }");
// 5. goule : cartes prises utiles ?
rep("const u = cardUse(p, c, nd);\n          if (u >= 6", "const u = cardUse(p, c, nd); G.stats.ghoulUseful=(G.stats.ghoulUseful||0)+(nd[c.f]>0?1:0); G.stats.ghoulUsefulExist=(G.stats.ghoulUsefulExist||0)+(ings.some(x=>nd[x.f]>0)?1:0);\n          if (u >= 6");
// 6. défense jouée en réaction contre une attaque faible
rep("if (dmg >= keep || R() > tgt.pr.reflexion) {", "if (dmg >= keep || R() > tgt.pr.reflexion) { G.stats.defUsed=(G.stats.defUsed||0)+1; if(dmg<1) G.stats.defWeak=(G.stats.defWeak||0)+1;");
fs.writeFileSync(__dirname + '/engine-instr.js', s);
console.log('ok');
