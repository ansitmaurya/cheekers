"""
test_engine.py
Unit tests to verify Checkers rules engine, multi-jumps, king crowning, and Minimax AI.
"""
import unittest
from checkers_engine import (
    CheckersGame, Move, RED, BLACK, RED_MAN, RED_KING, BLACK_MAN, BLACK_KING, EMPTY
)
from ai_engine import CheckersAI, evaluate_board

class TestCheckersEngine(unittest.TestCase):
    def setUp(self):
        self.game = CheckersGame(mandatory_jumps=True)

    def test_initial_board_setup(self):
        counts = self.game.get_piece_count()
        self.assertEqual(counts[RED]['men'], 12)
        self.assertEqual(counts[RED]['kings'], 0)
        self.assertEqual(counts[BLACK]['men'], 12)
        self.assertEqual(counts[BLACK]['kings'], 0)
        self.assertEqual(self.game.turn, RED)

        # Initial legal moves for Red (pieces on row 5 moving to row 4)
        moves = self.game.get_legal_moves(RED)
        self.assertEqual(len(moves), 7)  # 4 pieces on row 5: (5,0)->(4,1), (5,2)->(4,1),(4,3), (5,4)->(4,3),(4,5), (5,6)->(4,5),(4,7)

    def test_single_step_move(self):
        res = self.game.make_step_move((5, 0), (4, 1))
        self.assertTrue(res['success'])
        self.assertEqual(self.game.get_piece(5, 0), EMPTY)
        self.assertEqual(self.game.get_piece(4, 1), RED_MAN)
        self.assertEqual(self.game.turn, BLACK)

    def test_mandatory_jump(self):
        # Clear board and setup jump test
        self.game.board = [[EMPTY for _ in range(8)] for _ in range(8)]
        self.game.board[4][3] = RED_MAN
        self.game.board[3][2] = BLACK_MAN  # Can be jumped into (2, 1)
        self.game.board[5][6] = RED_MAN   # Another red piece with a regular non-jump move
        self.game.turn = RED

        legal_moves = self.game.get_legal_moves(RED)
        # Because mandatory jump is enabled, only jump moves should be legal
        self.assertEqual(len(legal_moves), 1)
        self.assertEqual(legal_moves[0].from_pos, (4, 3))
        self.assertEqual(legal_moves[0].to_pos, (2, 1))

        # Try to make an illegal non-jump move with the other piece
        illegal_res = self.game.make_step_move((5, 6), (4, 7))
        self.assertFalse(illegal_res['success'])

        # Make the mandatory jump
        jump_res = self.game.make_step_move((4, 3), (2, 1))
        self.assertTrue(jump_res['success'])
        self.assertEqual(self.game.get_piece(3, 2), EMPTY)  # Jumped piece captured
        self.assertEqual(self.game.get_piece(2, 1), RED_MAN)

    def test_multi_jump_sequence(self):
        # Setup multi-jump scenario: Red man at (5, 2) jumps over Black man at (4, 3) to (3, 4),
        # then jumps over Black man at (2, 5) to (1, 6)
        self.game.board = [[EMPTY for _ in range(8)] for _ in range(8)]
        self.game.board[5][2] = RED_MAN
        self.game.board[4][3] = BLACK_MAN
        self.game.board[2][5] = BLACK_MAN
        self.game.turn = RED

        # Step 1: First jump
        res1 = self.game.make_step_move((5, 2), (3, 4))
        self.assertTrue(res1['success'])
        self.assertTrue(res1['multi_jump_continuing'])
        self.assertEqual(self.game.turn, RED)  # Turn does NOT end yet
        self.assertEqual(self.game.active_jump_piece, (3, 4))

        # Legal moves during multi-jump should only be from active piece
        next_moves = self.game.get_legal_moves(RED)
        self.assertEqual(len(next_moves), 1)
        self.assertEqual(next_moves[0].from_pos, (3, 4))
        self.assertEqual(next_moves[0].to_pos, (1, 6))

        # Step 2: Second jump
        res2 = self.game.make_step_move((3, 4), (1, 6))
        self.assertTrue(res2['success'])
        self.assertFalse(res2['multi_jump_continuing'])
        self.assertEqual(self.game.turn, BLACK)  # Now turn switches to Black
        self.assertEqual(self.game.get_piece(4, 3), EMPTY)
        self.assertEqual(self.game.get_piece(2, 5), EMPTY)
        self.assertEqual(self.game.get_piece(1, 6), RED_MAN)

    def test_king_promotion(self):
        # Red piece at (1, 2) moving into row 0
        self.game.board = [[EMPTY for _ in range(8)] for _ in range(8)]
        self.game.board[1][2] = RED_MAN
        self.game.turn = RED

        res = self.game.make_step_move((1, 2), (0, 1))
        self.assertTrue(res['success'])
        self.assertEqual(self.game.get_piece(0, 1), RED_KING)

    def test_king_backward_movement_and_capture(self):
        # Red king at (2, 3) moves backwards to (3, 4) or jumps backwards
        self.game.board = [[EMPTY for _ in range(8)] for _ in range(8)]
        self.game.board[2][3] = RED_KING
        self.game.board[3][4] = BLACK_MAN
        self.game.turn = RED

        moves = self.game.get_legal_moves(RED)
        # Should be able to jump backwards over (3, 4) to (4, 5)
        jump_move = [m for m in moves if m.to_pos == (4, 5)]
        self.assertEqual(len(jump_move), 1)

        res = self.game.make_step_move((2, 3), (4, 5))
        self.assertTrue(res['success'])
        self.assertEqual(self.game.get_piece(4, 5), RED_KING)
        self.assertEqual(self.game.get_piece(3, 4), EMPTY)

    def test_win_condition(self):
        self.game.board = [[EMPTY for _ in range(8)] for _ in range(8)]
        self.game.board[2][3] = RED_MAN
        self.game.board[1][2] = BLACK_MAN  # Black has only 1 piece
        self.game.turn = RED

        # Jump black's last piece
        res = self.game.make_step_move((2, 3), (0, 1))
        self.assertTrue(res['game_over'])
        self.assertEqual(res['winner'], RED)

    def test_ai_decision(self):
        ai = CheckersAI(difficulty='medium')
        # Setup board where Black has obvious forward capture
        self.game.board = [[EMPTY for _ in range(8)] for _ in range(8)]
        self.game.board[3][2] = BLACK_MAN
        self.game.board[4][3] = RED_MAN
        self.game.turn = BLACK

        move = ai.get_best_move(self.game, BLACK)
        self.assertIsNotNone(move)
        self.assertEqual(move.from_pos, (3, 2))
        self.assertEqual(move.to_pos, (5, 4))  # Jumped over red piece at (4, 3) to (5, 4)

if __name__ == '__main__':
    unittest.main()
