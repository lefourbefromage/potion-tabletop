// Page d'un salon en ligne : salon d'attente, puis partie (le plateau, avec la vue reçue du serveur).
import { useEffect, useRef, useState } from 'react';
import type { Action, GameView } from '@potion/rules';
import type { ClientMsg, PublicSeat, ServerMsg } from '../../../server/src/protocol';
import { Plateau } from '../plateau/Plateau';
import { Connexion, type Statut } from './reseau';
import { Fil } from './Fil';
import './enligne.css';

type Souvenir = { token: string; name: string };
const cleSalon = (id: string) => `potion.salon.${id}`;

function lireSouvenir(id: string): Souvenir | null {
  try { return JSON.parse(sessionStorage.getItem(cleSalon(id)) ?? 'null') as Souvenir | null; } catch { return null; }
}

export function EnLigne({ id }: { id: string }) {
  const [msg, setMsg] = useState<Extract<ServerMsg, { t: 'lobby' | 'partie' }> | null>(null);
  const [statut, setStatut] = useState<Statut>('connexion');
  const [erreur, setErreur] = useState<string | null>(null);
  const [pseudo, setPseudo] = useState(() => localStorage.getItem('potion.pseudo') ?? '');
  const cx = useRef<Connexion | null>(null);
  const nomEnvoye = useRef('');
  // actions d'un panier du marché : envoyées une à une, chacune après la réponse du serveur à la précédente
  const file = useRef<Action[]>([]);

  const send = (m: ClientMsg) => cx.current?.send(m);

  useEffect(() => {
    const c = new Connexion(id, {
      statut: s => {
        setStatut(s);
        // retour sur la page ou coupure : on reprend sa place avec le jeton gardé dans le navigateur
        if (s === 'ouvert') {
          const sv = lireSouvenir(id);
          if (sv) { nomEnvoye.current = sv.name; c.send({ t: 'join', name: sv.name, token: sv.token }); }
        }
      },
      msg: m => onMsg(m),
    });
    cx.current = c;
    c.open();
    return () => c.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function onMsg(m: ServerMsg) {
    if (m.t === 'joined') {
      sessionStorage.setItem(cleSalon(id), JSON.stringify({ token: m.token, name: nomEnvoye.current } satisfies Souvenir));
      return;
    }
    if (m.t === 'error') {
      file.current = [];
      setErreur(m.message);
      window.setTimeout(() => setErreur(null), 6000);
      return;
    }
    setMsg(m);
    // suite du panier : quand la place reçoit la main et que le plateau ne demande rien d'autre
    if (m.t === 'partie' && m.view && file.current.length && m.you !== null) {
      const v = m.view;
      if (!v.prompts.length && v.current === m.you && v.step !== 'over') {
        const next = file.current.shift()!;
        send({ t: 'act', action: next });
      }
    }
  }

  function rejoindre(nom: string) {
    const n = nom.trim().slice(0, 20);
    if (!n) return;
    localStorage.setItem('potion.pseudo', n);
    nomEnvoye.current = n;
    send({ t: 'join', name: n, token: null });
  }

  function quitter() {
    if (msg?.t === 'partie' && msg.state === 'playing' && !confirm('Quitter la partie ? Votre place passera à l\'IA au bout de 10 minutes si vous ne revenez pas.')) return;
    window.location.hash = '';
  }

  const bandeau = (
    <div className={'en-ligne-statut ' + statut}>
      {statut === 'ouvert' ? 'Connecté' : statut === 'connexion' ? 'Connexion…' : 'Connexion perdue, nouvel essai…'}
    </div>
  );
  const alerte = erreur && <div className="en-ligne-erreur" role="alert">{erreur}</div>;

  if (!msg) {
    return <div className="en-ligne-page"><p>Connexion au salon…</p>{bandeau}</div>;
  }

  const you = msg.you;
  const seats: PublicSeat[] = msg.seats;
  const fil = (
    <Fil
      seats={seats}
      you={you}
      chat={msg.chat}
      kickVotes={msg.t === 'partie' ? msg.kickVotes : {}}
      onSay={text => send({ t: 'chat', text })}
      onKick={seat => send({ t: 'kick', seat })}
      repliable={msg.t === 'partie'}
    />
  );

  // ----- salon d'attente -----
  if (msg.t === 'lobby') {
    const monNom = you !== null ? seats[you]?.name : null;
    const hote = you === 0;
    const lienSalon = window.location.href;
    return (
      <div className="en-ligne-page">
        {bandeau}
        {alerte}
        <h1>Salon</h1>
        <p className="en-ligne-lien">Lien à envoyer : <code>{lienSalon}</code></p>
        {you === null ? (
          <form className="en-ligne-rejoindre" onSubmit={e => { e.preventDefault(); rejoindre(pseudo); }}>
            <label>Votre pseudo <input value={pseudo} onChange={e => setPseudo(e.target.value)} maxLength={20} /></label>
            <button type="submit" disabled={!pseudo.trim()}>Rejoindre le salon</button>
          </form>
        ) : (
          <p>Vous êtes <b>{monNom}</b>{hote ? ' (gérant du salon)' : ''}.</p>
        )}
        <ol className="en-ligne-sieges">
          {seats.map(s => (
            <li key={s.seat}>
              <span className={'pastille' + (s.kind === 'human' && !s.online ? ' coupe' : '')} /> {s.name}{' '}
              <small>{s.kind === 'ai' ? 'IA' : 'humain'}</small>
            </li>
          ))}
        </ol>
        {hote && (
          <div className="en-ligne-gerant">
            <button type="button" onClick={() => send({ t: 'addAi' })} disabled={seats.length >= 5}>Ajouter une IA</button>
            <button type="button" onClick={() => send({ t: 'removeAi' })} disabled={!seats.some(s => s.kind === 'ai')}>Retirer une IA</button>
            <button type="button" className="primaire" onClick={() => send({ t: 'start' })} disabled={seats.length < 2}>
              Lancer la partie ({seats.length} joueur{seats.length > 1 ? 's' : ''})
            </button>
          </div>
        )}
        {!hote && <p className="en-ligne-attente">Le gérant lance la partie.</p>}
        <button type="button" className="en-ligne-quitter" onClick={quitter}>Quitter le salon</button>
        {fil}
      </div>
    );
  }

  // ----- partie -----
  const view: GameView | null = msg.view;
  if (!view || you === null) {
    return (
      <div className="en-ligne-page">
        {bandeau}
        <p>Cette partie a déjà commencé : vous n'y êtes pas inscrit.</p>
        <button type="button" onClick={() => (window.location.hash = '')}>Retour à l'accueil</button>
        {fil}
      </div>
    );
  }
  return (
    <Plateau
      V={view}
      viewer={you}
      ai={seats.map(s => s.kind === 'ai')}
      error={erreur}
      onAction={a => send({ t: 'act', action: a })}
      onActions={as => {
        file.current = as.slice(1);
        if (as[0]) send({ t: 'act', action: as[0] });
      }}
      // partie finie : on revient au salon (les mêmes places, une nouvelle partie se lance du salon)
      onLeave={() => (msg.state === 'over' ? send({ t: 'retourSalon' }) : quitter())}
      quitLabel="Retour au salon"
      overlay={<>{bandeau}{fil}</>}
    />
  );
}
