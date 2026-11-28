// Une animation à la fois (attaque, Génie, Stagiaire). Chacune garde sa file d'événements du journal et signale au
// plateau la première qu'elle veut jouer (son indice dans le journal) ; le plateau laisse jouer la plus ancienne.
// Les autres attendent sans être montées : elles ne se superposent plus, et une animation commencée n'est jamais
// démontée puis rejouée depuis le début (le Génie rejoué deux fois). `retient` fait attendre les IA : en local par
// `onHold`, en ligne par le message 'anim' au serveur (15 s au plus). Si la partie avance quand même (plafond atteint,
// autre humain), les animations prennent du retard mais restent dans l'ordre du journal.
import { useCallback, useEffect, useState } from 'react';

/** Ce qu'une animation veut jouer : l'événement du journal, et si elle attend une réponse (les IA doivent alors jouer). */
export type EtatAnim = { ev: number; reponse: boolean } | null;
export type Signale = (qui: string, e: EtatAnim) => void;

/** Côté plateau : la file commune. `tour` = l'événement dont l'animation peut jouer. */
export function useSequence() {
  const [etats, setEtats] = useState<Record<string, EtatAnim>>({});
  const signale = useCallback<Signale>((qui, e) => setEtats(s => {
    const a = s[qui];
    if (a === e || (a && e && a.ev === e.ev && a.reponse === e.reponse)) return s;
    return { ...s, [qui]: e };
  }), []);
  let enCours: EtatAnim = null;
  for (const e of Object.values(etats)) if (e && (!enCours || e.ev < enCours.ev)) enCours = e;
  return {
    signale,
    tour: enCours?.ev ?? null,
    /** une animation se joue (ou attend son tour) sans attendre de réponse : les IA attendent */
    retient: !!enCours && !enCours.reponse,
  };
}

/** Côté animation : signale son état ; renvoie vrai quand c'est à elle de jouer. */
export function useTour(qui: string, signale: Signale | undefined, tour: number | null | undefined, ev: number | undefined, reponse: boolean): boolean {
  const e: EtatAnim = ev == null ? null : { ev, reponse };
  useEffect(() => { signale?.(qui, e); }, [ev, reponse]);
  useEffect(() => () => signale?.(qui, null), []);
  // sans plateau pour ordonner (page de démonstration) : on joue tout de suite
  return ev != null && (!signale || tour === ev);
}
