// Choix du portrait (10 portraits), partagé par l'entrée du jeu et la page « Rejoindre la partie ».
import { PORTRAIT_COUNT, portraitSrc } from './portraits';

export function PortraitPicker({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  return (
    <fieldset className="en-ligne-portraits">
      <legend>Votre portrait</legend>
      <div>
        {Array.from({ length: PORTRAIT_COUNT }, (_, i) => (
          <button
            key={i}
            type="button"
            className={i === value ? 'on' : ''}
            aria-pressed={i === value}
            aria-label={`Portrait ${i + 1}`}
            onClick={() => onChange(i)}
          >
            <img src={portraitSrc(i)} alt="" />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
