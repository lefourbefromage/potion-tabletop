// Discussion et joueurs (avec le vote d'expulsion), pendant la partie en ligne.
// Deux boutons en bas à droite : « Discussion » ouvre la fenêtre des messages (les plus récents en bas),
// « Joueurs » la liste des humains de la partie (les IA n'y sont pas).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ChatMsg, PublicSeat } from '../../../server/src/protocol';
import { SEAT_COLOR } from '../plateau/texts';
import { KICK_RATIO } from './regles';
import { portraitPlace } from './portraits';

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

const couleur = (seat: number) => SEAT_COLOR[seat % SEAT_COLOR.length];

export function Fil({ seats, you, chat, kickVotes, onSay, onKick, repliable }: Props) {
  const [discussion, setDiscussion] = useState(!repliable);
  const [joueurs, setJoueurs] = useState(false);
  const [texte, setTexte] = useState('');
  const dernier = chat.length ? chat[chat.length - 1].at : 0;
  const [luJusqua, setLuJusqua] = useState(dernier);
  const liste = useRef<HTMLDivElement>(null);
  const humains = seats.filter(s => s.kind === 'human');
  const autres = humains.filter(s => s.seat !== you).length;

  // fenêtre ouverte : tout est lu ; sinon, pastille du nombre de nouveaux messages (des autres)
  useEffect(() => { if (discussion) setLuJusqua(dernier); }, [discussion, dernier]);
  const nonLus = chat.filter(m => m.at > luJusqua && m.seat !== you).length;

  // les derniers messages restent visibles, en bas de la fenêtre
  useLayoutEffect(() => {
    const el = liste.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [discussion, chat.length]);

  const envoyer = () => {
    const t = texte.trim();
    if (!t) return;
    onSay(t);
    setTexte('');
  };

  return (
    <aside className="en-ligne-fil">
      {joueurs && (
        <div className="en-ligne-fil-panneau">
          <h3>Joueurs</h3>
          <ul className="en-ligne-joueurs">
            {humains.map(s => {
              const votes = kickVotes[s.seat] ?? 0;
              const peutVoter = you !== null && s.seat !== you && s.seat !== 0; // l'hôte ne s'expulse pas
              return (
                <li key={s.seat}>
                  <img className="portrait-salon" src={portraitPlace(s)} alt="" />
                  <span className={'pastille' + (!s.online ? ' coupe' : '')} />
                  <span className="nom"><b style={{ color: couleur(s.seat) }}>{s.name}</b>{s.seat === you ? ' (vous)' : ''}</span>
                  <small>{s.online ? '' : s.standIn ? "déconnecté · l'IA joue" : 'déconnecté'}</small>
                  {peutVoter && (
                    <button type="button" onClick={() => onKick(s.seat)} title={`Plus de ${Math.round(KICK_RATIO * 100)} % des autres humains pour expulser (${autres} humain${autres > 1 ? 's' : ''} autre${autres > 1 ? 's' : ''})`}>
                      Expulser{votes ? ` (${votes})` : ''}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {discussion && (
        <div className="en-ligne-fil-panneau">
          <h3>Discussion</h3>
          <div className="en-ligne-chat" ref={liste}>
            {chat.length === 0 && <p className="vide">Pas encore de message.</p>}
            {chat.map((m, i) => (
              <p key={i}><b style={{ color: couleur(m.seat) }}>{m.name}</b> {m.text}</p>
            ))}
          </div>
          {you !== null && (
            <form className="en-ligne-saisie" onSubmit={e => { e.preventDefault(); envoyer(); }}>
              <input value={texte} onChange={e => setTexte(e.target.value)} maxLength={300} placeholder="Votre message" aria-label="Message" autoFocus={repliable} />
              <button type="submit">Envoyer</button>
            </form>
          )}
        </div>
      )}
      <div className="en-ligne-fil-onglets">
        <button type="button" className={'en-ligne-fil-onglet' + (joueurs ? ' on' : '')} onClick={() => setJoueurs(!joueurs)} aria-pressed={joueurs}>
          Joueurs ({humains.length})
        </button>
        {repliable && (
          <button type="button" className={'en-ligne-fil-onglet' + (discussion ? ' on' : '')} onClick={() => setDiscussion(!discussion)} aria-pressed={discussion}>
            Discussion{nonLus > 0 && <span className="en-ligne-non-lus" aria-label={`${nonLus} nouveau${nonLus > 1 ? 'x' : ''} message${nonLus > 1 ? 's' : ''}`}>{nonLus}</span>}
          </button>
        )}
      </div>
    </aside>
  );
}
