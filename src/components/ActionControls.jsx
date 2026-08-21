/**
 * src/components/ActionControls.jsx
 * Game action buttons (Hint, Undo, Restart, Flip) and the AI vs AI Battle Simulator Dock.
 */

export function ActionControls({
    gameMode = 'pve',
    onHint,
    onUndo,
    onRestart,
    onFlip,
    canUndo = false,
    canHint = true,
    isEvePlaying = false,
    onEvePlayPause,
    onEveStep,
    eveSpeedMs = 400,
    onEveSpeedChange,
    disabled = false
}) {
    const speeds = [
        { label: '0.5x', val: 800 },
        { label: '1x', val: 400 },
        { label: '2x', val: 150 },
        { label: 'Max', val: 30 }
    ];

    return (
        <div className="controls-wrapper">
            {/* Standard Action Grid */}
            <div className="action-buttons-grid">
                <button
                    id="btn-hint"
                    className="btn btn-secondary tooltip"
                    data-tooltip="Show Recommended Move"
                    onClick={onHint}
                    disabled={disabled || !canHint}
                >
                    <i className="fa-solid fa-lightbulb"></i>
                    <span>Hint</span>
                </button>
                <button
                    id="btn-undo"
                    className="btn btn-secondary tooltip"
                    data-tooltip="Undo Last Move"
                    onClick={onUndo}
                    disabled={disabled || !canUndo}
                >
                    <i className="fa-solid fa-arrow-rotate-left"></i>
                    <span>Undo</span>
                </button>
                <button
                    id="btn-restart"
                    className="btn btn-secondary tooltip"
                    data-tooltip="Restart Current Board"
                    onClick={onRestart}
                >
                    <i className="fa-solid fa-arrows-rotate"></i>
                    <span>Restart</span>
                </button>
                <button
                    id="btn-flip"
                    className="btn btn-secondary tooltip"
                    data-tooltip="Flip Board View"
                    onClick={onFlip}
                >
                    <i className="fa-solid fa-arrows-up-down"></i>
                    <span>Flip</span>
                </button>
            </div>

            {/* AI vs AI Live Simulation Control Bar */}
            {gameMode === 'eve' && (
                <div className="eve-controls-bar glass-card modal-slide-in" id="eve-controls">
                    <div className="eve-status-badge">
                        <i className="fa-solid fa-microchip"></i>
                        <span>AI Battle Simulator</span>
                    </div>
                    <div className="eve-actions">
                        <button
                            id="btn-eve-play-pause"
                            className="btn btn-primary btn-sm"
                            onClick={onEvePlayPause}
                        >
                            <i className={`fa-solid ${isEvePlaying ? 'fa-pause' : 'fa-play'}`}></i>
                            <span>{isEvePlaying ? 'Pause Battle' : 'Start Battle'}</span>
                        </button>
                        <button
                            id="btn-eve-step"
                            className="btn btn-secondary btn-sm"
                            title="Advance 1 AI Move"
                            onClick={onEveStep}
                            disabled={isEvePlaying}
                        >
                            <i className="fa-solid fa-forward-step"></i>
                            <span>Step</span>
                        </button>
                        <div className="eve-speed-picker">
                            <span className="speed-label">Speed:</span>
                            {speeds.map(s => (
                                <button
                                    key={s.label}
                                    className={`speed-btn ${eveSpeedMs === s.val ? 'active' : ''}`}
                                    onClick={() => onEveSpeedChange(s.val)}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.ActionControls = ActionControls;
}
