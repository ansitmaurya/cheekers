/**
 * engine.js
 * Pure Client-Side Authoritative Checkers Engine for 8x8 American/English Draughts.
 * Enables 100% standalone GitHub Pages deployment with zero backend required.
 */

// Piece Constants
const EMPTY = 0;
const RED_MAN = 1;
const RED_KING = 2;
const BLACK_MAN = -1;
const BLACK_KING = -2;

const RED = 'red';
const BLACK = 'black';

// Move Direction vectors
const RED_FORWARD_DIRS = [[-1, -1], [-1, 1]];
const BLACK_FORWARD_DIRS = [[1, -1], [1, 1]];
const KING_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

function getPieceColor(piece) {
    if (piece === RED_MAN || piece === RED_KING) return RED;
    if (piece === BLACK_MAN || piece === BLACK_KING) return BLACK;
    return null;
}

function isKing(piece) {
    return piece === RED_KING || piece === BLACK_KING;
}

function isDarkSquare(r, c) {
    return (r + c) % 2 === 1 && r >= 0 && r < 8 && c >= 0 && c < 8;
}

class Move {
    constructor(fromPos, toPos, path = null, capturedPositions = null, isPromotion = false) {
        this.from = fromPos;
        this.to = toPos;
        this.path = path || [fromPos, toPos];
        this.captured = capturedPositions || [];
        this.is_promotion = isPromotion;
        this.is_jump = this.captured.length > 0;
        this.notation = this.getNotation();
    }

    getNotation() {
        const sep = this.is_jump ? 'x' : '-';
        return `(${this.from[0]},${this.from[1]})${sep}(${this.to[0]},${this.to[1]})`;
    }
}

class CheckersGameEngine {
    constructor(mandatoryJumps = true) {
        this.mandatoryJumps = mandatoryJumps;
        this.board = [];
        this.turn = RED;
        this.history = [];
        this.halfmoveClock = 0;
        this.gameOver = false;
        this.winner = null;
        this.winReason = null;
        this.activeJumpPiece = null;
        this.reset();
    }

