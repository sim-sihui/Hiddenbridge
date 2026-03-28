import { useState } from 'react';
import { SUIT_SYMBOLS, SUIT_ORDER, bidValue } from '../gameLogic';
import Card from './Card';

const BID_SUITS = ['clubs', 'diamonds', 'hearts', 'spades', 'notrump'];
const SUIT_LABELS = { ...SUIT_SYMBOLS, notrump: 'NT' };

export default function Bidding({ players, playerId, bids, currentBidder, myHand, onBid, onPass }) {
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [selectedSuit, setSelectedSuit] = useState('clubs');

  const playerOrder = Object.values(players).sort((a, b) => a.order - b.order);
  const isMyTurn = currentBidder === playerId;

  // Find current highest bid
  const highestBid = bids?.reduce((best, bid) => {
    if (bid.action === 'pass') return best;
    if (!best || bidValue(bid) > bidValue(best)) return bid;
    return best;
  }, null);

  const canSubmitBid = () => {
    if (!isMyTurn) return false;
    const newBid = { level: selectedLevel, suit: selectedSuit };
    if (!highestBid) return true;
    return bidValue(newBid) > bidValue(highestBid);
  };

  const handleBid = () => {
    if (!canSubmitBid()) return;
    onBid(selectedLevel, selectedSuit);
  };

  const getPlayerName = (pid) => {
    const p = players[pid];
    return p ? (p.id === playerId ? `${p.name} (You)` : p.name) : 'Unknown';
  };

  return (
    <div className="bidding">
      <h2 className="phase-title">Bidding Phase</h2>

      {/* Turn indicator */}
      <div className="bidding__turn">
        {isMyTurn ? (
          <span className="bidding__your-turn">🎯 Your Turn to Bid!</span>
        ) : (
          <span className="bidding__waiting">
            Waiting for <strong>{getPlayerName(currentBidder)}</strong>...
          </span>
        )}
      </div>

      {/* Player order - who sits where */}
      <div className="bidding__players">
        {playerOrder.map(p => (
          <div key={p.id} className={`bidding__player ${p.id === currentBidder ? 'bidding__player--active' : ''} ${p.id === playerId ? 'bidding__player--you' : ''}`}>
            <div className="bidding__player-avatar">{p.name[0].toUpperCase()}</div>
            <span>{p.name}</span>
            {p.id === playerId && <small>(You)</small>}
          </div>
        ))}
      </div>

      {/* Bid history */}
      <div className="bidding__history">
        <h3>Bid History</h3>
        {(!bids || bids.length === 0) ? (
          <p className="bidding__no-bids">No bids yet</p>
        ) : (
          <div className="bidding__bid-list">
            {bids.map((bid, i) => (
              <div key={i} className={`bidding__bid-entry ${bid.action === 'pass' ? 'bidding__bid-entry--pass' : ''}`}>
                <span className="bidding__bid-player">{getPlayerName(bid.playerId)}</span>
                <span className="bidding__bid-value">
                  {bid.action === 'pass' ? 'Pass' : `${bid.level} ${SUIT_LABELS[bid.suit]}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bid controls */}
      {isMyTurn && (
        <div className="bidding__controls">
          <div className="bidding__level-select">
            <label>Level</label>
            <div className="bidding__level-buttons">
              {[1, 2, 3, 4, 5, 6, 7].map(lvl => (
                <button
                  key={lvl}
                  className={`bidding__level-btn ${selectedLevel === lvl ? 'bidding__level-btn--active' : ''}`}
                  onClick={() => setSelectedLevel(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="bidding__suit-select">
            <label>Suit</label>
            <div className="bidding__suit-buttons">
              {BID_SUITS.map(s => (
                <button
                  key={s}
                  className={`bidding__suit-btn ${selectedSuit === s ? 'bidding__suit-btn--active' : ''} bidding__suit-btn--${s}`}
                  onClick={() => setSelectedSuit(s)}
                >
                  {SUIT_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          <div className="bidding__action-buttons">
            <button className="btn btn--primary" onClick={handleBid} disabled={!canSubmitBid()}>
              Bid {selectedLevel} {SUIT_LABELS[selectedSuit]}
            </button>
            <button className="btn btn--ghost" onClick={onPass}>
              Pass
            </button>
          </div>
        </div>
      )}

      {/* Your hand preview */}
      <div className="bidding__hand">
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
