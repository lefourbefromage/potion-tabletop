// Page affichée pendant qu'on se connecte au salon (#/salon/<id>, avant la première réponse du serveur) :
// même habillage que « Rejoindre la partie », avec les lunes qui s'allument tour à tour.
import { RULES_VERSION } from '@potion/rules';
import type { Statut } from './reseau';
import '../accueil.css';
import './enligne.css';

export function EcranConnexion({ id, statut }: { id: string; statut: Statut }) {
  const coupe = statut === 'coupe';
  return (
    <div className="accueil en-ligne-entree">
      <header className="acc-barre">
        <a className="acc-logo" href="#" style={{ textDecoration: 'none' }}>Potion</a>
        <span className="salon-fil">/ Connexion au salon</span>
      </header>

      <main className="rejoindre-main">
        <section className="acc-parchemin rejoindre-carte connexion-carte" aria-labelledby="connexion-titre" aria-busy="true">
          <div className="rejoindre-tete">
            <h2 id="connexion-titre">Connexion au salon</h2>
            <p className="acc-sous">Partie {id.toUpperCase()}</p>
          </div>

          <div className="connexion-lunes" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <img key={i} src={`/img/lune/${i}.webp`} alt="" style={{ animationDelay: `${(i - 1) * 0.2}s` }} />
            ))}
          </div>

          <p className={'connexion-texte' + (coupe ? ' coupe' : '')} role="status">
            {coupe ? "Le salon ne répond pas encore, on réessaie…" : "On pousse la porte de l'officine…"}
          </p>

          <a className="connexion-retour" href="#">Retour à l'accueil</a>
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
