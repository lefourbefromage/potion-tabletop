// Fenêtres du plateau : invites du moteur (réaction, contre, Génie, goule…), panier du marché, pleine lune, fin de partie.
import { useState } from 'react';
import {
  BONUS_NAME, DEF_FOR, PERM_FOR, ROLE_NAME, SORT_NAME, buyPrice, cardName, cardPrice,
  type Action, type GameView, type Prompt,
} from '@potion/rules';
import { Carte } from './Carte';
import type { CastParamsFn } from './Plateau';
import { ROLE_TEXT, SORT_TEXT, avatarSrc } from './texts';

type Props = {
  V: GameView;
  viewer: number;
  prompt: Prompt | null;
  sel: string[];
  act: (a: Action) => void;
  castWith: CastParamsFn;
  spellParams: () => { take?: string; give?: string[]; pick?: string[] };
  take: string;
  setTake: (s: string) => void;
  pick: string[];
  setPick: (p: string[]) => void;
  basket: { id: string; ticket: boolean }[];
  clearBasket: () => void;
  basketCost: number;
  market: boolean;
  revealRole: boolean;
  onRoleSeen: () => void;
  onExport?: () => void;
  /** libellé du bouton de fin de partie (« Nouvelle partie » par défaut) */
  quitLabel?: string;
  onQuit: () => void;
};

