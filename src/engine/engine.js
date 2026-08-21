/**
 * src/engine/engine.js
 * Authoritative Client-Side Checkers Engine for 8x8 American/English Draughts.
 * 100% standalone with zero backend dependencies.
 */

export const EMPTY = 0;
export const RED_MAN = 1;
export const RED_KING = 2;
export const BLACK_MAN = -1;
export const BLACK_KING = -2;

export const RED = 'red';
export const BLACK = 'black';

export const RED_FORWARD_DIRS = [[-1, -1], [-1, 1]];
export const BLACK_FORWARD_DIRS = [[1, -1], [1, 1]];
export const KING_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export function getPieceColor(piece) {
    if (piece === RED_MAN || piece === RED_KING) return RED;
    if (piece === BLACK_MAN || piece === BLACK_KING) return BLACK;
    return null;
}

export function isKing(piece) {
    return piece === RED_KING || piece === BLACK_KING;
}

export function isDarkSquare(r, c) {
    return (r + c) % 2 === 1 && r >= 0 && r < 8 && c >= 0 && c < 8;
}

export class Move {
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

export class CheckersGameEngine {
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
                    const isPromotion = (color === RED && landR === 0 && piece === RED_MAN) ||
                                        (color === BLACK && landR === 7 && piece === BLACK_MAN);
                    jumps.push(new Move([r, c], [landR, landC], [[r, c], [landR, landC]], [[midR, midC]], isPromotion));
                }
            }
        }
        return jumps;
    }

    getAllSimpleMovesForPiece(r, c) {
        const piece = this.board[r][c];
        if (piece === EMPTY) return [];

        const color = getPieceColor(piece);
        const dirs = this.getMoveDirections(piece);
        const moves = [];

        for (const [dr, dc] of dirs) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && isDarkSquare(nr, nc)) {
                if (this.board[nr][nc] === EMPTY) {
                    const isPromotion = (color === RED && nr === 0 && piece === RED_MAN) ||
                                        (color === BLACK && nr === 7 && piece === BLACK_MAN);
                    moves.push(new Move([r, c], [nr, nc], [[r, c], [nr, nc]], [], isPromotion));
                }
            }
        }
        return moves;
    }

    getLegalMoves(color = null) {
        if (this.gameOver) return [];
        const turnColor = color || this.turn;

        if (this.activeJumpPiece) {
            const [ar, ac] = this.activeJumpPiece;
            return this.getAllJumpsForPiece(ar, ac);
        }

        const allJumps = [];
        const allSimples = [];

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = this.board[r][c];
                if (p !== EMPTY && getPieceColor(p) === turnColor) {
                    const jumps = this.getAllJumpsForPiece(r, c);
                    if (jumps.length > 0) allJumps.push(...jumps);
                    if (allJumps.length === 0 || !this.mandatoryJumps) {
                        const simples = this.getAllSimpleMovesForPiece(r, c);
                        allSimples.push(...simples);
                    }
                }
            }
        }

        if (this.mandatoryJumps && allJumps.length > 0) {
            return allJumps;
        }
        return [...allJumps, ...allSimples];
    }

    getAllCompleteLegalMoves(color = null) {
        if (this.gameOver) return [];
        const turnColor = color || this.turn;

        if (this.activeJumpPiece) {
            const [ar, ac] = this.activeJumpPiece;
            const piece = this.board[ar][ac];
            return this._findJumpSequences(this.board, ar, ac, piece, [[ar, ac]], [], false);
        }

        const allJumpSequences = [];
        const allSimples = [];

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = this.board[r][c];
                if (p !== EMPTY && getPieceColor(p) === turnColor) {
                    const seqs = this._findJumpSequences(this.board, r, c, p, [[r, c]], [], false);
                    if (seqs.length > 0) allJumpSequences.push(...seqs);
                    if (allJumpSequences.length === 0 || !this.mandatoryJumps) {
                        const simples = this.getAllSimpleMovesForPiece(r, c);
                        allSimples.push(...simples);
                    }
                }
            }
        }

        if (this.mandatoryJumps && allJumpSequences.length > 0) {
            return allJumpSequences;
        }
        return [...allJumpSequences, ...allSimples];
    }

    _findJumpSequences(board, r, c, piece, currentPath, currentCaptured, promotedMidway) {
        const color = getPieceColor(piece);
        const dirs = this.getMoveDirections(piece);
        const sequences = [];

        for (const [dr, dc] of dirs) {
            const midR = r + dr, midC = c + dc;
            const landR = r + 2 * dr, landC = c + 2 * dc;

            if (landR >= 0 && landR < 8 && landC >= 0 && landC < 8 && isDarkSquare(landR, landC)) {
                const midP = board[midR][midC];
                const landP = board[landR][landC];
                const midColor = getPieceColor(midP);

                if (midColor && midColor !== color && landP === EMPTY) {
                    const alreadyCaptured = currentCaptured.some(([cr, cc]) => cr === midR && cc === midC);
                    if (!alreadyCaptured) {
                        let newPiece = piece;
                        let newlyPromoted = promotedMidway;

                        if (!isKing(piece) && !promotedMidway) {
                            if ((color === RED && landR === 0) || (color === BLACK && landR === 7)) {
                                newPiece = color === RED ? RED_KING : BLACK_KING;
                                newlyPromoted = true;
                            }
                        }

                        const nextBoard = board.map(row => [...row]);
                        nextBoard[r][c] = EMPTY;
                        nextBoard[midR][midC] = EMPTY;
                        nextBoard[landR][landC] = newPiece;

                        const nextCaptured = [...currentCaptured, [midR, midC]];
                        const nextPath = [...currentPath, [landR, landC]];

                        if (newlyPromoted && !promotedMidway) {
                            sequences.push(new Move(currentPath[0], [landR, landC], nextPath, nextCaptured, true));
                        } else {
                            const subSequences = this._findJumpSequences(nextBoard, landR, landC, newPiece, nextPath, nextCaptured, newlyPromoted);
                            if (subSequences.length > 0) {
                                sequences.push(...subSequences);
                            } else {
                                sequences.push(new Move(currentPath[0], [landR, landC], nextPath, nextCaptured, newlyPromoted));
                            }
                        }
                    }
                }
            }
        }
        return sequences;
    }

    makeStepMove(fromPos, toPos) {
        if (this.gameOver) return { success: false, message: 'Game is already over' };

        const [fr, fc] = fromPos;
        const [tr, tc] = toPos;
        const piece = this.getPiece(fr, fc);

        if (piece === EMPTY) return { success: false, message: 'No piece at source position' };
        if (getPieceColor(piece) !== this.turn) return { success: false, message: 'Not your turn' };

        const legalMoves = this.getLegalMoves(this.turn);
        const validMove = legalMoves.find(m => m.from[0] === fr && m.from[1] === fc && m.to[0] === tr && m.to[1] === tc);

        if (!validMove) return { success: false, message: 'Illegal move for current board position' };

        const color = this.turn;
        const isJump = validMove.is_jump;
        let isPromotion = false;

        this.board[fr][fc] = EMPTY;

        let endPiece = piece;
        if (!isKing(piece)) {
            if ((color === RED && tr === 0) || (color === BLACK && tr === 7)) {
                endPiece = color === RED ? RED_KING : BLACK_KING;
                isPromotion = true;
            }
        }
        this.board[tr][tc] = endPiece;

        const capturedPositions = [];
        if (isJump) {
            for (const [cr, cc] of validMove.captured) {
                this.board[cr][cc] = EMPTY;
                capturedPositions.push([cr, cc]);
            }
            this.halfmoveClock = 0;
        } else {
            this.halfmoveClock += 1;
        }

        let multiJumpContinuing = false;
        if (isJump && !isPromotion) {
            const furtherJumps = this.getAllJumpsForPiece(tr, tc);
            if (furtherJumps.length > 0) {
                multiJumpContinuing = true;
                this.activeJumpPiece = [tr, tc];
            }
        }

        if (!multiJumpContinuing) {
            this.activeJumpPiece = null;
            this.turn = (this.turn === RED) ? BLACK : RED;
        }

        this.history.push({
            notation: validMove.notation,
            from: fromPos,
            to: toPos,
            captured: capturedPositions,
            promotion: isPromotion,
            piece: endPiece,
            player: color
        });

        this._checkGameOver();

        return {
            success: true,
            move: validMove,
            is_promotion: isPromotion,
            is_jump: isJump,
            captured: capturedPositions,
            multi_jump_continuing: multiJumpContinuing,
            next_turn: this.turn,
            game_over: this.gameOver,
            winner: this.winner,
            win_reason: this.winReason
        };
    }

    executeCompleteSequenceMove(move) {
        if (this.gameOver) return { success: false, message: 'Game is over' };

        const [fr, fc] = move.from;
        const [tr, tc] = move.to;
        const piece = this.getPiece(fr, fc);
        const color = this.turn;

        this.board[fr][fc] = EMPTY;

        let endPiece = piece;
        let isPromotion = move.is_promotion;
        if (!isKing(piece)) {
            if ((color === RED && tr === 0) || (color === BLACK && tr === 7)) {
                endPiece = color === RED ? RED_KING : BLACK_KING;
                isPromotion = true;
            }
        }
        this.board[tr][tc] = endPiece;

        if (move.captured && move.captured.length > 0) {
            for (const [cr, cc] of move.captured) {
                this.board[cr][cc] = EMPTY;
            }
            this.halfmoveClock = 0;
        } else {
            this.halfmoveClock += 1;
        }

        this.activeJumpPiece = null;
        this.turn = (this.turn === RED) ? BLACK : RED;

        this.history.push({
            notation: move.notation,
            from: move.from,
            to: move.to,
            captured: move.captured || [],
            promotion: isPromotion,
            piece: endPiece,
            player: color
        });

        this._checkGameOver();

        return {
            success: true,
            move: move,
            is_promotion: isPromotion,
            is_jump: move.is_jump,
            captured: move.captured || [],
            multi_jump_continuing: false,
            next_turn: this.turn,
            game_over: this.gameOver,
            winner: this.winner,
            win_reason: this.winReason
        };
    }

    _checkGameOver() {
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

        const legalMoves = this.getLegalMoves(this.turn);
        if (legalMoves.length === 0) {
            this.gameOver = true;
            this.winner = (this.turn === RED) ? BLACK : RED;
            this.winReason = `No legal moves left for ${this.turn}`;
            return;
        }

        if (this.halfmoveClock >= 80) {
            this.gameOver = true;
            this.winner = 'draw';
            this.winReason = '40-move rule draw (no captures)';
        }
    }
}

// Global attachment for script compatibility
if (typeof window !== 'undefined') {
    window.CheckersGameEngine = CheckersGameEngine;
    window.Move = Move;
    window.RED = RED;
    window.BLACK = BLACK;
    window.EMPTY = EMPTY;
}
