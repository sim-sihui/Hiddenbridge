import { SUIT_SYMBOLS, suitColor } from '../gameLogic';
import './Card.css';

export default function Card({ card, onClick, disabled, selected, small, faceDown }) {
  if (faceDown) {
    return <div className="card card--facedown" />;
  }

  const color = suitColor(card.suit);
  const symbol = SUIT_SYMBOLS[card.suit];

  return (
    <div
      className={`card card--${color} ${selected ? 'card--selected' : ''} ${disabled ? 'card--disabled' : ''} ${small ? 'card--small' : ''}`}
      onClick={disabled ? undefined : onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick && !disabled ? 0 : undefined}
    >
      <div className="card__corner card__corner--top">
        <span className="card__rank">{card.rank}</span>
        <span className="card__suit">{symbol}</span>
      </div>
      <div className="card__center">
        <span className="card__suit-large">{symbol}</span>
      </div>
      <div className="card__corner card__corner--bottom">
        <span className="card__rank">{card.rank}</span>
        <span className="card__suit">{symbol}</span>
      </div>
    </div>
  );
}
