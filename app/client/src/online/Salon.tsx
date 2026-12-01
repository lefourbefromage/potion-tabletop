// Salon d'attente (#/salon/<id>) : lien d'invitation, joueurs, réglages et lancement. Maquette « Création de partie · salon ».
import { useEffect, useState } from 'react';
import { AI_PROFILES, RULES_VERSION } from '@potion/rules';
import type { ChatMsg, PublicSeat } from '../../../server/src/protocol';
import { SEAT_COLOR } from '../plateau/texts';
import { portraitPlace } from './portraits';
import { Discussion } from './Discussion';
import { PortraitPicker } from './PortraitPicker';
import { KICK_RATIO } from './regles';
import '../accueil.css';
import './enligne.css';

const MAX = 5;

type Props = {
  id: string;
  seats: PublicSeat[];
  you: number | null;
  chat: ChatMsg[];
  kickVotes: Record<number, number>;
  bandeau: React.ReactNode;
  erreur: string | null;
  onAddAi: () => void;
  onRemoveAi: () => void;
  /** le gérant change le style d'une IA */
  onAiProfile: (seat: number, profile: number) => void;
  onStart: () => void;
  onKick: (seat: number) => void;
  onSay: (texte: string) => void;
  onQuit: () => void;
  /** changer son portrait (clic sur son portrait dans la liste) */
  onAvatar: (i: number) => void;
};

