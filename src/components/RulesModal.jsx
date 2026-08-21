/**
 * src/components/RulesModal.jsx
 * Interactive Checkers Rules and Guide modal.
 */

export function RulesModal({
    isOpen = false,
    onClose
}) {
    return (
        <div className={`modal-backdrop ${isOpen ? 'open' : ''}`} id="modal-rules">
            <div className="modal-content glass-card modal-slide-in rules-modal">
                <div className="modal-header">
                    <h2><i className="fa-solid fa-book-open"></i> Checkers Rules & Guide</h2>
                    <button className="modal-close" onClick={onClose} aria-label="Close Modal">&times;</button>
                </div>
                <div className="modal-body rules-content">
                    <div className="rule-section">
                        <h3><i className="fa-solid fa-chess-pawn"></i> Basic Movement</h3>
                        <p>Standard pieces (Men) move <strong>1 square diagonally forward</strong> onto an unoccupied dark square.</p>
                    </div>
                    <div className="rule-section">
                        <h3><i className="fa-solid fa-burst"></i> Capturing & Multi-Jumps</h3>
                        <p>You can capture an opponent piece by jumping diagonally over it into an adjacent empty square. If another jump is immediately available from that landing square, you must continue jumping (<strong>multi-jump</strong>) in the same turn!</p>
                    </div>
                    <div className="rule-section">
                        <h3><i className="fa-solid fa-crown"></i> King Promotion</h3>
                        <p>When a piece reaches the farthest opposite row (row 8 or 1), it is crowned a <strong>King</strong>. Kings can move and capture both <strong>forwards and backwards</strong> diagonally.</p>
                    </div>
                    <div className="rule-section">
                        <h3><i className="fa-solid fa-shield-halved"></i> Mandatory Captures</h3>
                        <p>When mandatory jumping is enabled, if any capture is possible on your turn, you must make a capture move.</p>
                    </div>
                    <div className="rule-section">
                        <h3><i className="fa-solid fa-trophy"></i> Winning the Game</h3>
                        <p>You win by capturing all opponent pieces, or by blocking your opponent so they have no legal moves remaining.</p>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="btn btn-primary" onClick={onClose}>
                        <i className="fa-solid fa-check"></i>
                        <span>Got It!</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.RulesModal = RulesModal;
}