export function Dialogs(p: Props) {
  const { V, act } = p;
  const me = V.players[p.viewer];
  const pr = p.prompt;

  if (V.result) return <Fin V={V} onExport={p.onExport} onQuit={p.onQuit} label={p.quitLabel} />;
  if (p.revealRole && me.roles) return <PleineLune roles={me.roles} now={V.phase === V.config.fullMoon} onClose={p.onRoleSeen} />;

  if (pr) {
    switch (pr.kind) {
      case 'react': {
        const a = pr.attack;
        const def = DEF_FOR[a.k];
        const cards = (me.hand ?? []).filter(c => c.t === 'sort' && c.k === def);
        // coup fourré (V2.4) : la protection gardée en main se pose et reste
        const perm = PERM_FOR[a.k];
        const prot = (me.hand ?? []).find(c => c.t === 'bonus' && c.k === perm);
        return (
          <Modal className="alerte" label="Attaque reçue">
            <h2>{V.players[a.attacker].name} lance {SORT_NAME[a.k]} sur {a.cauldron != null ? 'votre chaudron' : 'vous'}</h2>
            <p>{SORT_TEXT[a.k]}{prot && perm ? ` Coup fourré : posez votre ${BONUS_NAME[perm]}, l'attaque est annulée et vous restez protégé.` : cards.length ? ` Votre ${SORT_NAME[def]}, qui brille dans votre main, peut l'annuler.` : ''}</p>
            <div className="ligne-btns">
              {prot && perm && <button type="button" className="btn bleu" onClick={() => act({ type: 'react', card: prot.id })}>Coup fourré · {BONUS_NAME[perm]}</button>}
              {cards.slice(0, 1).map(c => <button key={c.id} type="button" className="btn bleu" onClick={() => act({ type: 'react', card: c.id })}>Réagir · {SORT_NAME[def]}</button>)}
              <button type="button" className="btn" onClick={() => act({ type: 'react' })}>Laisser passer</button>
            </div>
          </Modal>
        );
      }
      case 'counter': {
        const cards = (me.hand ?? []).filter(c => c.t === 'sort' && c.k === 'distraction');
        return (
          <Modal label="Contre">
            <h2>Votre {SORT_NAME[pr.attack.k]} est bloqué{pr.attack.defense ? ` par ${SORT_NAME[pr.attack.defense]}` : ''}</h2>
            <p>{cards.length ? 'Distraction peut faire passer l’attaque quand même.' : 'Vous pouvez contrer avec Distraction si vous en avez une.'}</p>
            <div className="ligne-btns">
              {cards.slice(0, 1).map(c => <button key={c.id} type="button" className="btn rouge" onClick={() => act({ type: 'counter', card: c.id })}>Contrer · Distraction</button>)}
              <button type="button" className="btn" onClick={() => act({ type: 'counter' })}>Laisser</button>
            </div>
          </Modal>
        );
      }
      case 'genie':
        return (
          <Modal label="Génie en bouteille">
            <h2>Génie en bouteille !</h2>
            <p>Fortune : prenez {V.config.geniePts} prestige. Ou Vœu : la première commande de la pioche est validée gratuitement.</p>
            <div className="ligne-btns">
              <button type="button" className="btn rouge" onClick={() => act({ type: 'genie', choice: 'prestige' })}>Fortune · {V.config.geniePts} prestige</button>
              <button type="button" className="btn" onClick={() => act({ type: 'genie', choice: 'wish' })}>Faire un vœu</button>
            </div>
          </Modal>
        );
      case 'ghoul':
        return (
          pr.options ? (
            <Modal label="Goule">
              <h2>Votre goule ramène {pr.options.length} cartes : prenez-en une</h2>
              <div className="ligne-btns">
                {pr.options.map(c => (
                  <div key={c.id} className="colonne">
                    <Carte face={c} w={126} />
                    <button type="button" className="btn rouge" onClick={() => act({ type: 'ghoul', pick: c.id, keep: true })}>Garder</button>
                    <button type="button" className="btn" onClick={() => act({ type: 'ghoul', pick: c.id, keep: false })}>Revendre (+{V.config.sellPrice} or)</button>
                  </div>
                ))}
              </div>
            </Modal>
          ) : (
          <Modal label="Goule" row>
            <Carte face={pr.card} w={126} />
            <div className="colonne">
              <h2>Votre goule ramène : {cardName(pr.card)}</h2>
              <div className="ligne-btns">
                <button type="button" className="btn rouge" onClick={() => act({ type: 'ghoul', keep: true })}>Garder</button>
                <button type="button" className="btn" onClick={() => act({ type: 'ghoul', keep: false })}>Revendre (+{V.config.sellPrice} or)</button>
              </div>
            </div>
          </Modal>
          )
        );
      case 'keep':
        return (
          <Modal label="Ingénieuse">
            <h2>Ingénieuse : gardez un ingrédient de la potion</h2>
            <div className="cartes-liste">
              {pr.cards.filter((c, i) => pr.cards.findIndex(x => cardName(x) === cardName(c)) === i)
                .map(c => <Carte key={c.id} face={c} w={100} onClick={() => act({ type: 'keep', card: c.id })} />)}
            </div>
          </Modal>
        );
      case 'stagiaire':
        return <Stagiaire cards={pr.cards} keep={pr.keep} act={act} />;
      case 'archimage':
        if (pr.card.k === 'fouille') return null; // la fenêtre de la défausse porte ses boutons
        return <Archimage V={V} viewer={p.viewer} card={pr.card} castWith={p.castWith} spellParams={p.spellParams} act={act} take={p.take} pick={p.pick} sel={p.sel} />;
      default:
        break; // larcin, discard : gérés sur le plateau
    }
  }

  if (p.market) return <Panier {...p} />;
  return null;
}

function Modal({ children, label, className, row }: { children: React.ReactNode; label: string; className?: string; row?: boolean }) {
  return (
    <>
      <div className="voile haut" aria-hidden="true" />
      <div role="dialog" aria-label={label} className={'fenetre' + (className ? ' ' + className : '') + (row ? ' rangee' : '')}>{children}</div>
    </>
  );
}

function Stagiaire({ cards, keep, act }: { cards: GameView['discard']; keep: number; act: (a: Action) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <Modal label="Assistant stagiaire">
      <h2>Assistant stagiaire : gardez {keep} carte{keep > 1 ? 's' : ''}</h2>
      <div className="cartes-liste">
        {cards.map(c => <Carte key={c.id} face={c} w={100} state={picked.includes(c.id) ? 'sel' : ''} onClick={() => setPicked(s => (s.includes(c.id) ? s.filter(x => x !== c.id) : [...s, c.id]))} />)}
      </div>
      <div className="ligne-btns"><button type="button" className="btn rouge" disabled={picked.length !== keep} onClick={() => act({ type: 'stagiaire', cards: picked })}>Garder {picked.length}/{keep}</button></div>
    </Modal>
  );
}

