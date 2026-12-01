// Page d'un salon en ligne (#/salon/<id>) : salon d'attente, puis partie (le plateau, avec la vue reçue du serveur).
import { useEffect, useRef, useState } from 'react';
import type { Action, GameView } from '@potion/rules';
import type { ClientMsg, PublicSeat, ServerMsg } from '../../../server/src/protocol';
import { Plateau } from '../plateau/Plateau';
import { ReactionCtx } from '../plateau/DuelCommun';
import { Connexion, type Statut } from './reseau';
import { Fil } from './Fil';
import { Salon } from './Salon';
import { Rejoindre } from './Rejoindre';
import { LienPerime } from './LienPerime';
import { EcranConnexion } from './Connexion';
import './enligne.css';

type Souvenir = { token: string; name: string };
type Vue = Extract<ServerMsg, { t: 'lobby' | 'partie' }>;
const cleSalon = (id: string) => `potion.salon.${id}`;

const cleDirect = (id: string) => `potion.direct.${id}`;

/** Arrivée par le code d'invitation de l'accueil avec un pseudo déjà connu : le salon rejoint sans passer par « Rejoindre la partie ».
 *  annonce : partie créée en demandant de l'annoncer sur Discord. */
export function entrerDirectement(id: string, annonce = false) {
  sessionStorage.setItem(cleDirect(id), annonce ? 'annonce' : '1');
}

function lireSouvenir(id: string): Souvenir | null {
  try { return JSON.parse(sessionStorage.getItem(cleSalon(id)) ?? 'null') as Souvenir | null; } catch { return null; }
}