export function Salon(p: Props) {
  const [copie, setCopie] = useState(false);
  const [choixPortrait, setChoixPortrait] = useState(false);
  const monPortrait = p.you !== null ? p.seats[p.you]?.avatar ?? 0 : 0;
  useEffect(() => {
    if (!choixPortrait) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setChoixPortrait(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choixPortrait]);
  const hote = p.you === 0;
  const lien = window.location.href;
  const code = p.id.toUpperCase();
  const libres = Math.max(0, MAX - p.seats.length);

  async function copier() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(lien);
      ok = true;
    } catch {
      // pas d'accès au presse-papiers (page non sécurisée, autorisation refusée) : copie par la zone de saisie
      const zone = document.createElement("textarea");
      zone.value = lien;
      zone.setAttribute("readonly", "");
      zone.style.position = "fixed";
      zone.style.opacity = "0";
      document.body.appendChild(zone);
      zone.select();
      ok = document.execCommand("copy");
      zone.remove();
    }
    if (!ok) return;
    setCopie(true);
    window.setTimeout(() => setCopie(false), 2000);
  }

  return (
    <div className="accueil salon-page">
      <header className="acc-barre">
        <a className="acc-logo" href="#" style={{ textDecoration: 'none' }}>Potion</a>
        <span className="salon-fil">/ Salon d'attente</span>
        <nav><a className="acc-lien" href="#/regles" target="_blank" rel="noopener">Règles</a>{p.bandeau}</nav>
      </header>

      <main className="salon-main">
        <div className="salon-colonne">
          <div className="salon-entete">
            <small>Nouvelle partie</small>
            <h1>Partie {code}</h1>
            <p>{hote ? "Vous êtes l'hôte : la partie démarre quand vous la lancez." : 'Le gérant lance la partie.'}</p>
          </div>

          {p.erreur && <p className="acc-erreur" role="alert">{p.erreur}</p>}

          <section className="acc-parchemin">
            <h2>Inviter des joueurs</h2>
            <label className="en-ligne-champ">
              <b>Lien d'invitation</b>
              <div>
                <input readOnly value={lien} onFocus={e => e.currentTarget.select()} />
                <button type="button" className={'salon-copier' + (copie ? ' copie' : '')} onClick={copier}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {copie ? <path d="M20 6 9 17l-5-5" /> : <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>}
                  </svg>
                  <span>{copie ? 'Lien copié' : 'Copier le lien'}</span>
                </button>
              </div>
            </label>
            <p className="acc-note">Envoyez-le dans votre appel vocal : chacun entre un pseudo et arrive ici.</p>
          </section>

          <section className="acc-parchemin">
            <h2>Joueurs <small>{p.seats.length} sur {MAX} · de 2 à 5 joueurs</small></h2>


            <ul className="salon-joueurs">
              {p.seats.map((s, i) => {
                const votes = p.kickVotes?.[s.seat] ?? 0;
                const autreHumain = s.kind === 'human' && p.you !== null && s.seat !== p.you && s.seat !== 0; // l'hôte ne s'expulse pas
                return (
                  <li key={s.seat} className={s.seat === p.you ? 'moi' : ''}>
                    {s.seat === p.you ? (
                      <button
                        type="button"
                        className="acc-avatar salon-mon-portrait"
                        style={{ borderColor: SEAT_COLOR[i % SEAT_COLOR.length] }}
                        onClick={() => setChoixPortrait(true)}
                        aria-label="Changer de portrait"
                        title="Changer de portrait"
                      >
                        <img src={portraitPlace(s)} alt="" />
                      </button>
                    ) : (
                      <span className="acc-avatar" style={{ borderColor: SEAT_COLOR[i % SEAT_COLOR.length] }}>
                        <img src={portraitPlace(s)} alt="" />
                      </span>
                    )}
                    <span className="salon-nom">
                      {hote && s.kind === 'ai' ? (
                        <select
                          className="salon-style-ia"
                          value={s.profile ?? 0}
                          onChange={e => p.onAiProfile(s.seat, Number(e.target.value))}
                          aria-label={`Style de l'IA ${s.name}`}
                        >
                          {AI_PROFILES.map((pr, k) => (
                            <option key={k} value={k} disabled={k !== s.profile && p.seats.some(o => o.kind === 'ai' && o.profile === k)}>
                              {pr.name}
                            </option>
                          ))}
                        </select>
                      ) : s.name}
                      {s.seat === p.you ? ' (vous)' : ''}
                      {s.seat === 0 && <em className="hote">Hôte</em>}
                    </span>
                    <span className={'salon-etat' + (s.kind === 'human' && !s.online ? ' coupe' : '')}>
                      {s.kind === 'ai' ? 'IA' : s.online ? 'Connecté' : 'Déconnecté'}
                    </span>
                    {autreHumain && (
                      <button type="button" className="salon-expulser" onClick={() => p.onKick(s.seat)} title={`Plus de ${Math.round(KICK_RATIO * 100)} % des autres joueurs humains pour expulser`}>
                        Expulser{votes ? ` (${votes})` : ''}
                      </button>
                    )}
                  </li>
                );
              })}
              {Array.from({ length: libres }, (_, k) => (
                <li key={'libre' + k} className="libre">
                  {hote ? (
                    <button type="button" className="salon-vide salon-ajout-ia" onClick={p.onAddAi} aria-label="Ajouter une IA" title="Ajouter une IA">+</button>
                  ) : (
                    <span className="salon-vide" aria-hidden="true" />
                  )}
                  <span className="salon-nom">Place libre</span>
                  <span className="salon-etat">En attente du lien</span>
                </li>
              ))}
            </ul>

            {hote && (
              <div className="salon-gerant">
                <button type="button" onClick={p.onAddAi} disabled={p.seats.length >= MAX}>Ajouter une IA</button>
                <button type="button" onClick={p.onRemoveAi} disabled={!p.seats.some(s => s.kind === 'ai')}>Retirer une IA</button>
              </div>
            )}
          </section>
        </div>

        <aside className="salon-colonne">
          <section className="acc-parchemin salon-carte">
            <h2>Réglages</h2>
            <div className="salon-version"><b>{RULES_VERSION}</b><span>Version des règles, enregistrée dans le journal</span></div>
            <ul className="salon-infos">
              <li>Rôles secrets tirés à la pleine lune (2 par joueur à 2 et 3 joueurs, 1 à 4 et 5).</li>
              <li>Joueur déconnecté : 10 minutes pour revenir, puis une IA prend sa place. Expulsion par vote (plus de {Math.round(KICK_RATIO * 100)} %).</li>
              <li>Chaque action est enregistrée pour les statistiques.</li>
            </ul>
          </section>

          {hote ? (
            <div className="salon-lancer">
              <button type="button" className="acc-commencer" onClick={p.onStart} disabled={p.seats.length < 2}>Lancer la partie</button>
              <p className="acc-note">{p.seats.length < 2 ? 'Il faut au moins 2 joueurs.' : `${p.seats.length} joueur${p.seats.length > 1 ? 's' : ''} ${p.seats.some(s => s.kind === 'ai') ? '(IA comprises)' : ''}`}</p>
              <p className="acc-note">Une fois la partie lancée, on ne peut plus la rejoindre.</p>
            </div>
          ) : (
            <p className="salon-attente">Le gérant lance la partie. Une fois lancée, on ne peut plus la rejoindre.</p>
          )}

          <Discussion chat={p.chat} peutEcrire={p.you !== null} onSay={p.onSay} />

          <button type="button" className="en-ligne-quitter" onClick={p.onQuit}>Quitter le salon</button>
        </aside>
      </main>

      {choixPortrait && (
        <div className="salon-modale" onClick={() => setChoixPortrait(false)}>
          <section
            className="acc-parchemin salon-modale-carte"
            role="dialog"
            aria-modal="true"
            aria-labelledby="choix-portrait-titre"
            onClick={e => e.stopPropagation()}
          >
            <h2 id="choix-portrait-titre">Changer de portrait</h2>
            <PortraitPicker
              value={monPortrait}
              onChange={i => {
                localStorage.setItem('potion.portrait', String(i));
                p.onAvatar(i);
                setChoixPortrait(false);
              }}
            />
            <button type="button" className="salon-modale-fermer" onClick={() => setChoixPortrait(false)}>Fermer</button>
          </section>
        </div>
      )}

      <footer className="acc-pied">
        <span>Prototype de test · règles {RULES_VERSION}</span>
        <span>2 à 5 joueurs · sur ordinateur</span>
        <span className="droite">Un jeu par Le Fourbe Fromage</span>
      </footer>
    </div>
  );
}
