// Les écrans de la page de règles, dans l'ordre de regles/regles.md.
import type { ComponentType, ReactNode } from 'react';
import { Carte } from '../plateau/Carte';
import { Icon } from '../plateau/Icon';
import { avatarSrc, FAM_COLOR, SEAT_COLOR, SORT_FAM, SORT_FAM_COLOR } from '../plateau/texts';
import {
  ATTACKS, DEF_FOR, FAM_NAME, PERM_FOR, PHASE_NAME, RARITY_ORDER, ROLES, SORT_NAME,
  type Command, type RoleId, type SortKind,
} from '@potion/rules';
import {
  C, cmd, FAMS_ING, ing, JOUEURS_MAX, JOUEURS_MIN, NB_COMMANDES, NB_INGREDIENTS, NB_OBJETS, NB_SORTS, objet, OBJETS,
  PAR_RARETE, prestige, orGagne, PRESTIGE_MAX, PRESTIGE_MIN, recette, sort, TAILLE, TOUTES,
} from './donnees';

export type Ecran = { titre: string; sous: string; Corps: ComponentType };

/** Une étape illustrée : un visuel et une légende courte. */
function Etape({ children, legende, className }: { children: ReactNode; legende: ReactNode; className?: string }) {
  return (
    <figure className={`rg-etape${className ? ' ' + className : ''}`}>
      <div className="rg-visuel">{children}</div>
      <figcaption>{legende}</figcaption>
    </figure>
  );
}

function Fleche() {
  return <span className="rg-flechette" aria-hidden="true"><Icon k="arrow" size={34} color="#B8862E" sw={2.6} /></span>;
}

/** Les 8 phases de la lune ; `on` : phases mises en avant. */
function Lunes({ taille = 30, on = [] as number[] }) {
  return (
    <span className="rg-lunes">
      {Array.from({ length: C.phases }, (_, j) => j + 1).map(p => (
        <img key={p} src={`/img/lune/${p}.webp`} alt="" className={on.includes(p) ? 'on' : ''} style={{ width: taille, height: taille }} />
      ))}
    </span>
  );
}

function Piece({ n, taille = 34 }: { n?: number | string; taille?: number }) {
  return (
    <span className="rg-piece" style={{ height: taille }}>
      <img src="/img/piece.webp" alt="" style={{ height: taille }} />
      {n != null && <b>{n}</b>}
    </span>
  );
}

/** Éventail de cartes. */
function Main({ children, ecart = -40, angle = 6 }: { children: ReactNode[]; ecart?: number; angle?: number }) {
  const m = (children.length - 1) / 2;
  return (
    <div className="rg-main">
      {children.map((c, j) => (
        <div key={j} style={{ marginLeft: j ? ecart : 0, transform: `rotate(${(j - m) * angle}deg) translateY(${Math.abs(j - m) * 6}px)` }}>{c}</div>
      ))}
    </div>
  );
}

/** Une potion posée : la commande, ses ingrédients face cachée dessous (la pile est le chaudron). */
function Pile({ c, w = 150 }: { c: Command; w?: number }) {
  const r = recette(c);
  const m = (r.length - 1) / 2;
  return (
    <div className="rg-pile" style={{ width: w + 90, height: w * 1.4 + 70 }}>
      {r.map((_, j) => (
        <Carte key={j} face={{ t: 'hidden' }} w={w * 0.8} className="rg-pile-dos"
          style={{ left: 45 + w * 0.1 + (j - m) * 40, top: 66, transform: `rotate(${(j - m) * 12}deg)` }} />
      ))}
      <Carte face={{ t: 'cmd', cmd: c }} w={w} className="rg-pile-cmd" style={{ left: 45, top: 0 }} />
    </div>
  );
}