export function EnLigne({ id }: { id: string }) {
  const [msg, setMsg] = useState<Vue | null>(null);
  /** heure de réception du dernier message (performance.now) : point de départ du temps de réaction restant */
  const recu = useRef(0);
  const [statut, setStatut] = useState<Statut>('connexion');
  const [erreur, setErreur] = useState<string | null>(null);
  // lien périmé (partie terminée, salon fermé) : message du serveur
  const [ferme, setFerme] = useState<string | null>(null);
  const cx = useRef<Connexion | null>(null);
  const nomEnvoye = useRef('');
  // actions d'un panier du marché : envoyées une à une, chacune après la réponse du serveur à la précédente
  const file = useRef<Action[]>([]);

  const send = (m: ClientMsg) => cx.current?.send(m);

  useEffect(() => {
    const c = new Connexion(id, {
      statut: s => {
        setStatut(s);
        if (s !== 'ouvert') return;
        const sv = lireSouvenir(id);
        if (sv) {
          // retour sur la page ou coupure : on reprend sa place avec le jeton gardé dans l'onglet
          nomEnvoye.current = sv.name;
          c.send({ t: 'join', name: sv.name, token: sv.token });
        }
        else if (sessionStorage.getItem(cleDirect(id))) {
          // code saisi sur l'accueil avec un pseudo connu : on rejoint tout de suite
          const annonce = sessionStorage.getItem(cleDirect(id)) === 'annonce';
          sessionStorage.removeItem(cleDirect(id));
          const nom = (localStorage.getItem('potion.pseudo') ?? '').trim();
          if (nom) {
            nomEnvoye.current = nom;
            c.send({ t: 'join', name: nom, token: null, avatar: Number(localStorage.getItem('potion.portrait') ?? 0) || 0, ...(annonce ? { annonce } : {}) });
          }
        }
        // sinon : premier passage par ce lien, la page « Rejoindre la partie » demande le pseudo et le portrait
      },
      msg: m => onMsg(m),
    });
    cx.current = c;
    c.open();
    return () => c.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function onMsg(m: ServerMsg) {
    if (m.t === 'joined') {
      sessionStorage.setItem(cleSalon(id), JSON.stringify({ token: m.token, name: nomEnvoye.current } satisfies Souvenir));
      return;
    }
    if (m.t === 'ferme') {
      sessionStorage.removeItem(cleSalon(id));
      file.current = [];
      setFerme(m.raison === 'expire' ? 'Salon expiré' : 'Partie terminée');
      cx.current?.close();
      return;
    }
    if (m.t === 'error') {
      file.current = [];
      setErreur(m.message);
      window.setTimeout(() => setErreur(null), 6000);
      return;
    }
    recu.current = performance.now();
    setMsg(m);
    // suite du panier : quand la place reçoit la main et que le plateau ne demande rien d'autre
    if (m.t === 'partie' && m.view && file.current.length && m.you !== null) {
      const v = m.view;
      if (!v.prompts.length && v.current === m.you && v.step !== 'over') {
        const next = file.current.shift()!;
        send({ t: 'act', action: next });
      }
    }
  }

  /** depuis la page « Rejoindre la partie » : on garde le pseudo et le portrait, puis on rejoint */
  function rejoindre(nom: string, portrait: number) {
    localStorage.setItem('potion.pseudo', nom);
    localStorage.setItem('potion.portrait', String(portrait));
    nomEnvoye.current = nom;
    send({ t: 'join', name: nom, token: null, avatar: portrait });
  }

  function quitter() {
    if (msg?.t === 'partie' && msg.state === 'playing' && !confirm("Quitter la partie ? Votre place passera à l'IA au bout de 10 minutes si vous ne revenez pas.")) return;
    window.location.hash = '';
  }

  const bandeau = (
    <span className={'en-ligne-statut ' + statut}>
      {statut === 'ouvert' ? 'Connecté' : statut === 'connexion' ? 'Connexion…' : 'Connexion perdue, nouvel essai…'}
    </span>
  );

  if (ferme) {
    return <LienPerime titre={ferme} texte="Ce salon n'est plus disponible ou a expiré." />;
  }

  if (!msg) {
    return <EcranConnexion id={id} statut={statut} />;
  }

  const you = msg.you;
  const seats: PublicSeat[] = msg.seats;

  // ----- salon d'attente -----
  if (msg.t === 'lobby' && you === null) {
    return <Rejoindre id={id} bandeau={bandeau} erreur={erreur} joueurs={seats.filter(s => s.kind === 'human').length} ia={seats.filter(s => s.kind === 'ai').length} onJoin={rejoindre} />;
  }
  if (msg.t === 'lobby') {
    return (
      <Salon
        id={id}
        seats={seats}
        you={you}
        chat={msg.chat}
        kickVotes={msg.kickVotes}
        bandeau={bandeau}
        erreur={erreur}
        onAddAi={() => send({ t: 'addAi' })}
        onRemoveAi={() => send({ t: 'removeAi' })}
        onAiProfile={(seat, profile) => send({ t: 'aiProfile', seat, profile })}
        onStart={() => send({ t: 'start' })}
        onKick={seat => send({ t: 'kick', seat })}
        onSay={text => send({ t: 'chat', text })}
        onQuit={quitter}
        onAvatar={avatar => send({ t: 'avatar', avatar })}
      />
    );
  }

  // ----- partie -----
  const fil = (
    <Fil
      seats={seats}
      you={you}
      chat={msg.chat}
      kickVotes={msg.kickVotes}
      onSay={text => send({ t: 'chat', text })}
      onKick={seat => send({ t: 'kick', seat })}
      repliable
    />
  );
  const view: GameView | null = msg.view;
  if (!view || you === null) {
    return <LienPerime titre="Partie en cours" texte="Cette partie a déjà commencé : vous n'y êtes pas inscrit." bandeau={bandeau} enPlus={fil} />;
  }
  // défense ou contre en attente : le temps que tient le serveur (DuelCommun) ; absent avec un serveur d'avant le 30/11
  const reaction = msg.t === 'partie' && msg.reaction
    ? { leftMs: msg.reaction.leftMs, recu: recu.current, onOuverte: () => send({ t: 'reaction' }) } : null;
  return (
    <ReactionCtx.Provider value={reaction}>
      <Plateau
        V={view}
        viewer={you}
        ai={seats.map(s => s.kind === 'ai')}
        portraits={seats.map(s => s.avatar)}
        error={erreur}
        onAction={a => send({ t: 'act', action: a })}
        // animation en cours (ou fenêtre du rôle, de la nouvelle lune) : le serveur fait attendre ses IA
        onHold={on => send({ t: 'anim', on })}
        onActions={as => {
          file.current = as.slice(1);
          if (as[0]) send({ t: 'act', action: as[0] });
        }}
        // partie finie : on revient au salon (les mêmes places ; une nouvelle partie se lance du salon)
        onLeave={() => (msg.state === 'over' ? send({ t: 'retourSalon' }) : quitter())}
        quitLabel="Retour au salon"
        overlay={<>{bandeau}{fil}</>}
      />
    </ReactionCtx.Provider>
  );
}
