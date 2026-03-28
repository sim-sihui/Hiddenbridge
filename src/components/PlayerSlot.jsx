export default function PlayerSlot({ player, isYou, isActive, position }) {
  const initial = player?.name ? player.name[0].toUpperCase() : '?';

  return (
    <div className={`player-slot player-slot--${position} ${isActive ? 'player-slot--active' : ''} ${isYou ? 'player-slot--you' : ''}`}>
      <div className="player-slot__avatar">
        <span>{initial}</span>
        {player?.connected === false && <div className="player-slot__disconnected" title="Disconnected" />}
      </div>
      <div className="player-slot__name">
        {player?.name || 'Waiting...'}
        {isYou && <span className="player-slot__you-tag">(You)</span>}
      </div>
    </div>
  );
}