function Archimage({ V, viewer, card, castWith, spellParams, act, take, pick, sel }: {
  V: GameView; viewer: number; card: Extract<Prompt, { kind: 'archimage' }>['card']; castWith: CastParamsFn;
  spellParams: () => { take?: string; give?: string[]; pick?: string[] }; act: (a: Action) => void; take: string; pick: string[]; sel: string[];
}) {
  const others = V.players.filter(p => p.seat !== viewer);
  const k = card.k;
  const canBook = V.config.roles.archimageBookPts > 0 && !V.players[viewer].book?.some(b => b.t === 'sort' && b.k === k);
  const attack = ['souffle', 'surchauffe', 'invisibilite', 'gobelin'].includes(k);
  const needCau = k === 'souffle' || k === 'surchauffe';
  // les défenses (et Distraction) ne servent qu'en réaction : le moteur refuse de les lancer
  const reactOnly = !attack && (k === 'distraction' || (Object.values(DEF_FOR) as string[]).includes(k));
  return (
    <div role="dialog" aria-label="Sort de l'Archimage" className="fenetre archimage rangee">
      <Carte face={card} w={126} />
      <div className="colonne">
        <h2>Sort gratuit de l'Archimage : {SORT_NAME[k]}</h2>
        <p>À lancer tout de suite{canBook ? ' ou à inscrire au grimoire' : ''}, sinon il est défaussé.{k === 'troc' ? ` Troc : ${take ? 'objet choisi' : 'cliquez sur un objet de la boutique'}, paiement ${sel.length} carte(s) de la main.` : ''}{k === 'fouille' ? ` Fouille : ${pick.length} carte(s) choisie(s) dans la défausse.` : ''}{reactOnly ? ' Ce sort ne sert qu’en réaction à une attaque : il ne peut pas être lancé maintenant.' : ''}</p>
        <div className="ligne-btns">
          {attack && !needCau && others.map(o => <button key={o.seat} type="button" className="btn rouge" onClick={() => castWith({ target: o.seat })}>Viser {o.name}</button>)}
          {needCau && others.flatMap(o => o.cauldrons.map((c, i) => c.state === 'decoct' && (
            <button key={o.seat + ':' + i} type="button" className="btn rouge" onClick={() => castWith({ target: o.seat, cauldron: i })}>Chaudron de {o.name}{o.cauldrons.length > 1 ? ` (${i + 1})` : ''}</button>
          )))}
          {!attack && !reactOnly && <button type="button" className="btn rouge" disabled={k === 'fouille' && !pick.length} onClick={() => castWith(spellParams())}>Lancer</button>}
          {canBook && <button type="button" className="btn" onClick={() => act({ type: 'archimage', cast: false, book: true })}>Inscrire au grimoire (+{V.config.roles.archimageBookPts} pts)</button>}
          <button type="button" className="btn" onClick={() => act({ type: 'archimage', cast: false })}>Laisser passer</button>
        </div>
      </div>
    </div>
  );
}

