/**
 * src/components/PlayerCard.jsx
 * Glassmorphic HUD player card displaying pieces count, kings, clock, and captured pieces tray.
 */

export function PlayerCard({
    color,
    name,
    badgeText,
    badgeClass = '',
    iconClass = 'fa-solid fa-user',
    pieceCount = 12,
    kingCount = 0,
    capturedPieces = [],
    capturedColor = 'black',
    timerSeconds = 300,
    isActiveTurn = false,
    cardId = ''
}) {
    const formatTime = (secs) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    return (
        <div
            className={`player-card glass-card ${isActiveTurn ? 'active-turn' : ''}`}
            id={cardId}
        >
            <div className="player-header">
                <div className={`player-avatar avatar-${color}`}>
                    <i className={iconClass}></i>
                </div>
                <div className="player-details">
                    <div className="player-name-row">
                        <span className="player-name">{name}</span>
                        {badgeText && (
                            <span className={`badge ${badgeClass}`}>{badgeText}</span>
                        )}
                    </div>
                    <div className="piece-count-row">
                        <span className={`piece-indicator piece-dot-${color}`}></span>
                        <span>{pieceCount} {pieceCount === 1 ? 'Piece' : 'Pieces'}</span>
                        <span className="king-count-tag">({kingCount} {kingCount === 1 ? 'King' : 'Kings'})</span>
                    </div>
                </div>
                <div className="timer-box">
                    {formatTime(timerSeconds)}
                </div>
            </div>

            {/* Captured Pieces Tray */}
            <div className="captured-tray" title={`Captured ${capturedColor} pieces`}>
                <span className="tray-label">Captured:</span>
                <div className="tray-pieces">
                    {capturedPieces.map((_, idx) => (
                        <div
                            key={idx}
                            className={`tray-mini-piece ${capturedColor}`}
                            title={`Captured ${capturedColor} piece`}
                        ></div>
                    ))}
                    {capturedPieces.length === 0 && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>None</span>
                    )}
                </div>
            </div>
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.PlayerCard = PlayerCard;
}
