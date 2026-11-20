// Moteur de simulation — Potion
(function (root) {
  const FAM = ['H', 'O', 'M', 'L'];
  const FAM_NAME = { H: 'Herbe', O: 'Occulte', M: 'Minéral', L: 'Légendaire' };

  // Recettes [Herbe, Occulte, Minéral, Légendaire]
  const COMMANDES = [
    ['Simple', 2, 0, 0, 0], ['Simple', 0, 2, 0, 0], ['Simple', 1, 1, 0, 0], ['Simple', 0, 1, 1, 0],
    ['Simple', 1, 0, 1, 0], ['Simple', 0, 0, 2, 0], ['Simple', 1, 0, 0, 1],
    ['Rare', 3, 0, 0, 0], ['Rare', 0, 3, 0, 0], ['Rare', 1, 2, 0, 0], ['Rare', 0, 1, 2, 0],
    ['Rare', 1, 1, 1, 0], ['Rare', 2, 1, 0, 0], ['Rare', 0, 1, 1, 1], ['Rare', 1, 0, 1, 1],
    ['Épique', 2, 2, 0, 0], ['Épique', 1, 3, 0, 0], ['Épique', 1, 2, 1, 0], ['Épique', 4, 0, 0, 0],
    ['Épique', 1, 1, 2, 0], ['Épique', 1, 1, 1, 1],
    ['Légendaire', 2, 2, 1, 0], ['Légendaire', 2, 1, 2, 0], ['Légendaire', 2, 1, 1, 1], ['Légendaire', 1, 1, 1, 2],
  ];

  const COMMANDES_EXTRA = [
    ['Simple', 0, 1, 0, 1], ['Simple', 0, 0, 1, 1],
    ['Rare', 0, 2, 1, 0], ['Rare', 2, 0, 1, 0], ['Rare', 0, 0, 3, 0],
    ['Épique', 2, 0, 2, 0], ['Épique', 0, 2, 2, 0], ['Épique', 1, 0, 2, 1],
    ['Légendaire', 1, 2, 1, 1], ['Légendaire', 3, 1, 1, 0],
  ];
  // Répartition exponentielle : 14 Simples, 10 Rares, 7 Épiques, 4 Légendaires (35)
  const COMMANDES_EXPO = [
    ['Simple', 2, 0, 0, 0], ['Simple', 2, 0, 0, 0], ['Simple', 0, 2, 0, 0], ['Simple', 0, 2, 0, 0],
    ['Simple', 0, 0, 2, 0], ['Simple', 0, 0, 2, 0], ['Simple', 1, 1, 0, 0], ['Simple', 1, 1, 0, 0],
    ['Simple', 1, 0, 1, 0], ['Simple', 1, 0, 1, 0], ['Simple', 0, 1, 1, 0], ['Simple', 1, 0, 0, 1],
    ['Simple', 0, 1, 0, 1], ['Simple', 0, 0, 1, 1],
    ['Rare', 3, 0, 0, 0], ['Rare', 0, 3, 0, 0], ['Rare', 1, 2, 0, 0], ['Rare', 0, 1, 2, 0], ['Rare', 1, 1, 1, 0],
    ['Rare', 2, 1, 0, 0], ['Rare', 0, 2, 1, 0], ['Rare', 2, 0, 1, 0], ['Rare', 0, 1, 1, 1], ['Rare', 1, 0, 1, 1],
    ['Épique', 2, 2, 0, 0], ['Épique', 1, 3, 0, 0], ['Épique', 1, 2, 1, 0], ['Épique', 4, 0, 0, 0],
    ['Épique', 1, 1, 2, 0], ['Épique', 2, 0, 2, 0], ['Épique', 1, 1, 1, 1],
    ['Légendaire', 2, 2, 1, 0], ['Légendaire', 2, 1, 2, 0], ['Légendaire', 2, 1, 1, 1], ['Légendaire', 1, 1, 1, 2],
  ];
  const ROLES = ['Ingénieuse', 'Glaneuse', 'Chapardeuse', 'Radine', 'Archimage', 'Alchimiste', 'Nécromancien'];
  const OFFENSIVE = ['souffle', 'surchauffe', 'invisibilite', 'gobelin'];
  const DEF_FOR = { souffle: 'parefeu', gobelin: 'parchemin', invisibilite: 'detection', surchauffe: 'souffle' };
  const PERM_FOR = { souffle: 'flamme', gobelin: 'chevalier', invisibilite: 'chevalier' };

  function defaultConfig() {
    const C = {
      phases: 8, fullMoon: 4, startGold: 4, startHand: 3, handLimit: 7, draw: 2, boardSize: 5,
      merchantItems: 6, magicSorts: 3, sellPrice: 1, missionBonus: 6,
      // Tableau (choix de Vincent, 20/11) : une commande prise est remplacée tout de suite (nouvelle à gauche) ;
      // à chaque tour de table, la plus ancienne (à droite) retourne sous la pile des commandes.
      // boardRefill 'round' / expireTo 'out' = ancien tableau (trou jusqu'à la fin du tour de table, commande retirée du jeu).
      boardRefill: 'instant', expireTo: 'deck',
      // Sorts (20/11) : défausse des sorts à part, remélangée quand la pile est vide (false = sous la pile des sorts) ;
      // étals complétés après le tour de chaque joueur (6 objets, 3 sorts), renouvelés en fin de tour de table.
      sortDiscard: true, marketTopUp: true,
      defenseIsSpell: true,
      deck: { H: 28, O: 26, M: 19, L: 8, grimoire: 0, ticket: 3, chaudron: 2, eau: 2, pierre: 1, bourse: 4, genie: 1 },
      price: { H: 1, O: 2, M: 1, L: 4, grimoire: 1, ticket: 1, chaudron: 3, eau: 3, pierre: 7, bourse: 3, genie: 5 },
      value: { H: 2, O: 3, M: 2, L: 5 },
      sizeBonus: [0, 0, 0, 1, 2, 4],
      sorts: {
        souffle: [5, 2], surchauffe: [4, 2], invisibilite: [3, 3], gobelin: [3, 2],
        parefeu: [3, 2], parchemin: [3, 2], detection: [3, 2], chevalier: [1, 6], flamme: [1, 5],
        stagiaire: [3, 2], troc: [2, 1], distraction: [2, 3], fouille: [2, 1],
      },
      thresholds: { crafteur: 4, negociant: 30, archimage: 3, necromancien: 10 },
      aventurier: { power: 'draw3', mission: 'legend1' },
      curieux: { mission: 'troisFam', limit: 99 },
      negociant: { bonus: 4, power: 'none' },
      smartSpend: true,
      archimage: { power: 'drawCast', mission: 'none' }, archiCastMode: 'discard',
      startSorts: 1,
      drawPlusSort: true,
      necroExtra: 3,
      necroNoSort: true,
      alchiMode: 'none',
      keepIngredients: false,
      necroMode: 'ghoul',
      necroCemOnce: true,
      // ----- règles communes -----
      sortsUnder: true, newMoonEnd: true, noSell: true, rolesPerPlayer: 'auto',
      genieUnique: true, genieNow: true, genieRandom: true, geniePts: 8,
      // Règles des cartes (19/11, valeur ancienne entre parenthèses) :
      genieWish: 'deckTop', // Vœu : 1re commande de la pioche des commandes ('dice' = commande du tableau au dé, 6 = au choix)
      bourseKeep: true, // Bourse gardée en main, ouverte quand on veut (false = ouverte dès qu'on l'obtient)
      soufflePL: false, // Souffle glacé sans effet de pleine lune (true = retarde de 2 tours)
      surchMode: 'hold', // Surchauffe : ingrédients restants repris en main, commande en attente ; reposée complète au tour suivant, sinon elle retourne au tableau ('refill' = on complète la pile quand on veut)
      distractionMode: 'combo', defenseOneTurn: true, defenseMode: 'reaction',
      buyLimit: 0,
      scoring: 'prestige', cmdGold: 'fixed3', cmdGoldFixed: 2, cmdGoldLeg: 2, cmdSet: 'expo',
      collMin: 1,
      // ----- IA -----
      aiVersion: 2, // 1 = ancienne IA (bruit uniforme, pile ou face), 2 = IA corrigée (softmax, lapsus, coups évidents). Un profil peut forcer sa version avec pr.ai
      reuseCaulRoles: [], // rôles qui peuvent réutiliser dans le tour un chaudron vidé par une validation immédiate (ex. ['Alchimiste'])
    };
    // ----- un bloc par rôle : une session d'équilibrage ne modifie QUE le bloc de son rôle -----
    Object.assign(C, { // Ingénieuse (ex-Crafteur / Ingénieur)
      craftKeep: true, craftImmune: false, craftBonus: 1, craftMode: 'half', craftNoCaul: true,
    });
    Object.assign(C, { // Glaneuse (ex-Aventurier)
      advDiscardGold: true, advBonus: 4, advMode: 'epicLeg', advEL: 1, // +1 pt par commande Épique ou Légendaire validée (17/11)
    });
    Object.assign(C, { // Chapardeuse (ex-Voleur)
      thiefRandom: true, thiefMarket: false, negoDiv: 2, negoMul: 1, thiefFixed: 8, thiefThr: 8,
      thiefPower: true, thiefDice: true, thiefDiceFree: true, thiefWin: 1, thiefSix: 2,
      // Larcin (17/11) : chaque tour, 1 objet gratuit au marché (pas de Légendaire) ; plus de dé ni de bonus de fin
      thiefLarcin: true, thiefLarcinPlayer: false, thiefNoLeg: true, thiefBonus: false,
      thiefIgnorePerm: false, // 20/11 : ses attaques ne passent plus outre les défenses permanentes (absent de la carte)
    });
    Object.assign(C, { // Radine (ex-Curieux / Radin / Collectionneur)
      // Coffre (carte du 19/11) : chestMode 'move1' = le coffre reste devant elle ; à son tour, elle range 1 Item OU en reprend 1 ;
      // +chestIncome pièce par Item au coffre au début du tour. 'turn' = ancien coffre (rempli en fin de tour, vidé en main au début du suivant).
      chestMode: 'move1', chestOnly: true, collChest: 3, collDiscount: 0, chestIncome: 1, chestIncomeMax: 3, curDiv: 2,
      collScore: 'gold', radinDiv: 2, // 'gold' = Radine : 1 pt pour radinDiv pièces ; 'chest' = ancien Collectionneur (prix des objets du coffre)
      curFixed: 0, curThr: 6, curBonus: 1,
    });
    Object.assign(C, { // Archimage
      archiDistinct: true, archiCastBonus: 0, archiNoLimit: false, archiPower: null, archiSwap: 2,
      archiActBonus: 0, archiPerSort: 2, archiFixed: 0, // 18/11 : retour à 2 pts par sort différent, sans points fixes (choix de Vincent)
    });
    Object.assign(C, { // Alchimiste
      alchiTrans: true, alchiDiff: 0, alchiDistinct: 1, alchiAll: 2, alchiBonus: 0,
      alchiReuse: true, // réutilise dans le tour un chaudron vidé par une validation immédiate (Eau de lune, nouvelle lune)
    });
    Object.assign(C, { // Nécromancien
      cemSize: 3, necroCemPts: 0, necroDraw: true,
      ghoulN: 1, ghoulNoL: null, ghoulAny: true, ghoulDeck: true, necroJoker: 1, necroOcc: 0, necroOccDiv: 1, necroOccCmd: 0, necroOccMin: 1, necroOccFixed: 6, necroOccThr: 6, necroBig: 0, necroDoneDiv: 0, necroDonePts: 1, necroFixed: 0, necroThr: 4, necroThrOcc: false,
    });
    return C;
  }

  // ---------- utilitaires ----------
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function shuffle(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function need(cmd) { return { H: cmd[1], O: cmd[2], M: cmd[3], L: cmd[4] }; }
  function size(cmd) { return cmd[1] + cmd[2] + cmd[3] + cmd[4]; }
  function cmdValue(cmd, C) { return cmd[1] * C.value.H + cmd[2] * C.value.O + cmd[3] * C.value.M + cmd[4] * C.value.L + (C.sizeBonus[size(cmd)] || 0); }

  function buildItems(C) {
    const d = [];
    for (const f of FAM) for (let i = 0; i < C.deck[f]; i++) d.push({ t: 'ing', f });
    for (const k of ['grimoire', 'ticket', 'chaudron', 'eau', 'pierre', 'bourse', 'genie']) for (let i = 0; i < (C.deck[k] || 0); i++) d.push({ t: 'bonus', k });
    return d;
  }
  function buildSorts(C) { const d = []; for (const k in C.sorts) for (let i = 0; i < C.sorts[k][0]; i++) d.push({ t: 'sort', k }); return d; }

  // ---------- partie ----------
  function hasRole(p, r) { return !!p && (p.role === r || (p.roles && p.roles.includes(r))); }
  function playGame(C, profiles, seed, wantLog) {
    const R = rng(seed);
    const n = profiles.length;
    const log = wantLog ? [] : null;
    const L = (s) => { if (log) log.push(s); };
    const G = {
      items: shuffle(buildItems(C), R), sorts: shuffle(buildSorts(C), R), discard: [], sortDiscard: [],
      cmdDeck: shuffle((C.cmdSet === 'expo' ? COMMANDES_EXPO : C.extraCmd ? COMMANDES.concat(COMMANDES_EXTRA) : COMMANDES).map((c, i) => Object.assign(c.slice(), { id: i })), R),
      board: [], merchant: [], magician: [], phase: 1,
      goldByPhase: [], stats: { attacks: 0, blocked: 0, reflected: 0, lostAtEnd: 0, potions: 0, pierreUsed: 0, eauUsed: 0, sold: 0, bought: 0 },
    };
    const P = profiles.map((pr, i) => ({
      i, pr, hand: [], gold: C.startGold, caul: [newCaul()], maxCaul: 1, defs: [], perm: [], done: [], role: null,
      own: [], attacksMade: 0, attacksTaken: 0, skip: 0,
    }));
    function newCaul() { return { cmd: null, slots: [], state: 'fill', delay: 0 }; }

    // ----- IA v2 : outils communs -----
    // Version d'IA du joueur (le profil peut la forcer : pr.ai = 1 ou 2). En v1, aucun de ces outils ne tire au hasard.
    // réglages de l'IA v2 (C.aiTune permet de les tester sans toucher au code)
    // drawMul : la pioche apporte du choix (on garde les meilleures cartes, la limite de main sert de tri) que la valeur moyenne
    //   d'une carte ne capte pas → +20 %, réglé par tournoi contre la v1. wait : l'attente d'une plus grosse commande fait perdre (désactivée).
    const TU = Object.assign({ coinStep: 0.3, coinCap: 0.7, tgt: 1.3, junk: 0.7, thrAtk: 1, wait: 0, compl: 1, drawMul: 1.2, keepL: 6 }, C.aiTune || {});
    // Débutant (stratégie simple) : valeurs « naïves » — achète ce qui sert tout de suite, ne pense pas à compléter une autre commande
    const TU_SIMPLE = Object.assign({ junk: 0.45, compl: 0, drawMul: 1 }, C.aiTuneSimple || {});
    const tu = (p, k) => (simple(p) && k in TU_SIMPLE && !(C.aiTune && k in C.aiTune)) ? TU_SIMPLE[k] : TU[k];
    const ai2 = (p) => !!p && ((p.pr && p.pr.ai) || C.aiVersion || 1) >= 2;
    const st = (k, n) => { G.stats[k] = (G.stats[k] || 0) + (n == null ? 1 : n); };
    // température du choix pondéré (en points de prestige) : ~0 pour un Stratège, ~1,3 pour un Débutant
    const temp = (p) => p.pr.temp != null ? p.pr.temp : 2 * Math.pow(1 - p.pr.reflexion, 1.3);
    // taux d'erreurs d'inattention (lapsus) : ~0,5 % pour un Stratège, ~13 % pour un Débutant
    const lapseRate = (p) => p.pr.lapse != null ? p.pr.lapse : 0.2 * Math.pow(1 - p.pr.reflexion, 1.2);
    // Débutant : stratégie simple (glouton, horizon d'un tour), pas de calcul d'attente
    const simple = (p) => p.pr.reflexion < 0.4;
    function lapse(p, kind, f) {
      if (R() >= lapseRate(p) * (f == null ? 1 : f)) return false;
      st('lapse_' + kind); return true;
    }
    // choix pondéré (softmax) : indice tiré avec une probabilité proportionnelle à exp(valeur / température)
    function pickSoft(p, vals) {
      if (!vals.length) return -1;
      let bi = 0; for (let i = 1; i < vals.length; i++) if (vals[i] > vals[bi]) bi = i;
      const T = temp(p); if (T < 0.02 || vals.length === 1) return bi;
      const w = vals.map(v => Math.exp((v - vals[bi]) / T)); const tot = w.reduce((s, x) => s + x, 0);
      let r = R() * tot; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
      return bi;
    }

    function drawItem() {
      if (!G.items.length && !C.noReshuffle) { G.stats.reshuffles = (G.stats.reshuffles || 0) + 1; const back = G.discard.filter(c => c.t !== 'sort'); G.discard = G.discard.filter(c => c.t === 'sort'); G.items = shuffle(back, R); }
      const c = G.items.pop() || null; if (!c) G.stats.emptyDraws = (G.stats.emptyDraws || 0) + 1; return c;
    }
    // les sorts joués ou défaussés vont dans la défausse des sorts (sortDiscard) ou sous la pile des sorts (sortsUnder) :
    // la défausse commune n'a jamais de sorts
    function sweepSorts() { if (!C.sortsUnder && !C.sortDiscard) return; const s = G.discard.filter(c => c.t === 'sort'); if (s.length) { G.discard = G.discard.filter(c => c.t !== 'sort'); if (C.sortDiscard) G.sortDiscard.push(...s); else G.sorts.unshift(...s); } }
    function drawSort() {
      sweepSorts();
      if (!G.sorts.length && C.sortDiscard && G.sortDiscard.length) { G.stats.sortReshuffles = (G.stats.sortReshuffles || 0) + 1; G.sorts = shuffle(G.sortDiscard.splice(0), R); }
      if (!G.sorts.length) { G.stats.sortReshuffles = (G.stats.sortReshuffles || 0) + 1; const back = G.discard.filter(c => c.t === 'sort'); G.discard = G.discard.filter(c => c.t !== 'sort'); G.sorts = shuffle(back, R); }
      return G.sorts.pop() || null;
    }
    function toDiscard(p, c) {
      if (c && c.t === 'sort' && C.sortDiscard) { G.sortDiscard.push(c); return; }
      if (c && c.t === 'sort' && C.sortsUnder) { G.sorts.unshift(c); return; }
      if (p && hasRole(p, 'Nécromancien') && !['drawDiscard', 'common', 'commonTop3', 'cemetery', 'cem3'].includes(C.necroMode)) return p.own.push(c);
      if (C.necroAll) { const nec = P.find(q => hasRole(q, 'Nécromancien')); if (nec) return nec.own.push(c); }
      G.discard.push(c);
    }

    function fillBoard() { while (G.board.length < C.boardSize && G.cmdDeck.length) G.board.unshift(G.cmdDeck.pop()); }
    // commande prise au tableau : remplacée tout de suite (à gauche) avec boardRefill 'instant'
    function takeCmd(cmd) { G.board.splice(G.board.indexOf(cmd), 1); if (C.boardRefill === 'instant') fillBoard(); }
    // étals complétés après le tour d'un joueur (marketTopUp)
    function topUpMarket() {
      while (G.merchant.length < C.merchantItems) { const c = drawItem(); if (!c) break; G.merchant.push(c); }
      while (G.magician.length < C.magicSorts) { const c = drawSort(); if (!c) break; G.magician.push(c); }
    }
    function refreshMarket() {
      G.discard.push(...G.merchant, ...G.magician); G.merchant = []; G.magician = []; sweepSorts();
      for (let i = 0; i < C.merchantItems; i++) { const c = drawItem(); if (c) G.merchant.push(c); }
      for (let i = 0; i < C.magicSorts; i++) { const c = drawSort(); if (c) G.magician.push(c); }
    }
    const isPL = () => (C.phases > 8 ? ((G.phase - 1) % 8) + 1 : G.phase) === C.fullMoon;
    const lastPhase = () => G.phase === C.phases;
    const turnsLeft = () => C.phases - G.phase; // tours restants après celui-ci
    const shopTurnsAfter = () => Math.max(0, C.newMoonEnd ? C.phases - 1 - G.phase : turnsLeft()); // tours restants avec boutiques ouvertes
    // valeur d'une pièce gardée : 1 tant qu'il reste du temps, 0 au dernier tour (sauf Chapardeuse)
    // Chapardeuse qui garde son or pour son bonus de fin (C.thiefBonus === false : Chapardeuse sans bonus)
    const thiefHoard = (p) => hasRole(p, 'Chapardeuse') && C.thiefBonus !== false;
    const coinValue = (p) => {
      if (!(C.scoring === 'prestige' && C.smartSpend)) return 1;
      if (thiefHoard(p) && G.phase >= C.fullMoon) { const near = p.gold <= (C.thiefThr || 0) + 1; return Math.max(Math.min(1, turnsLeft() * 0.3), 1 / (C.negoDiv || 1) + (near ? 1 : 0)); }
      if (hasRole(p, 'Radine') && C.collChest && C.collScore === 'gold' && G.phase >= C.fullMoon) return Math.max(ai2(p) ? Math.min(TU.coinCap, shopTurnsAfter() * TU.coinStep) : Math.min(1, turnsLeft() * 0.3), 1 / (C.radinDiv || 2));
      // v2 : une pièce ne vaut que par les boutiques encore à venir (à la nouvelle lune elles sont fermées → 0 en phase 7)
      if (ai2(p)) return Math.min(TU.coinCap, shopTurnsAfter() * TU.coinStep);
      return Math.min(C.coinCap || 0.7, turnsLeft() * 0.25);
    };

    // ----- évaluation -----
    function handCount(p) { const h = { H: 0, O: 0, M: 0, L: 0 }; for (const c of p.hand) if (c.t === 'ing') h[c.f]++; return h; }
    function missingFor(cau, cmd) {
      const nd = need(cmd); for (const s of cau.slots) nd[s.f]--; return nd;
    }
    function totalNeeds(p) {
      // besoins agrégés des chaudrons en cours (avec ou sans commande)
      const nd = { H: 0, O: 0, M: 0, L: 0 };
      for (const cau of p.caul) {
        const cmd = cau.cmd || cau.target; if (!cmd || cau.state !== 'fill') continue;
        const m = missingFor(cau, cmd); for (const f of FAM) nd[f] += Math.max(0, m[f]);
      }
      return nd;
    }
    // Nécromancien (C.necroJoker) : un Occulte peut remplacer n'importe quel ingrédient non Légendaire.
    // Renvoie le nombre d'ingrédients manquants qu'il peut couvrir (Occultes en trop, plafonné par commande si necroJoker est un nombre).
    function occJoker(p, nd, h) {
      if (!C.necroJoker || !hasRole(p, 'Nécromancien')) return 0;
      const spare = Math.max(0, (h.O || 0) - nd.O), gap = Math.max(0, nd.H - (h.H || 0)) + Math.max(0, nd.M - (h.M || 0));
      return Math.min(spare, gap, C.necroJoker === 'all' ? 99 : C.necroJoker);
    }
    function scoreCmd(p, cmd, avail) {
      const nd = need(cmd); let miss = 0;
      for (const f of FAM) miss += Math.max(0, nd[f] - (avail[f] || 0));
      miss -= occJoker(p, nd, avail);
      const v = cmdValue(cmd, C);
      const rem = turnsLeft() + 1;
      // capacité estimée : ~1,5 ingrédient par tour
      if (miss > rem * 1.5 + 0.5) return -1;
      let s = v / (1 + miss * 0.9);
      const o = p.pr.objectif;
      if (hasRole(p, 'Ingénieuse')) s *= 1 + o * (size(cmd) <= 3 ? 0.6 : -0.2);
      if (hasRole(p, 'Alchimiste')) s *= 1.05;
      // réflexion faible : choix bruité
      if (!ai2(p)) s *= 1 + (1 - p.pr.reflexion) * (R() * 1.6 - 0.8); // v2 : pas de bruit ici, le choix pondéré se fait dans chooseTargets
      return s;
    }
    function chooseTargets(p) {
      const avail = handCount(p);
      for (const cau of p.caul) {
        if (cau.cmd || cau.state !== 'fill') continue;
        let best = null, bs = 0; const opts = [];
        for (const cmd of G.board) {
          if (p.caul.some(c => c.target === cmd)) continue;
          let s = scoreCmd(p, cmd, avail);
          // la commande de droite part à chaque fin de tour : combien de tours lui reste-t-il ?
          const life = G.board.length - G.board.indexOf(cmd); // tours avant de sortir (fin de ce tour compris)
          const nd0 = need(cmd); let miss = 0; for (const f of FAM) miss += Math.max(0, nd0[f] - (avail[f] || 0)); miss -= occJoker(p, nd0, avail);
          if (s > 0 && p.pr.reflexion > 0.4 && miss > life * 1.5) s *= 0.3;
          // concurrence : plus il y a d'adversaires, plus elle risque d'être prise
          if (s > 0) s *= Math.pow(1 - 0.05 * (P.length - 1), Math.max(0, miss - 1));
          if (s > 0) opts.push({ cmd, s });
          if (s > bs) { bs = s; best = cmd; }
        }
        if (ai2(p) && opts.length > 1) best = opts[pickSoft(p, opts.map(o => o.s))].cmd;
        cau.target = best;
      }
    }
    // bonus de fin du Nécromancien, calculé sur ses commandes validées (visibles devant lui)
    function necroEnd(done) {
      let b = 0;
      if (C.necroOcc) b += C.necroOcc * Math.floor(done.reduce((s, c) => s + c[2], 0) / (C.necroOccDiv || 1));
      if (C.necroOccCmd) b += C.necroOccCmd * done.filter(c => c[2] >= (C.necroOccMin || 1)).length;
      if (C.necroOccFixed && done.reduce((s, c) => s + c[2], 0) >= (C.necroOccThr || 6)) b += C.necroOccFixed;
      if (C.necroBig) b += C.necroBig * done.filter(c => c[0] === 'Épique' || c[0] === 'Légendaire').length;
      if (C.necroDoneDiv) b += Math.floor(done.length / C.necroDoneDiv) * (C.necroDonePts || 1);
      if (C.necroFixed && done.filter(c => !C.necroThrOcc || c[2] > 0).length >= (C.necroThr || 4)) b += C.necroFixed;
      return b;
    }
    function cardUse(p, c, nd) {
      // utilité d'une carte en main (pour défausse / vente)
      if (c.t === 'ing') {
        let u = nd[c.f] > 0 ? 10 + C.value[c.f] : C.value[c.f] * 0.6;
        // v2 : un ingrédient demandé par une commande du tableau garde de la valeur ; un Légendaire utile passe avant les sorts
        if (ai2(p) && !(nd[c.f] > 0) && (c.f === 'L' || G.board.some(cmd => need(cmd)[c.f] > 0))) u += c.f === 'L' ? (TU.keepL || 0) : 1;
        if (C.necroJoker && c.f === 'O' && !(nd.O > 0) && (nd.H > 0 || nd.M > 0) && hasRole(p, 'Nécromancien')) u = Math.max(u, 8 + C.value.O);
        if (hasRole(p, 'Glaneuse') && G.phase >= C.fullMoon && C.scoring === 'prestige') {
          const cnt = p.hand.filter(x => x.t === 'ing' && x.f === c.f).length;
          if (cnt <= 1) u += C.advBonus * (0.4 + p.pr.objectif);
        }
        return u;
      }
      if (c.t === 'bonus') return c.k === 'pierre' ? 14 : c.k === 'eau' ? 9 : 4;
      if (c.t === 'sort') {
        let u = OFFENSIVE.includes(c.k) ? 3 + 5 * p.pr.agressivite : 5;
        if (hasRole(p, 'Archimage') && G.phase >= C.fullMoon) { const dup = C.archiDistinct && p.hand.filter(x => x !== c && x.t === 'sort' && x.k === c.k).length > 0; if (!dup) u += (C.archiPerSort || 0) * (1 + 3 * p.pr.objectif) + (turnsLeft() <= 1 ? 4 : 0); }
        return u;
      }
      return 0;
    }
    // bonus de fin du rôle pour une main / un or donnés (sert à l'IA pour ne pas saboter son bonus)
    function roleBonus(p, hand, gold) {
      if (C.scoring !== 'prestige' || !p.role) return 0;
      let b = 0;
      const fams = new Set(hand.filter(c => c.t === 'ing').map(c => c.f));
      if (hasRole(p, 'Glaneuse') && C.advMode === 'none') {} else if (hasRole(p, 'Glaneuse') && C.advMode === 'leg') b += (C.advLegPts || 3) * hand.filter(c => c.t === 'ing' && c.f === 'L').length;
      else if (hasRole(p, 'Glaneuse')) { const nf = fams.size; b += C.advMode === 'allFam' ? (nf === 4 ? C.advBonus : 0) : C.advMode === 'threeFam' ? (nf >= 3 ? C.advBonus : 0) : C.advBonus * nf; }
      if (hasRole(p, 'Radine') && C.collChest && C.collScore === 'gold') b += Math.floor(gold / (C.radinDiv || 2));
      else if (hasRole(p, 'Radine') && C.collChest) b += C.chestOnly ? bestChest(hand.concat(p.chest || [])) : distinctCost(hand.concat(p.chest || []));
      else if (hasRole(p, 'Radine')) { const nh = Math.min((C.curieux || {}).limit || 8, hand.length); b += Math.floor(nh / (C.curDiv || 1)) * (C.curBonus != null ? C.curBonus : 1) + (nh >= C.curThr ? (C.curFixed || 0) : 0); }
      if (hasRole(p, 'Archimage')) b += (C.archiPerSort || 0) * (C.archiDistinct ? new Set(hand.filter(c => c.t === 'sort').map(c => c.k)).size : hand.filter(c => c.t === 'sort').length);
      if (hasRole(p, 'Nécromancien') && C.necroOccPts) b += C.necroOccPts * hand.filter(c => c.t === 'ing' && c.f === 'O').length;
      if (hasRole(p, 'Nécromancien') && C.necroCemPts && C.necroMode !== 'cem3') b += C.necroCemPts * Math.min(C.cemSize || 5, hand.length);
      if (thiefHoard(p)) b += Math.floor(gold / (C.negoDiv || 1)) + (gold >= C.thiefThr ? (C.thiefFixed || 0) : 0);
      return b;
    }
    const bestChest = (arr) => { const best = {}; for (const c of arr) { if (c.t !== 'ing' && c.t !== 'bonus') continue; const key = c.t === 'ing' ? c.f : c.k; best[key] = C.price[key] || 0; } return Object.values(best).sort((a, b) => b - a).slice(0, C.collChest || 3).reduce((s, x) => s + x, 0); };
    const distinctCost = (arr) => { const seen = new Set(); let s = 0; for (const c of arr) { if (c.t !== 'ing' && c.t !== 'bonus') continue; const key = c.t === 'ing' ? c.f : c.k; if (seen.has(key)) continue; seen.add(key); s += C.price[key] || 0; } return s; };
    // poids du bonus de fin selon le temps restant (le joueur s'y intéresse de plus en plus)
    const endWeight = (p) => p.pr.objectif * (turnsLeft() === 0 ? 1 : turnsLeft() === 1 ? 0.75 : turnsLeft() === 2 ? 0.4 : 0.15) + (turnsLeft() === 0 ? 0.3 * p.pr.reflexion : 0);
    // Chapardeuse : refuse une dépense qui le ferait passer sous son objectif de pièces (s'il est atteignable)
    function thiefGuard(p, cost) {
      if (!thiefHoard(p) || C.scoring !== 'prestige' || p.pr.reflexion < 0.4) return false;
      const thr = C.thiefThr || 0, after = p.gold - cost;
      if (after >= thr) return false;
      const reachable = p.gold >= thr || (thr - after) <= turnsLeft() * 1.5 + 1;
      return reachable && R() < 0.4 + 0.6 * p.pr.objectif;
    }
    // cartes visibles « en main » (le cimetière du Nécromancien est à part, devant lui)
    function visibleHand(q) { return (hasRole(q, 'Nécromancien') && C.necroMode === 'cemetery') ? Math.max(Math.min(q.hand.length, C.handLimit), q.hand.length - (C.cemSize || 5)) : q.hand.length; }
    function bonusAs(role, hand, gold) { const fake = { role, roles: [role], pr: {} }; return roleBonus(fake, hand, gold); }
    // ce que les autres savent des sorts d'un joueur : seulement ceux achetés à la boutique (type connu)
    function knownSorts(q) {
      const left = {}; for (const c of q.hand) if (c.t === 'sort') left[c.k] = (left[c.k] || 0) + 1;
      const out = []; for (const k of (q.knownSorts || [])) if (left[k] > 0) { left[k]--; out.push(k); }
      q.knownSorts = out; return out;
    }
    // nombre de sorts qu'on peut supposer dans une main (connus + part estimée des cartes inconnues)
    function estSorts(q) { const kn = knownSorts(q).length; return kn + Math.max(0, visibleHand(q) - kn) * 0.3; }
    // soupçon qu'un adversaire a tel rôle, d'après ce qu'on voit à la table (0..1)
    function suspicion(q) {
      if (C.scoring !== 'prestige' || G.phase < C.fullMoon || C.noRoles) return { Chapardeuse: 0, Radine: 0, Archimage: 0 };
      const ns = knownSorts(q).length, nh = visibleHand(q);
      const cl = x => Math.max(0, Math.min(1, x));
      return { Chapardeuse: cl((q.gold - 4) / 6), Radine: cl((nh - 5) / 3), Archimage: cl((ns - 1) / 3) };
    }
    // bonus de fin caché estimé (le plus plausible)
    // v2 : n'utilise que l'information publique (nombre de cartes en main, or, sorts achetés à la boutique)
    const CHEST_EST = 2.5; // prix moyen estimé d'un objet du coffre du Collectionneur
    function estBonus(q, obs) {
      const s = suspicion(q);
      const cur = ai2(obs) ? Math.min(C.collChest || 3, visibleHand(q)) * CHEST_EST : bonusAs('Radine', q.hand, 0);
      return Math.max(s.Chapardeuse * bonusAs('Chapardeuse', [], q.gold), s.Radine * cur, s.Archimage * (C.archiPerSort || 0) * estSorts(q));
    }
    // menace visible : prestige déjà marqué (public), potions en cours, or, + bonus caché estimé (selon la réflexion de l'observateur)
    function leaderScore(q, obs) {
      const est = obs ? estBonus(q, obs) * obs.pr.reflexion * 0.8 : 0;
      return leaderScoreBase(q) + est;
    }
    function leaderScoreBase(q) {
      let v = (q.prestige || 0) + q.gold * 0.5;
      for (const cau of q.caul) if (cau.cmd) v += cmdValue(cau.cmd, C) * (cau.state === 'decoct' ? 0.8 : 0.4 * cau.slots.length / size(cau.cmd));
      return v;
    }

    // ----- attaques -----
    const DEF_CARDS = ['parefeu', 'parchemin', 'detection'];
    function useCounter(att, tgt, k) { // l'attaquant joue Distraction pour passer outre ?
      if (C.distractionMode !== 'combo') return false;
      const di = att.hand.findIndex(c => c.t === 'sort' && c.k === 'distraction'); if (di < 0) return false;
      const v = attackValue(att, tgt, k);
      if (v < 2 && (ai2(att) || R() < att.pr.reflexion)) return false; // pas la peine de griller une carte rare
      toDiscard(att, att.hand.splice(di, 1)[0]); G.stats.distractions = (G.stats.distractions || 0) + 1;
      L(`  ${name(att)} contre avec Distraction !`);
      if (isPL()) { tgt.perm.forEach(x => G.discard.push({ t: 'sort', k: x })); tgt.perm = []; }
      return true;
    }
    function resolveAttack(att, tgt, k, ignore) {
      G.stats.attacks++; att.attacksMade++; tgt.attacksTaken++;
      const pl = isPL();
      if (ignore) { G.stats.distracted = (G.stats.distracted || 0) + 1; L(`  Distraction : la protection de ${name(tgt)} est ignorée.`); applyEffect(att, tgt, k, pl); return; }
      const perm = PERM_FOR[k];
      if (perm && tgt.perm.includes(perm) && !(C.thiefIgnorePerm && hasRole(att, 'Chapardeuse'))) {
        if (C.defenseMode === 'reaction' && useCounter(att, tgt, k)) { applyEffect(att, tgt, k, pl); return; }
        G.stats.blocked++; if (pl) { G.stats.reflected++; applyEffect(tgt, att, k, false); } L(`  ${name(tgt)} est protégé par une défense permanente.`); return;
      }
      if (C.defenseMode === 'reaction') {
        // la cible peut jouer une défense depuis sa main
        const hi = tgt.hand.findIndex(c => c.t === 'sort' && c.k === DEF_FOR[k]);
        if (hi >= 0) {
          const keep = hasRole(tgt, 'Archimage') && turnsLeft() <= 1 ? (C.archiPerSort || 0) : 0; // garder le sort pour ses points ?
          const dmg = attackValue(att, tgt, k) / Math.max(0.35, 1) ; 
          let play;
          if (!ai2(tgt)) play = dmg >= keep || R() > tgt.pr.reflexion;
          else {
            // v2 : on se défend toujours (coup évident). Seul l'Archimage réfléchit : le sort gardé peut lui rapporter
            // ses points de fin (s'il n'en a pas d'autre du même type), d'autant plus sûrement que la fin approche.
            play = true;
            if (hasRole(tgt, 'Archimage') && C.scoring === 'prestige') {
              const d0 = tgt.hand[hi];
              const dup = C.archiDistinct && tgt.hand.some(c => c !== d0 && c.t === 'sort' && c.k === d0.k);
              const tl = turnsLeft(), sure = tl === 0 ? 1 : tl === 1 ? 0.8 : tl === 2 ? 0.5 : 0.3;
              play = dmg >= (dup ? 0 : (C.archiPerSort || 0) * sure);
            }
          }
          if (play) {
            const d = tgt.hand.splice(hi, 1)[0]; toDiscard(tgt, d); G.stats.defPlayed = (G.stats.defPlayed || 0) + 1;
            L(`  ${name(tgt)} montre ${d.k} pour annuler l'attaque.`);
            if (useCounter(att, tgt, k)) { applyEffect(att, tgt, k, pl); return; }
            G.stats.blocked++;
            if (pl && d.k !== 'souffle') { G.stats.reflected++; applyEffect(tgt, att, k, false); }
            return;
          }
        }
        applyEffect(att, tgt, k, pl); return;
      }
      const di = tgt.defs.indexOf(DEF_FOR[k]);
      if (di >= 0) {
        const d = tgt.defs.splice(di, 1)[0]; toDiscard(tgt, { t: 'sort', k: d }); G.stats.blocked++;
        L(`  ${name(tgt)} retourne une défense : attaque annulée.`);
        if (pl && d !== 'souffle') { G.stats.reflected++; applyEffect(tgt, att, k, false); }
        return;
      }
      applyEffect(att, tgt, k, pl);
    }
    function applyEffect(att, tgt, k, pl) {
      const x = pl ? 2 : 1;
      if (k === 'souffle') {
        const xs = C.soufflePL === false ? 1 : x; // carte du 19/11 : plus d'effet de pleine lune
        if (C.craftImmune && hasRole(tgt, 'Ingénieuse')) { tgt._immuneShown = true; L(`  ${name(tgt)} est insensible au Souffle glacé (Ingénieuse).`); }
        const cau = (C.craftImmune && hasRole(tgt, 'Ingénieuse')) ? null : tgt.caul.find(c => c.state === 'decoct'); if (cau) { cau.delay += xs; L(`  Décoction de ${name(tgt)} retardée de ${xs} tour(s).`); }
      } else if (k === 'surchauffe') {
        const cau = tgt.caul.filter(c => c.slots.length).sort((a, b) => b.slots.length - a.slots.length)[0];
        const sm = C.surchMode || 'refill';
        if (cau && sm === 'hold') {
          // carte du 19/11 : 1 (2 à la pleine lune) ingrédient détruit, les autres reviennent en main ; la commande reste en attente
          // devant le joueur : il peut reposer la potion complète à son prochain tour, sinon elle retourne au tableau (voir brew)
          for (let i = 0; i < x && cau.slots.length; i++) { const j = Math.floor(R() * cau.slots.length); const s = cau.slots.splice(j, 1)[0]; if (!s.ghost) toDiscard(tgt, s); }
          for (const s of cau.slots) if (!s.ghost) tgt.hand.push(s);
          G.stats.surchFail = (G.stats.surchFail || 0) + 1;
          cau.slots = []; cau.state = 'fill'; cau.delay = 0; cau.target = null; cau.hold = true;
          L(`  Surchauffe : ${name(tgt)} reprend ses ingrédients, la commande reste en attente un tour.`);
        }
        else if (cau && sm !== 'refill') {
          // 1 (ou 2 à la pleine lune) ingrédient(s) détruit(s)
          for (let i = 0; i < x && cau.slots.length; i++) toDiscard(tgt, cau.slots.splice(Math.floor(R() * cau.slots.length), 1)[0]);
          G.stats.surchFail = (G.stats.surchFail || 0) + 1;
          if (sm === 'destroy') { cau.slots.forEach(s => toDiscard(tgt, s)); G.cmdDeck.unshift(cau.cmd); L(`  Surchauffe : la potion de ${name(tgt)} est ratée, tout part à la défausse.`); }
          else { cau.slots.forEach(s => tgt.hand.push(s)); G.board.unshift(cau.cmd); L(`  Surchauffe : ${name(tgt)} reprend ses ingrédients, la commande retourne au tableau.`); }
          cau.cmd = null; cau.slots = []; cau.state = 'fill'; cau.delay = 0; cau.target = null;
        }
        else if (cau) for (let i = 0; i < x && cau.slots.length; i++) { const s = cau.slots.splice(Math.floor(R() * cau.slots.length), 1)[0]; toDiscard(tgt, s); cau.state = 'fill'; cau.delay = 0; L(`  Surchauffe : ${name(tgt)} perd un ingrédient (${FAM_NAME[s.f]}).`); }
      } else if (k === 'invisibilite') {
        for (let i = 0; i < x && tgt.hand.length && visibleHand(tgt) > 0; i++) { const c = tgt.hand.splice(Math.floor(R() * tgt.hand.length), 1)[0]; att.hand.push(c); }
        L(`  ${name(att)} vole ${x} carte(s) à ${name(tgt)}.`);
      } else if (k === 'gobelin') {
        const g = Math.min(tgt.gold, 2 * x); tgt.gold -= g; att.gold += g; L(`  Gobelin : ${name(att)} vole ${g} pièce(s) à ${name(tgt)}.`);
      }
    }
    const name = (p) => `J${p.i + 1}`;

    // ----- validation -----
    function validate(p, cau, how) {
      G.stats.valPhase = G.stats.valPhase || {}; const vk = (p.role || 'aucun') + '|' + G.phase; G.stats.valPhase[vk] = (G.stats.valPhase[vk] || 0) + 1;
      const v = cmdValue(cau.cmd, C); p.done.push(cau.cmd); G.stats.potions++;
      if (C.scoring === 'prestige') { p.prestige = (p.prestige || 0) + v; const sz = size(cau.cmd); G.stats.cmdGoldIn = (G.stats.cmdGoldIn || 0) + (C.cmdGoldFixed != null ? C.cmdGoldFixed : 3) + (cau.cmd[4] > 0 ? (C.cmdGoldLeg || 0) : 0); p.gold += C.cmdGold === 'size' ? sz : C.cmdGold === 'fixed2' ? 2 : C.cmdGold === 'half' ? Math.ceil(v / 2) : (C.cmdGoldFixed != null ? C.cmdGoldFixed : 3) + (cau.cmd[4] > 0 ? (C.cmdGoldLeg || 0) : 0); }
      else p.gold += v;
      L(`  ${name(p)} valide une commande ${cau.cmd[0]} (+${v} or)${how ? ' — ' + how : ''}.`);
      let kept = null;
      if (C.craftKeep && hasRole(p, 'Ingénieuse')) { const nd = totalNeeds(p); const cands = cau.slots.filter(s => !s.ghost && s.f !== 'L'); if (cands.length) { kept = cands.sort((a, b) => cardUse(p, b, nd) - cardUse(p, a, nd))[0]; p.hand.push(kept); G.stats.craftKept = (G.stats.craftKept || 0) + 1; } }
      if (!C.keepIngredients) for (const s of cau.slots) if (!s.ghost && s !== kept) toDiscard(p, s);
      const keep = p.caul.indexOf(cau); p.caul[keep] = newCaul();
    }
    function magOpen() { return C.newMoonEnd ? !lastPhase() : G.phase !== 1; }
    function shopsOpen() { return !(C.newMoonEnd && lastPhase()); }
    function onComplete(p, cau) {
      if ((C.newMoonEnd && lastPhase())) { G.stats.nmInstant = (G.stats.nmInstant || 0) + 1; validate(p, cau, 'Nouvelle lune'); return; }
      if (hasRole(p, 'Alchimiste')) {
        const am = C.alchiMode || 'all';
        if (am === 'all' || (am === 'small' && size(cau.cmd) <= 3) || (am === 'small4' && size(cau.cmd) <= 4)) { validate(p, cau, 'Alchimiste'); p.prestige = (p.prestige || 0) + (C.alchiBonus || 0); return; }
        if (am === 'minus1') { const r = validate(p, cau, 'Alchimiste'); p.prestige = (p.prestige || 0) - 1; return r; }
      }
      const ei = p.hand.findIndex(c => c.t === 'bonus' && c.k === 'eau');
      const v = cmdValue(cau.cmd, C);
      if (ei >= 0 && (lastPhase() || (isPL() && v >= 8) || (v >= 12 && R() < p.pr.reflexion))) {
        const e = p.hand.splice(ei, 1)[0]; toDiscard(p, e); G.stats.eauUsed++;
        if (isPL() && cau.slots.length) { const s = cau.slots.splice(Math.floor(R() * cau.slots.length), 1)[0]; p.hand.push(s); }
        return validate(p, cau, 'Eau de pleine lune');
      }
      cau.state = 'decoct'; cau.delay = 0;
    }

    // ----- tour d'un joueur -----
    function turn(p) {
      p._played = G.phase;
      if (p.chest && p.chest.length) { if (C.chestIncome) { const inc = Math.min(C.chestIncome * p.chest.length, C.chestIncomeMax != null ? C.chestIncomeMax : 99); p.gold += inc; G.stats.chestGold = (G.stats.chestGold || 0) + inc; } if (C.chestMode !== "move1") { p.hand.push(...p.chest); p.chest = []; } } // move1 : le coffre reste (Intérêts : +1 par Item au coffre)
      sweepSorts();
      // les défenses consommables posées au tour précédent expirent
      if (C.defenseOneTurn !== false && p.defs.length) { for (const k of p.defs) toDiscard(p, { t: 'sort', k }); G.stats.defExpired = (G.stats.defExpired || 0) + p.defs.length; p.defs = []; }
      L(`${name(p)}${p.role ? ' (' + p.role + ')' : ''} — ${p.gold} or, ${p.hand.length} cartes`);
      if (p.skip) { p.skip--; return; }
      // v2 : lapsus « oubli du pouvoir de rôle ce tour-ci » (pouvoirs actifs : Archimage, Alchimiste, Chapardeuse, Nécromancien)
      p._forget = ai2(p) && !!p.role && ['Archimage', 'Alchimiste', 'Chapardeuse', 'Nécromancien'].some(r => hasRole(p, r)) && lapse(p, 'pouvoir', 0.5);
      // 0. pouvoirs de début de tour
      if (hasRole(p, 'Glaneuse')) {
        const pw = (C.aventurier || {}).power || 'draw1';
        if (pw === 'draw1') { const c = drawItem(); if (c) gain(p, c); }
        if (pw === 'draw1discard1') { const c = drawItem(); if (c) { gain(p, c); const nd = totalNeeds(p); let wi = 0, wu = 1e9; p.hand.forEach((x, j) => { const u = cardUse(p, x, nd); if (u < wu) { wu = u; wi = j; } }); if (p.hand.length) toDiscard(p, p.hand.splice(wi, 1)[0]); } }
        if (pw === 'look3keep1') { const got = []; for (let i = 0; i < 3; i++) { const c = drawItem(); if (c) got.push(c); } if (got.length) { const nd = totalNeeds(p); got.sort((a, b) => cardUse(p, b, nd) - cardUse(p, a, nd)); p._adv = got.slice(1); gain(p, got[0]); G.items.unshift(...got.slice(1)); } }
        if (pw === 'altTurn') { p._alt = !p._alt; if (p._alt) { const c = drawItem(); if (c) gain(p, c); } }
      }
      if (hasRole(p, 'Archimage')) {
        const ap = (C.archimage || {}).power || 'ifNone';
        if (ap === 'drawCast' && ai2(p)) for (let ac = 0; ac < (C.archiCount || 1); ac++) {
          // v2 : le sort gratuit est évalué avec la vraie main (Distraction, Troc…) et lancé dès que sa valeur attendue est positive
          const c = drawSort(); if (!c) continue;
          st('archiFree'); p.hand.push(c);
          if (!p._forget) spellPhase(p, c);
          const cast = !p.hand.includes(c);
          if (cast) { G.stats.cast = (G.stats.cast || 0) + 1; p.prestige = (p.prestige || 0) + (C.archiCastBonus || 0); if (G.phase >= C.fullMoon) p.casts = (p.casts || 0) + 1; }
          else {
            st('archiLost'); if (OFFENSIVE.includes(c.k) && P.some(q => q !== p && attackValue(p, q, c.k) > 0)) st('archiLostAtk');
            const acm = C.archiCastMode || (C.archiCastOrDiscard ? 'discard' : 'keep');
            if (acm !== 'keep') { p.hand.splice(p.hand.indexOf(c), 1); if (acm === 'under') G.sorts.unshift(c); else { toDiscard(p, c); if (acm === 'sell') { p.gold += 1; G.stats.archiSold = (G.stats.archiSold || 0) + 1; } } }
          }
        } else if (ap === 'drawCast') for (let ac = 0; ac < (C.archiCount || 1); ac++) {
          const c = drawSort();
          if (c) {
            const saved = p.hand; p.hand = [c];
            spellPhase(p);
            const cast = !p.hand.includes(c); st('archiFree'); if (!cast) { st('archiLost'); if (OFFENSIVE.includes(c.k) && P.some(q => q !== p && attackValue(p, q, c.k) > 0)) st('archiLostAtk'); } if (cast) { G.stats.cast = (G.stats.cast || 0) + 1; p.prestige = (p.prestige || 0) + (C.archiCastBonus || 0); }
            if (cast && G.phase >= C.fullMoon) p.casts = (p.casts || 0) + 1;
            const acm = C.archiCastMode || (C.archiCastOrDiscard ? 'discard' : 'keep');
            if (!cast && acm === 'discard') { p.hand.forEach(x => toDiscard(p, x)); p.hand = []; }
            if (!cast && acm === 'under') { p.hand.forEach(x => G.sorts.unshift(x)); p.hand = []; }
            if (!cast && acm === 'sell') { p.hand.forEach(x => { toDiscard(p, x); p.gold += 1; G.stats.archiSold = (G.stats.archiSold || 0) + 1; }); p.hand = []; }
            p.hand = saved.concat(p.hand);
          }
        } else if (ap === 'choice') {
          // une action au choix : piocher 1 sort, désamorcer une protection permanente, ou échanger 2 cartes
          p._archiDrew = false;
          const opp = P.filter(q => q !== p);
          const permT = opp.some(q => q.perm.length) && p.hand.some(c => c.t === 'sort' && OFFENSIVE.includes(c.k));
          const full = p.hand.length >= C.handLimit - 1;
          if (!permT && !full && (turnsLeft() <= 3 || R() < 0.6)) { const c = drawSort(); if (c) { p.hand.push(c); p._archiDrew = true; } }
        } else if (ap === 'always' || !p.hand.some(c => c.t === 'sort')) { const c = drawSort(); if (c) p.hand.push(c); }
      }
      if (hasRole(p, 'Nécromancien') && C.necroMode === 'ghoul' && !p._forget) {
        const nd = totalNeeds(p);
        { const ph = G.phase, d = G.discard.filter(c => c.t !== 'sort'); G.stats.ghoulPool = G.stats.ghoulPool || {}; const gp = G.stats.ghoulPool[ph] = G.stats.ghoulPool[ph] || { n: 0, all: 0, ing: 0, L: 0, O: 0, vide: 0 }; gp.n++; gp.all += d.length; gp.ing += d.filter(c => c.t === 'ing').length; gp.L += d.filter(c => c.f === 'L').length; gp.O += d.filter(c => c.f === 'O').length; if (!d.length) gp.vide++; } // composition de la défausse au tour de la goule
        for (let k = 0; k < (C.ghoulN || 2); k++) {
          const ings = G.discard.filter(c => (C.ghoulAny ? c.t !== 'sort' : c.t === 'ing') && !(C.ghoulNoL === 'skip' && c.f === 'L'));
          let c;
          if (!ings.length) { if (!C.ghoulDeck || !G.items.length) break; c = G.items.pop(); G.stats.ghoulDeck = (G.stats.ghoulDeck || 0) + 1; } // défausse vide : dessus de la pioche
          else { c = ings[Math.floor(R() * ings.length)]; if (C.ghoulChoose) { let bu = -1; for (const x of ings) { const u = cardUse(p, x, nd); if (u > bu) { bu = u; c = x; } } } G.discard.splice(G.discard.indexOf(c), 1); }
          if (c.t !== 'ing') { G.stats.ghoulObj = (G.stats.ghoulObj || 0) + 1; const u = cardUse(p, c, nd); if (c.k === 'genie' || c.k === 'chaudron' || c.k === 'bourse' || c.k === 'grimoire' || u >= 6 || p.hand.length < C.handLimit - 1) gain(p, c); else { p.gold += C.sellPrice || 1; G.discard.unshift(c); } continue; }
          G.stats.ghoul = (G.stats.ghoul || 0) + 1; if (c.f === 'L') G.stats.ghoulL = (G.stats.ghoulL || 0) + 1;
          const u = cardUse(p, c, nd);
          if (!(C.ghoulNoL === 'sell' && c.f === 'L') && (u >= 6 || (p.hand.length < C.handLimit - 1 && u >= 2))) { p.hand.push(c); if (nd[c.f] > 0) nd[c.f]--; }
          else { p.gold += C.sellPrice || 1; G.stats.ghoulSold = (G.stats.ghoulSold || 0) + 1; G.discard.unshift(c); }
        }
      }
      if (hasRole(p, 'Nécromancien') && C.necroMode === 'cem3') {
        // cimetière séparé de la main (protégé du vol). Mise en place : il choisit ses cartes dans la défausse.
        p.cem = p.cem || [];
        const cs = C.cemSize || 3; const nd = totalNeeds(p);
        if (!p._cemInit) {
          p._cemInit = true;
          for (let k = 0; k < cs && G.discard.length; k++) { let bi = -1, bu = -1; G.discard.forEach((c, j) => { const u = cardUse(p, c, nd); if (u > bu) { bu = u; bi = j; } }); const c = G.discard.splice(bi, 1)[0]; p.cem.push(c); if (c.t === 'ing') nd[c.f]--; G.stats.cemTaken = (G.stats.cemTaken || 0) + 1; }
        } else {
          // chaque tour, au choix : 1 carte au hasard de la défausse vers le cimetière, OU 1 carte du cimetière vers la main
          let bi = -1, bu = -1; p.cem.forEach((c, j) => { const u = cardUse(p, c, nd); if (u > bu) { bu = u; bi = j; } });
          const room = p.hand.length < C.handLimit;
          const both = C.necroBoth;
          if (C.necroCemPts && turnsLeft() <= 1 && bu < 6 + C.necroCemPts) bi = bi >= 0 && p.cem.length < cs ? -1 : (bu < 6 + C.necroCemPts ? -3 : bi);
          if (bi >= 0 && room && (both || bu >= 6 || p.cem.length >= cs || !G.discard.length || turnsLeft() <= 1)) { p.hand.push(p.cem.splice(bi, 1)[0]); G.stats.cemToHand = (G.stats.cemToHand || 0) + 1; if (!both) bi = -2; }
          if (bi !== -2) if (p.cem.length < cs && G.discard.length) { let pi = Math.floor(R() * G.discard.length); if (C.necroChoose) { let pu = -1; G.discard.forEach((c, j) => { const u = cardUse(p, c, nd); if (u > pu) { pu = u; pi = j; } }); } const c = G.discard.splice(pi, 1)[0]; p.cem.push(c); G.stats.necroDraw = (G.stats.necroDraw || 0) + 1; if (c.t === 'ing' && c.f === 'L') G.stats.necroL = (G.stats.necroL || 0) + 1; }
        }
      }
      if (hasRole(p, 'Nécromancien') && C.necroMode === 'cemetery') {
        // cimetière : jusqu'à 3 cartes hors main, utilisables comme la main ; on le complète depuis la défausse
        const inCem = Math.max(0, p.hand.length - C.handLimit);
        const cs = C.cemSize || 3; let empty = (C.necroCemOnce && p._cemInit) ? 0 : (C.necroCemOnce ? cs : Math.max(0, cs - inCem)); p._cemInit = true;
        const nd = totalNeeds(p);
        while (empty-- > 0 && G.discard.length) {
          let bi = -1, bu = 0; G.discard.forEach((c, j) => { const u = cardUse(p, c, nd); if (u > bu) { bu = u; bi = j; } });
          if (bi < 0 || bu < 2) break; const c = G.discard.splice(bi, 1)[0]; p.hand.push(c); G.stats.cemTaken = (G.stats.cemTaken || 0) + 1; if (c.t === 'ing') { nd[c.f]--; if (c.f === 'L') G.stats.cemL = (G.stats.cemL || 0) + 1; }
        }
        // chaque tour : 1 carte au hasard dans la défausse, en main ou au cimetière
        if (C.necroDraw && G.discard.length) { const c = G.discard.splice(Math.floor(R() * G.discard.length), 1)[0]; p.hand.push(c); G.stats.necroDraw = (G.stats.necroDraw || 0) + 1; if (c.t === 'ing' && c.f === 'L') G.stats.necroL = (G.stats.necroL || 0) + 1; }
      } else if (hasRole(p, 'Nécromancien') && C.necroMode !== 'cem3' && C.necroMode !== 'ghoul') {
        const nm = C.necroMode || 'top3';
        const nd = totalNeeds(p);
        if (nm === 'swap' || nm === 'swap1') {
          // échange autant de cartes que voulu entre sa main et sa défausse (taille de main inchangée)
          for (let guard = 0; guard < 10 && p.own.length && p.hand.length; guard++) {
            let bi = -1, bu = -1; p.own.forEach((c, j) => { const u = cardUse(p, c, nd); if (u > bu) { bu = u; bi = j; } });
            let wi = -1, wu = 1e9; p.hand.forEach((c, j) => { const u = cardUse(p, c, nd); if (u < wu) { wu = u; wi = j; } });
            if (bu <= wu + 0.5) break;
            const inc = p.own.splice(bi, 1)[0]; const out = p.hand.splice(wi, 1)[0];
            p.hand.push(inc); p.own.push(out);
            if (inc.t === 'ing') nd[inc.f]--;
          }
          if (nm === 'swap1' && p.own.length) { let bi = -1, bu = -1; p.own.forEach((c, j) => { const u = cardUse(p, c, nd); if (u > bu) { bu = u; bi = j; } }); if (bu >= 6) p.hand.push(p.own.splice(bi, 1)[0]); }
        } else {
        const pool = (nm === 'common' || nm === 'commonTop3') ? G.discard : p.own;
        const look = (nm === 'top3' || nm === 'commonTop3') ? pool.slice(-3) : pool;
        let best = -1, bu = 0;
        look.forEach((c, j) => { const u = cardUse(p, c, nd); if (u > bu) { bu = u; best = j; } });
        const keepPile = C.scoring !== 'prestige' && p.pr.objectif > 0.5 && p.own.length <= C.thresholds.necromancien;
        const takes = nm === 'two' ? 2 : 1;
        for (let k = 0; k < takes && best >= 0 && bu >= ((nm === 'top3' || nm === 'commonTop3') ? 6 : 6) && !keepPile; k++) {
          const idx = pool.length - look.length + best; p.hand.push(pool.splice(idx, 1)[0]);
          if (k + 1 < takes) { const l2 = nm === 'top3' ? pool.slice(-3) : pool; best = -1; bu = 0; l2.forEach((c, j) => { const u = cardUse(p, c, nd); if (u > bu) { bu = u; best = j; } }); }
        }
        }
      }
      // Chapardeuse : chaque tour, retire une défense posée (même permanente) ou vole 1 pièce
      if (hasRole(p, 'Chapardeuse') && C.thiefPower && !C.thiefDice) {
        const opp = P.filter(q => q !== p);
        const rich = opp.slice().sort((a, b) => b.gold - a.gold)[0];
        const def = opp.filter(q => q.defs.length || q.perm.length).sort((a, b) => leaderScore(b, p) - leaderScore(a, p))[0];
        const wantDef = def && p.hand.some(c => c.t === 'sort' && OFFENSIVE.includes(c.k)) && R() < 0.5;
        if (wantDef) { if (def.perm.length) G.discard.push({ t: 'sort', k: def.perm.pop() }); else G.discard.push({ t: 'sort', k: def.defs.pop() }); L(`  ${name(p)} (Chapardeuse) désamorce une défense de ${name(def)}.`); p._thiefDisarm = true; }
        else if (rich && rich.gold > 0) { rich.gold--; p.gold++; L(`  ${name(p)} (Chapardeuse) vole 1 pièce à ${name(rich)}.`); }
      }
      // Larcin (C.thiefLarcin) : chaque tour, prend gratuitement un objet du marché (au choix) ou un objet au hasard dans la main d'un joueur
      if (hasRole(p, 'Chapardeuse') && C.thiefLarcin && !p._forget) {
        const nd = totalNeeds(p);
        const val = c => c.t === 'ing' ? ingValue(p, c.f, nd) : c.t === 'bonus' ? bonusValue(p, c.k, nd) : 0;
        let best = null, bestV = -1;
        // thiefNoLeg : pas de Légendaire (au marché on ne peut pas le prendre ; tiré chez un joueur, il est rendu)
        const isLeg = c => c.t === 'ing' && c.f === 'L';
        if (shopsOpen() && C.thiefLarcinMarket !== false) for (const c of G.merchant) { if (C.thiefNoLeg && isLeg(c)) continue; const v = val(c); if (v > bestV) { bestV = v; best = c; } }
        // chez un joueur : on ne voit pas sa main → valeur estimée = valeur moyenne d'un objet du marché, + gêne le leader
        const avgV = G.merchant.length ? G.merchant.reduce((a, c) => a + val(c), 0) / G.merchant.length : 1.5;
        const tgt = C.thiefLarcinPlayer === false ? null : P.filter(q => q !== p && q.hand.some(c => c.t !== 'sort')).sort((a, b) => leaderScore(b, p) - leaderScore(a, p))[0];
        const evPlayer = tgt ? avgV + 0.5 : -1;
        G.stats.thiefTries = (G.stats.thiefTries || 0) + 1; p.thiefTries = (p.thiefTries || 0) + 1;
        // thiefSwap : en échange, la Chapardeuse laisse un objet de sa main (le moins utile) au marché ou au joueur volé
        const swap = (dest, got) => { if (!C.thiefSwap) return; const mine = p.hand.filter(c => c.t !== 'sort' && c !== got); if (!mine.length) return;
          const c = mine.sort((a, b) => val(a) - val(b))[0]; p.hand.splice(p.hand.indexOf(c), 1); dest.push(c); };
        if (best && bestV >= evPlayer) { G.merchant.splice(G.merchant.indexOf(best), 1); swap(G.merchant, best); gain(p, best); G.stats.thiefMarket = (G.stats.thiefMarket || 0) + 1; L(`  ${name(p)} (Chapardeuse) chaparde au marché.`); }
        else if (tgt) { const objs = tgt.hand.filter(c => c.t !== 'sort'); const tn = totalNeeds(tgt);
          // thiefVictimChooses : la victime donne l'objet de son choix (le moins utile pour elle)
          const c = C.thiefVictimChooses ? objs.slice().sort((a, b) => (a.t === 'ing' ? ingValue(tgt, a.f, tn) : bonusValue(tgt, a.k, tn)) - (b.t === 'ing' ? ingValue(tgt, b.f, tn) : bonusValue(tgt, b.k, tn)))[0] : objs[Math.floor(R() * objs.length)];
          if (C.thiefNoLeg && isLeg(c)) { G.stats.thiefLegBack = (G.stats.thiefLegBack || 0) + 1; } else { tgt.hand.splice(tgt.hand.indexOf(c), 1); swap(tgt.hand, c); gain(p, c); G.stats.thiefHand = (G.stats.thiefHand || 0) + 1; L(`  ${name(p)} (Chapardeuse) dérobe un objet à ${name(tgt)}.`); } }
      }
      if (hasRole(p, 'Chapardeuse') && C.thiefMarket && !C.thiefLarcin && !p._forget) {
        const nd = totalNeeds(p);
        // meilleur objet du marché
        let bestItem = null, bestV = 0, from = null;
        if (C.thiefRandom) {
          const vals = G.merchant.map(c => c.t === 'ing' ? ingValue(p, c.f, nd) : c.t === 'bonus' ? bonusValue(p, c.k, nd) : 0);
          bestV = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length * 2 : 0; // 1 chance sur 6 au lieu de 2 sur 6
          bestItem = G.merchant.length ? G.merchant[Math.floor(R() * G.merchant.length)] : null; from = 'm';
        } else
        for (const c of G.merchant) { const v = c.t === 'ing' ? ingValue(p, c.f, nd) : c.t === 'bonus' ? bonusValue(p, c.k, nd) : 0; if (v > bestV) { bestV = v; bestItem = c; from = 'm'; } }
        if (magOpen() && !C.thiefRandom) for (const c of G.magician) { const v = sortValue(p, c.k); if (v > bestV) { bestV = v; bestItem = c; from = 'g'; } }
        const evMarket = shopsOpen() ? bestV / 3 : -1;
        // thiefTarget 'left' : le duel se fait contre le voisin de gauche (sinon : la cible au choix)
        const tgt = C.thiefTarget === 'left' ? [P[(P.indexOf(p) + 1) % P.length]].filter(q => q !== p && q.gold > 0)[0]
          : P.filter(q => q !== p && q.gold > 0).sort((a, b) => leaderScore(b, p) + b.gold - leaderScore(a, p) - a.gold)[0];
        const g2 = tgt ? Math.min(C.thiefSteal || 2, tgt.gold) : 0;
        const evDuel = tgt ? (15 / 36) * (g2 * Math.max(0.5, coinValue(p)) + g2 * 0.3) : 0;
        G.stats.thiefTries = (G.stats.thiefTries || 0) + 1; p.thiefTries = (p.thiefTries || 0) + 1;
        if (bestItem && evMarket >= evDuel) {
          if (1 + Math.floor(R() * 6) > (C.thiefRandom ? 5 : 4)) { if (from === 'm') G.merchant.splice(G.merchant.indexOf(bestItem), 1); else G.magician.splice(G.magician.indexOf(bestItem), 1); gain(p, bestItem); G.stats.thiefMarket = (G.stats.thiefMarket || 0) + 1; L(`  ${name(p)} (Chapardeuse) chaparde au marché.`); }
        } else if (tgt) {
          const v = 1 + Math.floor(R() * 6), d = 1 + Math.floor(R() * 6);
          if (v > d) { tgt.gold -= g2; p.gold += g2; G.stats.thiefGold = (G.stats.thiefGold || 0) + g2; L(`  ${name(p)} (Chapardeuse) détrousse ${name(tgt)} : ${g2} pièces.`); }
        }
      }
      if (hasRole(p, 'Chapardeuse') && C.thiefDice && C.thiefDiceFree && !C.thiefMarket && !C.thiefLarcin) { // ancien duel aux dés : pas avec le Larcin (corrigé le 20/11, il restait actif)
        const tgt = P.filter(q => q !== p && q.gold > 0).sort((a, b) => b.gold - a.gold)[0];
        if (tgt) { G.stats.thiefTries = (G.stats.thiefTries || 0) + 1; const v = 1 + Math.floor(R() * 6), d = 1 + Math.floor(R() * 6); let got = 0;
          if (v === 6) got = Math.min(tgt.gold, C.thiefSix || 2); else if (d <= v) got = Math.min(tgt.gold, C.thiefWin || 1);
          tgt.gold -= got; p.gold += got; G.stats.thiefGold = (G.stats.thiefGold || 0) + got; }
      }
      // Archimage : chaque tour, détruit un ingrédient d'une potion en décoction ou échange une carte avec un joueur
      if (hasRole(p, 'Archimage') && C.archiPower === 'disarmSwap' && !p._archiDrew) {
        const opp = P.filter(q => q !== p);
        const def = opp.filter(q => q.defs.length || q.perm.length).sort((a, b) => leaderScore(b, p) - leaderScore(a, p))[0];
        const hasAtk = p.hand.some(c => c.t === 'sort' && OFFENSIVE.includes(c.k));
        p.prestige = (p.prestige || 0) + (C.archiActBonus || 0);
        if (def && (hasAtk || R() < 0.3)) { if (def.perm.length) G.discard.push({ t: 'sort', k: def.perm.pop() }); else G.discard.push({ t: 'sort', k: def.defs.pop() }); L(`  ${name(p)} (Archimage) désamorce une défense de ${name(def)}.`); }
        else {
          const q = opp.filter(x => x.hand.length).sort((a, b) => b.hand.length - a.hand.length)[0];
          for (let k = 0; k < (C.archiSwap || 2) && q && p.hand.length && q.hand.length; k++) {
            const nd = totalNeeds(p); let wi = 0, wu = 1e9; p.hand.forEach((c, j) => { const u = cardUse(p, c, nd); if (u < wu) { wu = u; wi = j; } });
            if (wu >= 10) break;
            const give = p.hand.splice(wi, 1)[0]; const take = q.hand.splice(Math.floor(R() * q.hand.length), 1)[0]; q.hand.push(give); p.hand.push(take);
          }
        }
      } else if (hasRole(p, 'Archimage') && C.archiPower) {
        const opp = P.filter(q => q !== p);
        const tgt = opp.filter(q => q.caul.some(c => c.state === 'decoct' && c.slots.length)).sort((a, b) => leaderScore(b, p) - leaderScore(a, p))[0];
        if (tgt) { const cau = tgt.caul.find(c => c.state === 'decoct' && c.slots.length); const s = cau.slots.splice(Math.floor(R() * cau.slots.length), 1)[0]; toDiscard(tgt, s); cau.state = 'fill'; cau.delay = 0; L(`  ${name(p)} (Archimage) détruit un ingrédient de ${name(tgt)}.`); }
        else {
          const q = opp.filter(x => x.hand.length).sort((a, b) => b.hand.length - a.hand.length)[0];
          if (q && p.hand.length) { const nd = totalNeeds(p); let wi = 0, wu = 1e9; p.hand.forEach((c, j) => { const u = cardUse(p, c, nd); if (u < wu) { wu = u; wi = j; } }); const give = p.hand.splice(wi, 1)[0]; const take = q.hand.splice(Math.floor(R() * q.hand.length), 1)[0]; q.hand.push(give); p.hand.push(take); }
        }
      }
      // 1. décoction
      for (const cau of p.caul.slice()) {
        if (cau.state !== 'decoct') continue;
        if (cau.delay > 0) { cau.delay--; continue; }
        validate(p, cau);
      }
      chooseTargets(p);
      // 2. action principale
      mainAction(p);
      if (C.noSell && hasRole(p, 'Glaneuse') && shopsOpen()) sellCards(p, totalNeeds(p), false);
      if (C.genieNow) useGenie(p, true);
      chooseTargets(p);
      // 3. sort
      const _hs = p.hand.filter(c => c.t === 'sort').length; const _cnt0 = p.hand.filter(c => c.t === 'sort').length;
      spellPhase(p);
      for (let k = 1; k < ((hasRole(p, 'Archimage') && C.archiNoLimit) ? 9 : (C.spellsPerTurn || 1)); k++) { const before = p.hand.filter(c => c.t === 'sort').length; if (!before) break; spellPhase(p); if (p.hand.filter(c => c.t === 'sort').length === before) break; }
      if (G.phase >= C.fullMoon && p.hand.filter(c => c.t === 'sort').length < _hs) p.casts = (p.casts || 0) + 1;
      { const nc = Math.max(0, _cnt0 - p.hand.filter(c => c.t === 'sort').length); G.stats.cast = (G.stats.cast || 0) + nc; if (hasRole(p, 'Archimage')) p.prestige = (p.prestige || 0) + nc * (C.archiCastBonus || 0); }
      // Bourse gardée en main (bourseKeep) : ouverte quand les 4 cartes tiennent dans la main, ou au dernier tour
      openBourses(p);
      // Radine (coffre 'move1') : reprend 1 Item du coffre s'il complète une commande ce tour-ci (c'est alors son mouvement du tour)
      if (hasRole(p, 'Radine') && C.collChest && C.chestMode === 'move1' && p.chest && p.chest.length && !p._chestMoved && p.caul.some(c => c.state === 'fill' && !c.cmd)) {
        const ready = (h) => G.board.some(cmd => FAM.every(f => need(cmd)[f] <= h[f]));
        const h0 = handCount(p);
        if (!ready(h0)) {
          const c = p.chest.find(x => x.t === 'ing' && ready(Object.assign({}, h0, { [x.f]: h0[x.f] + 1 })));
          if (c) { p.chest.splice(p.chest.indexOf(c), 1); p.hand.push(c); p._chestMoved = true; st('chestTake'); L(`  ${name(p)} (Radine) reprend un ingrédient de son coffre.`); }
        }
      }
      // 4. brassage
      brew(p);
      openBourses(p, true); // la Bourse s'ouvre à tout moment : aussi après le brassage, quand la main s'est vidée (comme l'IA de l'appli)
      // 5. limite de main
      if (hasRole(p, 'Radine') && C.collChest && C.chestMode === 'move1') {
        // range 1 Item (le moins utile, pas le Génie) si elle n'a pas déjà repris un Item ce tour-ci
        p.chest = p.chest || [];
        if (!p._chestMoved && p.chest.length < C.collChest) {
          const nd = totalNeeds(p);
          const items = p.hand.filter(c => c.t === 'ing' || (c.t === 'bonus' && c.k !== 'genie')).sort((a, b) => cardUse(p, a, nd) - cardUse(p, b, nd));
          if (items.length) { const c = items[0]; p.hand.splice(p.hand.indexOf(c), 1); p.chest.push(c); st('chestStore'); }
        }
        p._chestMoved = false;
      }
      else if (hasRole(p, 'Radine') && C.collChest) { // ancien coffre : rempli en fin de tour (jusqu'à 3 objets), vidé en main au début du tour suivant
        const nd = totalNeeds(p);
        const items = p.hand.filter(c => c.t === 'ing' || c.t === 'bonus').sort((a, b) => (cardUse(p, b, nd) + (C.price[b.t === 'ing' ? b.f : b.k] || 0)) - (cardUse(p, a, nd) + (C.price[a.t === 'ing' ? a.f : a.k] || 0)));
        if (C.chestOnly) { const seen = new Set(); const pick = []; for (const c of items.slice().sort((a, b) => (C.price[b.t === 'ing' ? b.f : b.k] || 0) - (C.price[a.t === 'ing' ? a.f : a.k] || 0))) { const key = c.t === 'ing' ? c.f : c.k; if (seen.has(key)) continue; seen.add(key); pick.push(c); if (pick.length >= C.collChest) break; } p.chest = pick; }
        else p.chest = items.slice(0, C.collChest);
        for (const c of p.chest) p.hand.splice(p.hand.indexOf(c), 1);
      }
      const lim = (hasRole(p, 'Radine') && C.collChest) ? C.handLimit : hasRole(p, 'Radine') ? ((C.curieux || {}).limit || C.handLimit + 1) : (hasRole(p, 'Nécromancien') && C.necroMode === 'cemetery') ? C.handLimit + (C.cemSize || 3) : C.handLimit;
      if (p.hand.length > lim) {
        const nd = totalNeeds(p);
        p.hand.sort((a, b) => cardUse(p, b, nd) - cardUse(p, a, nd));
        const extra = p.hand.splice(lim); extra.forEach(c => toDiscard(p, c));
        if (C.advDiscardGold && hasRole(p, 'Glaneuse')) { p.gold += extra.length; G.stats.advDiscGold = (G.stats.advDiscGold || 0) + extra.length; }
        for (const c of extra) { const t = c.t === 'ing' ? 'ingrédient' : c.t === 'sort' ? 'sort' : 'bonus'; G.stats.forcedType = G.stats.forcedType || {}; G.stats.forcedType[t] = (G.stats.forcedType[t] || 0) + 1; }
        p.forced = (p.forced || 0) + extra.length; p.forcedTimes = (p.forcedTimes || 0) + 1; G.stats.forced = (G.stats.forced || 0) + extra.length; G.stats.forcedTimes = (G.stats.forcedTimes || 0) + 1;
        if (G.phase < C.fullMoon) G.stats.forcedEarly = (G.stats.forcedEarly || 0) + extra.length;
        st('forcedL', extra.filter(c => c.t === 'ing' && c.f === 'L').length); st('forcedSort', extra.filter(c => c.t === 'sort').length);
      }
      if (G.phase === C.phases - 1) p._goldShop = p.gold; // or restant après la dernière boutique (si la nouvelle lune les ferme)
    }
    function gain(p, c) {
      if (c.t === 'bonus' && c.k === 'grimoire') { toDiscard(p, c); const s = drawSort(); if (s) p.hand.push(s); G.stats.grimoires = (G.stats.grimoires || 0) + 1; return; }
      if (c.t === 'bonus' && c.k === 'bourse' && !C.bourseKeep) { openBourse(p, c); return; }
      if (c.t === 'bonus' && c.k === 'chaudron' && p.caul.length < 2) { p.caul.push(newCaul()); return; }
      p.hand.push(c);
      if (c.k === 'genie' && C.genieNow) useGenie(p, true);
    }
    // Bourse gardée en main (bourseKeep) : ouverte quand les 4 cartes tiennent dans la main, ou au dernier tour.
    // after : appel après le brassage (C.bourseAfterBrew, true par défaut ; false = ancien comportement, avant le brassage seulement)
    function openBourses(p, after) {
      if (!C.bourseKeep || (after && C.bourseAfterBrew === false)) return;
      for (let b = p.hand.find(c => c.t === 'bonus' && c.k === 'bourse'); b && (p.hand.length + 3 <= C.handLimit || lastPhase()); b = p.hand.find(c => c.t === 'bonus' && c.k === 'bourse')) {
        p.hand.splice(p.hand.indexOf(b), 1); openBourse(p, b);
      }
    }
    function openBourse(p, c) {
      toDiscard(p, c); G.stats.bourses = (G.stats.bourses || 0) + 1;
      for (let i = 0; i < 4; i++) { const x = drawItem(); if (x) { if (x.t === 'bonus' && x.k === 'bourse' && !C.bourseKeep) { G.discard.push(x); continue; } gain(p, x); } }
    }
    function mainAction(p) {
      const nd = totalNeeds(p);
      if (hasRole(p, 'Chapardeuse') && C.thiefDice && !C.thiefDiceFree) {
        const opp = P.filter(q => q !== p && q.gold > 0).sort((a, b) => b.gold - a.gold);
        const tgt = opp[0];
        const ev = (C.thiefWin || 1) * 15 / 36 + (C.thiefSix || 2) / 6; // pièces volées en moyenne
        const drawV = 2.2 + (C.drawPlusSort ? 1 : 0);
        if (tgt && (ev * 2 + (p.gold < C.thiefThr ? 1.5 * p.pr.objectif : 0)) > drawV * (0.7 + 0.6 * R())) {
          G.stats.thiefTries = (G.stats.thiefTries || 0) + 1;
          const v = 1 + Math.floor(R() * 6), d = 1 + Math.floor(R() * 6);
          let got = 0;
          if (v === 6) got = Math.min(tgt.gold, C.thiefSix || 2);
          else if (d <= v) got = Math.min(tgt.gold, C.thiefWin || 1);
          tgt.gold -= got; p.gold += got; G.stats.thiefGold = (G.stats.thiefGold || 0) + got;
          L(`  ${name(p)} (Chapardeuse) tente un vol sur ${name(tgt)} : ${v} contre ${d}, ${got} pièce(s).`);
          return;
        }
      }
      const r = p.pr.reflexion;
      // dernier tour : on vend tout ce qui ne servira plus
      if (lastPhase() && r > 0.3 && (C.scoring !== 'prestige' || thiefHoard(p))) {
        const useless = p.hand.filter(c => !(c.t === 'ing' && nd[c.f] > 0) && !keepForMission(p, c));
        if (useless.length >= 2 && shopsOpen()) return market(p, nd, true);
      }
      const buyable = G.merchant.filter(c => c.t === 'ing' && nd[c.f] > 0 && p.gold >= C.price[c.f]);
      const negoCareful = C.scoring === 'prestige' ? (thiefHoard(p) && R() < p.pr.objectif * 0.6) : (hasRole(p, 'Chapardeuse') && p.pr.objectif > 0.5 && G.phase >= C.fullMoon && p.gold < C.thresholds.negociant + 4);
      const wantSort = G.phase > 1 && G.magician.some(c => OFFENSIVE.includes(c.k) && p.gold >= C.sorts[c.k][1] + 2) && R() < p.pr.agressivite * 0.35;
      let goMarket = false;
      if (buyable.length && !negoCareful) {
        const missingTotal = FAM.reduce((s, f) => s + nd[f], 0);
        goMarket = missingTotal <= 2 || buyable.some(c => c.f === 'L') || R() < 0.4;
      }
      if (wantSort) goMarket = true;
      const spendy = C.scoring === 'prestige' && !(thiefHoard(p) && G.phase >= C.fullMoon);
      if (!C.smartSpend) {
        if (spendy && p.gold >= (C.spendAt || 99) && R() < 0.75) goMarket = true;
        if (spendy && C.spendAt && lastPhase() && p.gold >= 2) goMarket = true;
      } else if (C.scoring === 'prestige') {
        // compare la meilleure dépense possible à la valeur d'une pioche (tout en points de prestige attendus)
        const v = coinValue(p); let budget = p.gold; let gainBuy = 0;
        const cd = hasRole(p, 'Radine') ? (C.collDiscount || 0) : 0, cm = C.collMin != null ? C.collMin : 1, dc = x => Math.max(cm, x - cd);
        const cands = [];
        for (const c of G.merchant) {
          if (c.t === 'ing') cands.push({ cost: dc(C.price[c.f]), val: ingValue(p, c.f, nd) });
          else if (c.t === 'bonus') cands.push({ cost: dc(C.price[c.k]), val: bonusValue(p, c.k, nd) });
        }
        if (magOpen()) for (const c of G.magician) cands.push({ cost: dc(C.sorts[c.k][1]), val: sortValue(p, c.k) });
        const v2 = ai2(p);
        cands.map(x => ({ ...x, net: x.val - x.cost * v })).filter(x => x.net > 0).sort((a, b) => b.net - a.net)
          .forEach(x => { if (x.cost <= budget && !thiefGuard(p, x.cost)) { budget -= x.cost; gainBuy += x.net; } });
        const dv = drawItemValue(p, nd);
        let gainDraw;
        if (!v2) gainDraw = C.draw * dv * (hasRole(p, 'Glaneuse') && (C.aventurier || {}).power === 'draw3keep2' ? 1.35 : 1) + (C.drawPlusSort ? avgSortDraw(p) : 0);
        else {
          // v2 : la Glaneuse pioche bien 3 cartes (la v1 n'en comptait que 2). Piocher main pleine n'est pas pénalisé :
          // la limite de main sert de tri (on garde les meilleures), mesuré plus fort que de l'éviter.
          const nItems = C.draw + (hasRole(p, 'Glaneuse') && (C.aventurier || {}).power === 'draw3' ? 1 : 0);
          gainDraw = (nItems * dv + (C.drawPlusSort ? avgSortDraw(p) : 0)) * tu(p, 'drawMul');
        }
        let choice = gainBuy > gainDraw;
        if (!v2) { if (R() > p.pr.reflexion) choice = R() < 0.4; }
        // v2 : choix pondéré (les erreurs portent sur les choix serrés) ; dernière boutique avant la nouvelle lune = coup évident
        else if (!(C.newMoonEnd && shopTurnsAfter() === 0 && shopsOpen())) choice = pickSoft(p, [gainDraw, gainBuy]) === 1;
        st('mainDec'); if (choice !== (gainBuy > gainDraw)) st('mainFlip');
        goMarket = choice;
      }
      if (hasRole(p, 'Chapardeuse') && (C.negociant || {}).mission === 'achats' && R() < p.pr.objectif && (buyable.length || G.merchant.length)) goMarket = true;
      if (hasRole(p, 'Nécromancien') && C.necroMode === 'drawDiscard' && G.discard.some(c => c.t === 'ing' && nd[c.f] > 0)) goMarket = false; // décision au hasard quand la réflexion est faible
      G.stats.actMarket = (G.stats.actMarket || 0) + (goMarket ? 1 : 0); G.stats.actDraw = (G.stats.actDraw || 0) + (goMarket ? 0 : 1);
      if (!shopsOpen()) goMarket = false;
      if (goMarket) market(p, nd, false);
      else if (hasRole(p, 'Glaneuse') && (C.aventurier || {}).power === 'draw3') {
        for (let i = 0; i < C.draw + 1; i++) { const c = drawItem(); if (c) gain(p, c); }
      }
      else if (hasRole(p, 'Glaneuse') && (C.aventurier || {}).power === 'draw3keep2') {
        const got = []; for (let i = 0; i < C.draw + 1; i++) { const c = drawItem(); if (c) got.push(c); }
        got.sort((a, b) => cardUse(p, b, nd) - cardUse(p, a, nd)); got.slice(0, C.draw).forEach(c => gain(p, c)); got.slice(C.draw).forEach(c => { if (C.noSell) { p.gold += C.sellPrice; G.stats.sold++; G.stats.advSold = (G.stats.advSold || 0) + 1; } toDiscard(p, c); });
      } else if (hasRole(p, 'Nécromancien') && C.necroMode === 'drawDiscard') {
        for (let i = 0; i < C.draw + (C.necroExtra || 0); i++) {
          const nd2 = totalNeeds(p); let bi = -1, bu = 0;
          const lo = C.necroTop ? Math.max(0, G.discard.length - C.necroTop) : 0;
          G.discard.forEach((c, j) => { if (j < lo) return; if (c.t === 'sort' && !C.necroSorts) return; const u = cardUse(p, c, nd2); if (u > bu) { bu = u; bi = j; } });
          if (i >= C.draw + (C.necroExtra || 0) - (C.necroFromDeck || 0)) { const c = drawItem(); if (c) gain(p, c); continue; }
          if (bi >= 0 && bu >= 8) p.hand.push(G.discard.splice(bi, 1)[0]); else { const c = drawItem(); if (c) gain(p, c); }
        }
      } else if (C.drawMix) {
        // pioche mixte : 1 item + 1 sort
        const c = drawItem(); if (c) gain(p, c);
        for (let i = 1; i < C.draw; i++) { const s = drawSort(); if (s) p.hand.push(s); }
      } else { for (let i = 0; i < C.draw; i++) { const c = drawItem(); if (c) gain(p, c); } }
      if (C.sortPerTurn) { const s = drawSort(); if (s) p.hand.push(s); }
      if (C.drawPlusSort && !goMarket && !(hasRole(p, 'Nécromancien') && C.necroNoSort && C.necroMode === 'drawDiscard')) { const s = drawSort(); if (s) p.hand.push(s); }
      if (hasRole(p, 'Chapardeuse') && (C.negociant || {}).power === 'buyAndDraw') {
        if (goMarket) { for (let i = 0; i < C.draw; i++) { const c = drawItem(); if (c) gain(p, c); } }
        else market(p, totalNeeds(p), false);
      }
    }
    function keepForMission(p, c) {
      if (C.scoring === 'prestige' && G.phase >= C.fullMoon) {
        if (hasRole(p, 'Radine')) return true;
        if (hasRole(p, 'Glaneuse') && c.t === 'ing') return p.hand.filter(x => x.t === 'ing' && x.f === c.f).length === 1;
      }
      if (hasRole(p, 'Archimage') && c.t === 'sort') return true;
      return c.t === 'bonus' && c.k === 'pierre';
    }
    function market(p, nd, sellAll) {
      if (!C.noSell || hasRole(p, 'Glaneuse')) sellCards(p, nd, sellAll);
      buyPhase(p, nd, sellAll);
    }
    function sellCards(p, nd, sellAll) {
      if (hasRole(p, 'Glaneuse') && C.advSmartSell !== false) {
        // la Glaneuse revend seulement ce qui ne lui servira pas : ingrédients en trop, jamais ses objets ni ses sorts
        if (!shopsOpen() || lastPhase()) return; // l'or ne sert plus à rien quand les boutiques ferment
        if (C.advDiscardGold) return; // meilleure stratégie : revendre en fin de tour ce qui dépasse la limite (après avoir brassé)
        const cands = p.hand.filter(c => c.t === 'ing' && !(nd[c.f] > 0)).map(c => ({ c, u: cardUse(p, c, nd) })).sort((a, b) => a.u - b.u);
        let n = 0;
        for (const { c, u } of cands) {
          const over = p.hand.length > C.handLimit - 1;
          if (!(over || (C.advSellJunk && u < 1.5))) break;
          p.hand.splice(p.hand.indexOf(c), 1); p.gold += C.sellPrice; G.stats.sold++; G.stats.advSold = (G.stats.advSold || 0) + 1; toDiscard(p, c); n++;
        }
        return;
      }
      const lim = hasRole(p, 'Radine') ? ((C.curieux || {}).limit || C.handLimit + 1) : C.handLimit;
      const sell = [];
      for (const c of p.hand.slice()) {
        const usefulIng = c.t === 'ing' && nd[c.f] > 0;
        if (usefulIng || keepForMission(p, c)) continue;
        if (c.t === 'sort' && !sellAll) continue;
        if (c.t === 'bonus' && c.k === 'eau' && !sellAll) continue;
        if (sellAll || p.hand.length - sell.length > lim - 2 || (c.t === 'ing' && turnsLeft() <= 1)) sell.push(c);
      }
      for (const c of sell) { G.stats.sellGold = (G.stats.sellGold || 0) + C.sellPrice; p.hand.splice(p.hand.indexOf(c), 1); p.gold += C.sellPrice + (hasRole(p, 'Chapardeuse') && (C.negociant || {}).power === 'sell2' ? 1 : 0); G.stats.sold++; if (hasRole(p, 'Glaneuse')) G.stats.advSold = (G.stats.advSold || 0) + 1; toDiscard(p, c); }
    }
    function buyPhase(p, nd, sellAll) {
      if (sellAll && lastPhase()) return;
      // achats
      let buys = C.buyLimit ? (hasRole(p, 'Chapardeuse') && (C.negociant || {}).power !== 'buyAndDraw' ? ((C.negociant || {}).buys || 2) : 1) * (C.buyLimit === 1 ? 1 : C.buyLimit) : 1;
      if (!C.buyLimit) buys = 99;
      const disc = (hasRole(p, 'Chapardeuse') && (C.negociant || {}).power === 'discount' ? 1 : 0) + (hasRole(p, 'Radine') ? (C.collDiscount || 0) : 0);
      const mn = C.collMin != null ? C.collMin : 1;
      const pr = k => Math.max(mn, (C.price[k] != null ? C.price[k] : 0) - disc);
      const sp = k => Math.max(mn, C.sorts[k][1] - disc);
      const v2 = ai2(p), thr = v2 ? 0.05 : 0.2;
      while (buys-- > 0) {
        const opts = [];
        const cv = coinValue(p);
        for (const c of G.merchant) {
          const cost = c.t === 'ing' ? pr(c.f) : pr(c.k);
          if (p.gold < cost) continue;
          const val = c.t === 'ing' ? ingValue(p, c.f, nd) : c.t === 'bonus' ? bonusValue(p, c.k, nd) : 0;
          const s = val - cost * cv;
          if (s > thr) opts.push({ c, from: 'm', s, cost });
        }
        if (magOpen()) {
          const ticket = p.hand.findIndex(c => c.t === 'bonus' && c.k === 'ticket');
          for (const c of G.magician) {
            const cost = ticket >= 0 ? 0 : sp(c.k);
            if (p.gold < cost) continue;
            const s = sortValue(p, c.k) - cost * cv;
            if (s > thr) opts.push({ c, from: 'g', s, cost, ticket });
          }
        }
        if (!opts.length) break;
        opts.sort((a, b) => b.s - a.s);
        const o = v2 ? opts[pickSoft(p, opts.map(x => x.s))] : R() < p.pr.reflexion ? opts[0] : opts[Math.floor(R() * opts.length)];
        if (thiefGuard(p, o.cost)) break;
        if (o.from === 'm') { G.merchant.splice(G.merchant.indexOf(o.c), 1); p.gold -= o.cost; gain(p, o.c); }
        else {
          G.magician.splice(G.magician.indexOf(o.c), 1); p.gold -= o.cost; p.hand.push(o.c); (p.knownSorts = p.knownSorts || []).push(o.c.k);
          if (o.cost === 0 && o.ticket >= 0) { const t = p.hand.findIndex(c => c.t === 'bonus' && c.k === 'ticket'); if (t >= 0) toDiscard(p, p.hand.splice(t, 1)[0]); }
        }
        G.stats.bought++; const cat = o.from === 'g' ? (OFFENSIVE.includes(o.c.k) ? 'attaque' : ['parefeu','parchemin','detection','chevalier','flamme'].includes(o.c.k) ? 'defense' : 'utilitaire') : (o.c.t === 'ing' ? 'ing_' + o.c.f : 'bonus_' + o.c.k); G.stats.spend = G.stats.spend || {}; G.stats.spend[cat] = (G.stats.spend[cat] || 0) + o.cost; G.stats.nbuy = G.stats.nbuy || {}; G.stats.nbuy[cat] = (G.stats.nbuy[cat] || 0) + 1; p.buys = (p.buys || 0) + (G.phase >= C.fullMoon ? 1 : 0);
        if (o.c.t === 'ing') nd[o.c.f]--;
      }
    }
    // ===== valeur des cartes (en points de prestige attendus) =====
    const ITEM_TOTAL = () => Object.values(C.deck).reduce((s, x) => s + x, 0);
    function targetFor(p, f) { // commande visée qui a besoin de cette famille
      for (const cau of p.caul) { const cmd = cau.cmd || cau.target; if (cmd && cau.state === 'fill' && missingFor(cau, cmd)[f] > 0) return cmd; }
      return null;
    }
    function roleDelta(p, c) { // effet d'une carte en plus sur le bonus de fin
      if (!p.role || C.scoring !== 'prestige') return 0;
      return (roleBonus(p, p.hand.concat([c]), p.gold) - roleBonus(p, p.hand, p.gold)) * endWeight(p);
    }
    // v2 : commande du tableau qu'un seul ingrédient de la famille f permettrait de poser tout de suite (chaudron libre)
    function completerFor(p, f) {
      if (!p.caul.some(c => c.state === 'fill' && !c.cmd)) return null;
      const h = handCount(p); let best = null;
      for (const cmd of G.board) {
        const n0 = need(cmd); if (n0[f] <= h[f]) continue;
        let miss = 0; for (const g of FAM) miss += Math.max(0, n0[g] - h[g]);
        if (miss === 1 && (!best || cmdValue(cmd, C) > cmdValue(best, C))) best = cmd;
      }
      return best;
    }
    function ingValue(p, f, nd) {
      let t = (nd[f] > 0) ? targetFor(p, f) : null;
      if (!t && ai2(p) && tu(p, 'compl')) t = completerFor(p, f);
      let v;
      const v2 = ai2(p);
      if (t) v = cmdValue(t, C) / size(t) * (v2 ? TU.tgt : 1.3); // complète une commande visée
      else v = C.value[f] * (v2 ? tu(p, 'junk') : 0.45) * Math.min(1, turnsLeft() / 3); // servira peut-être plus tard
      if (lastPhase() && !C.newMoonEnd && !(hasRole(p, 'Alchimiste') && ['all', 'small', 'small4'].includes(C.alchiMode))) v = 0;
      return v + roleDelta(p, { t: 'ing', f });
    }
    function avgCmd() { return G.board.length ? G.board.reduce((s, c) => s + cmdValue(c, C), 0) / G.board.length : 8; }
    function sortValue(p, k) {
      const opp = P.filter(q => q !== p);
      let v;
      if (OFFENSIVE.includes(k)) v = Math.max(1, ...opp.map(q => attackValue(p, q, k))) * 0.6 * (0.6 + 0.8 * p.pr.agressivite);
      else if (['parefeu', 'parchemin', 'detection', 'chevalier', 'flamme'].includes(k)) {
        const threat = opp.reduce((s, q) => s + estSorts(q), 0) / Math.max(1, opp.length);
        v = (0.8 + threat * 0.8 + (p.attacksTaken ? 0.8 : 0)) * (['chevalier', 'flamme'].includes(k) ? Math.max(1, turnsLeft()) * 0.8 : 1);
      } else if (k === 'stagiaire') v = 2 * drawItemValue(p, totalNeeds(p)) * 0.8;
      else if (k === 'fouille') v = G.discard.some(c => c.t === 'ing' && totalNeeds(p)[c.f] > 0) ? 2.5 : 0.8;
      else if (k === 'distraction') v = 1.5;
      else if (k === 'genie') { const o = genieOptions(p); v = Math.max(o.gold, o.cmdV) * 0.9; }
      else v = 0.8;
      if (turnsLeft() === 0) v *= 0.3;
      return v + roleDelta(p, { t: 'sort', k });
    }
    function bonusValue(p, k, nd) {
      const miss = FAM.reduce((s, f) => s + Math.max(0, nd[f]), 0);
      if (k === 'bourse') return turnsLeft() >= 1 || hasRole(p, 'Alchimiste') ? 4 * drawItemValue(p, nd, true) * 0.9 : 0;
      if (k === 'eau') return turnsLeft() <= 1 ? avgCmd() * 0.6 : avgCmd() * 0.25;
      if (k === 'pierre') return miss ? 3 : 1.5;
      if (k === 'chaudron') return p.caul.length < 2 && turnsLeft() >= 2 ? avgCmd() * 0.25 * Math.min(1, turnsLeft() / 3) : 0;
      if (k === 'ticket') return 1;
      if (k === 'genie') { const o = genieOptions(p); return (C.genieRandom && C.genieWish === 'deckTop' ? (C.geniePts || 8) : Math.max(C.geniePts || 8, o.cmdV)) * 0.9; }
      return 0.5;
    }
    let _divCache = null;
    function drawItemValue(p, nd, noBonus) { // valeur moyenne d'une carte piochée dans les Items
      const tot = ITEM_TOTAL(); let v = 0;
      if (noBonus) { for (const f of FAM) v += (C.deck[f] || 0) / tot * ingValue(p, f, nd); return v; }
      for (const f of FAM) v += (C.deck[f] || 0) / tot * ingValue(p, f, nd);
      for (const k of ['ticket', 'chaudron', 'eau', 'pierre', 'bourse']) v += (C.deck[k] || 0) / tot * bonusValue(p, k, nd) * 0.7;
      return v;
    }
    // Génie en bouteille : X pièces OU valider une commande du tableau sans ingrédient
    function useGenie(p, forced) {
      const gen = p.hand.find(c => c.k === 'genie'); if (!gen) return false;
      const o = genieOptions(p);
      if (!forced && !(turnsLeft() <= 1 || o.cmdV >= (C.genieWait != null ? C.genieWait : 9) || R() > p.pr.reflexion)) return false;
      p.hand.splice(p.hand.indexOf(gen), 1); if (!C.genieUnique) toDiscard(p, gen);
      G.stats.genie = (G.stats.genie || 0) + 1;
      // jugement imparfait : un joueur peu réfléchi peut mal comparer
      if (C.genieRandom && C.genieWish === 'deckTop') {
        // carte du 19/11 : Fortune (8 points de prestige) OU Vœu (1re commande de la pioche des commandes, validée gratuitement)
        const sure = C.geniePts != null ? C.geniePts : 8;
        const deckV = (c) => cmdValue(c, C) + (2 + (c[4] > 0 ? 2 : 0)) * coinValue(p) + (hasRole(p, 'Ingénieuse') ? C.craftBonus : 0);
        const ev = G.cmdDeck.length ? G.cmdDeck.reduce((s, c) => s + deckV(c), 0) / G.cmdDeck.length : 0; // la pioche est cachée : valeur moyenne
        const risk = 0.5 + p.pr.agressivite;
        const gamble = G.cmdDeck.length && ev * risk * (1 + (1 - p.pr.reflexion) * (R() - 0.5)) > sure;
        if (gamble) { const c = G.cmdDeck.pop(); G.stats.genieCmd = (G.stats.genieCmd || 0) + 1; G.stats.genieV = (G.stats.genieV || 0) + cmdValue(c, C); validate(p, { cmd: c, slots: [] }, 'Génie en bouteille (Vœu)'); delete p.caul[-1]; }
        else { p.prestige = (p.prestige || 0) + sure; G.stats.genieSure = (G.stats.genieSure || 0) + 1; L(`  ${name(p)} frotte la lampe : +${sure} prestige.`); }
        return true;
      }
      if (C.genieRandom) {
        // 8 points de prestige OU une commande au hasard du tableau (lancer de dé)
        const sure = C.geniePts != null ? C.geniePts : 8;
        const ev = G.board.length ? G.board.reduce((s, c) => s + cmdValue(c, C) + (2 + (c[4] > 0 ? 2 : 0)) * coinValue(p) + (hasRole(p, 'Ingénieuse') ? C.craftBonus : 0), 0) / G.board.length : 0;
        const risk = 0.5 + p.pr.agressivite; // les agressifs aiment le risque
        const gamble = G.board.length && ev * risk * (1 + (1 - p.pr.reflexion) * (R() - 0.5)) > sure;
        if (gamble) { let c = null; for (let t = 0; t < 20 && !c; t++) { const d = 1 + Math.floor(R() * 6); if (d === 6) { c = o.cmd || G.board[0]; G.stats.genie6 = (G.stats.genie6 || 0) + 1; } else if (d <= G.board.length) c = G.board[d - 1]; } if (!c) c = G.board[0]; takeCmd(c); G.stats.genieCmd = (G.stats.genieCmd || 0) + 1; G.stats.genieV = (G.stats.genieV || 0) + cmdValue(c, C); validate(p, { cmd: c, slots: [] }, 'Génie en bouteille (dé)'); delete p.caul[-1]; }
        else { p.prestige = (p.prestige || 0) + sure; G.stats.genieSure = (G.stats.genieSure || 0) + 1; L(`  ${name(p)} frotte la lampe : +${sure} prestige.`); }
        return true;
      }
      const pickCmd = o.cmd && (o.cmdV * (1 + (1 - p.pr.reflexion) * (R() - 0.5))) >= o.gold;
      if (pickCmd) { takeCmd(o.cmd); G.stats.genieCmd = (G.stats.genieCmd || 0) + 1; G.stats.genieV = (G.stats.genieV || 0) + cmdValue(o.cmd, C); validate(p, { cmd: o.cmd, slots: [] }, 'Génie en bouteille'); delete p.caul[-1]; }
      else { const gg = C.genieGold || 5; p.gold += gg; L(`  ${name(p)} frotte la lampe : +${gg} pièces.`); }
      return true;
    }
    function genieOptions(p) {
      const gm = C.genieMode || 'any';
      const ok = G.board.filter(c => gm === 'any' || (gm === 'small' && (c[0] === 'Simple' || c[0] === 'Rare')) || (gm === 'noLeg' && c[0] !== 'Légendaire') || (gm === 'simple' && c[0] === 'Simple'));
      let cmd = null, cmdV = 0;
      if (gm !== 'gold') for (const c of ok) { const v = cmdValue(c, C) + (2 + (c[4] > 0 ? 2 : 0)) * coinValue(p) + (hasRole(p, 'Ingénieuse') ? C.craftBonus : 0); if (v > cmdV) { cmdV = v; cmd = c; } }
      const gg = C.genieGold || 5;
      const gold = gg * Math.max(0.5, coinValue(p)) + (thiefHoard(p) ? bonusAs('Chapardeuse', [], p.gold + gg) - bonusAs('Chapardeuse', [], p.gold) : 0);
      return { cmd, cmdV, gold };
    }
    function avgSortDraw(p) { // valeur moyenne d'un sort pioché
      let tot = 0, v = 0; for (const k in C.sorts) { tot += C.sorts[k][0]; v += C.sorts[k][0] * sortValue(p, k); } return tot ? v / tot : 0;
    }
    function attackValue(p, q, k) {
      const pl = isPL(), x = pl ? 2 : 1, s = suspicion(q);
      let v = 0;
      if (k === 'souffle') {
        const cau = q.caul.find(c => c.state === 'decoct'); if (!cau || (C.craftImmune && hasRole(q, 'Ingénieuse') && q._immuneShown)) return 0;
        const next = q._played === G.phase ? G.phase + 1 : G.phase;
        const lost = next + cau.delay + x > C.phases;
        v = lost ? cmdValue(cau.cmd, C) : 1.5;
      } else if (k === 'surchauffe') {
        const cau = q.caul.filter(c => c.slots.length).sort((a, b) => b.slots.length - a.slots.length)[0]; if (!cau || !cau.cmd) return 0;
        const val = cmdValue(cau.cmd, C);
        const sm = C.surchMode || 'refill';
        if (sm === 'destroy') v = val * (turnsLeft() <= 1 ? 1 : 0.85) + size(cau.cmd) * 0.8;
        else if (sm === 'back') v = val * (turnsLeft() <= 1 ? 0.9 : 0.5);
        else v = val * (turnsLeft() <= 1 ? 0.8 : cau.state === 'decoct' ? 0.45 : 0.3);
      } else if (k === 'gobelin') {
        const g = Math.min(q.gold, 2 * x); if (!g) return 0;
        v = g * Math.max(0.3, coinValue(p)) + g * 0.3;
        v += s.Chapardeuse * (bonusAs('Chapardeuse', [], q.gold) - bonusAs('Chapardeuse', [], q.gold - g)) * p.pr.reflexion;
      } else if (k === 'invisibilite') {
        if (visibleHand(q) < 1) return 0;
        const ns = estSorts(q);
        v = 2.5 * x;
        if (ai2(p)) v += s.Radine * x * 1.0 * p.pr.reflexion; // v2 : main inconnue → perte moyenne estimée par carte volée
        else v += s.Radine * (bonusAs('Radine', q.hand, 0) - bonusAs('Radine', q.hand.slice(x), 0)) * p.pr.reflexion;
        v += s.Archimage * (C.archiPerSort || 0) * x * ns / q.hand.length * p.pr.reflexion;
      }
      // frapper le leader rapporte plus que frapper le dernier
      const opp = P.filter(o => o !== p);
      const top = Math.max(1, ...opp.map(o => leaderScore(o, p)));
      v *= 0.35 + 0.65 * Math.max(0, leaderScore(q, p)) / top;
      return v;
    }
    function blockChance(p, q, k, combo) {
      if (combo) return 0;
      if (PERM_FOR[k] && q.perm.includes(PERM_FOR[k]) && !(C.thiefIgnorePerm && hasRole(p, 'Chapardeuse'))) return C.defenseMode === 'reaction' && p.hand.some(c => c.k === 'distraction') ? 0.15 : 1;
      if (C.defenseMode === 'reaction') {
        // défense achetée à la boutique : on le sait ; sinon on estime sur les cartes inconnues
        if (knownSorts(q).includes(DEF_FOR[k])) return p.hand.some(c => c.k === 'distraction') ? 0.3 : 0.95;
        const unknown = Math.max(0, visibleHand(q) - knownSorts(q).length);
        let tot = 0; for (const s in C.sorts) tot += C.sorts[s][0];
        const share = (C.sorts[DEF_FOR[k]] || [0])[0] / Math.max(1, tot) * 0.3;
        const pb = 1 - Math.pow(1 - share, unknown);
        return p.hand.some(c => c.k === 'distraction') ? pb * 0.3 : pb;
      }
      return Math.min(0.85, q.defs.length * 0.3);
    }
    // free : sort gratuit de l'Archimage (v2) — seul ce sort peut être lancé, il est perdu s'il ne l'est pas
    function spellPhase(p, free) {
      if (C.genieNow && useGenie(p, true)) return;
      const sorts = free ? [free] : p.hand.filter(c => c.t === 'sort');
      const src = free ? [free] : p.hand;
      if (!sorts.length) return;
      const pl = isPL();
      const archiKeep = !free && hasRole(p, 'Archimage') && C.scoring === 'prestige' && (C.archiPerSort || 0) > 0 && (turnsLeft() === 0 || (turnsLeft() === 1 && R() < p.pr.objectif));
      const opp = P.filter(q => q !== p);
      // attaque : chaque couple (sort, cible) est évalué
      const offs = sorts.filter(c => OFFENSIVE.includes(c.k));
      if (offs.length && !archiKeep) {
        const combo = C.distractionMode === 'combo' && (free ? p.hand : sorts).some(x => x.k === 'distraction');
        let best = null; const cands = [];
        for (const c of offs) for (const q of opp) {
          let v = attackValue(p, q, c.k); if (v <= 0) continue;
          const pb = blockChance(p, q, c.k, false);
          let useDis = false, ev = v * (1 - pb);
          if (combo && pb > 0 && C.defenseMode !== 'reaction') { const evD = v - 2.5; if (evD > ev) { ev = evD; useDis = true; } } // Distraction a un coût (carte rare)
          if (!ai2(p)) ev *= 1 + (1 - p.pr.reflexion) * (R() * 1.2 - 0.6); // jugement imparfait (v1)
          cands.push({ c, q, ev, useDis });
          if (!best || ev > best.ev) best = { c, q, ev, useDis };
        }
        // seuil : valeur de garder le sort pour plus tard, abaissée par l'agressivité
        let thr = (turnsLeft() === 0 ? 0.3 : 2.2) * (1.3 - p.pr.agressivite) * (pl ? 0.7 : 1) * (ai2(p) ? TU.thrAtk : 1);
        let go = best && best.ev > thr;
        if (ai2(p) && cands.length) {
          // v2 : sort gratuit (perdu sinon) ou dernier tour (un sort gardé ne vaut plus rien) = coup évident, lancé dès que sa valeur est positive ;
          // sinon choix pondéré entre les attaques et « garder le sort » (valeur thr)
          if (free || turnsLeft() === 0) { thr = 0; go = best.ev > 0; }
          else { const i = pickSoft(p, cands.map(x => x.ev).concat([thr])); go = i < cands.length && cands[i].ev > 0; if (go) best = cands[i]; }
        }
        if (go) {
          const { c, q: tgt } = best;
          p.hand.splice(p.hand.indexOf(c), 1); toDiscard(p, c);
          let ign = false;
          if (best.useDis) {
            const dis = p.hand.find(x => x.k === 'distraction'); p.hand.splice(p.hand.indexOf(dis), 1); toDiscard(p, dis);
            G.stats.distractions = (G.stats.distractions || 0) + 1;
            L(`  ${name(p)} joue Distraction sur ${name(tgt)}.`);
            if (pl) { tgt.perm.forEach(k => G.discard.push({ t: 'sort', k })); tgt.defs.forEach(k => G.discard.push({ t: 'sort', k })); tgt.perm = []; tgt.defs = []; }
            ign = true;
          }
          L(`  ${name(p)} lance ${c.k} sur ${name(tgt)}.`);
          resolveAttack(p, tgt, c.k, ign);
          return;
        }
      }
      // distraction
      const dis = sorts.find(c => c.k === 'distraction');
      if (dis && C.distractionMode !== 'combo' && R() < p.pr.agressivite) {
        const tgt = opp.filter(q => q.perm.length || q.defs.length).sort((a, b) => leaderScore(b, p) - leaderScore(a, p))[0];
        if (tgt) {
          p.hand.splice(p.hand.indexOf(dis), 1); toDiscard(p, dis);
          if (pl) { tgt.perm.forEach(k => G.discard.push({ t: 'sort', k })); tgt.defs.forEach(k => G.discard.push({ t: 'sort', k })); tgt.perm = []; tgt.defs = []; }
          else if (tgt.perm.length) G.discard.push({ t: 'sort', k: tgt.perm.pop() }); else G.discard.push({ t: 'sort', k: tgt.defs.pop() });
          L(`  ${name(p)} joue Distraction sur ${name(tgt)}.`);
          return;
        }
      }
      // défense permanente / consommable
      const defs = sorts.filter(c => ['parefeu', 'parchemin', 'detection', 'chevalier', 'flamme'].includes(c.k) || (c.k === 'souffle' && p.pr.agressivite < 0.5));
      const oppSorts = opp.reduce((s, q) => s + estSorts(q), 0);
      const exposed = { parefeu: p.caul.some(x => x.state === 'decoct'), parchemin: p.gold >= 2, detection: p.hand.length >= 4, souffle: p.caul.some(x => x.slots.length >= 2), chevalier: true, flamme: true };
      for (const c of defs) {
        if (archiKeep) break;
        if (C.defenseMode === 'reaction' && !['chevalier', 'flamme'].includes(c.k)) continue;
        if (C.defenseOneTurn !== false && !['chevalier', 'flamme'].includes(c.k)) {
          const imp = (c.k === 'parchemin' && hasRole(p, 'Chapardeuse')) || (c.k === 'parefeu' && turnsLeft() <= 1) ? 1.5 : 1;
          if (!exposed[c.k] || R() > Math.min(0.95, 0.22 * oppSorts * imp * (1.1 - 0.4 * p.pr.agressivite))) continue;
        }
        if (['chevalier', 'flamme'].includes(c.k)) { p.hand.splice(p.hand.indexOf(c), 1); p.perm.push(c.k); if (c.k === 'flamme' && pl) { for (const cau of p.caul.slice()) if (cau.state === 'decoct' && cau.cmd) { G.stats.flammePL = (G.stats.flammePL || 0) + 1; validate(p, cau, 'Flamme éternelle (pleine lune)'); } } return; }
        if (!p.defs.includes(c.k)) { p.hand.splice(p.hand.indexOf(c), 1); p.defs.push(c.k); if (C.defenseIsSpell) return; }
      }
      // utilitaires
      if (archiKeep) return;
      const nd = totalNeeds(p);
      if (useGenie(p, false)) return;
      const fou = src.find(c => c.t === 'sort' && c.k === 'fouille');
      if (fou) {
        const want = G.discard.filter(c => c.t === 'ing' && nd[c.f] > 0).sort((a, b) => C.value[b.f] - C.value[a.f]);
        if (want.length) {
          p.hand.splice(p.hand.indexOf(fou), 1); toDiscard(p, fou);
          for (let i = 0; i < (pl ? 2 : 1) && want[i]; i++) { G.discard.splice(G.discard.indexOf(want[i]), 1); p.hand.push(want[i]); }
          return;
        }
      }
      const sta = src.find(c => c.t === 'sort' && c.k === 'stagiaire');
      if (sta) {
        p.hand.splice(p.hand.indexOf(sta), 1); toDiscard(p, sta);
        const got = []; for (let i = 0; i < 4; i++) { const c = drawItem(); if (c) got.push(c); }
        got.sort((a, b) => cardUse(p, b, nd) - cardUse(p, a, nd));
        const k = pl ? 3 : 2; got.slice(0, k).forEach(c => gain(p, c)); G.items.unshift(...got.slice(k));
        return;
      }
      const troc = src.find(c => c.t === 'sort' && c.k === 'troc');
      if (troc) {
        const target = G.merchant.find(c => c.t === 'ing' && nd[c.f] > 0);
        const junk = p.hand.filter(c => c.t === 'ing' && nd[c.f] <= 0 && !keepForMission(p, c));
        const rate = pl ? 2 : 1;
        if (target && junk.length * rate >= C.price[target.f]) {
          p.hand.splice(p.hand.indexOf(troc), 1); toDiscard(p, troc);
          const k = Math.ceil(C.price[target.f] / rate); junk.slice(0, k).forEach(c => { p.hand.splice(p.hand.indexOf(c), 1); G.discard.push(c); });
          G.merchant.splice(G.merchant.indexOf(target), 1); p.hand.push(target);
        }
      }
    }
    function brew(p) {
      // Version C : on pose un combo complet d'un coup, sous une commande prise au tableau
      const pierreIdx = () => p.hand.findIndex(c => c.t === 'bonus' && c.k === 'pierre');
      let pierreUsedThisTurn = false;
      // Règle : 1 craft par chaudron et par tour. Un chaudron vidé dans le tour (Eau de lune, nouvelle lune…)
      // ne resert pas ce tour-ci, sauf pour un rôle de C.reuseCaulRoles (1 craft de plus, variante à tester).
      let extra = (C.reuseCaulRoles || []).some(r => hasRole(p, r)) || (C.alchiReuse && hasRole(p, 'Alchimiste')) ? 1 : 0;
      const before = new Set(p.caul); const w0 = G.stats.waited || 0;
      for (let pass = 0; pass < (extra ? 2 : 1); pass++)
      for (const cau of p.caul) {
        if (cau.state !== 'fill') continue;
        if (pass === 1 && (before.has(cau) || extra <= 0)) continue;
        if (cau.cmd && (cau.slots.length || cau.hold)) {
          // pile abîmée par une Surchauffe : on la complète depuis la main
          // (surchMode 'hold' : commande en attente, à reposer complète ce tour-ci, sinon elle retourne au tableau)
          const m = missingFor(cau, cau.cmd);
          const wasted = lastPhase() && !C.newMoonEnd && !(hasRole(p, 'Alchimiste') && ['all', 'small', 'small4'].includes(C.alchiMode)) && !p.hand.some(c => c.t === 'bonus' && c.k === 'eau');
          if (!wasted && FAM.every(f => m[f] <= p.hand.filter(c => c.t === 'ing' && c.f === f).length)) {
            for (const f of FAM) for (let k = 0; k < m[f]; k++) { const j = p.hand.findIndex(c => c.t === 'ing' && c.f === f); cau.slots.push(p.hand.splice(j, 1)[0]); }
            if (pass === 1) extra--;
            if (cau.hold) { delete cau.hold; st('surchRebrew'); }
            onComplete(p, cau);
          } else if (cau.hold) {
            G.board.unshift(cau.cmd); st('surchBack');
            L(`  ${name(p)} ne repose pas sa potion surchauffée : la commande retourne au tableau.`);
            cau.cmd = null; cau.slots = []; cau.state = 'fill'; cau.delay = 0; cau.target = null; delete cau.hold;
          }
          continue;
        }
        const h = handCount(p);
        const instant = (cmd) => { if ((C.newMoonEnd && lastPhase())) return true; if (hasRole(p, 'Alchimiste')) { const am = C.alchiMode || 'all'; if (am === 'all' || (am === 'small' && size(cmd) <= 3) || (am === 'small4' && size(cmd) <= 4)) return true; } return p.hand.some(c => c.t === 'bonus' && c.k === 'eau'); };
        const rb0 = roleBonus(p, p.hand, p.gold);
        let best = null, bs = 0, bestMode = null; const cands = [];
        for (const cmd of G.board) {
          const nd = need(cmd); let miss = 0, missF = null;
          for (const f of FAM) { const d = Math.max(0, nd[f] - h[f]); miss += d; if (d) missF = f; }
          let mode = null;
          if (miss === 0) mode = 'full';
          else if (occJoker(p, nd, h) >= miss) mode = 'full'; // Nécromancien : les Occultes en trop comblent le manque
          else if (miss === 1 && pierreIdx() >= 0 && isPL()) mode = 'pierrePL';
          else if (miss === 1 && (pierreIdx() >= 0 || (C.alchiTrans && hasRole(p, 'Alchimiste') && !p._forget)) && !pierreUsedThisTurn && missF !== 'L') {
            // transformer une carte inutile pour cette recette
            const spare = p.hand.some(c => c.t === 'ing' && h[c.f] > (nd[c.f] || 0));
            if (spare) mode = 'pierre';
          }
          if (!mode) continue;
          // dernier tour : une potion qui décocte ne sera jamais validée
          if (lastPhase() && !instant(cmd) && p.pr.reflexion > 0.25) continue;
          let s = cmdValue(cmd, C);
          if (C.advMode === 'epicLeg' && hasRole(p, 'Glaneuse') && (cmd[0] === 'Épique' || cmd[0] === 'Légendaire')) s += (C.advEL != null ? C.advEL : 2);
          if (C.advMode === 'legDone' && hasRole(p, 'Glaneuse') && cmd[4] > 0) s += (C.advLegPts || 0);
          if (C.advMode === 'epicLegThr' && hasRole(p, 'Glaneuse') && (cmd[0] === 'Épique' || cmd[0] === 'Légendaire')) {
            // bonus à seuil : +advEL dès advThr commandes Épiques ou Légendaires validées (l'IA compte la progression vers le seuil)
            const k = p.done.filter(c => c[0] === 'Épique' || c[0] === 'Légendaire').length, thr = C.advThr || 1;
            if (k < thr) s += (C.advEL || 0) / (thr - k);
          }
          if ((C.alchiDistinct || C.alchiAll) && hasRole(p, 'Alchimiste') && !p.done.some(c => c[0] === cmd[0])) { const d = new Set(p.done.map(c => c[0])).size; s += C.alchiDistinct + (d === 3 ? (C.alchiAll != null ? C.alchiAll : 4) : 0); }
          if (hasRole(p, 'Nécromancien')) s += necroEnd(p.done.concat([cmd])) - necroEnd(p.done);
          if (C.alchiDiff && hasRole(p, 'Alchimiste')) s += C.alchiDiff * ({ Simple: 1, Rare: 2, 'Épique': 3, 'Légendaire': 4 }[cmd[0]] || 0);
          // coût pour le bonus de fin (cartes qui quittent la main)
          if (rb0 > 0) {
            const used = need(cmd); const left = []; const cnt = { H: 0, O: 0, M: 0, L: 0 };
            for (const c of p.hand) { if (c.t === 'ing' && cnt[c.f] < used[c.f]) { cnt[c.f]++; continue; } left.push(c); }
            s -= (rb0 - roleBonus(p, left, p.gold)) * endWeight(p);
            if (s <= 0) continue;
          }
          if (hasRole(p, 'Ingénieuse')) s += 3 * p.pr.objectif;
          if (!ai2(p)) s *= 1 + (1 - p.pr.reflexion) * (R() * 0.8 - 0.4); // v1 : bruit uniforme
          cands.push({ cmd, s, mode });
          if (s > bs) { bs = s; best = cmd; bestMode = mode; }
        }
        if (!best) continue;
        // v2 : poser sur la commande qui sort ou au dernier tour = coup évident (meilleur choix, jamais bruité) ;
        // sinon lapsus « combo non vu » possible, puis choix pondéré entre les combos posables
        const expiring = G.board[G.board.length - 1];
        const obvious = ai2(p) && (lastPhase() || cands.some(x => x.cmd === expiring));
        if (ai2(p) && !obvious) {
          if (lapse(p, 'combo')) continue;
          if (cands.length > 1) { const i = pickSoft(p, cands.map(x => x.s)); best = cands[i].cmd; bestMode = cands[i].mode; }
        }
        // attendre une commande bien plus grosse, presque prête, qui utilise les mêmes cartes ?
        const think = ai2(p)
          ? TU.wait && p.pr.reflexion > 0.5 && turnsLeft() >= 2 && !simple(p) && !(obvious && best === expiring) && !lapse(p, 'myopie')
          : p.pr.reflexion > 0.5 && turnsLeft() >= 2 && R() < p.pr.reflexion;
        if (think) {
          const vA = cmdValue(best, C), ndA = need(best);
          let wait = false;
          for (const cmd of G.board) {
            if (cmd === best) continue;
            const ndB = need(cmd); let miss = 0, overlap = 0;
            for (const f of FAM) { miss += Math.max(0, ndB[f] - h[f]); overlap += Math.min(ndA[f], ndB[f], h[f]); }
            if (miss < 1 || miss > 2 || !overlap) continue;
            // posera-t-on encore B après A ? si les cartes ne se recouvrent pas, pas besoin d'attendre
            let conflict = false; for (const f of FAM) if (ndA[f] + ndB[f] > h[f] + (ndB[f] - Math.min(ndB[f], h[f]))) conflict = true;
            if (!conflict) continue;
            const life = G.board.length - G.board.indexOf(cmd);
            const pDone = (miss === 1 ? 0.75 : 0.45) * (life >= 2 ? 1 : 0.3) * Math.pow(1 - 0.07 * (P.length - 1), 2);
            if (cmdValue(cmd, C) * pDone > vA * 1.15) { wait = true; L(`  ${name(p)} garde ses cartes pour une commande ${cmd[0]}.`); G.stats.waited = (G.stats.waited || 0) + 1; break; }
          }
          if (wait) continue;
        }
        // un joueur réfléchi attend parfois une meilleure commande s'il est proche
        { const ix = G.board.indexOf(best); G.stats.takenIdx = G.stats.takenIdx || [0, 0, 0, 0, 0, 0]; G.stats.takenIdx[Math.min(5, G.board.length - 1 - ix)]++; G.stats.takenRar = G.stats.takenRar || {}; G.stats.takenRar[best[0]] = (G.stats.takenRar[best[0]] || 0) + 1; }
        takeCmd(best); cau.cmd = best; cau.target = null;
        const nd = need(best);
        if (bestMode === 'pierre') {
          const f = FAM.find(x => nd[x] > handCount(p)[x]);
          const hc = handCount(p);
          let j = p.hand.findIndex(c => c.t === 'ing' && hc[c.f] > (nd[c.f] || 0));
          if (ai2(p)) { const tn = totalNeeds(p); let ju = 1e9; p.hand.forEach((c, i) => { if (c.t === 'ing' && hc[c.f] > (nd[c.f] || 0)) { const u = cardUse(p, c, tn); if (u < ju) { ju = u; j = i; } } }); } // v2 : transforme la carte la moins utile (jamais un Légendaire utile en premier)
          const c = p.hand.splice(j, 1)[0]; G.discard.push(c); p.hand.push({ t: 'ing', f });
          pierreUsedThisTurn = true; G.stats.pierreUsed++;
        }
        for (const f of FAM) {
          for (let k = 0; k < nd[f]; k++) {
            const j = p.hand.findIndex(c => c.t === 'ing' && c.f === f);
            if (j >= 0) cau.slots.push(p.hand.splice(j, 1)[0]);
            else if (f !== 'L' && occJoker(p, nd, { H: 0, O: 99, M: 0, L: 0 }) && p.hand.some(c => c.t === 'ing' && c.f === 'O')) { cau.slots.push(p.hand.splice(p.hand.findIndex(c => c.t === 'ing' && c.f === 'O'), 1)[0]); G.stats.occJoker = (G.stats.occJoker || 0) + 1; }
            else if (bestMode === 'pierrePL') { cau.slots.push({ t: 'ing', f, ghost: true }); if (C.pierreDiscardPL) { const pi = p.hand.splice(pierreIdx(), 1)[0]; G.discard.push(pi); } G.stats.pierreUsed++; L(`  ${name(p)} utilise la Pierre philosophale à la pleine lune.`); }
          }
        }
        L(`  ${name(p)} pose un combo pour une commande ${best[0]} (${cmdValue(best, C)} or).`);
        if (pass === 1) extra--;
        onComplete(p, cau);
      }
      G.discard = G.discard.filter(c => !c.ghost);
      // compteur : chaudron libre (pas utilisé ce tour) alors qu'un combo complet est en main
      const free = p.caul.filter(c => before.has(c) && c.state === 'fill' && !c.cmd);
      if (free.length) {
        st('turnsFree'); const h = handCount(p);
        const ok = G.board.filter(cmd => FAM.every(f => need(cmd)[f] <= h[f]));
        if (ok.length && (!lastPhase() || C.newMoonEnd)) {
          st('missCombo'); if ((G.stats.waited || 0) > w0) st('missComboWait');
          G.stats.missByProf = G.stats.missByProf || {}; G.stats.missByProf[p.pr.name] = (G.stats.missByProf[p.pr.name] || 0) + 1;
          if (ok.includes(G.board[G.board.length - 1])) st('missExpiring');
          if (lastPhase()) st('missLast');
        }
      }
    }

    // ----- déroulement -----
    for (const p of P) { for (let i = 0; i < C.startHand; i++) { const c = drawItem(); if (c) gain(p, c); } for (let i = 0; i < (C.startSorts || 0); i++) { const c = drawSort(); if (c) p.hand.push(c); } }
    fillBoard(); refreshMarket();
    const first = Math.floor(R() * n);
    for (G.phase = 1; G.phase <= C.phases; G.phase++) {
      L(`— Phase ${G.phase}${isPL() ? ' (pleine lune)' : ''} —`);
      if (G.phase === C.fullMoon && !C.noRoles) {
        const roles = shuffle(ROLES.slice(), R);
        const k = C.rolesPerPlayer === 'auto' || C.rolesPerPlayer == null ? (n <= 3 ? 2 : 1) : (C.rolesPerPlayer || 1);
        P.forEach((p, j) => { p.roles = roles.slice(j * k, j * k + k); p.role = p.roles[0]; if (hasRole(p, 'Ingénieuse') && !C.craftNoCaul && p.caul.length < 2) p.caul.push(newCaul()); });
      }
      for (let k = 0; k < n; k++) { turn(P[(first + k) % n]); if (C.marketTopUp && k < n - 1 && shopsOpen()) topUpMarket(); }
      // fin de tour de table
      if (G.board.length) G.discard.push(); // la commande de droite est retirée du jeu
      if (!C.noRotate && G.board.length) { const gone = G.board.pop(); if (C.expireTo === 'deck') G.cmdDeck.unshift(gone); G.stats.expired = (G.stats.expired || 0) + 1; G.stats.expRar = G.stats.expRar || {}; G.stats.expRar[gone[0]] = (G.stats.expRar[gone[0]] || 0) + 1; }
      G.stats.boardAge = (G.stats.boardAge || 0) + G.board.length; fillBoard(); refreshMarket();
      G.goldByPhase.push(P.reduce((s, q) => s + q.gold, 0) / n);
    }
    // décompte
    const res = P.map(p => {
      for (const cau of p.caul) if (cau.state === 'decoct' || (cau.cmd && cau.slots.length)) G.stats.lostAtEnd += cau.state === 'decoct' ? 1 : 0;
      if (!hasRole(p, 'Chapardeuse')) { st('goldN'); st('goldEnd', p.gold); st('goldShop', p._goldShop || 0); }
      const h = handCount(p);
      let mission = false;
      switch (p.role) {
        case 'Ingénieuse': mission = p.done.length >= C.thresholds.crafteur; break;
        case 'Glaneuse': {
          const ms = (C.aventurier || {}).mission || 'legend1';
          if (ms === 'legend1') mission = p.done.some(c => c[4] > 0);
          if (ms === 'legend2') mission = p.done.filter(c => c[4] > 0).length >= 2;
          if (ms === 'rareteLeg') mission = p.done.some(c => c[0] === 'Légendaire');
          if (ms === 'quatreFam') { const s = new Set(); p.done.forEach(c => { if (c[1]) s.add('H'); if (c[2]) s.add('O'); if (c[3]) s.add('M'); if (c[4]) s.add('L'); }); mission = s.size === 4; }
          if (ms === 'troisRaretes') mission = new Set(p.done.map(c => c[0])).size >= 3;
          break; }
        case 'Chapardeuse': mission = (C.negociant || {}).mission === 'achats' ? (p.buys || 0) >= ((C.negociant || {}).achats || 6) : p.gold >= C.thresholds.negociant; break;
        case 'Radine': {
          const ms = (C.curieux || {}).mission || 'quatreFam';
          if (ms === 'quatreFam') mission = FAM.every(f => h[f] > 0);
          if (ms === 'troisFam') mission = FAM.filter(f => h[f] > 0).length >= 3;
          if (ms === 'huitCartes') mission = p.hand.length >= ((C.curieux || {}).limit || 8);
          if (ms === 'cinqIngr') mission = (h.H + h.O + h.M + h.L) >= 5;
          break; }
        case 'Archimage': {
          const am = (C.archimage || {}).mission || 'hold3'; const hs = p.hand.filter(c => c.t === 'sort').length;
          if (am === 'hold3') mission = hs >= C.thresholds.archimage;
          if (am === 'hold2') mission = hs >= 2;
          if (am === 'hold4') mission = hs >= 4;
          if (am === 'none') mission = false;
          if (am === 'cast3') mission = (p.casts || 0) >= 3;
          if (am === 'cast4') mission = (p.casts || 0) >= 4;
          break; }
        case 'Alchimiste': mission = false; break;
        case 'Nécromancien': mission = p.own.length >= C.thresholds.necromancien; break;
      }
      let hasMission = !hasRole(p, 'Alchimiste');
      let score;
      if (C.scoring === 'prestige') {
        hasMission = false; mission = false;
        score = p.prestige || 0; const base0 = score;
        if (hasRole(p, 'Ingénieuse')) score += C.craftMode === 'rarePlus' ? C.craftBonus * p.done.filter(c => c[0] !== 'Simple').length : C.craftMode === 'all' ? Math.floor(C.craftBonus * p.done.length) : C.craftMode === 'half' ? Math.floor(p.done.length / 2) * C.craftBonus : C.craftMode === 'third' ? Math.floor(p.done.length / 3) * C.craftBonus : C.craftMode === 'none' ? 0 : C.craftBonus * p.done.length;
        if (hasRole(p, 'Glaneuse') && C.advMode === 'epicLeg') score += (C.advEL != null ? C.advEL : 2) * p.done.filter(c => c[0] === 'Épique' || c[0] === 'Légendaire').length;
        else if (hasRole(p, 'Glaneuse') && C.advMode === 'epicLegThr') score += p.done.filter(c => c[0] === 'Épique' || c[0] === 'Légendaire').length >= (C.advThr || 1) ? (C.advEL || 0) : 0;
        else if (hasRole(p, 'Glaneuse') && C.advMode === 'legDone') score += (C.advLegPts || 4) * p.done.filter(c => c[4] > 0).length;
        else if (hasRole(p, 'Glaneuse') && C.advMode === 'none') {} else if (hasRole(p, 'Glaneuse') && C.advMode === 'leg') score += (C.advLegPts || 3) * h.L;
        else if (hasRole(p, 'Glaneuse')) { const nf = FAM.filter(f => h[f] > 0).length; score += C.advMode === 'allFam' ? (nf === 4 ? C.advBonus : 0) : C.advMode === 'threeFam' ? (nf >= 3 ? C.advBonus : 0) : C.advBonus * nf; }
        if (thiefHoard(p)) score += C.thiefRule === 'per2x3' ? Math.floor(p.gold / 2) * 3 : Math.floor(p.gold * (C.negoMul || 1) / (C.negoDiv || 1)) + ((C.thiefThr == null || p.gold >= C.thiefThr) ? (C.thiefFixed || 0) : 0);
        if (hasRole(p, 'Nécromancien') && C.necroBonus) score += Math.floor(p.own.length / C.necroBonus);
        if (hasRole(p, 'Nécromancien')) score += necroEnd(p.done);
        if (hasRole(p, 'Nécromancien') && C.necroOccPts) score += C.necroOccPts * p.hand.filter(c => c.t === 'ing' && c.f === 'O').length;
        if (hasRole(p, 'Nécromancien') && C.necroCemPts) score += C.necroCemPts * (C.necroMode === 'cem3' ? (p.cem || []).length : Math.min(C.cemSize || 5, p.hand.length));
        if (hasRole(p, 'Alchimiste') && (C.alchiDistinct || C.alchiAll)) { const d = new Set(p.done.map(c => c[0])).size; score += d * C.alchiDistinct + (d >= 4 ? (C.alchiAll != null ? C.alchiAll : 4) : 0); }
        if (hasRole(p, 'Alchimiste') && C.alchiDiff) { const D = { Simple: 1, Rare: 2, 'Épique': 3, 'Légendaire': 4 }; score += C.alchiDiff * p.done.reduce((s, c) => s + (D[c[0]] || 0), 0); }
        if (hasRole(p, 'Archimage')) score += (C.archiFixed || 0) + (C.archiPerSort || 0) * (C.archiDistinct ? new Set(p.hand.filter(c => c.t === 'sort').map(c => c.k)).size : p.hand.filter(c => c.t === 'sort').length);
        if (hasRole(p, 'Radine') && C.collChest && C.collScore === 'gold') score += Math.floor(p.gold / (C.radinDiv || 2));
        else if (hasRole(p, 'Radine') && C.collChest) score += Math.min(C.chestOnly ? distinctCost(p.chest || []) : distinctCost(p.hand.concat(p.chest || [])), C.chestBonusMax != null ? C.chestBonusMax : 99);
        else if (hasRole(p, 'Radine')) { const nh = Math.min((C.curieux || {}).limit || 8, p.hand.length); score += C.curRule === 'per2x3' ? Math.floor(nh / 2) * 3 : Math.round(Math.floor(nh / (C.curDiv || 1)) * (C.curBonus != null ? C.curBonus : 1)) + ((C.curThr == null || nh >= C.curThr) ? (C.curFixed || 0) : 0); p._nh = nh; }
        p._bonus = score - base0;
      }
      return {
        i: p.i, role: p.role, roles: p.roles || [p.role], profile: p.pr.name, ai: ai2(p) ? 2 : 1, gold: p.gold, mission, hasMission,
        score: score != null ? score : p.gold + (mission ? (hasRole(p, 'Chapardeuse') && (C.negociant || {}).bonus != null ? C.negociant.bonus : (hasRole(p, 'Archimage') && (C.archimage || {}).bonus != null ? C.archimage.bonus : C.missionBonus)) : 0) + (hasRole(p, 'Radine') && (C.curieux || {}).perCard ? Math.min(8, h.H + h.O + h.M + h.L) : 0), done: p.done.length,
        endGold: p.gold, endHand: p.hand.length, thiefTries: p.thiefTries || 0, cemN: (p.cem || []).length, forced: p.forced || 0, forcedTimes: p.forcedTimes || 0, rarities: p.done.map(c => c[0]), prestige: p.prestige || 0, bonus: p._bonus || 0, attacks: p.attacksMade, taken: p.attacksTaken, own: p.own.length,
      };
    });
    const top = Math.max(...res.map(r => r.score));
    // départage : commandes validées, puis or, puis duel de pouces (hasard)
    let winners = res.filter(r => r.score === top);
    if (winners.length > 1) { G.stats.ties = 1; const md = Math.max(...winners.map(r => r.done)); winners = winners.filter(r => r.done === md); }
    if (winners.length > 1) { const mg = Math.max(...winners.map(r => r.gold)); winners = winners.filter(r => r.gold === mg); }
    if (winners.length > 1) winners = [winners[Math.floor(R() * winners.length)]];
    winners.forEach(w => { w.win = 1; });
    res.forEach(r => { if (!r.win) r.win = 0; });
    return { players: res, stats: G.stats, log, goldByPhase: G.goldByPhase };
  }

  // ---------- série de parties ----------
  function summarize(games, n) {
    const out = { n, games: games.length };
    const all = games.flatMap(g => g.players);
    const avg = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
    const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
    out.gold = { avg: avg(all.map(p => p.gold)), p25: pct(all.map(p => p.gold), 0.25), p50: pct(all.map(p => p.gold), 0.5), p75: pct(all.map(p => p.gold), 0.75) };
    out.prestige = { p50: pct(all.map(p => p.score), 0.5), p25: pct(all.map(p => p.score), 0.25), p75: pct(all.map(p => p.score), 0.75) };
    out.scoreHist = all.map(p => p.score);
    out.winScore = avg(games.map(g => Math.max(...g.players.map(p => p.score))));
    out.lastScore = avg(games.map(g => Math.min(...g.players.map(p => p.score))));
    out.done = { avg: avg(all.map(p => p.done)), p50: pct(all.map(p => p.done), 0.5), p75: pct(all.map(p => p.done), 0.75) };
    out.goldHist = all.map(p => p.gold);
    const L = Math.max(...games.map(g => g.goldByPhase.length));
    out.goldByPhase = Array.from({ length: L }, (_, i) => avg(games.map(g => g.goldByPhase[i]).filter(x => x != null)));
    const rar = { Simple: 0, Rare: 0, 'Épique': 0, 'Légendaire': 0 }; all.forEach(p => p.rarities.forEach(r => rar[r]++));
    out.rarities = rar;
    out.attacksPerGame = avg(games.map(g => g.stats.attacks));
    out.blockedRate = games.reduce((s, g) => s + g.stats.blocked, 0) / Math.max(1, games.reduce((s, g) => s + g.stats.attacks, 0));
    out.castPerRound = avg(games.map(g => (g.stats.cast || 0))) / (games[0] ? games[0].goldByPhase.length : 8);
    out.marketShare = games.reduce((s, g) => s + (g.stats.actMarket || 0), 0) / Math.max(1, games.reduce((s, g) => s + (g.stats.actMarket || 0) + (g.stats.actDraw || 0), 0));
    out.lostAtEnd = avg(games.map(g => g.stats.lostAtEnd));
    out.roles = ROLES.map(r => {
      const ps = all.filter(p => (p.roles || [p.role]).includes(r));
      return { role: r, count: ps.length, win: avg(ps.map(p => p.win)) * n, mission: ps[0] && ps[0].hasMission ? avg(ps.map(p => p.mission ? 1 : 0)) : null, bonus: avg(ps.map(p => p.bonus || 0)), score: avg(ps.map(p => p.score)), own: r === 'Nécromancien' ? avg(ps.map(p => p.own)) : null };
    });
    const profs = [...new Set(all.map(p => p.profile))];
    out.profiles = profs.map(pr => { const ps = all.filter(p => p.profile === pr); return { profile: pr, win: avg(ps.map(p => p.win)) * n, score: avg(ps.map(p => p.score)), attacks: avg(ps.map(p => p.attacks)) }; });
    return out;
  }

  const API = { defaultConfig, playGame, summarize, ROLES, COMMANDES, COMMANDES_EXTRA, COMMANDES_EXPO, cmdValue };
  if (typeof module !== 'undefined') module.exports = API; else root.PotionSim = API;
})(this);
