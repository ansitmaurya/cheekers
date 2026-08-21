/**
 * src/components/GameOverModal.jsx
 * Game Over & Victory Celebration modal with telemetry stats and play-again action.
 */

export function GameOverModal({
    isOpen = false,
    onClose,
    onPlayAgain,
    winner = 'red',
    winReason = '',
    stats = {
        totalMoves: 0,
        captures: 0,
        duration: '00:00'
    }
}) {
    const isDraw = winner === 'draw';
    const winnerName = isDraw ? 'Match Drawn' : `${winner === 'red' ? 'Red' : 'Black'} Wins!`;

    return (
        <div className={`modal-backdrop ${isOpen ? 'open' : ''}`} id="modal-gameover">
            <div className="modal-content glass-card modal-slide-in gameover-modal text-center">
                <div className="victory-crown-animation" id="victory-icon-container">
                    <i className={`fa-solid ${isDraw ? 'fa-handshake' : 'fa-trophy'} trophy-glow`}></i>
                </div>
                <h2 id="gameover-title" className="gameover-title">{winnerName}</h2>
                <p id="gameover-subtitle" className="gameover-subtitle">{winReason || 'Match concluded.'}</p>

                <div className="gameover-stats-grid">
                    <div className="stat-box">
                        <span className="stat-number" id="stat-total-moves">{stats.totalMoves}</span>
                        <span className="stat-label">Total Moves</span>
                    </div>
                    <div className="stat-box">
                        <span className="stat-number" id="stat-captures">{stats.captures}</span>
                        <span className="stat-label">Captures</span>
                    </div>
                    <div className="stat-box">
                        <span className="stat-number" id="stat-duration">{stats.duration}</span>
                        <span className="stat-label">Duration</span>
                    </div>
                </div>

                <div className="modal-footer justify-center">
                    <button className="btn btn-secondary" onClick={onClose} id="btn-gameover-review">
                        Review Board
                    </button>
                    <button className="btn btn-primary glow-button" onClick={onPlayAgain} id="btn-gameover-newgame">
                        <i className="fa-solid fa-play"></i>
                        <span>Play Again</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.GameOverModal = GameOverModal;
}
