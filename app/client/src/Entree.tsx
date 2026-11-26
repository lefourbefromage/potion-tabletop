// Page d'entrée du site (adresse nue) : jouer en ligne ou jouer seul, rejoindre directement avec un code d'invitation,
// et les liens vers les règles illustrées (#/regles) et le tutoriel (#/tutoriel).
// La partie locale (formulaire complet) est sur #/solo, l'entrée en ligne (pseudo, créer une partie) sur #/en-ligne.
import { useState } from 'react';
import { RULES_VERSION } from '@potion/rules';
import { Carte } from './plateau/Carte';
import { Icon } from './plateau/Icon';
import { codeDepuis } from './online/EntreeEnLigne';
import { entrerDirectement } from './online/EnLigne';
import './accueil.css';

export function Entree() {
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  function rejoindre() {
    const id = codeDepuis(code);
    if (!id) {
      setErreur('Ce code ne ressemble pas à un code de partie (8 lettres ou chiffres, ou le lien reçu).');
      return;
    }
    // pseudo déjà connu : on entre tout de suite dans le salon ; sinon la page « Rejoindre la partie » le demande
    if (localStorage.getItem('potion.pseudo')?.trim()) entrerDirectement(id);
    window.location.hash = `#/salon/${id}`;
  }

  return (
    <div className="accueil">
      <header className="acc-barre">
        <span className="acc-logo">Potion</span>
        <nav>
          <a className="acc-lien" href="#/regles"><Icon k="deck" size={18} color="#E3C27E" />Règles</a>
          <a className="acc-lien" href="#/tutoriel"><Icon k="log" size={18} color="#E3C27E" />Tutoriel</a>
        </nav>
      </header>

      <main className="acc-main">
        <div className="acc-titre">
          <div className="acc-lunes" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <img key={i} src={`/img/lune/${i}.webp`} alt="" className={i === 4 ? 'pleine' : ''} />)}
          </div>
          <h1>Potion</h1>
          <p>Réunissez les ingrédients, brassez en secret, sabotez vos rivaux. Huit phases de lune pour devenir l'alchimiste le plus prestigieux.</p>
          <div className="acc-cartes" aria-hidden="true">
            <img src="/img/cartes/ing-O.webp" alt="" />
            <img src="/img/cartes/c34.webp" alt="" />
            <Carte face={{ t: 'role', role: 'archimage' }} w={150} />
          </div>
        </div>

        <section className="acc-parchemin entree" aria-labelledby="entree-titre">
          <h2 id="entree-titre">Jouer</h2>

          <div className="entree-choix">
            <a className="entree-gros" href="#/en-ligne">
              <b>Jouer en ligne</b>
              <span>Créer une partie et inviter ses amis</span>
            </a>
            <a className="entree-gros solo" href="#/solo">
              <b>Jouer seul</b>
              <span>Contre des IA, sur cet écran</span>
            </a>
          </div>

          <form className="entree-code" onSubmit={e => { e.preventDefault(); rejoindre(); }}>
            <label htmlFor="entree-code">J'ai un code d'invitation</label>
            <div>
              <input id="entree-code" value={code} onChange={e => { setCode(e.target.value); setErreur(null); }} placeholder="Code ou lien de la partie" autoComplete="off" spellCheck={false} />
              <button type="submit" disabled={!code.trim()}>Rejoindre</button>
            </div>
          </form>
          {erreur && <p className="acc-erreur" role="alert">{erreur}</p>}

          <div className="entree-apprendre">
            <span>Première partie ?</span>
            <a href="#/tutoriel">Lancer le tutoriel</a>
            <a href="#/regles">Lire les règles</a>
          </div>
        </section>
      </main>

      <footer className="acc-pied">
        <span>Prototype de test · règles {RULES_VERSION}</span><span>2 à 5 joueurs · sur ordinateur</span><span className="droite">Un jeu par Le Fourbe Fromage</span>
      </footer>
    </div>
  );
}
