import { useState } from 'react';
import { SUITS, SUIT_SYMBOLS, RANKS } from '../gameLogic';
import Card from './Card';

export default function CallPartner({ isDeclarerView, declarerName, onCallCard, myHand }) {
  const [selectedSuit, setSelectedSuit] = useState(null);
  const [selectedRank, setSelectedRank] = useState(null);

  if (!isDeclarerView) {
    return (
      <div className="call-partner call-partner--waiting">
        <h2 className="phase-title">Calling Partner</h2>
        <div className="call-partner__waiting-box">
          <div className="call-partner__spinner" />
          <p>Waiting for <strong>{declarerName}</strong> to call a partner card...</p>
        </div>
      </div>
    );
  }

  const handleConfirm = () => {
    if (selectedSuit && selectedRank) {
      onCallCard({ suit: selectedSuit, rank: selectedRank });
    }
  };

  return (
    <div className="call-partner">
      <h2 className="phase-title">Call Your Secret Partner</h2>
      <p className="call-partner__desc">Choose a card. Whoever holds it becomes your secret partner!</p>

      <div className="call-partner__picker">
        <div className="call-partner__section">
          <label>Choose Suit</label>
          <div className="call-partner__suit-grid">
            {SUITS.map(s => (
              <button
                key={s}
                className={`call-partner__suit-btn call-partner__suit-btn--${s} ${selectedSuit === s ? 'call-partner__suit-btn--active' : ''}`}
                onClick={() => setSelectedSuit(s)}
              >
                <span className="call-partner__suit-symbol">{SUIT_SYMBOLS[s]}</span>
                <span className="call-partner__suit-name">{s}</span>
              </button>
            ))}
          </div>
        </div>

        {selectedSuit && (
          <div className="call-partner__section">
            <label>Choose Rank</label>
            <div className="call-partner__rank-grid">
              {[...RANKS].reverse().map(r => (
                <button
                  key={r}
                  className={`call-partner__rank-btn ${selectedRank === r ? 'call-partner__rank-btn--active' : ''}`}
                  onClick={() => setSelectedRank(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedSuit && selectedRank && (
          <div className="call-partner__preview">
            <p>You are calling:</p>
            <Card card={{ suit: selectedSuit, rank: selectedRank }} />
            <button className="btn btn--primary btn--large btn--glow" onClick={handleConfirm}>
              ✅ Confirm Partner Card
            </button>
          </div>
        )}
      </div>

      {/* Your hand reference */}
      <div className="call-partner__hand">
        <h3>Your Hand</h3>
        <div className="hand-row">
          {myHand && myHand.map(card => (
            <Card key={`${card.rank}_${card.suit}`} card={card} small />
          ))}
        </div>
      </div>
    </div>
  );
}
