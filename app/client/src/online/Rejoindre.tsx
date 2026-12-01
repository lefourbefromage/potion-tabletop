// Page intermédiaire quand on arrive par le lien d'une partie : choisir son pseudo et son portrait, puis rejoindre.
import { useState, type ReactNode } from 'react';
import { RULES_VERSION } from '@potion/rules';
import { PortraitPicker } from './PortraitPicker';
import { lirePortrait } from './portraits';
import '../accueil.css';
import './enligne.css';

type Props = {
  id: string;
  bandeau: ReactNode;
  erreur: string | null;
  /** joueurs humains déjà dans le salon ; les IA cèdent leur place à un humain qui arrive (serveur, 28/11) */
  joueurs: number;
  /** places tenues par une IA */
  ia: number;
  onJoin: (pseudo: string, portrait: number) => void;
};

export function Rejoindre({ id, bandeau, erreur, joueurs, ia, onJoin }: Props) {
  const complet = joueurs >= 5;
  const [pseudo, setPseudo] = useState(() => localStorage.getItem('potion.pseudo') ?? '');
  const [portrait, setPortrait] = useState(lirePortrait);
  const nom = pseudo.trim();

  return (
    <div className="accueil en-ligne-entree">
      <header className="acc-barre">
        <a className="acc-logo" href="#" style={{ textDecoration: 'none' }}>Potion</a>
        <span className="salon-fil">/ Rejoindre la partie</span>
        <nav><a className="acc-lien" href="#/regles" target="_blank" rel="noopener">Règles</a>{bandeau}</nav>
      </header>

      <main className="rejoindre-main">
        <section className="acc-parchemin rejoindre-carte" aria-labelledby="rejoindre-titre">
          <div className="rejoindre-tete">
            <h2 id="rejoindre-titre">Rejoindre la partie</h2>
            <p className="acc-sous">Partie {id.toUpperCase()} · {joueurs} joueur{joueurs > 1 ? 's' : ''} sur 5{ia > 0 ? ` (+ ${ia} IA)` : ''}</p>
          </div>

          <form
            className="en-ligne-rejoindre-page"
            onSubmit={e => {
              e.preventDefault();
              if (nom && !complet) onJoin(nom.slice(0, 20), portrait);
            }}
          >
            <label className="en-ligne-champ">
              <b>Votre pseudo</b>
              <input value={pseudo} onChange={e => setPseudo(e.target.value)} maxLength={20} autoFocus />
            </label>

            <PortraitPicker value={portrait} onChange={setPortrait} />

            {complet && <p className="acc-erreur" role="alert">La partie est complète (5 joueurs).</p>}
            {erreur && <p className="acc-erreur" role="alert">{erreur}</p>}

            <button type="submit" className="acc-commencer" disabled={!nom || complet}>Rejoindre la partie</button>
          </form>
        </section>
      </main>

      <footer className="acc-pied">
        <span>Prototype de test · règles {RULES_VERSION}</span>
        <span>2 à 5 joueurs · sur ordinateur</span>
        <span className="droite">Un jeu par Le Fourbe Fromage</span>
      </footer>
    </div>
  );
}
