import { useEffect, useState } from 'react';
import {
  BONUS_NAME, DEF_FOR, isPermanent, PHASE_NAME, ROLE_NAME, SORT_NAME, buyPrice, cardPrice, isFullMoon, shopsOpen, viewFor,
  type Action, type Card, type Fam, type GameState, type GameView, type SortKind,
} from '@potion/rules';
import { cardClass, cardLabel, cmdLabel } from './format';
import { CmdCard } from './Recipe';
import { SeatSelect, seatLabel, type SeatKind } from './seats';

type Props = {
  G: GameState;
  viewer: number;
  seats: SeatKind[];
  follow: boolean;
  error: string | null;
  speed: number;
  onSpeed: (ms: number) => void;
  onViewer: (s: number) => void;
  onFollow: (b: boolean) => void;
  onAction: (a: Action) => void;
  onRandom: () => void;
  onUndo: () => void;
  onExport: () => void;
  onQuit: () => void;
  onSeat: (seat: number, kind: SeatKind) => void;
};

const STEP_NAME = { main: 'action principale', market: 'au marché', free: 'sort, brassage, fin de tour', over: 'partie terminée' };
const ATTACK_SORTS: SortKind[] = ['souffle', 'surchauffe', 'invisibilite', 'gobelin'];

export function GameScreen(props: Props) {
  const { G, viewer } = props;
  const V = viewFor(G, viewer);
  const me = V.players[viewer];
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => setSel([]), [viewer, G.events.length]);
  const toggle = (id: string) => setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));

  const prompt = V.prompts[0];
  const myPrompt = prompt && prompt.seat === viewer && !('hidden' in prompt) ? prompt : null;
  const myTurn = !V.prompts.length && V.current === viewer && V.step !== 'over';
  const act = props.onAction;

  return (
    <div className="game">
      <header>
        <strong>Phase {V.phase}/8 · {PHASE_NAME[V.phase]}{isFullMoon(G) ? ' 🌕' : ''}</strong>
        <span>Tour de <b>{V.players[V.current].name}</b> ({STEP_NAME[V.step]})</span>
        {prompt && <span className="warn">En attente : {V.players[prompt.seat].name} ({prompt.kind})</span>}
        <span className="muted">Pioche Ingrédients {V.itemsCount} · Sorts {V.sortsCount} · Commandes {V.cmdDeckCount} · Défausse {V.discard.length} · Défausse des sorts {V.sortDiscard.length}</span>
        <span className="spacer" />
        <label>Voir en tant que{' '}
          <select value={viewer} onChange={e => props.onViewer(+e.target.value)}>
            {V.players.map(p => <option key={p.seat} value={p.seat}>{p.name}{props.seats[p.seat] !== 'human' ? ' (IA)' : ''}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={props.follow} onChange={e => props.onFollow(e.target.checked)} /> suivre le joueur actif</label>
        <label>Vitesse des IA{' '}
          <select value={props.speed} onChange={e => props.onSpeed(+e.target.value)}>
            <option value={1200}>lente</option><option value={300}>normale</option><option value={30}>rapide</option>
          </select>
        </label>
        <button onClick={props.onRandom} title="Joue une action au hasard pour le joueur qui doit agir">Coup au hasard</button>
        <button onClick={props.onUndo}>Annuler</button>
        <button onClick={props.onExport}>Exporter le journal</button>
        <button onClick={props.onQuit}>Quitter</button>
      </header>

      {props.error && <div className="error">{props.error}</div>}
      {V.result && <Results V={V} />}

      <div className="columns">
        <div className="col-main">
          <Board V={V} />
          {shopsOpen(G) && <Market V={V} myTurn={myTurn} gold={me.gold} hasTicket={!!me.hand?.some(c => c.t === 'bonus' && c.k === 'ticket')} act={act} />}

          <section className="panel me">
            <h2>{me.name} — {me.gold} or · {me.prestige} prestige{me.roles?.length ? ` · ${me.roles.map(r => ROLE_NAME[r]).join(' + ')}` : ''}</h2>
            <div className="hand">
              {me.hand?.map(c => (
                <button key={c.id} className={cardClass(c) + (sel.includes(c.id) ? ' sel' : '')} onClick={() => toggle(c.id)}>
                  {cardLabel(c)}
                </button>
              ))}
              {!me.hand?.length && <span className="muted">Main vide</span>}
            </div>
            {me.chest && me.chest.length > 0 && (
              <p className="muted">Coffre ({me.chest.length}/{G.config.roles.radineChest}, +{G.config.roles.radineIncome} pièce par Ingrédient à chaque tour) :{' '}
                {me.chest.map(c => (
                  <button key={c.id} className={cardClass(c)} disabled={!myTurn || !!myPrompt} title="Reprendre en main"
                    onClick={() => act({ type: 'chest', card: c.id, dir: 'take' })}>{cardLabel(c)}</button>
                ))}
              </p>
            )}
            <p className="muted">{me.handCount} carte(s) en main (limite {G.config.handLimit}). Cliquez sur les cartes pour les sélectionner.</p>
            {myTurn && !myPrompt && V.step !== 'over' && (
              <div className="actions">
                {me.hand?.filter(c => c.t === 'bonus' && c.k === 'bourse').map(c => (
                  <button key={c.id} onClick={() => act({ type: 'openBourse', card: c.id })}>Ouvrir la Bourse (4 Ingrédients)</button>
                ))}
                {me.hand?.filter(c => c.t === 'bonus' && isPermanent(G.config, c.k)).map(c => (
                  <button key={c.id} onClick={() => act({ type: 'pose', card: c.id })}>Poser {cardLabel(c)}</button>
                ))}
                {me.roles?.includes('radine') && (
                  <button disabled={sel.length !== 1 || (me.chest?.length ?? 0) >= G.config.roles.radineChest}
                    onClick={() => act({ type: 'chest', card: sel[0], dir: 'store' })}>
                    Ranger la carte sélectionnée dans le coffre
                  </button>
                )}
              </div>
            )}

            {myPrompt && <PromptPanel V={V} G={G} prompt={myPrompt} sel={sel} act={act} />}
            {myTurn && V.step === 'main' && (
              <div className="actions">
                <button className="primary" onClick={() => act({ type: 'draw' })}>Piocher ({G.config.draw + (me.roles?.includes('glaneuse') ? G.config.roles.glaneuseExtraDraw : 0)} Ingrédients{(me.roles?.includes('glaneuse') ? G.config.roles.glaneuseDrawSorts : 1) ? ' + 1 sort' : ''})</button>
                <button disabled={!shopsOpen(G)} onClick={() => act({ type: 'market' })}>Aller au marché</button>
              </div>
            )}
            {myTurn && V.step === 'market' && (
              <div className="actions"><span>Achetez dans le marché ci-dessus.</span><button className="primary" onClick={() => act({ type: 'endMarket' })}>Terminer les achats</button></div>
            )}
            {myTurn && V.step === 'free' && <FreeStep V={V} G={G} sel={sel} act={act} />}
            {myTurn && me.roles?.includes('glaneuse') && V.step !== 'over' && (
              <div className="actions"><button disabled={!sel.length} onClick={() => act({ type: 'sell', cards: sel })}>Revendre les cartes sélectionnées (+{sel.length} or)</button></div>
            )}
          </section>

          <section className="panel">
            <h2>Joueurs</h2>
            <div className="players">
              {V.players.map(p => (
                <div key={p.seat} className={'player' + (p.seat === V.current ? ' current' : '')}>
                  <div><b>{p.name}</b>{props.seats[p.seat] !== 'human' ? ` (${seatLabel(props.seats[p.seat])})` : ''} — {p.gold} or · {p.prestige} prestige · {p.handCount} carte(s){p.chestCount ? ` · coffre ${p.chestCount}` : ''}</div>
                  {p.roles && p.roles.length > 0 && <div>Rôle : {p.roles.map(r => ROLE_NAME[r]).join(' + ')}</div>}
                  {p.cauldrons.map((c, i) => (
                    <div key={i} className="cauldron">
                      Chaudron {i + 1} : {c.state === 'empty' ? 'libre' : c.state === 'pending' ? 'en attente après une Surchauffe (chaudron vide, ingrédients revenus en main) ' : `décoction${c.delay ? ` (gelée ${c.delay} tour)` : ''} `}
                      {c.cmd && <CmdCard C={G.config} cmd={c.cmd} />}
                      {c.slots.length > 0 && <span className="muted"> · {c.slots.map(cardLabel).join(', ')}</span>}
                    </div>
                  ))}
                  {p.perms.length > 0 && <div>Protections : {p.perms.map(s => BONUS_NAME[s.k]).join(', ')}</div>}
                  {p.done.length > 0 && <div className="done">Validées ({p.done.length}) : {p.done.map(c => <CmdCard key={c.id} C={G.config} cmd={c} />)}</div>}
                  <label className="muted">Joué par <SeatSelect value={props.seats[p.seat]} onChange={k => props.onSeat(p.seat, k)} /></label>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="col-side">
          <section className="panel">
            <h2>Défausse ({V.discard.length})</h2>
            <div className="small">{V.discard.map(c => cardLabel(c)).join(', ') || '—'}</div>
          </section>
          <section className="panel">
            <h2>Défausse des sorts ({V.sortDiscard.length})</h2>
            <div className="small">{V.sortDiscard.map(c => cardLabel(c)).join(', ') || '—'}</div>
          </section>
          <section className="panel journal">
            <h2>Journal</h2>
            {V.events.slice().reverse().slice(0, 200).map((e, i) => (
              <div key={i} className={'ev ev-' + e.type + (e.vis !== 'all' ? ' private' : '')}>
                <span className="muted">[{e.phase}]</span> {e.text}
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}

function Board({ V }: { V: GameView }) {
  return (
    <section className="panel">
      <h2>Tableau des commandes <span className="muted">(gauche = la plus récente, droite = retourne sous la pile en fin de tour de table)</span></h2>
      <div className="board">
        {V.board.map((e, i) => (
          <div key={i} className={'entry ' + e.kind}>
            <div className="muted">Place {i + 1}</div>
            {e.kind === 'cmd' && <CmdCard C={V.config} cmd={e.cmd} />}
            {e.kind === 'reserved' && <div>Réservée par {V.players[e.seat].name}{V.players[e.seat].cauldrons.some(c => c.cmd?.id === e.cmdId && c.state === 'pending') ? ' (en attente)' : ' (en décoction)'}</div>}
            {e.kind === 'free' && <div className="muted">Libre (validée)</div>}
          </div>
        ))}
      </div>
    </section>
  );
}

function Market({ V, myTurn, gold, hasTicket, act }: { V: GameView; myTurn: boolean; gold: number; hasTicket: boolean; act: (a: Action) => void }) {
  const price = (c: Card) => buyPrice(V.config, V.viewer != null ? V.players[V.viewer].roles : null, cardPrice(V.config, c));
  const buying = myTurn && V.step === 'market';
  return (
    <section className="panel">
      <h2>Marché</h2>
      <div className="market">
        <div>
          <h3>Commerçant</h3>
          {V.merchant.map(c => (
            <div key={c.id} className="row">
              <span className={cardClass(c)}>{cardLabel(c)}</span> {price(c)} or
              {buying && <button disabled={gold < price(c)} onClick={() => act({ type: 'buy', card: c.id })}>Acheter</button>}
            </div>
          ))}
        </div>
        <div>
          <h3>Magicien</h3>
          {V.magician.map(c => (
            <div key={c.id} className="row">
              <span className={cardClass(c)}>{cardLabel(c)}</span> {price(c)} or
              {buying && <button disabled={gold < price(c)} onClick={() => act({ type: 'buy', card: c.id })}>Acheter</button>}
              {buying && hasTicket && <button onClick={() => act({ type: 'buy', card: c.id, ticket: true })}>Avec le ticket</button>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Paramètres d'un sort : cible, chaudron, Troc, Fouille. Les cartes sélectionnées servent de paiement pour le Troc. */
function useSpellParams(V: GameView, kind: SortKind | undefined, sel: string[]) {
  const others = V.players.filter(p => p.seat !== V.viewer);
  const [target, setTarget] = useState(others[0]?.seat ?? 0);
  const [cauldron, setCauldron] = useState(0);
  const [take, setTake] = useState('');
  const [pick, setPick] = useState<string[]>([]);
  const isAttack = !!kind && ATTACK_SORTS.includes(kind);
  const needCau = kind === 'souffle' || kind === 'surchauffe';
  const exposed = V.players[target]?.cauldrons.map((c, i) => (c.state === 'decoct' ? i : -1)).filter(i => i >= 0) ?? [];
  const params = {
    target: isAttack ? target : undefined,
    cauldron: needCau ? (exposed.includes(cauldron) ? cauldron : exposed[0]) : undefined,
    take: kind === 'troc' ? take : undefined,
    give: kind === 'troc' ? sel : undefined,
    pick: kind === 'fouille' ? pick : undefined,
  };
  const ui = (
    <span className="params">
      {isAttack && (
        <select value={target} onChange={e => setTarget(+e.target.value)}>
          {others.map(p => <option key={p.seat} value={p.seat}>viser {p.name}</option>)}
        </select>
      )}
      {needCau && exposed.length > 1 && (
        <select value={cauldron} onChange={e => setCauldron(+e.target.value)}>
          {exposed.map(i => <option key={i} value={i}>chaudron {i + 1}</option>)}
        </select>
      )}
      {needCau && !exposed.length && <span className="warn">pas de potion en décoction chez cette cible{V.players[target]?.cauldrons.some(c => c.state === 'pending') ? ' (commande en attente après une Surchauffe : chaudron vide)' : ''}</span>}
      {kind === 'troc' && (
        <>
          <select value={take} onChange={e => setTake(e.target.value)}>
            <option value="">objet à prendre…</option>
            {V.merchant.map(c => <option key={c.id} value={c.id}>{cardLabel(c)} ({cardPrice(V.config, c)})</option>)}
          </select>
          <span className="muted">paiement : les cartes sélectionnées ({sel.length})</span>
        </>
      )}
      {kind === 'fouille' && (
        <span className="pick">
          {V.discard.map(c => (
            <label key={c.id}><input type="checkbox" checked={pick.includes(c.id)} onChange={() => setPick(p => (p.includes(c.id) ? p.filter(x => x !== c.id) : [...p, c.id]))} />{cardLabel(c)}</label>
          ))}
        </span>
      )}
    </span>
  );
  return { params, ui };
}

function FreeStep({ V, G, sel, act }: { V: GameView; G: GameState; sel: string[]; act: (a: Action) => void }) {
  const me = V.players[V.viewer!];
  const hand = me.hand ?? [];
  const sorts = hand.filter((c): c is Extract<Card, { t: 'sort' }> => c.t === 'sort');
  const [spellId, setSpellId] = useState('');
  const spell = sorts.find(s => s.id === spellId);
  const sp = useSpellParams(V, spell?.k, sel.filter(id => id !== spellId));

  const [cau, setCau] = useState(0);
  const [entry, setEntry] = useState(-1);
  const [trCard, setTrCard] = useState('');
  const [trTo, setTrTo] = useState<Fam>('H');
  const [eau, setEau] = useState(false);
  const hasPierre = hand.some(c => c.t === 'bonus' && c.k === 'pierre') || me.perms.some(c => c.k === 'pierre');
  const canTransmute = (hasPierre || !!me.roles?.includes('alchimiste')) && !V.transmuteUsed;
  const cauState = me.cauldrons[cau]?.state;
  const selIngs = hand.filter(c => sel.includes(c.id) && c.t === 'ing');

  return (
    <div className="free">
      <div className="actions">
        <b>Brasser</b> avec les cartes sélectionnées ({selIngs.length} ingrédient(s)) :
        <select value={cau} onChange={e => setCau(+e.target.value)}>
          {me.cauldrons.map((c, i) => <option key={i} value={i}>chaudron {i + 1} ({c.state === 'empty' ? 'libre' : c.state === 'pending' ? 'en attente' : 'occupé'})</option>)}
        </select>
        {cauState !== 'pending' && (
          <select value={entry} onChange={e => setEntry(+e.target.value)}>
            <option value={-1}>commande…</option>
            {V.board.map((e, i) => (e.kind === 'cmd' ? <option key={i} value={i}>place {i + 1} : {cmdLabel(V.config, e.cmd)}</option> : null))}
          </select>
        )}
        {canTransmute && (
          <>
            <select value={trCard} onChange={e => setTrCard(e.target.value)}>
              <option value="">sans transmutation</option>
              {selIngs.map(c => <option key={c.id} value={c.id}>transmuter {cardLabel(c)}</option>)}
            </select>
            {trCard && (
              <select value={trTo} onChange={e => setTrTo(e.target.value as Fam)}>
                <option value="H">en Herbe</option><option value="O">en Occulte</option><option value="M">en Minéral</option>
                {(me.roles?.includes('alchimiste') ? G.config.roles.alchiToL > 0 : G.config.pierreUnique) && <option value="L">en Légendaire</option>}
              </select>
            )}
          </>
        )}
        {hand.some(c => c.t === 'bonus' && c.k === 'eau') && <label><input type="checkbox" checked={eau} onChange={e => setEau(e.target.checked)} /> Eau de lune</label>}
        <button className="primary" onClick={() => act({
          type: 'brew', cauldron: cau, entry: cauState === 'pending' ? undefined : entry, cards: selIngs.map(c => c.id),
          transmute: trCard ? { card: trCard, to: trTo } : undefined, eau: eau || undefined,
        })}>Poser la potion</button>
      </div>

      <div className="actions">
        <b>Sort</b>{V.spellUsed ? ' (déjà joué ce tour)' : ''} :
        <select value={spellId} onChange={e => setSpellId(e.target.value)} disabled={V.spellUsed}>
          <option value="">choisir un sort…</option>
          {sorts.map(s => <option key={s.id} value={s.id}>{SORT_NAME[s.k]}</option>)}
        </select>
        {spell && sp.ui}
        <button disabled={!spell || V.spellUsed} onClick={() => spell && act({ type: 'cast', card: spell.id, ...sp.params })}>Lancer</button>
      </div>

      <div className="actions">
        {me.cauldrons.map((c, i) => c.state !== 'empty' && (
          <button key={i} onClick={() => confirm('Vider ce chaudron ? Les ingrédients partent à la défausse.') && act({ type: 'emptyCauldron', cauldron: i })}>Vider le chaudron {i + 1}</button>
        ))}
        <button className="primary" onClick={() => act({ type: 'endTurn' })}>Finir le tour</button>
      </div>
    </div>
  );
}

function PromptPanel({ V, G, prompt, sel, act }: { V: GameView; G: GameState; prompt: Exclude<GameView['prompts'][number], { hidden: true }>; sel: string[]; act: (a: Action) => void }) {
  const me = V.players[V.viewer!];
  const archiKind = prompt.kind === 'archimage' ? prompt.card.k : undefined;
  const sp = useSpellParams(V, archiKind, sel);
  const [picked, setPicked] = useState<string[]>([]);
  switch (prompt.kind) {
    case 'genie':
      return (
        <div className="prompt"><b>Génie en bouteille !</b>
          <button onClick={() => act({ type: 'genie', choice: 'prestige' })}>Fortune : {G.config.geniePts} prestige</button>
          <button onClick={() => act({ type: 'genie', choice: 'wish' })}>Vœu : valider la 1re commande de la pioche</button>
        </div>
      );
    case 'archimage':
      return (
        <div className="prompt"><b>Sort gratuit de l'Archimage : {SORT_NAME[prompt.card.k]}</b> (à lancer tout de suite ou à inscrire au grimoire, sinon il est défaussé)
          {sp.ui}
          <button onClick={() => act({ type: 'archimage', cast: true, ...sp.params })}>Lancer</button>
          {G.config.roles.archimageBookPts > 0 && !me.book?.some(b => b.t === 'sort' && b.k === prompt.card.k) && <button onClick={() => act({ type: 'archimage', cast: false, book: true })}>Inscrire au grimoire</button>}
          <button onClick={() => act({ type: 'archimage', cast: false })}>Laisser passer</button>
        </div>
      );
    case 'ghoul':
      return (
        prompt.options ? (
          <div className="prompt"><b>Votre goule ramène {prompt.options.length} cartes : prenez-en une</b>
            {prompt.options.map(c => (
              <span key={c.id}> <span className={cardClass(c)}>{cardLabel(c)}</span>
                <button onClick={() => act({ type: 'ghoul', pick: c.id, keep: true })}>Garder</button>
                <button onClick={() => act({ type: 'ghoul', pick: c.id, keep: false })}>Revendre (+1 or)</button>
              </span>
            ))}
          </div>
        ) : (
        <div className="prompt"><b>Votre goule ramène : <span className={cardClass(prompt.card)}>{cardLabel(prompt.card)}</span></b>
          <button onClick={() => act({ type: 'ghoul', keep: true })}>Garder</button>
          <button onClick={() => act({ type: 'ghoul', keep: false })}>Revendre (+1 or)</button>
        </div>
        )
      );
    case 'larcin':
      return (
        <div className="prompt"><b>Larcin : prenez gratuitement un objet du commerçant (pas de Légendaire)</b>
          {V.merchant.filter(c => !(c.t === 'ing' && c.f === 'L')).map(c => <button key={c.id} onClick={() => act({ type: 'larcin', card: c.id })}>{cardLabel(c)}</button>)}
          <button onClick={() => act({ type: 'larcin' })}>Ne rien prendre</button>
        </div>
      );
    case 'keep':
      return (
        <div className="prompt"><b>Ingénieuse : gardez un ingrédient de la potion</b>
          {prompt.cards.map(c => <button key={c.id} onClick={() => act({ type: 'keep', card: c.id })}>{cardLabel(c)}</button>)}
        </div>
      );
    case 'stagiaire':
      return (
        <div className="prompt"><b>Assistant stagiaire : gardez {prompt.keep} carte(s)</b>
          {prompt.cards.map(c => (
            <label key={c.id}><input type="checkbox" checked={picked.includes(c.id)} onChange={() => setPicked(p => (p.includes(c.id) ? p.filter(x => x !== c.id) : [...p, c.id]))} />{cardLabel(c)}</label>
          ))}
          <button onClick={() => act({ type: 'stagiaire', cards: picked })}>Valider</button>
        </div>
      );
    case 'react': {
      const def = DEF_FOR[prompt.attack.k];
      const cards = (me.hand ?? []).filter(c => c.t === 'sort' && c.k === def);
      return (
        <div className="prompt attack"><b>{V.players[prompt.attack.attacker].name} vous lance {SORT_NAME[prompt.attack.k]} !</b>
          {cards.map(c => <button key={c.id} className="primary" onClick={() => act({ type: 'react', card: c.id })}>Se défendre avec {SORT_NAME[def]}</button>)}
          <button onClick={() => act({ type: 'react' })}>Ne pas réagir</button>
        </div>
      );
    }
    case 'counter': {
      const cards = (me.hand ?? []).filter(c => c.t === 'sort' && c.k === 'distraction');
      return (
        <div className="prompt attack"><b>Votre attaque est bloquée{prompt.attack.defense ? ` par ${SORT_NAME[prompt.attack.defense]}` : ''}.</b>
          {cards.map(c => <button key={c.id} className="primary" onClick={() => act({ type: 'counter', card: c.id })}>Contrer avec Distraction</button>)}
          <button onClick={() => act({ type: 'counter' })}>Laisser</button>
        </div>
      );
    }
    case 'discard':
      return (
        <div className="prompt"><b>Limite de main : sélectionnez {prompt.n} carte(s) à défausser</b>{me.roles?.includes('glaneuse') ? ' (revendues 1 or chacune)' : ''}
          <button disabled={sel.length !== prompt.n} onClick={() => act({ type: 'discard', cards: sel })}>Défausser ({sel.length}/{prompt.n})</button>
        </div>
      );
  }
}

function Results({ V }: { V: GameView }) {
  return (
    <section className="panel results">
      <h2>Fin de partie</h2>
      <table>
        <thead><tr><th>Joueur</th><th>Rôle</th><th>Prestige</th><th>Bonus</th><th>Total</th><th>Commandes</th><th>Or</th></tr></thead>
        <tbody>
          {V.result!.slice().sort((a, b) => b.score - a.score).map(r => (
            <tr key={r.seat} className={r.win ? 'win' : ''}>
              <td>{r.win ? '🏆 ' : ''}{r.name}</td><td>{r.roles.map(x => ROLE_NAME[x]).join(' + ')}</td>
              <td>{r.prestige}</td><td>{r.bonus}</td><td><b>{r.score}</b></td><td>{r.done}</td><td>{r.gold}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