function Panier(p: Props) {
  const { V, basket } = p;
  const me = V.players[p.viewer];
  const all = [...V.merchant, ...V.magician];
  return (
    <div role="dialog" aria-label="Panier" className="panier">
      <b className="panier-titre">Panier</b>
      {!basket.length && <span className="panier-vide">Cliquez sur les cartes des étals.</span>}
      {basket.map(b => {
        const c = all.find(x => x.id === b.id);
        if (!c) return null;
        const spell = c.t === 'sort';
        return (
          <div key={b.id} className="panier-ligne">
            <span>{cardName(c)}{spell ? ' (magicien)' : ''}</span>
            {spell && b.ticket && <span className="ticket">Ticket promo</span>}
            <b>{b.ticket ? 0 : buyPrice(V.config, me.roles, cardPrice(V.config, c))}</b>
          </div>
        );
      })}
      <div className="panier-total"><b>Total</b><b className={p.basketCost > me.gold ? 'trop' : ''}>{p.basketCost} sur {me.gold}</b></div>
      <div className="ligne-btns">
        <button type="button" className="btn" disabled={!basket.length} onClick={p.clearBasket}>Vider</button>
      </div>
      <small>« Acheter » valide le panier et termine les achats.</small>
    </div>
  );
}

function PleineLune({ roles, now, onClose }: { roles: NonNullable<GameView['players'][number]['roles']>; now: boolean; onClose: () => void }) {
  return (
    <>
      {/* fond sombre et flou sur tout l'écran : le texte du rôle reste lisible par-dessus le plateau */}
      <div className="voile haut plein" aria-hidden="true" />
      <div className="pleine-lune">
        <div className="pl-texte">
          <img src="/img/lune/4.webp" alt="" className="pl-lune" />
          <span className="pl-phase">{now ? 'Pleine lune' : 'Tiré à la pleine lune'}</span>
          <h2>Votre rôle secret</h2>
          {roles.map(r => (
            <p key={r}>Vous êtes <b>{ROLE_NAME[r]}</b>. {ROLE_TEXT[r][0]} <i>Fin de partie : {ROLE_TEXT[r][1]}</i></p>
          ))}
          <p className="pl-note">Vous seul voyez cette carte.</p>
          <button type="button" className="bouton grand" onClick={onClose}>Garder le secret</button>
        </div>
        <div className="pl-cartes">
          {roles.map((r, i) => <div key={r} className="pl-carte" style={{ marginLeft: i ? -60 : 0 }}><Carte face={{ t: 'role', role: r }} w={225} /></div>)}
        </div>
      </div>
    </>
  );
}

function Fin({ V, onExport, onQuit, label }: { V: GameView; onExport?: () => void; onQuit: () => void; label?: string }) {
  const rows = V.result!.slice().sort((a, b) => b.score - a.score);
  const winners = rows.filter(r => r.win).map(r => r.name);
  return (
    <>
      <div className="voile haut" aria-hidden="true" />
      <div role="dialog" aria-label="Fin de partie" className="fenetre fin">
        <div className="fin-tete">
          <div><span className="surtitre">Nouvelle lune · fin de partie</span><h2>{winners.join(' et ')} l'emporte{winners.length > 1 ? 'nt' : ''}</h2></div>
          <span className="fin-note">Égalité : commandes, puis or, puis duel de pouces.</span>
        </div>
        <div role="table" className="scores">
          <div role="row" className="score-ligne entete"><span>Rang</span><span>Joueur</span><span>Rôle révélé</span><span>Prestige</span><span>Bonus</span><span>Total</span></div>
          {rows.map((r, i) => (
            <div role="row" key={r.seat} className={'score-ligne' + (r.win ? ' gagne' : '')}>
              <span className="rang">{i + 1}</span>
              <span className="joueur"><img src={avatarSrc(r.seat)} alt="" /><b>{r.name}</b></span>
              <span className="role"><b>{r.roles.map(x => ROLE_NAME[x]).join(' + ') || '—'}</b><small>{r.done} commande{r.done > 1 ? 's' : ''} · {r.gold} or</small></span>
              <span className="num">{r.prestige}</span>
              <span className="num bonus">+{r.bonus}</span>
              <span className="total">{r.score}</span>
            </div>
          ))}
        </div>
        <div className="ligne-btns droite">
          {onExport && <button type="button" className="btn" onClick={onExport}>Télécharger le journal</button>}
          <button type="button" className="btn rouge" onClick={onQuit}>{label ?? 'Nouvelle partie'}</button>
        </div>
      </div>
    </>
  );
}
