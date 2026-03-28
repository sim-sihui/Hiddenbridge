import { useState } from 'react';

export default function Lobby({ room, playerId, players, isHost, onCreateRoom, onJoinRoom, onStartGame }) {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [showInstructions, setShowInstructions] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState(room ? 'inRoom' : 'menu');

  const playerList = players ? Object.values(players) : [];
  const playerCount = playerList.length;

  const handleCreate = () => {
    if (!name.trim()) return;
    onCreateRoom(name.trim());
    setMode('inRoom');
  };

  const handleJoin = () => {
    if (!name.trim() || !joinCode.trim()) return;
    onJoinRoom(name.trim(), joinCode.trim().toUpperCase());
    setMode('inRoom');
  };

  const copyInvite = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${room}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="lobby">
      <div className="lobby__header">
        <h1 className="lobby__title">
          <span className="lobby__icon">🃏</span>
          Hidden Bridge
        </h1>
        <p className="lobby__subtitle">Secret Partner Card Game</p>
      </div>

      {mode === 'menu' && (
        <div className="lobby__menu">
          <div className="lobby__input-group">
            <label>Your Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter your name"
              maxLength={15}
              className="lobby__input"
            />
          </div>

          <div className="lobby__actions">
            <button className="btn btn--primary btn--large" onClick={handleCreate} disabled={!name.trim()}>
              Create Game
            </button>

            <div className="lobby__divider">
              <span>or</span>
            </div>

            <div className="lobby__join-row">
              <input
                type="text"
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Room Code"
                maxLength={5}
                className="lobby__input lobby__input--code"
              />
              <button className="btn btn--secondary" onClick={handleJoin} disabled={!name.trim() || !joinCode.trim()}>
                Join
              </button>
            </div>
          </div>

          <button className="btn btn--ghost" onClick={() => setShowInstructions(true)}>
            📖 How to Play
          </button>
        </div>
      )}

      {mode === 'inRoom' && (
        <div className="lobby__room">
          <div className="lobby__room-header">
            <div className="lobby__room-code">
              <span className="lobby__room-label">Room Code</span>
              <span className="lobby__room-value">{room}</span>
            </div>
            <button className="btn btn--secondary btn--small" onClick={copyInvite}>
              {copied ? '✅ Copied!' : '📋 Copy Invite'}
            </button>
          </div>

          <div className="lobby__players-section">
            <h3>Players ({playerCount}/4)</h3>
            <div className="lobby__player-grid">
              {[0, 1, 2, 3].map(i => {
                const p = playerList[i];
                return (
                  <div key={i} className={`lobby__player-card ${p ? 'lobby__player-card--filled' : ''}`}>
                    <div className="lobby__player-avatar">
                      {p ? p.name[0].toUpperCase() : '?'}
                    </div>
                    <span className="lobby__player-name">
                      {p ? p.name : 'Waiting...'}
                      {p && p.id === playerId && <small> (You)</small>}
                    </span>
                    {p && <div className="lobby__player-ready">✓</div>}
                  </div>
                );
              })}
            </div>
          </div>

          {isHost && (
            <button
              className="btn btn--primary btn--large btn--glow"
              onClick={onStartGame}
              disabled={playerCount < 4}
            >
              {playerCount < 4 ? `Waiting for ${4 - playerCount} more...` : '🚀 Start Game'}
            </button>
          )}

          {!isHost && (
            <p className="lobby__wait-text">Waiting for host to start the game...</p>
          )}
        </div>
      )}

      {showInstructions && (
        <div className="modal-overlay" onClick={() => setShowInstructions(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="modal__close" onClick={() => setShowInstructions(false)}>✕</button>
            <h2>How to Play Hidden Bridge</h2>
            <div className="modal__content">
              <div className="instruction-step">
                <span className="instruction-step__number">1</span>
                <div>
                  <h4>Deal</h4>
                  <p>52 cards are dealt equally — each player gets 13 cards. You can only see your own hand.</p>
                </div>
              </div>
              <div className="instruction-step">
                <span className="instruction-step__number">2</span>
                <div>
                  <h4>Bid</h4>
                  <p>Players take turns bidding a level (1–7) and suit (♣♦♥♠/NT). Bid higher or pass. 3 consecutive passes after a bid ends the auction.</p>
                </div>
              </div>
              <div className="instruction-step">
                <span className="instruction-step__number">3</span>
                <div>
                  <h4>Call Partner</h4>
                  <p>The bid winner secretly calls a card (e.g. Ace of Spades). Whoever holds that card becomes the <strong>secret partner</strong> — but nobody knows who!</p>
                </div>
              </div>
              <div className="instruction-step">
                <span className="instruction-step__number">4</span>
                <div>
                  <h4>Play Tricks</h4>
                  <p>Play 13 tricks. You must follow the led suit if able. Highest card of the led suit wins (or trump if applicable).</p>
                </div>
              </div>
              <div className="instruction-step">
                <span className="instruction-step__number">5</span>
                <div>
                  <h4>Reveal & Score</h4>
                  <p>Partnerships are revealed! The declarer's team needs <strong>6 + bid level</strong> tricks to win.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
