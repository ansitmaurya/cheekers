/**
 * main.js
 * Master Application Controller for Checker by Ansit.
 * Standalone Client-Side Architecture optimized for 100% GitHub Pages deployment with zero backend dependencies!
 * Powered by pure JavaScript Checkers Game Engine & Minimax Alpha-Beta AI.
 */

document.addEventListener('DOMContentLoaded', () => {
    // =========================================================================
    // STATE & ENGINE INSTANCES
    // =========================================================================
    let game = new CheckersGameEngine(true);
    let ai = new CheckersClientAI('medium');
    let historySnapshots = [game.clone()];

    let gameMode = 'pve';           // 'pve', 'pvp', 'eve'
    let playerColor = 'red';        // 'red' or 'black'
    let aiDifficulty = 'medium';    // 'easy', 'medium', 'hard', 'master'
    let mandatoryJumps = true;
    let isAiThinking = false;
    let matchStartTime = Date.now();
    let moveCount = 0;
    let captureCount = 0;

    // AI vs AI Simulation Controls
    let isEvePlaying = false;
    let eveSpeedMs = 400;
    let eveLoopTimeout = null;

    // Timers
    let p1Seconds = 300; // 5 min
    let p2Seconds = 300;
    let timerInterval = null;

    // Initialize Board
    const board = new CheckersBoard('board-grid', (fromPos, toPos) => {
        handlePlayerMoveAttempt(fromPos, toPos);
    });

    // =========================================================================
    // UI ELEMENTS
    // =========================================================================
    const btnSound = document.getElementById('btn-sound');
    const btnTheme = document.getElementById('btn-theme');
    const themeMenu = document.getElementById('theme-menu');
    const btnOpenSettings = document.getElementById('btn-open-settings');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const btnCancelSettings = document.getElementById('btn-cancel-settings');
    const btnStartGame = document.getElementById('btn-start-game');
    const modalSettings = document.getElementById('modal-settings');

    const btnRules = document.getElementById('btn-rules');
    const btnCloseRules = document.getElementById('btn-close-rules');
    const btnGotRules = document.getElementById('btn-got-rules');
    const modalRules = document.getElementById('modal-rules');

    const modalGameover = document.getElementById('modal-gameover');
    const btnGameoverReview = document.getElementById('btn-gameover-review');
    const btnGameoverNewgame = document.getElementById('btn-gameover-newgame');

    const btnHint = document.getElementById('btn-hint');
    const btnUndo = document.getElementById('btn-undo');
    const btnRestart = document.getElementById('btn-restart');
    const btnFlip = document.getElementById('btn-flip');

    const statusBanner = document.getElementById('status-banner');
    const statusText = document.getElementById('status-text');
    const turnIndicatorDot = document.getElementById('turn-indicator-dot');
    const turnSpinner = document.getElementById('turn-spinner');
    const multiJumpAlert = document.getElementById('multi-jump-alert');

    // AI vs AI Controls
    const eveControls = document.getElementById('eve-controls');
    const btnEvePlayPause = document.getElementById('btn-eve-play-pause');
    const btnEveStep = document.getElementById('btn-eve-step');
    const eveSpeedButtons = document.querySelectorAll('.eve-speed-picker .speed-btn');

    // Quick Mode Tabs
    const modeTabs = document.querySelectorAll('.mode-tab');

    // HUD Cards
    const cardRed = document.getElementById('card-red');
    const cardBlack = document.getElementById('card-black');
    const p1Name = document.getElementById('p1-name');
    const p2Name = document.getElementById('p2-name');
    const p1Badge = document.getElementById('p1-badge');
    const p2DiffBadge = document.getElementById('p2-difficulty-badge');
    const p1PiecesCount = document.getElementById('p1-pieces-count');
    const p2PiecesCount = document.getElementById('p2-pieces-count');
    const p1KingsCount = document.getElementById('p1-kings-count');
    const p2KingsCount = document.getElementById('p2-kings-count');
    const p1CapturedPieces = document.getElementById('p1-captured-pieces');
    const p2CapturedPieces = document.getElementById('p2-captured-pieces');
    const p1TimerEl = document.getElementById('p1-timer');
    const p2TimerEl = document.getElementById('p2-timer');

    const moveCounter = document.getElementById('move-counter');
    const historyTbody = document.getElementById('history-tbody');
    const historyScrollArea = document.getElementById('history-scroll-area');

    const infoGameMode = document.getElementById('info-game-mode');
    const infoAiLevel = document.getElementById('info-ai-level');
    const infoMandatory = document.getElementById('info-mandatory');

    // =========================================================================
    // THEME & AUDIO MANAGEMENT
    // =========================================================================
    const savedTheme = localStorage.getItem('checkers_theme') || 'midnight';
    applyTheme(savedTheme);

    btnTheme.addEventListener('click', (e) => {
        e.stopPropagation();
        themeMenu.classList.toggle('open');
    });

    document.addEventListener('click', () => {
        themeMenu.classList.remove('open');
    });

    document.querySelectorAll('.theme-option').forEach(btn => {
        btn.addEventListener('click', () => {
            const theme = btn.dataset.theme;
            applyTheme(theme);
            localStorage.setItem('checkers_theme', theme);
            themeMenu.classList.remove('open');
        });
    });

    function applyTheme(theme) {
        document.body.className = `theme-${theme}`;
        document.querySelectorAll('.theme-option').forEach(b => {
            b.classList.toggle('active', b.dataset.theme === theme);
        });
    }

    // Audio Toggle
    btnSound.addEventListener('click', () => {
        const enabled = window.soundEngine.toggleSound();
        btnSound.innerHTML = enabled
            ? '<i class="fa-solid fa-volume-high"></i>'
            : '<i class="fa-solid fa-volume-xmark"></i>';
    });

    // Board Flip
    btnFlip.addEventListener('click', () => {
        board.toggleFlip();
    });

    // =========================================================================
    // QUICK MODE SWITCHER TABS
    // =========================================================================
    modeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const selectedMode = tab.dataset.mode;
            if (selectedMode === gameMode) return;

            gameMode = selectedMode;
            document.querySelectorAll('#mode-selector .radio-card').forEach(c => {
                c.classList.toggle('active', c.dataset.val === gameMode);
            });
            document.getElementById('group-difficulty').style.display = (gameMode === 'pvp') ? 'none' : 'flex';
            document.getElementById('group-player-side').style.display = (gameMode === 'eve') ? 'none' : 'flex';

            startNewGameSession();
        });
    });

    // =========================================================================
    // AI VS AI LIVE CONTROLS
    // =========================================================================
    if (btnEvePlayPause) {
        btnEvePlayPause.addEventListener('click', () => {
            if (isEvePlaying) {
                pauseEveBattle();
            } else {
                startEveBattle();
            }
        });
    }

    if (btnEveStep) {
        btnEveStep.addEventListener('click', () => {
            pauseEveBattle();
            triggerAiMove();
        });
    }

    eveSpeedButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            eveSpeedButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            eveSpeedMs = parseInt(btn.dataset.speed) || 400;
        });
    });

    function startEveBattle() {
        if (game.gameOver) return;
        isEvePlaying = true;
        btnEvePlayPause.className = 'btn btn-secondary btn-sm';
        btnEvePlayPause.innerHTML = '<i class="fa-solid fa-pause"></i> <span>Pause</span>';
        triggerAiMove();
    }

    function pauseEveBattle() {
        isEvePlaying = false;
        if (eveLoopTimeout) clearTimeout(eveLoopTimeout);
        btnEvePlayPause.className = 'btn btn-primary btn-sm';
        btnEvePlayPause.innerHTML = '<i class="fa-solid fa-play"></i> <span>Resume</span>';
    }

    // =========================================================================
    // MODALS HANDLING
    // =========================================================================
    btnOpenSettings.addEventListener('click', () => {
        modalSettings.classList.add('open');
    });

    [btnCloseSettings, btnCancelSettings].forEach(b => {
        b.addEventListener('click', () => modalSettings.classList.remove('open'));
    });

    btnRules.addEventListener('click', () => modalRules.classList.add('open'));
    [btnCloseRules, btnGotRules].forEach(b => {
        b.addEventListener('click', () => modalRules.classList.remove('open'));
    });

    btnGameoverReview.addEventListener('click', () => modalGameover.classList.remove('open'));
    btnGameoverNewgame.addEventListener('click', () => {
        modalGameover.classList.remove('open');
        modalSettings.classList.add('open');
    });

    // Modal Option Selectors
    document.querySelectorAll('#mode-selector .radio-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('#mode-selector .radio-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            const selectedMode = card.dataset.val;
            document.getElementById('group-difficulty').style.display = (selectedMode === 'pvp') ? 'none' : 'flex';
            document.getElementById('group-player-side').style.display = (selectedMode === 'eve') ? 'none' : 'flex';
        });
    });

    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    document.querySelectorAll('.side-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.side-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // =========================================================================
    // START NEW GAME
    // =========================================================================
    btnStartGame.addEventListener('click', () => {
        const activeModeCard = document.querySelector('#mode-selector .radio-card.active');
        const activeDiffBtn = document.querySelector('.diff-btn.active');
        const activeSideBtn = document.querySelector('.side-btn.active');
        const checkMandatory = document.getElementById('check-mandatory-jumps');

        gameMode = activeModeCard ? activeModeCard.dataset.val : 'pve';
        aiDifficulty = activeDiffBtn ? activeDiffBtn.dataset.diff : 'medium';
        playerColor = activeSideBtn ? activeSideBtn.dataset.side : 'red';
        mandatoryJumps = checkMandatory ? checkMandatory.checked : true;

        modalSettings.classList.remove('open');
        startNewGameSession();
    });

    btnRestart.addEventListener('click', () => {
        startNewGameSession();
    });

    function startNewGameSession() {
        if (eveLoopTimeout) clearTimeout(eveLoopTimeout);
        isEvePlaying = false;

        // Initialize pure client-side Game & AI
        game = new CheckersGameEngine(mandatoryJumps);
        ai = new CheckersClientAI(aiDifficulty);
        historySnapshots = [game.clone()];

        moveCount = 0;
        captureCount = 0;
        matchStartTime = Date.now();
        p1Seconds = 300;
        p2Seconds = 300;
        startTimer();

        // Auto flip if player plays Black in PvE
        if (gameMode === 'pve' && playerColor === 'black') {
            board.setFlipped(true);
        } else {
            board.setFlipped(false);
        }

        updateUI();

        // If AI goes first in PvE
        if (gameMode === 'pve' && playerColor === 'black' && game.turn === 'red') {
            triggerAiMove();
        } else if (gameMode === 'eve') {
            btnEvePlayPause.className = 'btn btn-primary btn-sm';
            btnEvePlayPause.innerHTML = '<i class="fa-solid fa-play"></i> <span>Start Battle</span>';
        }
    }

    // =========================================================================
    // MOVE EXECUTION (PLAYER & AI)
    // =========================================================================
    function handlePlayerMoveAttempt(fromPos, toPos) {
        if (isAiThinking || game.gameOver) return;
        if (gameMode === 'eve') return; // AI vs AI only

        // Check if move is allowed for player in PvE mode
        if (gameMode === 'pve' && game.turn !== playerColor) return;

        // Save snapshot before move if this is start of turn
        if (!game.activeJumpPiece) {
            historySnapshots.push(game.clone());
            if (historySnapshots.length > 100) historySnapshots.shift();
        }

        const res = game.makeStepMove(fromPos, toPos);
        if (!res.success) {
            window.soundEngine.playInvalidSound();
            return;
        }

        // Sound effects
        if (res.move.is_promotion) {
            window.soundEngine.playKingSound();
        } else if (res.move.captured && res.move.captured.length > 0) {
            window.soundEngine.playCaptureSound();
            captureCount += res.move.captured.length;
        } else {
            window.soundEngine.playMoveSound();
        }

        moveCount++;
        const lastMove = { from: res.move.from, to: res.move.to };
        updateUI(lastMove);

        if (res.game_over) {
            handleGameOver(res);
            return;
        }

        if (res.multi_jump_continuing) {
            return;
        }

        // Check if next turn belongs to AI in PvE mode
        if (gameMode === 'pve' && res.current_turn !== playerColor) {
            triggerAiMove();
        }
    }

    function triggerAiMove() {
        if (game.gameOver) return;
        isAiThinking = true;
        turnSpinner.style.display = 'inline-block';
        updateUI();

        let delay = (aiDifficulty === 'master') ? 350 : (aiDifficulty === 'hard' ? 250 : 180);
        if (gameMode === 'eve') {
            delay = eveSpeedMs;
        }

        setTimeout(() => {
            if (game.gameOver) {
                isAiThinking = false;
                turnSpinner.style.display = 'none';
                return;
            }

            historySnapshots.push(game.clone());
            if (historySnapshots.length > 100) historySnapshots.shift();

            const bestMove = ai.getBestMove(game, game.turn);
            isAiThinking = false;
            turnSpinner.style.display = 'none';

            if (bestMove) {
                const res = game.executeCompleteSequenceMove(bestMove);

                if (res.move.is_promotion) {
                    window.soundEngine.playKingSound();
                } else if (res.move.captured && res.move.captured.length > 0) {
                    window.soundEngine.playCaptureSound();
                    captureCount += res.move.captured.length;
                } else {
                    window.soundEngine.playMoveSound();
                }

                moveCount++;
                const lastMove = { from: res.move.from, to: res.move.to };
                updateUI(lastMove);

                if (res.game_over) {
                    handleGameOver(res);
                } else if (gameMode === 'eve' && isEvePlaying) {
                    eveLoopTimeout = setTimeout(() => triggerAiMove(), eveSpeedMs);
                }
            }
        }, delay);
    }

    // =========================================================================
    // HINT & UNDO
    // =========================================================================
    btnHint.addEventListener('click', () => {
        if (game.gameOver || isAiThinking) return;
        const strongAi = new CheckersClientAI('hard');
        const hintMove = strongAi.getBestMove(game, game.turn);
        if (hintMove) {
            board.showHint(hintMove);
        }
    });

    btnUndo.addEventListener('click', () => {
        if (isAiThinking) return;
        pauseEveBattle();

        if (historySnapshots.length <= 1) return;

        if (gameMode === 'pve' && historySnapshots.length >= 2) {
            historySnapshots.pop();
            const targetSnapshot = historySnapshots.pop();
            game = targetSnapshot.clone();
            historySnapshots.push(game.clone());
        } else {
            const targetSnapshot = historySnapshots.pop();
            game = targetSnapshot.clone();
            historySnapshots.push(game.clone());
        }

        updateUI();
    });

    // =========================================================================
    // TIMERS & CLOCK
    // =========================================================================
    function startTimer() {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            if (game && !game.gameOver && !isAiThinking) {
                if (game.turn === 'red') {
                    p1Seconds = Math.max(0, p1Seconds - 1);
                } else {
                    p2Seconds = Math.max(0, p2Seconds - 1);
                }
                updateTimerDisplays();
            }
        }, 1000);
    }

    function formatTime(totalSec) {
        const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
        const s = (totalSec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function updateTimerDisplays() {
        if (p1TimerEl) p1TimerEl.textContent = formatTime(p1Seconds);
        if (p2TimerEl) p2TimerEl.textContent = formatTime(p2Seconds);
    }

    // =========================================================================
    // UI SYNCHRONIZATION
    // =========================================================================
    function updateUI(lastMove = null) {
        if (!game) return;

        const state = game.getState();

        // Sync Quick Mode Tabs
        modeTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.mode === gameMode);
        });

        // AI vs AI Controller Visibility
        if (eveControls) {
            eveControls.style.display = (gameMode === 'eve') ? 'flex' : 'none';
        }

        // Interactive color for board clicks
        let interactiveColor = 'both';
        if (gameMode === 'pve') {
            interactiveColor = playerColor;
        } else if (gameMode === 'eve') {
            interactiveColor = null;
        }

        // Render Board
        board.render(
            state.board,
            state.legal_moves,
            state.turn,
            interactiveColor,
            state.active_jump_piece,
            lastMove
        );

        // Turn indicator & Active card
        const isRedTurn = state.turn === 'red';
        cardRed.classList.toggle('active-turn', isRedTurn);
        cardBlack.classList.toggle('active-turn', !isRedTurn);

        turnIndicatorDot.style.background = isRedTurn ? '#ef4444' : '#64748b';
        turnIndicatorDot.style.boxShadow = `0 0 10px ${isRedTurn ? '#ef4444' : '#64748b'}`;

        if (isAiThinking) {
            statusText.textContent = (gameMode === 'eve') ? 'AI thinking move...' : 'AI is calculating move...';
        } else if (state.game_over) {
            statusText.textContent = state.winner === 'draw' ? 'Game Drawn!' : `${state.winner.toUpperCase()} Won!`;
        } else {
            if (gameMode === 'pvp') {
                statusText.textContent = isRedTurn ? "Player 1 (Red)'s Turn" : "Player 2 (Black)'s Turn";
            } else if (gameMode === 'pve') {
                const isPlayerTurn = state.turn === playerColor;
                statusText.textContent = isPlayerTurn ? "Your Turn (Move Piece)" : "AI's Turn";
            } else {
                statusText.textContent = `${state.turn.toUpperCase()} Bot's Turn`;
            }
        }

        // Multi-jump alert
        if (state.active_jump_piece) {
            multiJumpAlert.style.display = 'flex';
        } else {
            multiJumpAlert.style.display = 'none';
        }

        // Piece counts & King tags
        const counts = state.piece_counts;
        if (counts) {
            p1PiecesCount.textContent = `${counts.red.total} Pieces`;
            p1KingsCount.textContent = `(${counts.red.kings} King${counts.red.kings === 1 ? '' : 's'})`;

            p2PiecesCount.textContent = `${counts.black.total} Pieces`;
            p2KingsCount.textContent = `(${counts.black.kings} King${counts.black.kings === 1 ? '' : 's'})`;

            const redCaptured = 12 - counts.red.total;
            const blackCaptured = 12 - counts.black.total;

            renderCapturedTray(p1CapturedPieces, blackCaptured, 'black');
            renderCapturedTray(p2CapturedPieces, redCaptured, 'red');
        }

        // Match Info Card
        const modeLabels = { pve: 'Player vs AI', pvp: 'Local 2-Player', eve: 'AI vs AI (Battle)' };
        infoGameMode.textContent = modeLabels[gameMode] || 'Checkers';
        infoAiLevel.textContent = (gameMode === 'pvp') ? 'Human vs Human' : `${aiDifficulty.toUpperCase()} (Minimax)`;
        infoMandatory.textContent = state.mandatory_jumps ? 'Mandatory' : 'Optional';
        infoMandatory.className = state.mandatory_jumps ? 'info-val highlight-green' : 'info-val';

        // Player Labels in Cards
        if (gameMode === 'pve') {
            p1Name.textContent = playerColor === 'red' ? 'You (Red)' : 'AI (Red)';
            p1Badge.textContent = playerColor === 'red' ? 'Human' : 'Bot';
            p2Name.textContent = playerColor === 'black' ? 'You (Black)' : 'AI (Black)';
            p2DiffBadge.textContent = aiDifficulty.toUpperCase();
        } else if (gameMode === 'pvp') {
            p1Name.textContent = 'Player 1 (Red)';
            p1Badge.textContent = 'Player 1';
            p2Name.textContent = 'Player 2 (Black)';
            p2DiffBadge.textContent = 'Player 2';
        } else {
            p1Name.textContent = 'Bot Alpha (Red)';
            p1Badge.textContent = 'AI 1';
            p2Name.textContent = 'Bot Omega (Black)';
            p2DiffBadge.textContent = aiDifficulty.toUpperCase();
        }

        // Move History Table
        renderMoveHistory(state.history);
    }

    function renderCapturedTray(container, count, color) {
        container.innerHTML = '';
        for (let i = 0; i < count; i++) {
            const piece = document.createElement('div');
            piece.className = `tray-mini-piece ${color}`;
            container.appendChild(piece);
        }
    }

    function renderMoveHistory(history) {
        if (!history || history.length === 0) {
            historyTbody.innerHTML = '<tr class="empty-history-placeholder"><td colspan="3">No moves made yet</td></tr>';
            moveCounter.textContent = '0 moves';
            return;
        }

        moveCounter.textContent = `${history.length} move${history.length === 1 ? '' : 's'}`;
        historyTbody.innerHTML = '';

        for (let i = 0; i < history.length; i += 2) {
            const tr = document.createElement('tr');
            const turnNum = Math.floor(i / 2) + 1;
            const redMove = history[i];
            const blackMove = history[i + 1];

            const formatMoveText = (m) => {
                if (!m) return '-';
                const [fr, fc] = m.from;
                const [tr, tc] = m.to;
                const colNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
                const fromStr = `${colNames[fc]}${8 - fr}`;
                const toStr = `${colNames[tc]}${8 - tr}`;
                const sep = (m.captured && m.captured.length > 0) ? 'x' : '-';
                let text = `${fromStr}${sep}${toStr}`;
                if (m.is_promotion) text += ' (K)';
                return text;
            };

            const numTd = document.createElement('td');
            numTd.textContent = `${turnNum}.`;
            tr.appendChild(numTd);

            const redTd = document.createElement('td');
            redTd.textContent = formatMoveText(redMove);
            if (redMove && redMove.captured && redMove.captured.length > 0) redTd.classList.add('history-move-jump');
            if (redMove && redMove.is_promotion) redTd.classList.add('history-move-king');
            tr.appendChild(redTd);

            const blackTd = document.createElement('td');
            blackTd.textContent = formatMoveText(blackMove);
            if (blackMove && blackMove.captured && blackMove.captured.length > 0) blackTd.classList.add('history-move-jump');
            if (blackMove && blackMove.is_promotion) blackTd.classList.add('history-move-king');
            tr.appendChild(blackTd);

            historyTbody.appendChild(tr);
        }

        historyScrollArea.scrollTop = historyScrollArea.scrollHeight;
    }

    // =========================================================================
    // GAME OVER & CELEBRATION
    // =========================================================================
    function handleGameOver(data) {
        if (timerInterval) clearInterval(timerInterval);
        pauseEveBattle();

        window.soundEngine.playVictorySound();
        board.triggerVictoryConfetti();

        const gameoverTitle = document.getElementById('gameover-title');
        const gameoverSubtitle = document.getElementById('gameover-subtitle');
        const statTotalMoves = document.getElementById('stat-total-moves');
        const statCaptures = document.getElementById('stat-captures');
        const statDuration = document.getElementById('stat-duration');

        if (data.winner === 'draw') {
            gameoverTitle.textContent = "It's a Draw!";
            gameoverSubtitle.textContent = data.win_reason || '40-move rule reached without captures';
        } else {
            gameoverTitle.textContent = `${data.winner.toUpperCase()} Wins!`;
            gameoverSubtitle.textContent = data.win_reason || `All opponent pieces captured`;
        }

        statTotalMoves.textContent = moveCount;
        statCaptures.textContent = captureCount;

        const durationSeconds = Math.floor((Date.now() - matchStartTime) / 1000);
        statDuration.textContent = formatTime(durationSeconds);

        setTimeout(() => {
            modalGameover.classList.add('open');
        }, 600);
    }

    // Initial Game Launch
    startNewGameSession();
});
