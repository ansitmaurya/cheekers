/**
 * src/components/SettingsModal.jsx
 * Custom Game Configuration Modal (Modes, AI Difficulty, Player Color, Mandatory Captures).
 */

const { useState, useEffect } = React;

export function SettingsModal({
    isOpen = false,
    onClose,
    onStartGame,
    currentSettings = {
        mode: 'pve',
        playerColor: 'red',
        aiDifficulty: 'medium',
        mandatoryJumps: true
    }
}) {
    const [mode, setMode] = useState(currentSettings.mode);
    const [playerColor, setPlayerColor] = useState(currentSettings.playerColor);
    const [difficulty, setDifficulty] = useState(currentSettings.aiDifficulty);
    const [mandatoryJumps, setMandatoryJumps] = useState(currentSettings.mandatoryJumps);

    useEffect(() => {
        if (isOpen) {
            setMode(currentSettings.mode);
            setPlayerColor(currentSettings.playerColor);
            setDifficulty(currentSettings.aiDifficulty);
            setMandatoryJumps(currentSettings.mandatoryJumps);
        }
    }, [isOpen, currentSettings]);

    const handleStart = () => {
        onStartGame({
            mode,
            playerColor,
            difficulty,
            mandatoryJumps
        });
        onClose();
    };

    return (
        <div className={`modal-backdrop ${isOpen ? 'open' : ''}`} id="modal-settings">
            <div className="modal-content glass-card modal-slide-in">
                <div className="modal-header">
                    <h2><i className="fa-solid fa-chess-board"></i> New Game Setup</h2>
                    <button className="modal-close" onClick={onClose} aria-label="Close Modal">&times;</button>
                </div>
                <div className="modal-body">
                    {/* Game Mode Selection */}
                    <div className="setting-group">
                        <label className="setting-label">Game Mode</label>
                        <div className="radio-cards-grid" id="mode-selector">
                            <div
                                className={`radio-card ${mode === 'pve' ? 'active' : ''}`}
                                onClick={() => setMode('pve')}
                            >
                                <i className="fa-solid fa-robot"></i>
                                <h4>vs AI Bot</h4>
                                <p>Challenge the Minimax AI</p>
                            </div>
                            <div
                                className={`radio-card ${mode === 'pvp' ? 'active' : ''}`}
                                onClick={() => setMode('pvp')}
                            >
                                <i className="fa-solid fa-user-group"></i>
                                <h4>Local 2-Player</h4>
                                <p>Pass & Play with a friend</p>
                            </div>
                            <div
                                className={`radio-card ${mode === 'eve' ? 'active' : ''}`}
                                onClick={() => setMode('eve')}
                            >
                                <i className="fa-solid fa-microchip"></i>
                                <h4>AI vs AI</h4>
                                <p>Watch two bots battle</p>
                            </div>
                        </div>
                    </div>

                    {/* AI Difficulty (visible if PvE or EvE) */}
                    {mode !== 'pvp' && (
                        <div className="setting-group" id="group-difficulty">
                            <label className="setting-label">AI Difficulty Level</label>
                            <div className="difficulty-buttons-grid">
                                {[
                                    { key: 'easy', title: 'Easy', desc: 'Casual • 2-ply' },
                                    { key: 'medium', title: 'Medium', desc: 'Tactical • 4-ply' },
                                    { key: 'hard', title: 'Hard', desc: 'Strategic • 5-ply' },
                                    { key: 'master', title: 'Master', desc: 'Deep Search • 6-ply' }
                                ].map(d => (
                                    <button
                                        key={d.key}
                                        className={`diff-btn ${difficulty === d.key ? 'active' : ''}`}
                                        onClick={() => setDifficulty(d.key)}
                                    >
                                        <span className="diff-title">{d.title}</span>
                                        <span className="diff-desc">{d.desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Player Side / Color Selection (visible in PvE) */}
                    {mode === 'pve' && (
                        <div className="setting-group" id="group-player-side">
                            <label className="setting-label">Play As</label>
                            <div className="side-selector-grid">
                                <button
                                    className={`side-btn ${playerColor === 'red' ? 'active' : ''}`}
                                    onClick={() => setPlayerColor('red')}
                                >
                                    <span className="piece-indicator piece-dot-red"></span>
                                    <span>Red (Moves 1st)</span>
                                </button>
                                <button
                                    className={`side-btn ${playerColor === 'black' ? 'active' : ''}`}
                                    onClick={() => setPlayerColor('black')}
                                >
                                    <span className="piece-indicator piece-dot-black"></span>
                                    <span>Black (Moves 2nd)</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Rules Configuration */}
                    <div className="setting-group">
                        <label className="setting-label">Rules Configuration</label>
                        <div className="toggle-option-row">
                            <div className="toggle-info">
                                <span className="toggle-title">Mandatory Captures (Jumping)</span>
                                <span className="toggle-desc">Official draughts rule: players must capture when available</span>
                            </div>
                            <label className="switch">
                                <input
                                    type="checkbox"
                                    id="check-mandatory-jumps"
                                    checked={mandatoryJumps}
                                    onChange={(e) => setMandatoryJumps(e.target.checked)}
                                />
                                <span className="slider"></span>
                            </label>
                        </div>
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                    <button className="btn btn-primary glow-button" onClick={handleStart}>
                        <i className="fa-solid fa-play"></i>
                        <span>Start Game</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.SettingsModal = SettingsModal;
}
