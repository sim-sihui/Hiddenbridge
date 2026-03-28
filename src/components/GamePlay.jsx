import { useState } from 'react';
import { SUIT_SYMBOLS, canPlayCard, cardId, cardsEqual } from '../gameLogic';
import Card from './Card';

export default function GamePlay({
  players, playerId, myHand, currentTrick, trickCounts,
  currentLeader, currentTurn, trumpSuit, calledCard,
  isSecretPartner, trickNumber, onPlayCard
}) {
  const [selectedCard, setSelectedCard] = useState(null);

  const isMyTurn = currentTurn === playerId;
  const ledSuit = currentTrick && currentTrick.length > 0 ? currentTrick[0].card.suit : null;
  const playerOrder = Object.values(players).sort((a, b) => a.order - b.order);

  const getPlayerName = (pid) => {
    const p = players[pid];
    return p ? p.name : 'Unknown';
  };

  const handleCardClick = (card) => {
    if (!isMyTurn) return;
    if (!canPlayCard(card, myHand, ledSuit)) return;
    setSelectedCard(prev => prev && cardsEqual(prev, card) ? null : card);
  };

  const handlePlayCard = () => {
    if (!selectedCard || !isMyTurn) return;
    onPlayCard(selectedCard);
    setSelectedCard(null);
  };

  // Position players around the table (bottom = you, then clockwise)
  const myIndex = playerOrder.findIndex(p => p.id === playerId);
  const tablePositions = ['bottom', 'left', 'top', 'right'];
  const orderedPlayers = [];
  for (let i = 0; i < 4; i++) {
    const idx = (myIndex + i) % 4;
    orderedPlayers.push({ ...playerOrder[idx], position: tablePositions[i] });
  }

  return (
    <div className="gameplay">
      {/* Secret partner banner */}
      {isSecretPartner && (
        <div className="gameplay__secret-banner">
          🤫 You are the secret partner!
        </div>
      )}

      {/* Trump & trick info */}
      <div className="gameplay__info-bar">
        <div className="gameplay__info-item">
          <span className="gameplay__info-label">Trump</span>
          <span className="gameplay__info-value">
            {trumpSuit === 'notrump' ? 'No Trump' : SUIT_SYMBOLS[trumpSuit]}
          </span>
        </div>
        <div className="gameplay__info-item">
          <span className="gameplay__info-label">Trick</span>
          <span className="gameplay__info-value">{trickNumber || 1}/13</span>
        </div>
      </div>

      {/* Game table */}
      <div className="gameplay__table">
        {/* Players around the table */}
        {orderedPlayers.map(p => (
          <div key={p.id} className={`gameplay__seat gameplay__seat--${p.position}`}>
            <div className={`gameplay__player-info ${p.id === currentTurn ? 'gameplay__player-info--active' : ''}`}>
              <div className="gameplay__player-avatar">{p.name[0].toUpperCase()}</div>
              <span className="gameplay__player-name">{p.id === playerId ? 'You' : p.name}</span>
              <span className="gameplay__trick-count">{trickCounts?.[p.id] || 0} tricks</span>
            </div>
          </div>
        ))}

        {/* Centre — played cards */}
        <div className="gameplay__center">
          {currentTrick && currentTrick.length > 0 ? (
            <div className="gameplay__trick-cards">
              {currentTrick.map((entry, i) => {
                const p = orderedPlayers.find(op => op.id === entry.playerId);
                return (
                  <div key={i} className={`gameplay__played-card gameplay__played-card--${p?.position || 'bottom'}`}>
                    <Card card={entry.card} small />
                    <span className="gameplay__played-by">{getPlayerName(entry.playerId)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="gameplay__center-empty">
              {isMyTurn ? 'Your lead!' : `${getPlayerName(currentTurn)}'s turn`}
            </div>
          )}
        </div>
      </div>

      {/* Turn indicator */}
      <div className="gameplay__turn-indicator">
        {isMyTurn ? (
          <span className="gameplay__your-turn">🎯 Your Turn — Select a card to play</span>
        ) : (
          <span className="gameplay__waiting-turn">Waiting for {getPlayerName(currentTurn)}...</span>
        )}
      </div>

      {/* Your hand */}
      <div className="gameplay__hand">
        <div className="hand-row hand-row--interactive">
          {myHand && myHand.map(card => {
            const playable = isMyTurn && canPlayCard(card, myHand, ledSuit);
            const isSelected = selectedCard && cardsEqual(selectedCard, card);
            return (
              <Card
                key={cardId(card)}
                card={card}
                onClick={() => handleCardClick(card)}
                disabled={!isMyTurn || !playable}
                selected={isSelected}
              />
            );
          })}
        </div>
        {selectedCard && isMyTurn && (
          <button className="btn btn--primary btn--glow gameplay__play-btn" onClick={handlePlayCard}>
            Play {selectedCard.rank}{SUIT_SYMBOLS[selectedCard.suit]}
          </button>
        )}
      </div>
    </div>
  );
}
