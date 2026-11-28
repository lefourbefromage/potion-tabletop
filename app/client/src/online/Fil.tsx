// Joueurs, expulsion (vote) et discussion. Dans le salon et pendant la partie.
import { useState } from 'react';
import type { ChatMsg, PublicSeat } from '../../../server/src/protocol';
import { KICK_RATIO } from './regles';
import { portraitSrc } from './portraits';

type Props = {
  seats: PublicSeat[];
  you: number | null;
  chat: ChatMsg[];
  kickVotes: Record<number, number>;
  onSay: (text: string) => void;
  onKick: (seat: number) => void;
  /** replié par défaut pendant la partie, pour laisser le plateau libre */
  repliable?: boolean;
};

export function Fil({ seats, you, chat, kickVotes, onSay, onKick, repliable }: Props) {
  const [ouvert, setOuvert] = useState(!repliable);
  const [texte, setTexte] = useState('');
  const humains = seats.filter(s => s.kind === 'human' && s.seat !== you).length;
  const envoyer = () => {
    const t = texte.trim();
    if (!t) return;
    onSay(t);
    setTexte('');
  };

  return (
    <aside className={'en-ligne-fil' + (ouvert ? ' ouvert' : '')}>
      {repliable && (
        <button type="button" className="en-ligne-fil-onglet" onClick={() => setOuvert(!ouvert)}>
          {ouvert ? 'Replier' : 'Joueurs · discussion'}
        </button>
      )}
      {ouvert && (
        <div className="en-ligne-fil-corps">
          <h3>Joueurs</h3>
          <ul className="en-ligne-joueurs">
            {seats.map(s => {
              const votes = kickVotes[s.seat] ?? 0;
              const peutVoter = s.kind === 'human' && you !== null && s.seat !== you && s.seat !== 0; // l'hôte ne s'expulse pas
              return (
                <li key={s.seat}>
                  <img className="portrait-salon" src={portraitSrc(s.avatar)} alt="" />
                  <span className={'pastille' + (s.kind === 'human' && !s.online ? ' coupe' : '')} />
                  <span className="nom">{s.name}{s.seat === you ? ' (vous)' : ''}</span>
                  <small>{s.kind === 'ai' ? 'IA' : s.online ? '' : s.standIn ? "déconnecté · l'IA joue" : 'déconnecté'}</small>
                  {peutVoter && (
                    <button type="button" onClick={() => onKick(s.seat)} title={`Plus de ${Math.round(KICK_RATIO * 100)} % des autres humains pour expulser (${humains} humain${humains > 1 ? 's' : ''} autre${humains > 1 ? 's' : ''})`}>
                      Expulser{votes ? ` (${votes})` : ''}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <h3>Discussion</h3>
          <div className="en-ligne-chat">
            {chat.length === 0 && <p className="vide">Pas encore de message.</p>}
            {chat.map((m, i) => (
              <p key={i}><b>{m.name}</b> {m.text}</p>
            ))}
          </div>
          {you !== null && (
            <form className="en-ligne-saisie" onSubmit={e => { e.preventDefault(); envoyer(); }}>
              <input value={texte} onChange={e => setTexte(e.target.value)} maxLength={300} placeholder="Votre message" aria-label="Message" />
              <button type="submit">Envoyer</button>
            </form>
          )}
        </div>
      )}
    </aside>
  );
}
