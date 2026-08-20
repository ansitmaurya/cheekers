/**
 * board.js
 * Visual board renderer, drag-and-drop & click interaction, piece movement animations, and particle effects.
 */

class CheckersBoard {
    constructor(containerId, onMoveAttempt) {
        this.container = document.getElementById(containerId);
        this.boardFrame = document.getElementById('board-frame');
        this.onMoveAttempt = onMoveAttempt; // Callback when player attempts a move

        this.boardState = []; // 8x8 matrix
        this.legalMoves = []; // Array of legal move objects
        this.selectedSquare = null; // [r, c]
        this.hintMove = null;
        this.lastMove = null; // { from: [r, c], to: [r, c] }
        this.activeJumpPiece = null;
        this.playerTurn = 'red';
        this.interactiveColor = 'red'; // Which color the user controls
        this.isFlipped = false;

        this.initGrid();
        this.initConfetti();
    }

    initGrid() {
        this.container.innerHTML = '';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const square = document.createElement('div');
                square.classList.add('board-square');
                const isDark = (r + c) % 2 === 1;
                square.classList.add(isDark ? 'dark-square' : 'light-square');
                square.dataset.row = r;
                square.dataset.col = c;

                // Click handler on square
                square.addEventListener('click', (e) => this.handleSquareClick(r, c, e));

                // Drag & Drop event listeners
                square.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                });

                square.addEventListener('drop', (e) => {
                    e.preventDefault();
                    const fromStr = e.dataTransfer.getData('text/plain');
                    if (fromStr) {
                        const [fr, fc] = fromStr.split(',').map(Number);
                        this.executeMove(fr, fc, r, c);
                    }
                });

                this.container.appendChild(square);
            }
        }
    }

    setFlipped(flipped) {
        this.isFlipped = flipped;
        if (this.boardFrame) {
            if (flipped) {
                this.boardFrame.classList.add('flipped');
            } else {
                this.boardFrame.classList.remove('flipped');
            }
        }
    }

    toggleFlip() {
        this.setFlipped(!this.isFlipped);
    }

    render(boardState, legalMoves = [], playerTurn = 'red', interactiveColor = null, activeJumpPiece = null, lastMove = null) {
        this.boardState = boardState;
        this.legalMoves = legalMoves;
        this.playerTurn = playerTurn;
        this.interactiveColor = interactiveColor;
        this.activeJumpPiece = activeJumpPiece;
        if (lastMove) this.lastMove = lastMove;

        const squares = this.container.querySelectorAll('.board-square');
        squares.forEach(sq => {
            const r = parseInt(sq.dataset.row);
            const c = parseInt(sq.dataset.col);
            const pieceVal = boardState[r][c];

            // Reset highlight classes
            sq.className = 'board-square ' + ((r + c) % 2 === 1 ? 'dark-square' : 'light-square');
            sq.innerHTML = '';

            // Apply last move highlight
            if (this.lastMove) {
                if ((this.lastMove.from[0] === r && this.lastMove.from[1] === c) ||
                    (this.lastMove.to[0] === r && this.lastMove.to[1] === c)) {
                    sq.classList.add('last-move-square');
                }
            }

            // Apply selected origin highlight
            if (this.selectedSquare && this.selectedSquare[0] === r && this.selectedSquare[1] === c) {
                sq.classList.add('selected-origin');
            }

            // Apply valid destination targets
            if (this.selectedSquare) {
                const validDest = this.getValidDestsForSquare(this.selectedSquare[0], this.selectedSquare[1]);
                const matchDest = validDest.find(d => d.to[0] === r && d.to[1] === c);
                if (matchDest) {
                    if (matchDest.is_jump) {
                        sq.classList.add('jump-target');
                    } else {
                        sq.classList.add('valid-target');
                    }
                }
            }

            // Apply hint target
            if (this.hintMove && this.hintMove.to[0] === r && this.hintMove.to[1] === c) {
                sq.classList.add('hint-target');
            }

            // Render Piece if present
            if (pieceVal !== 0) {
                const pieceEl = this.createPieceElement(pieceVal, r, c);
                sq.appendChild(pieceEl);
            }
        });
    }

    createPieceElement(pieceVal, r, c) {
        const piece = document.createElement('div');
        piece.classList.add('checker-piece');
        const isRed = pieceVal > 0;
        const isKing = Math.abs(pieceVal) === 2;
        const pieceColor = isRed ? 'red' : 'black';

        piece.classList.add(isRed ? 'red-piece' : 'black-piece');
        if (isKing) {
            piece.classList.add('is-king');
            piece.innerHTML = '<i class="fa-solid fa-crown king-crown-icon"></i>';
        }

        // Selection & Movability
        const isCurrentTurnPiece = pieceColor === this.playerTurn;
        const isAllowedUserPiece = !this.interactiveColor || pieceColor === this.interactiveColor || this.interactiveColor === 'both';
        const hasLegalMove = this.legalMoves.some(m => m.from[0] === r && m.from[1] === c);

        if (isCurrentTurnPiece && isAllowedUserPiece && hasLegalMove) {
            piece.classList.add('piece-selectable');
            piece.setAttribute('draggable', 'true');

            // If mandatory jump piece, add pulse
            const isJumpAvailable = this.legalMoves.some(m => m.from[0] === r && m.from[1] === c && m.is_jump);
            if (isJumpAvailable) {
                piece.classList.add('piece-mandatory-jump');
            }

            // Drag Start
            piece.addEventListener('dragstart', (e) => {
                this.selectSquare(r, c);
                piece.classList.add('dragging');
                e.dataTransfer.setData('text/plain', `${r},${c}`);
            });

            // Drag End
            piece.addEventListener('dragend', () => {
                piece.classList.remove('dragging');
            });
        }

        if (this.selectedSquare && this.selectedSquare[0] === r && this.selectedSquare[1] === c) {
            piece.classList.add('piece-selected');
        }

        return piece;
    }

    getValidDestsForSquare(r, c) {
        return this.legalMoves.filter(m => m.from[0] === r && m.from[1] === c);
    }

    handleSquareClick(r, c, e) {
        const pieceVal = this.boardState[r][c];
        const pieceColor = pieceVal > 0 ? 'red' : (pieceVal < 0 ? 'black' : null);

        // If clicking on an already selected square, deselect
        if (this.selectedSquare && this.selectedSquare[0] === r && this.selectedSquare[1] === c) {
            this.selectedSquare = null;
            this.hintMove = null;
            this.render(this.boardState, this.legalMoves, this.playerTurn, this.interactiveColor, this.activeJumpPiece);
            return;
        }

        // If a piece is already selected, and user clicks a target square
        if (this.selectedSquare) {
            const [fr, fc] = this.selectedSquare;
            const validDests = this.getValidDestsForSquare(fr, fc);
            const isTarget = validDests.some(m => m.to[0] === r && m.to[1] === c);

            if (isTarget) {
                this.executeMove(fr, fc, r, c);
                return;
            }
        }

        // Check if user clicked their own selectable piece
        const isCurrentTurnPiece = pieceColor === this.playerTurn;
        const isAllowedUserPiece = !this.interactiveColor || pieceColor === this.interactiveColor || this.interactiveColor === 'both';
        const hasLegalMove = this.legalMoves.some(m => m.from[0] === r && m.from[1] === c);

        if (isCurrentTurnPiece && isAllowedUserPiece && hasLegalMove) {
            this.selectSquare(r, c);
        } else {
            // Clicked an invalid square or opponent piece
            if (pieceVal !== 0 && (!isCurrentTurnPiece || !isAllowedUserPiece)) {
                window.soundEngine.playInvalidSound();
            }
            this.selectedSquare = null;
            this.render(this.boardState, this.legalMoves, this.playerTurn, this.interactiveColor, this.activeJumpPiece);
        }
    }

    selectSquare(r, c) {
        this.selectedSquare = [r, c];
        this.hintMove = null;
        this.render(this.boardState, this.legalMoves, this.playerTurn, this.interactiveColor, this.activeJumpPiece);
    }

    executeMove(fr, fc, tr, tc) {
        this.selectedSquare = null;
        this.hintMove = null;
        if (this.onMoveAttempt) {
            this.onMoveAttempt([fr, fc], [tr, tc]);
        }
    }

    showHint(hintMove) {
        this.hintMove = hintMove;
        this.selectedSquare = [hintMove.from[0], hintMove.from[1]];
        this.render(this.boardState, this.legalMoves, this.playerTurn, this.interactiveColor, this.activeJumpPiece);
    }

    /* ==========================================================================
       CONFETTI CELEBRATION ENGINE
       ========================================================================== */
    initConfetti() {
        this.confettiCanvas = document.getElementById('confetti-canvas');
        if (!this.confettiCanvas) return;
        this.confettiCtx = this.confettiCanvas.getContext('2d');
        this.particles = [];
        this.animatingConfetti = false;

        const resize = () => {
            this.confettiCanvas.width = window.innerWidth;
            this.confettiCanvas.height = window.innerHeight;
        };
        window.addEventListener('resize', resize);
        resize();
    }

    triggerVictoryConfetti() {
        if (!this.confettiCanvas) return;
        this.particles = [];
        const colors = ['#f59e0b', '#ef4444', '#10b981', '#6366f1', '#ec4899', '#38bdf8', '#fbbf24'];

        for (let i = 0; i < 150; i++) {
            this.particles.push({
                x: window.innerWidth / 2,
                y: window.innerHeight / 2,
                w: Math.random() * 10 + 6,
                h: Math.random() * 6 + 4,
                vx: (Math.random() - 0.5) * 22,
                vy: (Math.random() - 0.8) * 22,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * 360,
                rotationSpeed: (Math.random() - 0.5) * 10,
                alpha: 1,
                decay: Math.random() * 0.006 + 0.004
            });
        }

        if (!this.animatingConfetti) {
            this.animatingConfetti = true;
            this.renderConfetti();
        }
    }

    renderConfetti() {
        if (!this.animatingConfetti || !this.confettiCtx) return;

        this.confettiCtx.clearRect(0, 0, this.confettiCanvas.width, this.confettiCanvas.height);

        let activeParticles = 0;
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.35; // gravity
            p.vx *= 0.98; // air resistance
            p.rotation += p.rotationSpeed;
            p.alpha -= p.decay;

            if (p.alpha > 0) {
                activeParticles++;
                this.confettiCtx.save();
                this.confettiCtx.translate(p.x, p.y);
                this.confettiCtx.rotate((p.rotation * Math.PI) / 180);
                this.confettiCtx.globalAlpha = Math.max(0, p.alpha);
                this.confettiCtx.fillStyle = p.color;
                this.confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                this.confettiCtx.restore();
            }
        });

        if (activeParticles > 0) {
            requestAnimationFrame(() => this.renderConfetti());
        } else {
            this.animatingConfetti = false;
            this.confettiCtx.clearRect(0, 0, this.confettiCanvas.width, this.confettiCanvas.height);
        }
    }
}
