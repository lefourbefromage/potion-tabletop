// Entrée du jeu en ligne (#/en-ligne) : pseudo et portrait, puis créer une partie ou rejoindre par code.
// Même décor que l'accueil local (accueil.css). Pas de compte : le pseudo et le portrait suffisent.
import { useState } from 'react';
import { RULES_VERSION } from '@potion/rules';
import { nouveauSalon } from './reseau';
import { entrerDirectement } from './EnLigne';
import { PORTRAIT_COUNT, lirePortrait, portraitSrc } from './portraits';
import '../accueil.css';
import './enligne.css';

const CODE = /^[a-z0-9]{8}$/;

/** Code de salon depuis un code nu ou depuis un lien. null si ce n'est pas un code. */
export function codeDepuis(texte: string): string | null {
  const t = texte.trim();
  const c = (t.match(/#\/salon\/([a-z0-9]{8})/i)?.[1] ?? t).toLowerCase();
  return CODE.test(c) ? c : null;
}

export function EntreeEnLigne() {
  const [pseudo, setPseudo] = useState(() => localStorage.getItem('potion.pseudo') ?? '');
  const [portrait, setPortrait] = useState(lirePortrait);
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  // annoncer la partie créée sur le Discord (retenu dans le navigateur, coché au premier passage)
  const [annonce, setAnnonce] = useState(() => localStorage.getItem('potion.annonceDiscord') !== '0');

  /** garde le pseudo et le portrait pour la suite ; false si le pseudo manque */
  function preparer(): boolean {
    const n = pseudo.trim();
    if (!n) {
      setErreur("Donnez un pseudo pour entrer dans l'officine.");
      return false;
    }
    localStorage.setItem('potion.pseudo', n.slice(0, 20));
    localStorage.setItem('potion.portrait', String(portrait));
    return true;
  }

  async function creer() {
    setErreur(null);
    if (!preparer()) return;
    setOccupe(true);
    try {
      const id = await nouveauSalon();
      // le pseudo vient d'être saisi : pas de seconde page « Rejoindre la partie »
      localStorage.setItem('potion.annonceDiscord', annonce ? '1' : '0');
      entrerDirectement(id, annonce);
      window.location.hash = `#/salon/${id}`;
    } catch (e) {
      setErreur((e as Error).message);
      setOccupe(false);
    }
  }

  function rejoindre() {
    setErreur(null);
    const id = codeDepuis(code);
    if (!id) {
      setErreur('Ce code ne ressemble pas à un lien de partie.');
      return;
    }
    if (!preparer()) return;
    entrerDirectement(id);
    window.location.hash = `#/salon/${id}`;
  }

  return (
    <div className="accueil en-ligne-entree">
      <header className="acc-barre">
        <a className="acc-logo" href="#" style={{ textDecoration: 'none' }}>Potion</a>
        <nav>
          <a className="acc-lien" href="#/solo">Jouer seul</a>
          <a className="acc-lien" href="#/regles">Règles</a>
        </nav>
      </header>

      <main className="acc-main">
        <div className="acc-titre">
          <div className="acc-lunes" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <img key={i} src={`/img/lune/${i}.webp`} alt="" className={i === 4 ? 'pleine' : ''} />)}
          </div>
          <h1>Potion</h1>
          <p>Réunissez les ingrédients, brassez en secret, sabotez vos rivaux. Huit phases de lune pour devenir l'alchimiste le plus prestigieux.</p>
        </div>

        <section className="acc-parchemin" aria-labelledby="entree-titre">
          <h2 id="entree-titre">Entrer dans l'officine</h2>
          <p className="acc-sous">Pas de compte : un pseudo suffit.</p>

          <label className="en-ligne-champ">
            <b>Votre pseudo</b>
            <input value={pseudo} onChange={e => setPseudo(e.target.value)} maxLength={20} />
          </label>

          <fieldset className="en-ligne-portraits">
            <legend>Votre portrait</legend>
            <div>
              {Array.from({ length: PORTRAIT_COUNT }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className={i === portrait ? 'on' : ''}
                  aria-pressed={i === portrait}
                  aria-label={`Portrait ${i + 1}`}
                  onClick={() => setPortrait(i)}
                >
                  <img src={portraitSrc(i)} alt="" />
                </button>
              ))}
            </div>
          </fieldset>

          {erreur && <p className="acc-erreur" role="alert">{erreur}</p>}

          <button type="button" className="acc-commencer" onClick={creer} disabled={occupe}>Créer une partie</button>
          <label className="en-ligne-annonce">
            <input type="checkbox" checked={annonce} onChange={e => setAnnonce(e.target.checked)} />
            Annoncer la partie sur Discord
          </label>

          <div className="en-ligne-ou"><span>ou rejoindre</span></div>

          <form className="en-ligne-rejoindre-code" onSubmit={e => { e.preventDefault(); rejoindre(); }}>
            <label className="en-ligne-champ">
              <b>Lien ou code d'invitation</b>
              <div>
                <input value={code} onChange={e => setCode(e.target.value)} placeholder="Code à 8 caractères" />
                <button type="submit">Rejoindre</button>
              </div>
            </label>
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
