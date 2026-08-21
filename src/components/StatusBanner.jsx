/**
 * src/components/StatusBanner.jsx
 * Real-time match turn announcer with AI calculation spinner and multi-jump status.
 */

export function StatusBanner({
    turn = 'red',
    isAiThinking = false,
    gameOver = false,
    winner = null,
    winReason = '',
    multiJumpContinuing = false
}) {
    let title = `${turn === 'red' ? 'Red' : 'Black'}'s Turn`;
    let subtitle = 'Current Move';

    if (gameOver) {
        subtitle = 'Match Finished';
        if (winner === 'draw') {
            title = 'Match Drawn';
        } else {
            title = `${winner === 'red' ? 'Red' : 'Black'} Won!`;
        }
    } else if (isAiThinking) {
        subtitle = 'AI Engine';
        title = `${turn === 'red' ? 'Red' : 'Black'} is thinking...`;
    }

    return (
        <div className="status-banner-container">
            <div className="status-banner glass-card" id="status-banner">
                <div
                    className={`status-indicator-dot dot-${gameOver ? (winner || 'draw') : turn}`}
                    id="turn-indicator-dot"
                ></div>
                <div className="status-text-content">
                    <span className="status-subtitle">{subtitle}</span>
                    <span className="status-title" id="status-text">{title}</span>
                </div>
                {isAiThinking && (
                    <div className="turn-spinner" id="turn-spinner">
                        <i className="fa-solid fa-circle-notch fa-spin"></i>
                    </div>
                )}
            </div>

            {multiJumpContinuing && !gameOver && (
                <div className="multi-jump-banner" id="multi-jump-alert">
                    <i className="fa-solid fa-bolt"></i> Multi-Jump in progress! Continue jumping with the active piece.
                </div>
            )}
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.StatusBanner = StatusBanner;
}
