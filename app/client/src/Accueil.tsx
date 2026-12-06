// Écran d'accueil et de création de partie, d'après les planches « Accueil » et « Salon » de la maquette
// Claude Design. Partie locale : pas de lien d'invitation ni de salon (ils attendront le serveur).
import { useState } from 'react';
import { RULES_VERSION } from '@potion/rules';
import { Carte } from './plateau/Carte';
import { Icon } from './plateau/Icon';
import { SEAT_COLOR, portraitDuSiege } from './plateau/texts';
import { SeatSelect, type SeatKind } from './seats';
import './accueil.css';

type Props = {
  onStart: (names: string[], seed: number, seats: SeatKind[]) => void;
  /** absent sur le site public : pas de bouton « Rejouer un journal » */
  onImport?: (f: File) => void;
  /** absent sur le site public : pas de lien Statistiques */
  onStats?: () => void;
  onEnLigne: () => void;
  error: string | null;
};

export function Accueil({ onStart, onImport, onStats, onEnLigne, error }: Props) {
  const [n, setN] = useState(4);
  const [names, setNames] = useState(['Joueur 1', 'Joueur 2', 'Joueur 3', 'Joueur 4', 'Joueur 5']);
  const [seats, setSeats] = useState<SeatKind[]>(['human', 'v2:0', 'v2:1', 'v2:2', 'v2:4']);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const ready = names.slice(0, n).every(x => x.trim());

  return (
    <div className="accueil">
      <header className="acc-barre">
        <a className="acc-logo" href="#" style={{ textDecoration: 'none' }}>Potion</a>
        <nav>
          <a className="acc-lien" href="#">Accueil</a>
          <button type="button" className="acc-lien" onClick={onEnLigne}>Jouer en ligne</button>
          <a className="acc-lien" href="#/regles"><Icon k="deck" size={18} color="#E3C27E" />Règles</a>
          <a className="acc-lien" href="#/tutoriel"><Icon k="log" size={18} color="#E3C27E" />Tutoriel</a>
          {onStats && (
            <button type="button" className="acc-lien" onClick={onStats}>
              <Icon k="log" size={18} color="#E3C27E" />Statistiques
            </button>
          )}
          {onImport && (
            <label className="acc-lien">
              <Icon k="deck" size={18} color="#E3C27E" />Rejouer un journal…
              <input type="file" accept=".json" onChange={e => e.target.files?.[0] && onImport(e.target.files[0])} />
            </label>
          )}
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

        <form className="acc-parchemin" onSubmit={e => { e.preventDefault(); if (ready) onStart(names.slice(0, n).map(x => x.trim()), seed, seats.slice(0, n)); }}>
          <div>
            <h2>Nouvelle partie</h2>
            <p className="acc-sous">Partie locale sur cet écran, contre des IA ou à plusieurs.</p>
          </div>

          <fieldset className="acc-nombre">
            <legend>Nombre de joueurs</legend>
            <div role="radiogroup">
              {[2, 3, 4, 5].map(k => (
                <label key={k} className={k === n ? 'on' : ''}>
                  <input type="radio" name="nombre" value={k} aria-label={`${k} joueurs`} checked={k === n} onChange={() => setN(k)} />{k}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="acc-joueurs">
            <legend>Joueurs</legend>
            <ul>
              {Array.from({ length: n }, (_, i) => (
                <li key={i}>
                  <span className="acc-avatar" style={{ borderColor: SEAT_COLOR[i] }}><img src={portraitDuSiege(i, seats[i] !== 'human')} alt="" /></span>
                  <input aria-label={`Nom du joueur ${i + 1}`} value={names[i]} onChange={e => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />
                  <span className="acc-ia">
                    {seats[i] !== 'human' && <Icon k="robot" size={18} color="#5E5040" />}
                    <SeatSelect value={seats[i]} onChange={k => setSeats(seats.map((x, j) => (j === i ? k : x)))} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="acc-note">IA aléatoire : joue n'importe quel coup autorisé. IA v2 : l'IA des simulations ; le style change son goût pour les attaques et pour son bonus de rôle.</p>
          </fieldset>

          <div className="acc-reglages">
            <span className="acc-version"><b>{RULES_VERSION}</b>Version des règles, enregistrée dans le journal</span>
            <label className="acc-graine">Graine
              <input type="number" value={seed} onChange={e => setSeed(+e.target.value)} />
              <button type="button" title="Nouvelle graine" onClick={() => setSeed(Math.floor(Math.random() * 1e9))}>
                <Icon k="dice" size={18} color="#2E241B" />
              </button>
            </label>
          </div>

          {error && <p className="acc-erreur" role="alert">{error}</p>}
          <button type="submit" className="acc-commencer" disabled={!ready}>Commencer la partie</button>
        </form>
      </main>

      <footer className="acc-pied">
        <span>Prototype de test · règles {RULES_VERSION}</span><span>2 à 5 joueurs · sur ordinateur</span><span className="droite">Un jeu par Le Fourbe Fromage</span>
      </footer>
    </div>
  );
}
