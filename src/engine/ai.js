/**
 * src/engine/ai.js
 * Client-Side Minimax AI with Alpha-Beta Pruning, Positional Bonus Matrix, and Depth Configurations.
 */

import { RED, BLACK, RED_MAN, RED_KING, BLACK_MAN, BLACK_KING, getPieceColor, isKing } from './engine.js';

export const AI_MAN_VALUE = 100;
export const AI_KING_VALUE = 180;

export const AI_CENTER_SQUARES = {
    '3,2': 15, '3,4': 15, '4,3': 15, '4,5': 15,
    '2,3': 10, '2,5': 10, '5,2': 10, '5,4': 10
};

export function evaluateBoardJS(game, perspective) {
    if (game.gameOver) {
        if (game.winner === perspective) return 100000;
        if (game.winner === 'draw') return 0;
        return -100000;
    }

    let score = 0;
    const board = game.board;
    let redPieces = 0, blackPieces = 0;
    let redKings = 0, blackKings = 0;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece === 0) continue;

            const color = getPieceColor(piece);
            const king = isKing(piece);
            const posBonus = AI_CENTER_SQUARES[`${r},${c}`] || 0;

            let backRankBonus = 0;
            if (piece === RED_MAN && r === 7) backRankBonus = 20;
            else if (piece === BLACK_MAN && r === 0) backRankBonus = 20;

            let advancementBonus = 0;
            if (piece === RED_MAN) {
                advancementBonus = (7 - r) * 5;
                redPieces++;
            } else if (piece === RED_KING) {
                redKings++;
                redPieces++;
            } else if (piece === BLACK_MAN) {
                advancementBonus = r * 5;
                blackPieces++;
            } else if (piece === BLACK_KING) {
                blackKings++;
                blackPieces++;
            }

            const edgeBonus = (c === 0 || c === 7) ? 5 : 0;
            const pieceScore = (king ? AI_KING_VALUE : AI_MAN_VALUE) + posBonus + backRankBonus + advancementBonus + edgeBonus;

            if (color === RED) score += pieceScore;
            else score -= pieceScore;
        }
    }

    const redMoves = game.getLegalMoves(RED).length;
    const blackMoves = game.getLegalMoves(BLACK).length;
    score += (redMoves - blackMoves) * 4;

    if (redKings > 0 && blackPieces < 4) score += 25;
    if (blackKings > 0 && redPieces < 4) score -= 25;

    return perspective === RED ? score : -score;
}

export class CheckersClientAI {
    constructor(difficulty = 'medium') {
        this.difficulty = difficulty.toLowerCase();
        this.depthMap = {
            easy: 2,
            medium: 4,
            hard: 5,
            master: 6
        };
    }

    setDifficulty(difficulty) {
        this.difficulty = difficulty.toLowerCase();
    }

    getBestMove(game, color = null) {
        const turnColor = color || game.turn;
        const legalMoves = game.getAllCompleteLegalMoves(turnColor);

        if (!legalMoves || legalMoves.length === 0) return null;
        if (legalMoves.length === 1) return legalMoves[0];

        let maxDepth = this.depthMap[this.difficulty] || 4;

        if (this.difficulty === 'easy') {
            if (Math.random() < 0.35) {
                return legalMoves[Math.floor(Math.random() * legalMoves.length)];
            }
            maxDepth = 2;
        }

        const movePriority = (m) => {
            let prio = m.captured.length * 100;
            if (m.is_promotion) prio += 50;
            return prio;
        };

        const orderedMoves = [...legalMoves].sort((a, b) => movePriority(b) - movePriority(a));

        let bestScore = -Infinity;
        let bestMove = orderedMoves[0];
        let alpha = -Infinity;
        let beta = Infinity;

        for (const move of orderedMoves) {
            const simGame = game.clone();
            simGame.executeCompleteSequenceMove(move);

            let score = -this.alphabeta(simGame, maxDepth - 1, -beta, -alpha, simGame.turn, turnColor);

            if (this.difficulty === 'medium') {
                score += (Math.random() * 8 - 4);
            } else if (this.difficulty === 'easy') {
                score += (Math.random() * 30 - 15);
            }

            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }

            alpha = Math.max(alpha, bestScore);
            if (alpha >= beta) break;
        }

        return bestMove;
    }

    alphabeta(game, depth, alpha, beta, currentTurn, aiPerspective) {
        if (depth <= 0 || game.gameOver) {
            const evalScore = evaluateBoardJS(game, aiPerspective);
            return currentTurn === aiPerspective ? evalScore : -evalScore;
        }

        const legalMoves = game.getAllCompleteLegalMoves(currentTurn);
        if (!legalMoves || legalMoves.length === 0) {
            return -100000 + (6 - depth) * 100;
        }

        const orderedMoves = [...legalMoves].sort((a, b) => b.captured.length - a.captured.length);

        let maxEval = -Infinity;
        for (const move of orderedMoves) {
            const simGame = game.clone();
            simGame.executeCompleteSequenceMove(move);

            const evalScore = -this.alphabeta(simGame, depth - 1, -beta, -alpha, simGame.turn, aiPerspective);
            maxEval = Math.max(maxEval, evalScore);
            alpha = Math.max(alpha, evalScore);
            if (alpha >= beta) break;
        }

        return maxEval;
    }
}

if (typeof window !== 'undefined') {
    window.CheckersClientAI = CheckersClientAI;
}