    reset() {
        this.board = Array(8).fill(null).map(() => Array(8).fill(EMPTY));
        // Rows 0, 1, 2: Black pieces
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 8; c++) {
                if (isDarkSquare(r, c)) this.board[r][c] = BLACK_MAN;
            }
        }
        // Rows 5, 6, 7: Red pieces
        for (let r = 5; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (isDarkSquare(r, c)) this.board[r][c] = RED_MAN;
            }
        }
        this.turn = RED;
        this.history = [];
        this.halfmoveClock = 0;
        this.gameOver = false;
        this.winner = null;
        this.winReason = null;
        this.activeJumpPiece = null;
    }

    clone() {
        const g = new CheckersGameEngine(this.mandatoryJumps);
        g.board = this.board.map(row => [...row]);
        g.turn = this.turn;
        g.history = this.history.map(h => ({ ...h, from: [...h.from], to: [...h.to], captured: h.captured.map(c => [...c]) }));
        g.halfmoveClock = this.halfmoveClock;
        g.gameOver = this.gameOver;
        g.winner = this.winner;
        g.winReason = this.winReason;
        g.activeJumpPiece = this.activeJumpPiece ? [...this.activeJumpPiece] : null;
        return g;
    }

    getPiece(r, c) {
        if (r >= 0 && r < 8 && c >= 0 && c < 8) return this.board[r][c];
        return EMPTY;
    }

    getPieceCount() {
        let redMen = 0, redKings = 0, blackMen = 0, blackKings = 0;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = this.board[r][c];
                if (p === RED_MAN) redMen++;
                else if (p === RED_KING) redKings++;
                else if (p === BLACK_MAN) blackMen++;
                else if (p === BLACK_KING) blackKings++;
            }
        }
        return {
            red: { men: redMen, kings: redKings, total: redMen + redKings },
            black: { men: blackMen, kings: blackKings, total: blackMen + blackKings }
        };
    }

    getMoveDirections(piece) {
        if (piece === RED_MAN) return RED_FORWARD_DIRS;
        if (piece === BLACK_MAN) return BLACK_FORWARD_DIRS;
        if (isKing(piece)) return KING_DIRS;
        return [];
    }

    getAllJumpsForPiece(r, c, customBoard = null) {
        const b = customBoard || this.board;
        const piece = b[r][c];
        if (piece === EMPTY) return [];

        const color = getPieceColor(piece);
        const dirs = this.getMoveDirections(piece);
        const jumps = [];

        for (const [dr, dc] of dirs) {
            const midR = r + dr, midC = c + dc;
            const landR = r + 2 * dr, landC = c + 2 * dc;

            if (landR >= 0 && landR < 8 && landC >= 0 && landC < 8 && isDarkSquare(landR, landC)) {
                const midP = b[midR][midC];
                const landP = b[landR][landC];
                const midColor = getPieceColor(midP);

                if (midColor && midColor !== color && landP === EMPTY) {
                    const isPromo = (color === RED && landR === 0 && piece === RED_MAN) ||
                                    (color === BLACK && landR === 7 && piece === BLACK_MAN);
                    jumps.push(new Move(
                        [r, c],
                        [landR, landC],
                        [[r, c], [landR, landC]],
                        [[midR, midC]],
                        isPromo
                    ));
                }
            }
        }
        return jumps;
    }

    getAllJumpSequencesForPiece(r, c) {
        const piece = this.board[r][c];
        if (piece === EMPTY) return [];

        const color = getPieceColor(piece);
        const sequences = [];

        const dfs = (currR, currC, currPiece, currBoard, path, captured) => {
            const isPromo = (color === RED && currR === 0 && currPiece === RED_MAN) ||
                            (color === BLACK && currR === 7 && currPiece === BLACK_MAN);

            if (isPromo) {
                sequences.push(new Move([r, c], [currR, currC], [...path], [...captured], true));
                return;
            }

            const dirs = this.getMoveDirections(currPiece);
            let foundFurther = false;

            for (const [dr, dc] of dirs) {
                const midR = currR + dr, midC = currC + dc;
                const landR = currR + 2 * dr, landC = currC + 2 * dc;

                if (landR >= 0 && landR < 8 && landC >= 0 && landC < 8 && isDarkSquare(landR, landC)) {
                    const midP = currBoard[midR][midC];
                    const landP = currBoard[landR][landC];
                    const midCol = getPieceColor(midP);
                    const alreadyCaptured = captured.some(cap => cap[0] === midR && cap[1] === midC);

                    if (midCol && midCol !== color && !alreadyCaptured && landP === EMPTY) {
                        foundFurther = true;
                        const nextBoard = currBoard.map(row => [...row]);
                        nextBoard[currR][currC] = EMPTY;
                        nextBoard[midR][midC] = EMPTY;
                        nextBoard[landR][landC] = currPiece;

                        dfs(landR, landC, currPiece, nextBoard,
                            [...path, [landR, landC]],
                            [...captured, [midR, midC]]);
                    }
                }
            }

            if (!foundFurther && captured.length > 0) {
                sequences.push(new Move([r, c], [currR, currC], [...path], [...captured], false));
            }
        };

        dfs(r, c, piece, this.board, [[r, c]], []);
        return sequences;
    }

    getLegalMoves(color = null) {
        if (this.gameOver) return [];
        const turnColor = color || this.turn;

        if (this.activeJumpPiece) {
            const [r, c] = this.activeJumpPiece;
            return this.getAllJumpsForPiece(r, c);
        }

        const allJumps = [];
        const allSteps = [];

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (!isDarkSquare(r, c)) continue;
                const piece = this.board[r][c];
                if (getPieceColor(piece) !== turnColor) continue;

                const jumps = this.getAllJumpsForPiece(r, c);
                allJumps.push(...jumps);

                if (allJumps.length === 0 || !this.mandatoryJumps) {
                    const dirs = this.getMoveDirections(piece);
                    for (const [dr, dc] of dirs) {
                        const nr = r + dr, nc = c + dc;
                        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && isDarkSquare(nr, nc)) {
                            if (this.board[nr][nc] === EMPTY) {
                                const isPromo = (turnColor === RED && nr === 0 && piece === RED_MAN) ||
                                                (turnColor === BLACK && nr === 7 && piece === BLACK_MAN);
                                allSteps.push(new Move([r, c], [nr, nc], [[r, c], [nr, nc]], [], isPromo));
                            }
                        }
                    }
                }
            }
        }

        if (this.mandatoryJumps && allJumps.length > 0) {
            return allJumps;
        }
        return [...allJumps, ...allSteps];
    }

    getAllCompleteLegalMoves(color = null) {
        if (this.gameOver) return [];
        const turnColor = color || this.turn;

        const allJumps = [];
        const allSteps = [];

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (!isDarkSquare(r, c)) continue;
                const piece = this.board[r][c];
                if (getPieceColor(piece) !== turnColor) continue;

                const jumps = this.getAllJumpSequencesForPiece(r, c);
                allJumps.push(...jumps);

                const dirs = this.getMoveDirections(piece);
                for (const [dr, dc] of dirs) {
                    const nr = r + dr, nc = c + dc;
                    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && isDarkSquare(nr, nc)) {
                        if (this.board[nr][nc] === EMPTY) {
                            const isPromo = (turnColor === RED && nr === 0 && piece === RED_MAN) ||
                                            (turnColor === BLACK && nr === 7 && piece === BLACK_MAN);
                            allSteps.push(new Move([r, c], [nr, nc], [[r, c], [nr, nc]], [], isPromo));
                        }
                    }
                }
            }
        }

        if (this.mandatoryJumps && allJumps.length > 0) {
            return allJumps;
        }
        return [...allJumps, ...allSteps];
    }

    makeStepMove(fromPos, toPos) {
        if (this.gameOver) return { success: false, message: 'Game is already over' };

        const [fr, fc] = fromPos;
        const [tr, tc] = toPos;
        const piece = this.getPiece(fr, fc);
        const pieceColor = getPieceColor(piece);

        if (pieceColor !== this.turn) {
            return { success: false, message: `It is ${this.turn}'s turn` };
        }

        const legalMoves = this.getLegalMoves(this.turn);
        const match = legalMoves.find(m => m.from[0] === fr && m.from[1] === fc && m.to[0] === tr && m.to[1] === tc);

        if (!match) {
            const hasJump = legalMoves.some(m => m.is_jump);
            if (hasJump && Math.abs(fr - tr) === 1) {
                return { success: false, message: 'A jump is mandatory!' };
            }
            return { success: false, message: 'Illegal move' };
        }

        let isPromo = false;
        if (match.is_promotion) {
            this.board[tr][tc] = pieceColor === RED ? RED_KING : BLACK_KING;
            isPromo = true;
        } else {
            this.board[tr][tc] = piece;
        }

        this.board[fr][fc] = EMPTY;

        if (match.is_jump) {
            for (const [cr, cc] of match.captured) {
                this.board[cr][cc] = EMPTY;
            }
            this.halfmoveClock = 0;
        } else {
            this.halfmoveClock++;
        }

        let continueTurn = false;
        if (match.is_jump && !isPromo) {
            const furtherJumps = this.getAllJumpsForPiece(tr, tc);
            if (furtherJumps.length > 0) {
                continueTurn = true;
                this.activeJumpPiece = [tr, tc];
            }
        }

        const prevTurn = this.turn;
        if (!continueTurn) {
            this.activeJumpPiece = null;
            this.turn = this.turn === RED ? BLACK : RED;
        }

        const moveRecord = {
            from: [...fromPos],
            to: [...toPos],
            piece: piece,
            color: pieceColor,
            captured: match.captured.map(c => [...c]),
            is_promotion: isPromo,
            multi_jump_continuing: continueTurn,
            notation: match.getNotation()
        };
        this.history.push(moveRecord);

        this.checkGameStatus();

        return {
            success: true,
            move: moveRecord,
            multi_jump_continuing: continueTurn,
            active_jump_piece: this.activeJumpPiece ? [...this.activeJumpPiece] : null,
            current_turn: this.turn,
            previous_turn: prevTurn,
            game_over: this.gameOver,
            winner: this.winner,
            win_reason: this.winReason,
            piece_counts: this.getPieceCount(),
            board: this.board.map(r => [...r]),
            legal_moves: this.getLegalMoves(this.turn),
            history: [...this.history]
        };
    }

    executeCompleteSequenceMove(move) {
        if (this.gameOver) return { success: false, message: 'Game is already over' };

        const [fr, fc] = move.from;
        const [tr, tc] = move.to;
        const piece = this.getPiece(fr, fc);
        const pieceColor = getPieceColor(piece);

        this.board[fr][fc] = EMPTY;
        for (const [cr, cc] of move.captured) {
            this.board[cr][cc] = EMPTY;
        }

        const promoted = move.is_promotion ||
                         (pieceColor === RED && tr === 0 && piece === RED_MAN) ||
                         (pieceColor === BLACK && tr === 7 && piece === BLACK_MAN);

        this.board[tr][tc] = promoted ? (pieceColor === RED ? RED_KING : BLACK_KING) : piece;

        if (move.is_jump) {
            this.halfmoveClock = 0;
        } else {
            this.halfmoveClock++;
        }

        this.activeJumpPiece = null;
        const prevTurn = this.turn;
        this.turn = this.turn === RED ? BLACK : RED;

        const moveRecord = {
            from: [...move.from],
            to: [...move.to],
            path: move.path.map(p => [...p]),
            piece: piece,
            color: pieceColor,
            captured: move.captured.map(c => [...c]),
            is_promotion: promoted,
            multi_jump_continuing: false,
            notation: move.notation || move.getNotation()
        };
        this.history.push(moveRecord);

        this.checkGameStatus();

        return {
            success: true,
            move: moveRecord,
            current_turn: this.turn,
            previous_turn: prevTurn,
            game_over: this.gameOver,
            winner: this.winner,
            win_reason: this.winReason,
            piece_counts: this.getPieceCount(),
            board: this.board.map(r => [...r]),
            legal_moves: this.getLegalMoves(this.turn),
            history: [...this.history]
        };
    }

    checkGameStatus() {
        const counts = this.getPieceCount();
        if (counts.red.total === 0) {
            this.gameOver = true;
            this.winner = BLACK;
            this.winReason = 'All Red pieces captured';
            return;
        }
        if (counts.black.total === 0) {
            this.gameOver = true;
            this.winner = RED;
            this.winReason = 'All Black pieces captured';
            return;
        }

        const legal = this.getLegalMoves(this.turn);
        if (legal.length === 0) {
            this.gameOver = true;
            this.winner = this.turn === RED ? BLACK : RED;
            this.winReason = `${this.turn.toUpperCase()} has no legal moves remaining`;
            return;
        }

        if (this.halfmoveClock >= 80) {
            this.gameOver = true;
            this.winner = 'draw';
            this.winReason = 'Draw by 40-move rule without captures';
        }
    }

    getState() {
        return {
            board: this.board.map(r => [...r]),
            turn: this.turn,
            game_over: this.gameOver,
            winner: this.winner,
            win_reason: this.winReason,
            piece_counts: this.getPieceCount(),
            legal_moves: this.getLegalMoves(this.turn),
            active_jump_piece: this.activeJumpPiece ? [...this.activeJumpPiece] : null,
            history: [...this.history],
            mandatory_jumps: this.mandatoryJumps
        };
    }
}

// Attach to window
window.CheckersGameEngine = CheckersGameEngine;
window.Move = Move;
