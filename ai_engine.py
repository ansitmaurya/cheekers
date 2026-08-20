"""
ai_engine.py
Minimax AI with Alpha-Beta pruning and positional heuristics for Checkers.
"""
import random
import time
from typing import Tuple, Optional, Dict, Any
from checkers_engine import (
    CheckersGame, Move, RED, BLACK, RED_MAN, RED_KING, BLACK_MAN, BLACK_KING,
    get_piece_color, is_king
)

# Heuristic weights
MAN_VALUE = 100
KING_VALUE = 180

# Positional bonus tables
# Center control squares
CENTER_SQUARES = {
    (3, 2): 15, (3, 4): 15, (4, 3): 15, (4, 5): 15,
    (2, 3): 10, (2, 5): 10, (5, 2): 10, (5, 4): 10
}

def evaluate_board(game: CheckersGame, perspective: str) -> int:
    """
    Evaluates the board state from the perspective of the given color.
    Positive score means advantage for 'perspective', negative means disadvantage.
    """
    if game.game_over:
        if game.winner == perspective:
            return 100000
        elif game.winner == 'draw':
            return 0
        else:
            return -100000

    score = 0
    board = game.board

    red_pieces = 0
    black_pieces = 0
    red_kings = 0
    black_kings = 0

    for r in range(8):
        for c in range(8):
            piece = board[r][c]
            if piece == 0:
                continue

            color = get_piece_color(piece)
            king = is_king(piece)
            pos_bonus = CENTER_SQUARES.get((r, c), 0)

            # Back rank defense (preventing opponent from crowning)
            back_rank_bonus = 0
            if piece == RED_MAN and r == 7:
                back_rank_bonus = 20
            elif piece == BLACK_MAN and r == 0:
                back_rank_bonus = 20

            # Advancement bonus for men (closer to becoming king)
            advancement_bonus = 0
            if piece == RED_MAN:
                advancement_bonus = (7 - r) * 5
                red_pieces += 1
            elif piece == RED_KING:
                red_kings += 1
                red_pieces += 1
            elif piece == BLACK_MAN:
                advancement_bonus = r * 5
                black_pieces += 1
            elif piece == BLACK_KING:
                black_kings += 1
                black_pieces += 1

            # Edge penalty/protection (safe from being jumped from outside, but less mobility)
            edge_bonus = 5 if (c == 0 or c == 7) else 0

            piece_score = (KING_VALUE if king else MAN_VALUE) + pos_bonus + back_rank_bonus + advancement_bonus + edge_bonus

            if color == RED:
                score += piece_score
            else:
                score -= piece_score

    # Mobility bonus
    red_moves = len(game.get_legal_moves(RED))
    black_moves = len(game.get_legal_moves(BLACK))
    score += (red_moves - black_moves) * 4

    # King endgame advantage (if winning, encourage kings to corner opponent)
    if red_kings > 0 and black_pieces < 4:
        score += 25
    if black_kings > 0 and red_pieces < 4:
        score -= 25

    return score if perspective == RED else -score


class CheckersAI:
    def __init__(self, difficulty: str = 'medium'):
        self.difficulty = difficulty.lower()
        self.depth_map = {
            'easy': 2,
            'medium': 4,
            'hard': 5,
            'master': 6
        }

    def set_difficulty(self, difficulty: str):
        self.difficulty = difficulty.lower()

    def get_best_move(self, game: CheckersGame, color: Optional[str] = None) -> Optional[Move]:
        """
        Calculates and returns the best complete move sequence for 'color'.
        """
        if color is None:
            color = game.turn

        legal_moves = game.get_all_complete_legal_moves(color)
        if not legal_moves:
            return None

        # If only 1 move is available, take it immediately
        if len(legal_moves) == 1:
            return legal_moves[0]

        max_depth = self.depth_map.get(self.difficulty, 4)

        # Easy mode: with 30% chance pick a random legal move or use shallow search
        if self.difficulty == 'easy':
            if random.random() < 0.35:
                return random.choice(legal_moves)
            max_depth = 2

        # Order moves: jumps first for efficient alpha-beta cutoffs
        def move_priority(m: Move):
            prio = len(m.captured_positions) * 100
            if m.is_promotion:
                prio += 50
            return prio

        ordered_moves = sorted(legal_moves, key=move_priority, reverse=True)

        best_score = -float('inf')
        best_move = ordered_moves[0]
        alpha = -float('inf')
        beta = float('inf')

        for move in ordered_moves:
            sim_game = game.clone()
            sim_game.execute_complete_sequence_move(move)

            score = -self._alphabeta(sim_game, max_depth - 1, -beta, -alpha, sim_game.turn, color)

            # In medium mode, add a tiny bit of non-determinism so AI doesn't play identically every game
            if self.difficulty == 'medium':
                score += random.randint(-4, 4)
            elif self.difficulty == 'easy':
                score += random.randint(-15, 15)

            if score > best_score:
                best_score = score
                best_move = move

            alpha = max(alpha, best_score)
            if alpha >= beta:
                break

        return best_move

    def _alphabeta(self, game: CheckersGame, depth: int, alpha: float, beta: float,
                   current_turn: str, ai_perspective: str) -> int:
        if depth <= 0 or game.game_over:
            return evaluate_board(game, ai_perspective) if current_turn == ai_perspective else -evaluate_board(game, ai_perspective)

        legal_moves = game.get_all_complete_legal_moves(current_turn)
        if not legal_moves:
            # Current player has no moves (loss)
            return -100000 + (6 - depth) * 100

        # Move ordering: prioritize jumps
        ordered_moves = sorted(legal_moves, key=lambda m: len(m.captured_positions), reverse=True)

        max_eval = -float('inf')
        for move in ordered_moves:
            sim_game = game.clone()
            sim_game.execute_complete_sequence_move(move)

            eval_score = -self._alphabeta(sim_game, depth - 1, -beta, -alpha, sim_game.turn, ai_perspective)

            max_eval = max(max_eval, eval_score)
            alpha = max(alpha, eval_score)
            if alpha >= beta:
                break  # Beta cutoff

        return max_eval
