/**
 * src/components/MoveHistory.jsx
 * Move ledger table with standard draughts notation, auto-scrolling, and match telemetry card.
 */

const { useEffect, useRef } = React;

export function MoveHistory({
    history = [],
    gameMode = 'pve',
    aiDifficulty = 'medium',
    mandatoryJumps = true
}) {
    const scrollRef = useRef(null);

    // Group moves into rounds (Red move, Black move)
    const rounds = [];
    for (let i = 0; i < history.length; i += 2) {
        rounds.push({
            roundNumber: Math.floor(i / 2) + 1,
            redMove: history[i] || null,
            blackMove: history[i + 1] || null
        });
    }

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [history.length]);

    const modeLabel = gameMode === 'pve' ? 'Player vs AI' : gameMode === 'pvp' ? 'Local 2-Player' : 'AI vs AI';
    const diffLabel = aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1);

    const copyHistory = () => {
        if (history.length === 0) return;
        const text = rounds.map(r => {
            const red = r.redMove ? r.redMove.notation : '';
            const black = r.blackMove ? r.blackMove.notation : '';
            return `${r.roundNumber}. ${red} ${black}`;
        }).join('\n');

        navigator.clipboard?.writeText(text).then(() => {
            alert('Move history copied to clipboard!');
        }).catch(() => {});
    };

    return (
        <div className="history-sidebar-container">
            {/* Move History Card */}
            <div className="history-card glass-card">
                <div className="history-header">
                    <div className="section-title">
                        <i className="fa-solid fa-list-ol"></i>
                        <span>Move History</span>
                    </div>
                    <div className="history-actions-row">
                        <span className="move-count-badge" id="move-counter">
                            {history.length} {history.length === 1 ? 'move' : 'moves'}
                        </span>
                        {history.length > 0 && (
                            <button
                                className="icon-btn tooltip"
                                style={{ width: '28px', height: '28px', fontSize: '0.8rem' }}
                                data-tooltip="Copy Move Log"
                                onClick={copyHistory}
                                aria-label="Copy History"
                            >
                                <i className="fa-solid fa-copy"></i>
                            </button>
                        )}
                    </div>
                </div>

                <div className="history-table-container" ref={scrollRef} id="history-scroll-area">
                    <table className="history-table" id="history-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Red</th>
                                <th>Black</th>
                            </tr>
                        </thead>
                        <tbody id="history-tbody">
                            {rounds.length === 0 ? (
                                <tr className="empty-history-placeholder">
                                    <td colSpan="3">No moves made yet</td>
                                </tr>
                            ) : (
                                rounds.map(r => (
                                    <tr key={r.roundNumber} className="history-row">
                                        <td>{r.roundNumber}</td>
                                        <td className={r.redMove?.captured?.length ? 'history-move-jump' : (r.redMove?.promotion ? 'history-move-king' : '')}>
                                            {r.redMove ? (
                                                <span>
                                                    {r.redMove.notation}
                                                    {r.redMove.promotion && ' 👑'}
                                                </span>
                                            ) : '-'}
                                        </td>
                                        <td className={r.blackMove?.captured?.length ? 'history-move-jump' : (r.blackMove?.promotion ? 'history-move-king' : '')}>
                                            {r.blackMove ? (
                                                <span>
                                                    {r.blackMove.notation}
                                                    {r.blackMove.promotion && ' 👑'}
                                                </span>
                                            ) : '-'}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Match Info Card */}
            <div className="match-info-card glass-card">
                <div className="info-row">
                    <span className="info-label"><i className="fa-solid fa-gamepad"></i> Mode:</span>
                    <span className="info-val" id="info-game-mode">{modeLabel}</span>
                </div>
                <div className="info-row">
                    <span className="info-label"><i className="fa-solid fa-brain"></i> AI Engine:</span>
                    <span className="info-val" id="info-ai-level">
                        {gameMode === 'pvp' ? 'Human vs Human' : `${diffLabel} (Minimax α-β)`}
                    </span>
                </div>
                <div className="info-row">
                    <span className="info-label"><i className="fa-solid fa-shield-halved"></i> Captures:</span>
                    <span className={`info-val ${mandatoryJumps ? 'highlight-green' : ''}`} id="info-mandatory">
                        {mandatoryJumps ? 'Mandatory' : 'Optional'}
                    </span>
                </div>
            </div>
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.MoveHistory = MoveHistory;
}
