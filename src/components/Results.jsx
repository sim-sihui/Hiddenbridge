import { SUIT_SYMBOLS } from '../gameLogic';

export default function Results({
  players, declarerTeam, defenderTeam, declarerTricks, defenderTricks,
  contract, bidMet, calledCard, declarerId, partnerId, onNewGame
}) {
  const getPlayerName = (pid) => {
    const p = players[pid];
    return p ? p.name : 'Unknown';
  };

  const requiredTricks = 6 + (contract?.level || 0);

  return (
    <div className="results">
      <h2 className="results__title">
        {bidMet ? '🎉 Contract Made!' : '💥 Contract Defeated!'}
      </h2>

      <div className="results__contract">
        <span>Contract: {contract?.level} {contract?.suit === 'notrump' ? 'NT' : SUIT_SYMBOLS[contract?.suit]}</span>
        <span>Need: {requiredTricks} tricks</span>
      </div>

      <div className="results__reveal">
        <div className="results__team results__team--declarer">
          <h3>{bidMet ? '🏆 Winners' : 'Declarer Team'}</h3>
          <div className="results__team-badge results__team-badge--declarer">
            <div className="results__team-members">
              {declarerTeam?.map(pid => (
                <div key={pid} className="results__member">
                  <div className="results__member-avatar">{getPlayerName(pid)[0].toUpperCase()}</div>
                  <span>{getPlayerName(pid)}</span>
                  {pid === declarerId && <span className="results__role">Declarer</span>}
                  {pid === partnerId && <span className="results__role results__role--partner">Secret Partner 🤫</span>}
                </div>
              ))}
            </div>
            <div className="results__tricks-count">{declarerTricks} tricks</div>
          </div>
        </div>

        <div className="results__vs">VS</div>

        <div className="results__team results__team--defender">
          <h3>{!bidMet ? '🏆 Winners' : 'Defenders'}</h3>
          <div className="results__team-badge results__team-badge--defender">
            <div className="results__team-members">
              {defenderTeam?.map(pid => (
                <div key={pid} className="results__member">
                  <div className="results__member-avatar">{getPlayerName(pid)[0].toUpperCase()}</div>
                  <span>{getPlayerName(pid)}</span>
                </div>
              ))}
            </div>
            <div className="results__tricks-count">{defenderTricks} tricks</div>
          </div>
        </div>
      </div>

      <div className="results__called-card">
        <p>Called Card: <strong>{calledCard?.rank} {SUIT_SYMBOLS[calledCard?.suit]}</strong></p>
      </div>

      <button className="btn btn--primary btn--large btn--glow" onClick={onNewGame}>
        🔄 New Game
      </button>
    </div>
  );
}