/* ---------- 1. But du jeu ---------- */
function But() {
  const c = cmd(20);
  return (
    <div className="rg-but">
      <div className="rg-flux">
        <Etape legende={<><b>Une commande</b> est révélée au centre de la table</>}>
          <Carte face={{ t: 'cmd', cmd: c }} w={170} />
        </Etape>
        <Fleche />
        <Etape legende={<><b>Réunissez</b> ses ingrédients en secret, dans votre main</>}>
          <Main>{recette(c).map((f, j) => <Carte key={j} face={ing(f)} w={140} />)}</Main>
        </Etape>
        <Fleche />
        <Etape legende={<><b>Posez-les</b> face cachée : la potion décocte un tour</>}>
          <Pile c={c} />
        </Etape>
        <Fleche />
        <Etape legende={<><b>Gagnez son prestige</b> si personne ne l'a sabotée</>}>
          <div className="rg-gain">
            <img src="/img/duel/prestige.webp" alt="" />
            <span className="rg-pts">+{prestige(c)}</span>
          </div>
        </Etape>
      </div>

      <div className="rg-bandeau">
        <div className="rg-info">
          <span className="rg-avatars">
            {Array.from({ length: JOUEURS_MAX }, (_, j) => (
              <img key={j} src={avatarSrc(j)} alt="" style={{ borderColor: SEAT_COLOR[j] }} />
            ))}
          </span>
          <span><b>{JOUEURS_MIN} à {JOUEURS_MAX} joueurs</b></span>
        </div>
        <div className="rg-info">
          <Lunes taille={24} on={[1]} />
          <span><b>{C.phases} tours de table</b>, un par phase de lune</span>
        </div>
        <div className="rg-info">
          <Piece taille={30} />
          <span>L'or sert à <b>acheter</b>. Il ne compte pas au score (sauf pour la Radine).</span>
        </div>
      </div>
      <p className="rg-morale"><Icon k="L" size={22} color="#B8862E" /> À la fin du cycle de la lune, le plus de prestige gagne. <Icon k="L" size={22} color="#B8862E" /></p>
    </div>
  );
}

/** Pastille numérotée (ordre des étapes). */
function Num({ n }: { n: number }) {
  return <span className="rg-n">{n}</span>;
}

/** Bloc encadré avec un petit titre. */
function Bloc({ titre, children, className }: { titre: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rg-bloc${className ? ' ' + className : ''}`}>
      <h2>{titre}</h2>
      {children}
    </section>
  );
}

const pluriel = (n: number, un: string, des: string) => `${n} ${n > 1 ? des : un}`;

/* ---------- 2. Matériel et mise en place ---------- */
function Materiel() {
  const tailles = RARITY_ORDER.map(r => TAILLE[r]);
  return (
    <div className="rg-mat">
      <div className="rg-piles">
        <Etape legende={<><b>{NB_INGREDIENTS + NB_OBJETS} cartes Ingrédients</b> : {NB_INGREDIENTS} ingrédients et {NB_OBJETS} objets</>}>
          <div className="rg-ings">
            {FAMS_ING.map(f => (
              <div key={f} className="rg-compte">
                <Carte face={ing(f)} w={76} />
                <span>×{C.deck[f]}</span>
              </div>
            ))}
          </div>
        </Etape>
        <Etape legende={<><b>{NB_SORTS} cartes Sorts</b> : attaques, défenses et utilitaires</>}>
          <Main ecart={-56}>{(['surchauffe', 'parefeu', 'fouille'] as SortKind[]).map(k => <Carte key={k} face={sort(k)} w={112} />)}</Main>
        </Etape>
        <Etape legende={<><b>{NB_COMMANDES} commandes</b>, de {Math.min(...tailles)} à {Math.max(...tailles)} ingrédients</>}>
          <Main ecart={-50}>{RARITY_ORDER.map(r => <Carte key={r} face={{ t: 'cmd', cmd: PAR_RARETE[r][PAR_RARETE[r].length - 1] }} w={100} />)}</Main>
        </Etape>
        <Etape legende={<><b>{ROLES.length} rôles</b> secrets, gardés de côté</>}>
          <div className="rg-roles-dos">
            <Carte face={{ t: 'roleBack' }} w={124} />
            <Carte face={{ t: 'roleBack' }} w={124} />
          </div>
        </Etape>
      </div>

      <div className="rg-depart">
        <Bloc titre="Chaque joueur reçoit">
          <div className="rg-ligne">
            <span className="rg-tas">{Array.from({ length: C.startGold }, (_, j) => <Piece key={j} taille={30} />)}</span>
            <span className="rg-tas rg-tas-cartes">{Array.from({ length: C.startItems }, (_, j) => <Carte key={j} face={{ t: 'hidden' }} w={50} />)}</span>
            <span className="rg-tas rg-tas-cartes">{Array.from({ length: C.startSorts }, (_, j) => <Carte key={j} face={sort('fouille')} w={50} />)}</span>
          </div>
          <p>{pluriel(C.startGold, 'pièce', 'pièces')}, {pluriel(C.startItems, 'carte Ingrédient', 'cartes Ingrédients')} et {pluriel(C.startSorts, 'carte Sort', 'cartes Sort')}</p>
        </Bloc>
        <Bloc titre="Au centre de la table">
          <div className="rg-centre">
            <figure><span className="rg-tas rg-tas-cartes">{TOUTES.slice(0, C.boardSize).map(c => <Carte key={c.id} face={{ t: 'cmd', cmd: c }} w={36} />)}</span><figcaption>{C.boardSize} commandes</figcaption></figure>
            <figure><span className="rg-tas rg-tas-cartes">{Array.from({ length: C.merchantItems }, (_, j) => <Carte key={j} face={ing(FAMS_ING[j % 4])} w={36} />)}</span><figcaption>Joueurs + 1 Ingrédients chez le commerçant (5 au plus)</figcaption></figure>
            <figure><span className="rg-tas rg-tas-cartes">{(['souffle', 'troc', 'gobelin'] as SortKind[]).slice(0, C.magicSorts).map(k => <Carte key={k} face={sort(k)} w={36} />)}</span><figcaption>{C.magicSorts} sorts chez le magicien</figcaption></figure>
          </div>
        </Bloc>
        <Bloc titre="Et c'est parti" className="rg-bloc-etroit">
          <p className="rg-avec"><img src="/img/lune/1.webp" alt="" />La lune sur le premier croissant.</p>
          <p className="rg-avec"><Icon k="dice" size={28} color="#8A5A10" />Premier joueur au hasard, puis dans le sens des aiguilles d'une montre.</p>
        </Bloc>
      </div>
    </div>
  );
}

/* ---------- 3. Le tour de jeu ---------- */
function Tour() {
  return (
    <div className="rg-tour">
      <ol className="rg-etapes">
        <li>
          <Num n={1} />
          <h3>Validation</h3>
          <div className="rg-mini"><Pile c={cmd(7)} w={76} /><span className="rg-ok"><Icon k="check" size={28} color="#fff" sw={3.4} /></span></div>
          <p>Votre potion a décocté ? Validez-la : gardez la <b>commande</b>, défaussez les <b>ingrédients</b>.</p>
        </li>
        <li className="rg-large">
          <Num n={2} />
          <h3>Une action, au choix</h3>
          <div className="rg-choix">
            <div>
              <div className="rg-tas rg-tas-cartes rg-mini">
                {Array.from({ length: C.draw }, (_, j) => <Carte key={j} face={{ t: 'hidden' }} w={66} />)}
                <Carte face={sort('invisibilite')} w={66} />
              </div>
              <p><b>Piocher</b> {pluriel(C.draw, 'Ingrédient', 'Ingrédients')} et 1 sort</p>
            </div>
            <span className="rg-ou">ou</span>
            <div>
              <div className="rg-mini rg-marche-mini">
                {(['H', 'O'] as const).map(f => (
                  <div key={f} className="rg-achat">
                    <Carte face={ing(f)} w={66} />
                    <span className="rg-paye"><img src="/img/piece.webp" alt="" />−{C.price[f]}</span>
                  </div>
                ))}
              </div>
              <p><b>Aller au marché</b> et acheter autant que votre or le permet</p>
            </div>
          </div>
        </li>
        <li>
          <Num n={3} />
          <h3>Un sort</h3>
          <div className="rg-mini"><Carte face={sort('gobelin')} w={100} /></div>
          <p>Facultatif : jouez <b>au plus 1</b> sort.</p>
        </li>
        <li>
          <Num n={4} />
          <h3>Brassage</h3>
          <div className="rg-mini"><Pile c={cmd(11)} w={76} /></div>
          <p>Facultatif : un combo complet ? Posez la potion.</p>
        </li>
        <li>
          <Num n={5} />
          <h3>Fin du tour</h3>
          <div className="rg-mini rg-limite">
            <span className="rg-tas rg-tas-cartes">{Array.from({ length: C.handLimit }, (_, j) => <Carte key={j} face={{ t: 'hidden' }} w={50} />)}</span>
            <b>{C.handLimit} max</b>
          </div>
          <p>Défaussez au-delà de <b>{pluriel(C.handLimit, 'carte', 'cartes')}</b> en main, sorts compris.</p>
        </li>
      </ol>

      <Bloc titre="Quand tout le monde a joué : fin du tour de table" className="rg-fin-table">
        <div className="rg-trois">
          <div className="rg-avec">
            <span className="rg-tas rg-tas-cartes rg-tableau">
              {TOUTES.slice(20, 20 + C.boardSize).map((c, j) => <Carte key={c.id} face={{ t: 'cmd', cmd: c }} w={36} state={j === C.boardSize - 1 ? 'dim' : ''} />)}
            </span>
            <span>La commande la plus à droite s'en va, une nouvelle arrive à gauche.</span>
          </div>
          <div className="rg-avec"><Icon k="undo" size={30} color="#8A5A10" /><span>Les étals du marché sont renouvelés.</span></div>
          <div className="rg-avec"><img src="/img/lune/1.webp" alt="" /><Icon k="arrow" size={20} color="#B8862E" sw={2.4} /><img src="/img/lune/2.webp" alt="" /><span>La lune avance d'une phase.</span></div>
        </div>
      </Bloc>
    </div>
  );
}

/* ---------- 4. Commandes et décoction ---------- */
function Commandes() {
  const c = cmd(27);
  const ex = cmd(20);
  const fams = recette(ex);
  return (
    <div className="rg-cmd">
      <div className="rg-flux rg-flux-serre">
        <Etape legende={<><b>Réunir</b> en main les ingrédients d'une commande du tableau. Rien ne vous la réserve.</>}>
          <Main ecart={-50} angle={7}>{recette(c).map((f, j) => <Carte key={j} face={ing(f)} w={100} />)}</Main>
        </Etape>
        <Fleche />
        <Etape legende={<><b>Poser</b> d'un coup la commande et ses ingrédients, face cachée dessous.</>}>
          <Pile c={c} w={112} />
        </Etape>
        <Fleche />
        <Etape legende={<><b>Décocter</b> jusqu'à votre prochain tour. Les autres peuvent la retarder ou la saboter.</>}>
          <div className="rg-menaces">
            <Carte face={sort('souffle')} w={92} />
            <Carte face={sort('surchauffe')} w={92} />
          </div>
        </Etape>
        <Fleche />
        <Etape legende={<><b>Valider</b> : marquez le prestige et gagnez l'or de la carte ({C.cmdGold + C.cmdGoldLeg} pièces si la recette a un Légendaire). Gardez la commande, défaussez les ingrédients.</>}>
          <div className="rg-recompense">
            <Carte face={{ t: 'cmd', cmd: c }} w={104} />
            <div className="rg-gains-carte">
              <span className="rg-gain rg-gain-mini"><img src="/img/duel/prestige.webp" alt="" /><span className="rg-pts">+{prestige(c)}</span></span>
              <Piece n={`+${orGagne(c)}`} taille={52} />
            </div>
          </div>
        </Etape>
      </div>

      <div className="rg-calcul">
        <Bloc titre="Le prestige d'une commande">
          <div className="rg-formule">
            <div className="rg-valeurs">
              {FAMS_ING.map(f => (
                <span key={f} className="rg-val" style={{ borderColor: FAM_COLOR[f] }} title={FAM_NAME[f]}>
                  <Icon k={f} size={22} color="#2E241B" /><b>{C.value[f]}</b>
                </span>
              ))}
              <small>valeur de chaque ingrédient</small>
            </div>
            <span className="rg-plus">+</span>
            <div className="rg-valeurs">
              {RARITY_ORDER.map(r => (
                <span key={r} className="rg-val rg-taille" title={r}>
                  <em>{TAILLE[r]} ingr.</em><b>{C.sizeBonus[TAILLE[r]]}</b>
                </span>
              ))}
              <small>bonus de taille</small>
            </div>
          </div>
          <p className="rg-exemple">
            Exemple : {fams.map(f => C.value[f]).join(' + ')} + {C.sizeBonus[fams.length]} = <b>{prestige(ex)}</b>.
            Une commande rapporte de <b>{PRESTIGE_MIN}</b> à <b>{PRESTIGE_MAX}</b> points.
          </p>
        </Bloc>
        <Bloc titre="Bon à savoir" className="rg-bloc-etroit">
          <ul className="rg-puces">
            <li>Un seul chaudron : une seule potion à la fois (l'objet Chaudron en donne un 2<sup>e</sup>).</li>
            <li>Surchauffe : la potion revient en main, à reposer au tour suivant.</li>
            <li>Bloqué ? Videz votre chaudron.</li>
          </ul>
        </Bloc>
      </div>
    </div>
  );
}

/* ---------- 5. Le marché et les objets ---------- */
function Marche() {
  return (
    <div className="rg-marche">
      <div className="rg-etals">
        <Bloc titre="Le commerçant">
          <div className="rg-tas rg-etal">
            {(['H', 'M', 'O', 'L', 'H', 'O'] as const).slice(0, C.merchantItems).map((f, j) => <Carte key={j} face={j === 4 ? objet('ticket') : ing(f)} w={92} />)}
          </div>
          <div className="rg-prix">
            {FAMS_ING.map(f => (
              <span key={f} className="rg-prix-un" title={FAM_NAME[f]}>
                <Icon k={f} size={20} color={FAM_COLOR[f]} sw={2.2} /><Piece n={C.price[f]} taille={30} />
              </span>
            ))}
          </div>
          <p>Autant de cartes Ingrédients que de joueurs plus 1 (5 au plus), au prix indiqué. Pas de revente (sauf certains rôles).</p>
        </Bloc>
        <Bloc titre="Le magicien">
          <div className="rg-tas rg-etal">
            {(['souffle', 'detection', 'stagiaire'] as SortKind[]).slice(0, C.magicSorts).map(k => <Carte key={k} face={sort(k)} w={92} />)}
          </div>
          <p>{C.magicSorts} sorts. Un sort acheté est vu de tous ; un sort pioché reste secret.</p>
        </Bloc>
        <div className="rg-notes">
          <p className="rg-avec"><Piece taille={32} />Achats illimités, tant que vous avez de l'or.</p>
          <p className="rg-avec"><img src={`/img/lune/${C.phases}.webp`} alt="" />Marché fermé au tour 4 et à la nouvelle lune.</p>
        </div>
      </div>
      <Bloc titre="Les objets, cachés dans la pioche Ingrédients" className="rg-objets">
        <div className="rg-grille-objets">
          {OBJETS.map(k => <Carte key={k} face={objet(k)} w={112} />)}
        </div>
        <p className="rg-astuce"><Icon k="loupe" size={18} color="#8A5A10" /> Survolez le bas d'une carte pour la lire.</p>
      </Bloc>
    </div>
  );
}

/* ---------- 6. Les sorts ---------- */
function Sorts() {
  const utiles = (Object.keys(SORT_FAM) as SortKind[]).filter(k => SORT_FAM[k] === 'ut' && k !== 'distraction');
  return (
    <div className="rg-sorts">
      <div className="rg-attaques">
        {ATTACKS.map(a => {
          const perm = PERM_FOR[a];
          return (
            <div key={a} className="rg-attaque">
              <Carte face={sort(a)} w={128} />
              <span className="rg-contre"><Icon k="dc" size={18} color={SORT_FAM_COLOR.dc} sw={2.2} />parée par</span>
              <div className="rg-defs">
                <Carte face={sort(DEF_FOR[a])} w={92} />
                {perm && <Carte face={objet(perm)} w={92} />}
              </div>
            </div>
          );
        })}
      </div>
      <div className="rg-sorts-droite">
        <Bloc titre="Un sort par tour">
          <ul className="rg-puces">
            <li><b style={{ color: SORT_FAM_COLOR.att }}>Attaque</b> ou <b style={{ color: SORT_FAM_COLOR.ut }}>utilitaire</b> : c'est votre sort du tour.</li>
            <li><b style={{ color: SORT_FAM_COLOR.dc }}>Défense en réaction</b> : montrez-la quand on vous vise. Elle ne compte pas.</li>
            <li><b>Protection permanente</b> : un objet posé devant vous, pour toute la partie.</li>
          </ul>
        </Bloc>
        <Bloc titre="Le contre">
          <div className="rg-avec">
            <Carte face={sort('distraction')} w={84} />
            <span>Une défense annule votre attaque ? Jouez {SORT_NAME.distraction} : l'attaque passe quand même.</span>
          </div>
        </Bloc>
        <Bloc titre="Utilitaires">
          <div className="rg-tas rg-etal">{utiles.map(k => <Carte key={k} face={sort(k)} w={74} />)}</div>
        </Bloc>
      </div>
    </div>
  );
}

/* ---------- 7. La lune, la pleine lune et les rôles ---------- */
function Lune() {
  const deux = C.rolesPerPlayer.map((r, j) => (r > 1 ? j : 0)).filter(Boolean);
  const un = C.rolesPerPlayer.find(r => r > 0 && r < 2) ?? 1;
  const fin = C.phases;
  return (
    <div className="rg-lune">
      <ol className="rg-cycle">
        {Array.from({ length: C.phases }, (_, j) => j + 1).map(p => (
          <li key={p} className={p === C.fullMoon ? 'pleine' : p === fin ? 'nouvelle' : ''}>
            <img src={`/img/lune/${p}.webp`} alt="" />
            <span>{PHASE_NAME[p]}</span>
          </li>
        ))}
      </ol>
      <div className="rg-lune-bas">
        <Bloc titre={<><img src={`/img/lune/${C.fullMoon}.webp`} alt="" />Pleine lune : les rôles secrets</>} className="rg-pleine">
          <div className="rg-tirage">
            <Carte face={{ t: 'roleBack' }} w={104} />
            <Icon k="arrow" size={30} color="#B8862E" sw={2.4} />
            <Main ecart={-66} angle={3}>{(ROLES as RoleId[]).map(r => <Carte key={r} face={{ t: 'role', role: r }} w={116} />)}</Main>
          </div>
          <ul className="rg-puces">
            <li>Chacun tire <b>{pluriel(un, 'rôle', 'rôles')}</b> au hasard ({C.rolesPerPlayer[deux[0]]} à {deux.join(' et ')} joueurs) et le garde secret.</li>
            <li>Un <b>pouvoir</b> dès maintenant, un <b>bonus</b> à la fin. Utiliser son pouvoir peut vous trahir.</li>
            <li>La pleine lune ne sert qu'à cela : les cartes n'ont pas d'effet de pleine lune.</li>
          </ul>
        </Bloc>
        <Bloc titre={<><img src={`/img/lune/${fin}.webp`} alt="" />Nouvelle lune : dernier tour</>} className="rg-nouvelle">
          <p className="rg-avec"><span className="rg-barre-x"><Piece taille={34} /></span>Le commerçant et le magicien sont fermés.</p>
          <p className="rg-avec"><span className="rg-mini-pile"><Pile c={cmd(5)} w={50} /></span>Toute potion posée est validée tout de suite, sans décoction.</p>
        </Bloc>
      </div>
    </div>
  );
}

/* ---------- 8. Fin de partie et score ---------- */
function Fin() {
  const faites = [cmd(3), cmd(19), cmd(26)];
  return (
    <div className="rg-findepartie">
      <div className="rg-equation">
        <figure>
          <div className="rg-tas rg-faites">{faites.map(c => <Carte key={c.id} face={{ t: 'cmd', cmd: c }} w={110} />)}</div>
          <figcaption><b>Prestige</b> des commandes validées</figcaption>
        </figure>
        <span className="rg-op">+</span>
        <figure>
          <Carte face={{ t: 'role', role: 'alchimiste' }} w={130} />
          <figcaption><b>Bonus de fin</b> de votre rôle</figcaption>
        </figure>
        <span className="rg-op">=</span>
        <figure>
          <div className="rg-gain"><img src="/img/duel/prestige.webp" alt="" /></div>
          <figcaption>Le plus haut total <b>gagne</b></figcaption>
        </figure>
      </div>
      <div className="rg-fin-bas">
        <Bloc titre="Ne comptent pas">
          <p className="rg-avec"><span className="rg-mini-pile rg-barre-x"><Pile c={cmd(9)} w={50} /></span>Les potions encore en décoction après la nouvelle lune.</p>
          <p className="rg-avec"><span className="rg-barre-x"><Piece taille={34} /></span>L'or, sauf pour la Radine.</p>
        </Bloc>
        <Bloc titre="En cas d'égalité">
          <ol className="rg-egalite">
            <li><Num n={1} />Le plus de commandes validées</li>
            <li><Num n={2} />Le plus d'or</li>
            <li><Num n={3} />Un duel de pouces !</li>
          </ol>
        </Bloc>
      </div>
    </div>
  );
}

export const ECRANS: Ecran[] = [
  { titre: 'Le but du jeu', sous: 'Fabriquez les potions commandées pour gagner du prestige.', Corps: But },
  { titre: 'Le matériel', sous: 'Quatre pioches, de l’or, et c’est parti.', Corps: Materiel },
  { titre: 'Le tour de jeu', sous: 'À votre tour, ces étapes dans l’ordre.', Corps: Tour },
  { titre: 'Commandes et décoction', sous: 'Préparez en secret, posez d’un coup, laissez décocter.', Corps: Commandes },
  { titre: 'Le marché', sous: 'Le commerçant vend des Ingrédients, le magicien des sorts.', Corps: Marche },
  { titre: 'Les sorts', sous: 'Chaque attaque a sa défense.', Corps: Sorts },
  { titre: 'La lune', sous: `Un cycle de ${C.phases} phases, un tour de table par phase.`, Corps: Lune },
  { titre: 'Fin de partie', sous: 'Après la nouvelle lune, on compte.', Corps: Fin },
];
