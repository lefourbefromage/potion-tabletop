// Page d'un lien qui ne mène plus à une partie (terminée, salon fermé, partie commencée sans nous) : même habillage que « Rejoindre la partie ».
import type { ReactNode } from 'react';
import { RULES_VERSION } from '@potion/rules';
import '../accueil.css';
import './enligne.css';

type Props = {
  titre: string;
  texte: string;
  bandeau?: ReactNode;
  /** sous la carte (discussion de la partie) */
  enPlus?: ReactNode;
};

export function LienPerime({ titre, texte, bandeau, enPlus }: Props) {
  return (
    <div className="accueil en-ligne-entree">
      <header className="acc-barre">
        <a className="acc-logo" href="#" style={{ textDecoration: 'none' }}>Potion</a>
        <span className="salon-fil">/ {titre}</span>
        <nav>{bandeau}</nav>
      </header>

      <main className="rejoindre-main">
        <section className="acc-parchemin rejoindre-carte lien-perime" aria-labelledby="lien-perime-titre">
          <div className="rejoindre-tete">
            <h2 id="lien-perime-titre">{titre}</h2>
          </div>
          <p className="lien-perime-texte">{texte}</p>
          <button type="button" className="acc-commencer" onClick={() => (window.location.hash = '')}>Retour à l'accueil</button>
        </section>
      </main>
      {enPlus}

      <footer className="acc-pied">
        <span>Prototype de test · règles {RULES_VERSION}</span>
        <span>2 à 5 joueurs · sur ordinateur</span>
        <span className="droite">Un jeu par Le Fourbe Fromage</span>
      </footer>
    </div>
  );
}
