/**
 * src/App.jsx
 * Master React Application orchestrator for Checkers by Ansit.
 * Integrates Game Engine, AI, Procedural Audio, Confetti, and all UI Components.
 */

const { useState, useEffect, useRef, useCallback } = React;

export function App() {
    // -------------------------------------------------------------------------
    // Core Engine Instances & Game Configuration
    // -------------------------------------------------------------------------
    const [gameEngine, setGameEngine] = useState(() => new window.CheckersGameEngine(true));
    const [aiEngine, setAiEngine] = useState(() => new window.CheckersClientAI('medium'));

    const [gameMode, setGameMode] = useState('pve');           // 'pve', 'pvp', 'eve'
    const [playerColor, setPlayerColor] = useState('red');       // 'red', 'black' (Human in PvE)
    const [aiDifficulty, setAiDifficulty] = useState('medium');  // 'easy', 'medium', 'hard', 'master'
    const [mandatoryJumps, setMandatoryJumps] = useState(true);

    // -------------------------------------------------------------------------
    // Dynamic Game State
    // -------------------------------------------------------------------------
    const [board, setBoard] = useState(() => gameEngine.board.map(r => [...r]));
    const [turn, setTurn] = useState('red');
    const [legalMoves, setLegalMoves] = useState(() => gameEngine.getLegalMoves('red'));
    const [selectedPos, setSelectedPos] = useState(null);
    const [lastMove, setLastMove] = useState(null);
    const [hintMove, setHintMove] = useState(null);
    const [activeJumpPiece, setActiveJumpPiece] = useState(null);
    const [history, setHistory] = useState([]);
    const [historySnapshots, setHistorySnapshots] = useState([gameEngine.clone()]);

    const [gameOver, setGameOver] = useState(false);
    const [winner, setWinner] = useState(null);
    const [winReason, setWinReason] = useState('');

    // -------------------------------------------------------------------------
    // Customization & Settings
    // -------------------------------------------------------------------------
    const [currentTheme, setCurrentTheme] = useState('midnight');
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [isFlipped, setIsFlipped] = useState(false);

    // -------------------------------------------------------------------------
    // EvE AI Battle Simulation Controls
    // -------------------------------------------------------------------------
    const [isEvePlaying, setIsEvePlaying] = useState(false);
    const [eveSpeedMs, setEveSpeedMs] = useState(400);

    // -------------------------------------------------------------------------
    // Clocks & Telemetry
    // -------------------------------------------------------------------------
    const [p1Seconds, setP1Seconds] = useState(300);
    const [p2Seconds, setP2Seconds] = useState(300);
    const [matchStartTime, setMatchStartTime] = useState(Date.now());
    const [isAiThinking, setIsAiThinking] = useState(false);

    // -------------------------------------------------------------------------
    // Modals
    // -------------------------------------------------------------------------
    const [rulesOpen, setRulesOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [gameOverOpen, setGameOverOpen] = useState(false);

    const eveTimeoutRef = useRef(null);
    const timerIntervalRef = useRef(null);

    // Synchronize Theme Class on Body
    useEffect(() => {
        document.body.className = `theme-${currentTheme}`;
    }, [currentTheme]);

    // Sync Game State Helper
    const syncGameState = useCallback((engine) => {
        setBoard(engine.board.map(r => [...r]));
        setTurn(engine.turn);
        setLegalMoves(engine.getLegalMoves(engine.turn));
        setActiveJumpPiece(engine.activeJumpPiece ? [...engine.activeJumpPiece] : null);
        setHistory([...engine.history]);
        setGameOver(engine.gameOver);
        setWinner(engine.winner);
        setWinReason(engine.winReason || '');
    }, []);

    // Initialize New Game
    const startNewGame = useCallback((config = {}) => {
        const mode = config.mode || gameMode;
        const pColor = config.playerColor || playerColor;
        const diff = config.difficulty || aiDifficulty;
        const mand = config.mandatoryJumps !== undefined ? config.mandatoryJumps : mandatoryJumps;

        if (eveTimeoutRef.current) clearTimeout(eveTimeoutRef.current);
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        setIsEvePlaying(false);
        setIsAiThinking(false);

        const newEngine = new window.CheckersGameEngine(mand);
        const newAi = new window.CheckersClientAI(diff);

        setGameEngine(newEngine);
        setAiEngine(newAi);
        setGameMode(mode);
        setPlayerColor(pColor);
        setAiDifficulty(diff);
        setMandatoryJumps(mand);

        setSelectedPos(null);
        setLastMove(null);
        setHintMove(null);
        setHistorySnapshots([newEngine.clone()]);
        setP1Seconds(300);
        setP2Seconds(300);
        setMatchStartTime(Date.now());
        setGameOverOpen(false);

        if (mode === 'pve') {
            setIsFlipped(pColor === 'black');
        }

        syncGameState(newEngine);

        if (mode === 'pve' && pColor === 'black') {
            setIsAiThinking(true);
            setTimeout(() => {
                const move = newAi.getBestMove(newEngine, 'red');
                if (move) {
                    executeMoveComplete(newEngine, move);
                }
                setIsAiThinking(false);
            }, 500);
        }
    }, [gameMode, playerColor, aiDifficulty, mandatoryJumps, syncGameState]);

    // Chess Clocks Interval
    useEffect(() => {
        if (gameOver || gameMode === 'eve') {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            return;
        }

        timerIntervalRef.current = setInterval(() => {
            if (turn === 'red') {
                setP1Seconds(prev => Math.max(0, prev - 1));
            } else {
                setP2Seconds(prev => Math.max(0, prev - 1));
            }
        }, 1000);

        return () => {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        };
    }, [turn, gameOver, gameMode]);

    // Sound & Victory Triggers
    const handleMoveEffects = useCallback((res) => {
        if (!soundEnabled || !window.soundEngine) return;
        if (res.is_promotion) {
            window.soundEngine.playKingSound();
        } else if (res.is_jump) {
            window.soundEngine.playCaptureSound();
        } else {
            window.soundEngine.playMoveSound();
        }
    }, [soundEnabled]);

    const handleGameOverEffects = useCallback((winColor, reason) => {
        if (soundEnabled && window.soundEngine) {
            window.soundEngine.playVictorySound();
        }
        if (winColor !== 'draw' && window.confettiCelebration) {
            window.confettiCelebration.start(4500);
        }
        setTimeout(() => {
            setGameOverOpen(true);
        }, 600);
    }, [soundEnabled]);

    const executeMoveComplete = useCallback((engine, move) => {
        const snapshot = engine.clone();
        const res = engine.executeCompleteSequenceMove(move);

        if (res.success) {
            handleMoveEffects(res);
            setHistorySnapshots(prev => [...prev.slice(-99), snapshot]);
            setLastMove({ from: move.from, to: move.to });
            setHintMove(null);
            setSelectedPos(null);
            syncGameState(engine);

            if (res.game_over) {
                handleGameOverEffects(res.winner, res.win_reason);
            }
        }
    }, [handleMoveEffects, handleGameOverEffects, syncGameState]);

    const executeStepMove = useCallback((engine, fromPos, toPos) => {
        const isStartOfTurn = engine.activeJumpPiece === null;
        let snapshot = null;
        if (isStartOfTurn) {
            snapshot = engine.clone();
        }

        const res = engine.makeStepMove(fromPos, toPos);

        if (res.success) {
            handleMoveEffects(res);
            if (snapshot) {
                setHistorySnapshots(prev => [...prev.slice(-99), snapshot]);
            }
            setLastMove({ from: fromPos, to: toPos });
            setHintMove(null);

            if (res.multi_jump_continuing) {
                setSelectedPos([toPos[0], toPos[1]]);
            } else {
                setSelectedPos(null);
            }

            syncGameState(engine);

            if (res.game_over) {
                handleGameOverEffects(res.winner, res.win_reason);
                return;
            }

            // If in PvE mode and turn switched to AI
            if (gameMode === 'pve' && !res.multi_jump_continuing) {
                const aiColor = playerColor === 'red' ? 'black' : 'red';
                if (res.next_turn === aiColor) {
                    setIsAiThinking(true);
                    setTimeout(() => {
                        const aiMove = aiEngine.getBestMove(engine, aiColor);
                        if (aiMove) {
                            executeMoveComplete(engine, aiMove);
                        }
                        setIsAiThinking(false);
                    }, 400);
                }
            }
        } else {
            if (soundEnabled && window.soundEngine) {
                window.soundEngine.playInvalidSound();
            }
        }
    }, [aiEngine, gameMode, playerColor, soundEnabled, handleMoveEffects, handleGameOverEffects, executeMoveComplete, syncGameState]);

    const handlePlayerMoveAttempt = (fromPos, toPos) => {
        if (gameOver || isAiThinking || gameMode === 'eve') return;
        if (gameMode === 'pve' && turn !== playerColor) return;
        executeStepMove(gameEngine, fromPos, toPos);
    };

    // AI vs AI Simulation Loop
    useEffect(() => {
        if (gameMode !== 'eve' || !isEvePlaying || gameOver) {
            if (eveTimeoutRef.current) clearTimeout(eveTimeoutRef.current);
            return;
        }

        eveTimeoutRef.current = setTimeout(() => {
            const currentTurn = gameEngine.turn;
            const bestMove = aiEngine.getBestMove(gameEngine, currentTurn);

            if (bestMove) {
                executeMoveComplete(gameEngine, bestMove);
            } else {
                setIsEvePlaying(false);
            }
        }, eveSpeedMs);

        return () => {
            if (eveTimeoutRef.current) clearTimeout(eveTimeoutRef.current);
        };
    }, [gameMode, isEvePlaying, turn, gameOver, eveSpeedMs, gameEngine, aiEngine, executeMoveComplete]);

    const handleEveStep = () => {
        if (gameMode !== 'eve' || gameOver || isAiThinking) return;
        const currentTurn = gameEngine.turn;
        const bestMove = aiEngine.getBestMove(gameEngine, currentTurn);
        if (bestMove) {
            executeMoveComplete(gameEngine, bestMove);
        }
    };

    const handleHint = () => {
        if (gameOver || isAiThinking) return;
        const hintAi = new window.CheckersClientAI('hard');
        const best = hintAi.getBestMove(gameEngine, turn);
        if (best) {
            setHintMove({
                from: best.from,
                to: best.to,
                path: best.path
            });
            setSelectedPos([best.from[0], best.from[1]]);
        }
    };

    const handleUndo = () => {
        if (historySnapshots.length <= 1 || isAiThinking) return;

        let snapshots = [...historySnapshots];
        let targetSnapshot = null;

        if (gameMode === 'pve' && snapshots.length >= 3) {
            snapshots.pop();
            targetSnapshot = snapshots.pop();
        } else {
            targetSnapshot = snapshots.pop();
        }

        if (targetSnapshot) {
            const restored = targetSnapshot.clone();
            setGameEngine(restored);
            setHistorySnapshots(snapshots);
            setSelectedPos(null);
            setLastMove(null);
            setHintMove(null);
            syncGameState(restored);
        }
    };

    const handleToggleSound = () => {
        if (window.soundEngine) {
            const state = window.soundEngine.toggleSound();
            setSoundEnabled(state);
        } else {
            setSoundEnabled(prev => !prev);
        }
    };

    const pieceCounts = gameEngine.getPieceCount();
    const capturedBlackCount = Math.max(0, 12 - pieceCounts.black.total);
    const capturedRedCount = Math.max(0, 12 - pieceCounts.red.total);

    const capturedByRed = Array(capturedBlackCount).fill({ isKing: false });
    const capturedByBlack = Array(capturedRedCount).fill({ isKing: false });

    const elapsedSeconds = Math.floor((Date.now() - matchStartTime) / 1000);
    const durationFormatted = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:${String(elapsedSeconds % 60).padStart(2, '0')}`;

    const p1Name = gameMode === 'pve'
        ? (playerColor === 'red' ? 'Red (You)' : 'Red (AI Bot)')
        : gameMode === 'pvp'
        ? 'Player 1 (Red)'
        : 'Bot Alpha (Red)';

    const p2Name = gameMode === 'pve'
        ? (playerColor === 'black' ? 'Black (You)' : 'Black (AI Bot)')
        : gameMode === 'pvp'
        ? 'Player 2 (Black)'
        : 'Bot Omega (Black)';

    const p1Badge = gameMode === 'pve'
        ? (playerColor === 'red' ? 'Player 1' : aiDifficulty)
        : (gameMode === 'pvp' ? 'Player 1' : 'Minimax');

    const p2Badge = gameMode === 'pve'
        ? (playerColor === 'black' ? 'Player 2' : aiDifficulty)
        : (gameMode === 'pvp' ? 'Player 2' : 'Minimax');

    const p1Icon = (gameMode === 'pve' && playerColor === 'red') || gameMode === 'pvp'
        ? 'fa-solid fa-user'
        : 'fa-solid fa-robot';

    const p2Icon = (gameMode === 'pve' && playerColor === 'black') || gameMode === 'pvp'
        ? 'fa-solid fa-user'
        : 'fa-solid fa-robot';

    return (
        <div className="app-container">
            <window.Header
                gameMode={gameMode}
                onSelectMode={(mode) => startNewGame({ mode })}
                currentTheme={currentTheme}
                onSelectTheme={setCurrentTheme}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                onOpenRules={() => setRulesOpen(true)}
                onOpenSettings={() => setSettingsOpen(true)}
            />

            <main className="game-layout">
                <section className="game-sidebar left-sidebar">
                    <window.PlayerCard
                        color="black"
                        name={p2Name}
                        badgeText={p2Badge}
                        badgeClass="badge-black"
                        iconClass={p2Icon}
                        pieceCount={pieceCounts.black.total}
                        kingCount={pieceCounts.black.kings}
                        capturedPieces={capturedByBlack}
                        capturedColor="red"
                        timerSeconds={p2Seconds}
                        isActiveTurn={turn === 'black' && !gameOver}
                        cardId="card-black"
                    />

                    <window.StatusBanner
                        turn={turn}
                        isAiThinking={isAiThinking}
                        gameOver={gameOver}
                        winner={winner}
                        winReason={winReason}
                        multiJumpContinuing={!!activeJumpPiece}
                    />

                    <window.PlayerCard
                        color="red"
                        name={p1Name}
                        badgeText={p1Badge}
                        badgeClass="badge-player"
                        iconClass={p1Icon}
                        pieceCount={pieceCounts.red.total}
                        kingCount={pieceCounts.red.kings}
                        capturedPieces={capturedByRed}
                        capturedColor="black"
                        timerSeconds={p1Seconds}
                        isActiveTurn={turn === 'red' && !gameOver}
                        cardId="card-red"
                    />

                    <window.ActionControls
                        gameMode={gameMode}
                        onHint={handleHint}
                        onUndo={handleUndo}
                        onRestart={() => startNewGame()}
                        onFlip={() => setIsFlipped(prev => !prev)}
                        canUndo={historySnapshots.length > 1 && !isAiThinking && !gameOver}
                        canHint={!isAiThinking && !gameOver}
                        isEvePlaying={isEvePlaying}
                        onEvePlayPause={() => setIsEvePlaying(prev => !prev)}
                        onEveStep={handleEveStep}
                        eveSpeedMs={eveSpeedMs}
                        onEveSpeedChange={setEveSpeedMs}
                        disabled={isAiThinking}
                    />
                </section>

                <section className="game-arena">
                    <window.Board
                        board={board}
                        turn={turn}
                        legalMoves={legalMoves}
                        selectedPos={selectedPos}
                        onSelectSquare={setSelectedPos}
                        onMove={handlePlayerMoveAttempt}
                        lastMove={lastMove}
                        hintMove={hintMove}
                        isFlipped={isFlipped}
                        activeJumpPiece={activeJumpPiece}
                        disabled={isAiThinking || (gameMode === 'pve' && turn !== playerColor) || gameMode === 'eve'}
                    />
                </section>

                <section className="game-sidebar right-sidebar">
                    <window.MoveHistory
                        history={history}
                        gameMode={gameMode}
                        aiDifficulty={aiDifficulty}
                        mandatoryJumps={mandatoryJumps}
                    />
                </section>
            </main>

            <window.SettingsModal
                isOpen={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                onStartGame={startNewGame}
                currentSettings={{
                    mode: gameMode,
                    playerColor,
                    aiDifficulty,
                    mandatoryJumps
                }}
            />

            <window.RulesModal
                isOpen={rulesOpen}
                onClose={() => setRulesOpen(false)}
            />

            <window.GameOverModal
                isOpen={gameOverOpen}
                onClose={() => setGameOverOpen(false)}
                onPlayAgain={() => startNewGame()}
                winner={winner}
                winReason={winReason}
                stats={{
                    totalMoves: history.length,
                    captures: capturedBlackCount + capturedRedCount,
                    duration: durationFormatted
                }}
            />
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.App = App;
}
