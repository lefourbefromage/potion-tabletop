// Discussion d'un salon : messages en texte libre, effacés à la fin de la partie (le serveur ne garde rien après).
import { useState, type ReactNode } from 'react';
import type { ChatMsg } from '../../../server/src/protocol';

export function Discussion({ chat, peutEcrire, onSay, titre = 'Discussion' }: { chat: ChatMsg[]; peutEcrire: boolean; onSay: (texte: string) => void; titre?: ReactNode }) {
  const [texte, setTexte] = useState('');
  const envoyer = () => {
    const t = texte.trim();
    if (!t) return;
    onSay(t);
    setTexte('');
  };
  return (
    <section className="acc-parchemin salon-carte">
      <h2>{titre}</h2>
      <div className="en-ligne-chat">
        {chat.length === 0 && <p className="vide">Pas encore de message.</p>}
        {chat.map((m, i) => <p key={i}><b>{m.name}</b> {m.text}</p>)}
      </div>
      {peutEcrire && (
        <form className="en-ligne-saisie" onSubmit={e => { e.preventDefault(); envoyer(); }}>
          <input value={texte} onChange={e => setTexte(e.target.value)} maxLength={300} placeholder="Votre message" aria-label="Message" />
          <button type="submit">Envoyer</button>
        </form>
      )}
    </section>
  );
}
