"""
checkers_engine.py
Authoritative rules engine for 8x8 American / English Checkers.
"""
import copy
from typing import List, Tuple, Dict, Any, Optional

# Board Piece Constants
EMPTY = 0
RED_MAN = 1
RED_KING = 2
BLACK_MAN = -1
BLACK_KING = -2

RED = 'red'
BLACK = 'black'

# Direction vectors for diagonals
RED_FORWARD_DIRS = [(-1, -1), (-1, 1)]      # Moving up
BLACK_FORWARD_DIRS = [(1, -1), (1, 1)]      # Moving down
KING_DIRS = [(-1, -1), (-1, 1), (1, -1), (1, 1)]

def get_piece_color(piece: int) -> Optional[str]:
    if piece in (RED_MAN, RED_KING):
        return RED
    elif piece in (BLACK_MAN, BLACK_KING):
        return BLACK
    return None

def is_king(piece: int) -> bool:
    return piece in (RED_KING, BLACK_KING)

def is_dark_square(r: int, c: int) -> bool:
    return (r + c) % 2 == 1 and 0 <= r < 8 and 0 <= c < 8


class Move:
    """Represents a single move or a jump sequence."""
    def __init__(self, from_pos: Tuple[int, int], to_pos: Tuple[int, int],
                 path: Optional[List[Tuple[int, int]]] = None,
                 captured_positions: Optional[List[Tuple[int, int]]] = None,
                 is_promotion: bool = False):
        self.from_pos = from_pos
        self.to_pos = to_pos
        self.path = path if path else [from_pos, to_pos]
        self.captured_positions = captured_positions if captured_positions else []
        self.is_promotion = is_promotion

    @property
    def is_jump(self) -> bool:
        return len(self.captured_positions) > 0

    def to_dict(self) -> Dict[str, Any]:
        return {
            'from': list(self.from_pos),
            'to': list(self.to_pos),
            'path': [list(p) for p in self.path],
            'captured': [list(c) for c in self.captured_positions],
            'is_promotion': self.is_promotion,
            'is_jump': self.is_jump,
            'notation': self.get_notation()
        }

    def get_notation(self) -> str:
        sep = "x" if self.is_jump else "-"
        return f"({self.from_pos[0]},{self.from_pos[1]}){sep}({self.to_pos[0]},{self.to_pos[1]})"

    def __repr__(self) -> str:
        return f"Move({self.get_notation()}, captured={self.captured_positions})"


class CheckersGame:
    def __init__(self, mandatory_jumps: bool = True):
        self.mandatory_jumps = mandatory_jumps
        self.board: List[List[int]] = []
        self.turn: str = RED  # RED moves first (standard from bottom)
        self.history: List[Dict[str, Any]] = []
        self.halfmove_clock = 0  # For draw detection (40 moves without capture)
        self.game_over = False
        self.winner: Optional[str] = None
        self.win_reason: Optional[str] = None
        self.active_jump_piece: Optional[Tuple[int, int]] = None  # Mid multi-jump piece pos
        self.reset()

    def reset(self):
        """Initializes the standard 8x8 checkers board."""
        self.board = [[EMPTY for _ in range(8)] for _ in range(8)]
        # Rows 0, 1, 2: Black pieces
        for r in range(3):
            for c in range(8):
                if is_dark_square(r, c):
                    self.board[r][c] = BLACK_MAN

        # Rows 5, 6, 7: Red pieces
        for r in range(5, 8):
            for c in range(8):
                if is_dark_square(r, c):
                    self.board[r][c] = RED_MAN

        self.turn = RED
        self.history = []
        self.halfmove_clock = 0
        self.game_over = False
        self.winner = None
        self.win_reason = None
        self.active_jump_piece = None

    def clone(self) -> 'CheckersGame':
        """Creates a deep copy of the game state."""
        g = CheckersGame(mandatory_jumps=self.mandatory_jumps)
        g.board = [row[:] for row in self.board]
        g.turn = self.turn
        g.halfmove_clock = self.halfmove_clock
        g.game_over = self.game_over
        g.winner = self.winner
        g.win_reason = self.win_reason
        g.active_jump_piece = self.active_jump_piece
        g.history = [dict(h) for h in self.history]
        return g

    def get_piece(self, r: int, c: int) -> int:
        if 0 <= r < 8 and 0 <= c < 8:
            return self.board[r][c]
        return EMPTY

    def get_piece_count(self) -> Dict[str, Dict[str, int]]:
        red_men = 0
        red_kings = 0
        black_men = 0
        black_kings = 0
        for r in range(8):
            for c in range(8):
                p = self.board[r][c]
                if p == RED_MAN:
                    red_men += 1
                elif p == RED_KING:
                    red_kings += 1
                elif p == BLACK_MAN:
                    black_men += 1
                elif p == BLACK_KING:
                    black_kings += 1
        return {
            RED: {'men': red_men, 'kings': red_kings, 'total': red_men + red_kings},
            BLACK: {'men': black_men, 'kings': black_kings, 'total': black_men + black_kings}
        }

    def _get_move_directions(self, piece: int) -> List[Tuple[int, int]]:
        if piece == RED_MAN:
            return RED_FORWARD_DIRS
        elif piece == BLACK_MAN:
            return BLACK_FORWARD_DIRS
        elif is_king(piece):
            return KING_DIRS
        return []

    def get_all_jumps_for_piece(self, r: int, c: int, board: Optional[List[List[int]]] = None) -> List[Move]:
        """Finds all possible single-step jumps from (r, c)."""
        if board is None:
            board = self.board

        piece = board[r][c]
        if piece == EMPTY:
            return []

        color = get_piece_color(piece)
        dirs = self._get_move_directions(piece)
        jumps: List[Move] = []

        for dr, dc in dirs:
            mid_r, mid_c = r + dr, c + dc
            land_r, land_c = r + 2 * dr, c + 2 * dc

            if 0 <= land_r < 8 and 0 <= land_c < 8 and is_dark_square(land_r, land_c):
                mid_piece = board[mid_r][mid_c]
                land_piece = board[land_r][land_c]

                mid_color = get_piece_color(mid_piece)
                if mid_color is not None and mid_color != color and land_piece == EMPTY:
                    promoted = (color == RED and land_r == 0 and piece == RED_MAN) or \
                               (color == BLACK and land_r == 7 and piece == BLACK_MAN)
                    jumps.append(Move(
                        from_pos=(r, c),
                        to_pos=(land_r, land_c),
                        path=[(r, c), (land_r, land_c)],
                        captured_positions=[(mid_r, mid_c)],
                        is_promotion=promoted
                    ))
        return jumps

    def get_all_jump_sequences_for_piece(self, r: int, c: int) -> List[Move]:
        """Computes complete multi-hop jump paths for a piece."""
        piece = self.board[r][c]
        if piece == EMPTY:
            return []

        color = get_piece_color(piece)
        sequences: List[Move] = []

        def dfs(curr_r: int, curr_c: int, curr_piece: int, curr_board: List[List[int]],
                path: List[Tuple[int, int]], captured: List[Tuple[int, int]]):
            dirs = self._get_move_directions(curr_piece)
            found_further = False

            promoted_this_step = (color == RED and curr_r == 0 and curr_piece == RED_MAN) or \
                                 (color == BLACK and curr_r == 7 and curr_piece == BLACK_MAN)

            if promoted_this_step:
                seq_move = Move(
                    from_pos=(r, c),
                    to_pos=(curr_r, curr_c),
                    path=path[:],
                    captured_positions=captured[:],
                    is_promotion=True
                )
                sequences.append(seq_move)
                return

            for dr, dc in dirs:
                mid_r, mid_c = curr_r + dr, curr_c + dc
                land_r, land_c = curr_r + 2 * dr, curr_c + 2 * dc

                if 0 <= land_r < 8 and 0 <= land_c < 8 and is_dark_square(land_r, land_c):
                    mid_p = curr_board[mid_r][mid_c]
                    land_p = curr_board[land_r][land_c]
                    mid_col = get_piece_color(mid_p)

                    if mid_col is not None and mid_col != color and (mid_r, mid_c) not in captured and land_p == EMPTY:
                        found_further = True
                        next_board = [row[:] for row in curr_board]
                        next_board[curr_r][curr_c] = EMPTY
                        next_board[mid_r][mid_c] = EMPTY
                        next_board[land_r][land_c] = curr_piece

                        dfs(land_r, land_c, curr_piece, next_board,
                            path + [(land_r, land_c)],
                            captured + [(mid_r, mid_c)])

            if not found_further and len(captured) > 0:
                seq_move = Move(
                    from_pos=(r, c),
                    to_pos=(curr_r, curr_c),
                    path=path[:],
                    captured_positions=captured[:],
                    is_promotion=False
                )
                sequences.append(seq_move)

        dfs(r, c, piece, self.board, [(r, c)], [])
        return sequences

    def get_legal_moves(self, color: Optional[str] = None) -> List[Move]:
        """
        Returns all legal single moves for the given color.
        If mandatory_jumps is True and any jump exists, only jumps are legal.
        """
        if self.game_over:
            return []

        if color is None:
            color = self.turn

        if self.active_jump_piece is not None:
            r, c = self.active_jump_piece
            jumps = self.get_all_jumps_for_piece(r, c)
            return jumps

        all_jumps: List[Move] = []
        all_steps: List[Move] = []

        for r in range(8):
            for c in range(8):
                if not is_dark_square(r, c):
                    continue
                piece = self.board[r][c]
                if get_piece_color(piece) != color:
                    continue

                jumps = self.get_all_jumps_for_piece(r, c)
                all_jumps.extend(jumps)

                if not all_jumps or not self.mandatory_jumps:
                    dirs = self._get_move_directions(piece)
                    for dr, dc in dirs:
                        nr, nc = r + dr, c + dc
                        if 0 <= nr < 8 and 0 <= nc < 8 and is_dark_square(nr, nc):
                            if self.board[nr][nc] == EMPTY:
                                is_promo = (color == RED and nr == 0 and piece == RED_MAN) or \
                                           (color == BLACK and nr == 7 and piece == BLACK_MAN)
                                all_steps.append(Move(
                                    from_pos=(r, c),
                                    to_pos=(nr, nc),
                                    path=[(r, c), (nr, nc)],
                                    is_promotion=is_promo
                                ))

        if self.mandatory_jumps and len(all_jumps) > 0:
            return all_jumps
        return all_jumps + all_steps

    def get_all_complete_legal_moves(self, color: Optional[str] = None) -> List[Move]:
        """
        Returns all full complete legal moves (multi-hop jump sequences fully compiled).
        Used by the AI engine to evaluate whole turns.
        """
        if self.game_over:
            return []

        if color is None:
            color = self.turn

        all_jumps: List[Move] = []
        all_steps: List[Move] = []

        for r in range(8):
            for c in range(8):
                if not is_dark_square(r, c):
                    continue
                piece = self.board[r][c]
                if get_piece_color(piece) != color:
                    continue

                jumps = self.get_all_jump_sequences_for_piece(r, c)
                all_jumps.extend(jumps)

                dirs = self._get_move_directions(piece)
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < 8 and 0 <= nc < 8 and is_dark_square(nr, nc):
                        if self.board[nr][nc] == EMPTY:
                            is_promo = (color == RED and nr == 0 and piece == RED_MAN) or \
                                       (color == BLACK and nr == 7 and piece == BLACK_MAN)
                            all_steps.append(Move(
                                from_pos=(r, c),
                                to_pos=(nr, nc),
                                path=[(r, c), (nr, nc)],
                                is_promotion=is_promo
                            ))

        if self.mandatory_jumps and len(all_jumps) > 0:
            return all_jumps
        return all_jumps + all_steps

    def make_step_move(self, from_pos: Tuple[int, int], to_pos: Tuple[int, int]) -> Dict[str, Any]:
        """
        Executes a single step or single jump move from the client.
        Handles multi-jump continuation if another jump is available.
        """
        if self.game_over:
            return {'success': False, 'message': 'Game is already over'}

        fr, fc = from_pos
        tr, tc = to_pos

        piece = self.get_piece(fr, fc)
        piece_color = get_piece_color(piece)

        if piece_color != self.turn:
            return {'success': False, 'message': f"It is {self.turn}'s turn"}

        legal_moves = self.get_legal_moves(self.turn)
        matching_move = None
        for m in legal_moves:
            if m.from_pos == (fr, fc) and m.to_pos == (tr, tc):
                matching_move = m
                break

        if not matching_move:
            has_mandatory_jump = any(m.is_jump for m in legal_moves)
            if has_mandatory_jump and abs(fr - tr) == 1:
                return {'success': False, 'message': 'A jump is mandatory!'}
            return {'success': False, 'message': 'Illegal move'}

        is_promo = False
        if matching_move.is_promotion:
            promoted_piece = RED_KING if piece_color == RED else BLACK_KING
            self.board[tr][tc] = promoted_piece
            is_promo = True
        else:
            self.board[tr][tc] = piece

        self.board[fr][fc] = EMPTY

        captured_pieces = []
        if matching_move.is_jump:
            for cr, cc in matching_move.captured_positions:
                captured_pieces.append({
                    'pos': [cr, cc],
                    'piece': self.board[cr][cc]
                })
                self.board[cr][cc] = EMPTY
            self.halfmove_clock = 0
        else:
            self.halfmove_clock += 1

        continue_turn = False
        if matching_move.is_jump and not is_promo:
            further_jumps = self.get_all_jumps_for_piece(tr, tc)
            if len(further_jumps) > 0:
                continue_turn = True
                self.active_jump_piece = (tr, tc)

        prev_turn = self.turn
        if not continue_turn:
            self.active_jump_piece = None
            self.turn = BLACK if self.turn == RED else RED

        move_record = {
            'from': list(from_pos),
            'to': list(to_pos),
            'piece': piece,
            'color': piece_color,
            'captured': [list(c) for c in matching_move.captured_positions],
            'is_promotion': is_promo,
            'multi_jump_continuing': continue_turn,
            'notation': matching_move.get_notation()
        }
        self.history.append(move_record)

        self._check_game_status()

        return {
            'success': True,
            'move': move_record,
            'multi_jump_continuing': continue_turn,
            'active_jump_piece': list(self.active_jump_piece) if self.active_jump_piece else None,
            'current_turn': self.turn,
            'previous_turn': prev_turn,
            'game_over': self.game_over,
            'winner': self.winner,
            'win_reason': self.win_reason,
            'piece_counts': self.get_piece_count()
        }

    def execute_complete_sequence_move(self, move: Move) -> Dict[str, Any]:
        """Executes an entire multi-hop move sequence at once (e.g. for AI)."""
        if self.game_over:
            return {'success': False, 'message': 'Game is already over'}

        fr, fc = move.from_pos
        tr, tc = move.to_pos
        piece = self.get_piece(fr, fc)
        piece_color = get_piece_color(piece)

        self.board[fr][fc] = EMPTY
        for cr, cc in move.captured_positions:
            self.board[cr][cc] = EMPTY

        promoted = move.is_promotion or \
                   (piece_color == RED and tr == 0 and piece == RED_MAN) or \
                   (piece_color == BLACK and tr == 7 and piece == BLACK_MAN)

        if promoted:
            self.board[tr][tc] = RED_KING if piece_color == RED else BLACK_KING
        else:
            self.board[tr][tc] = piece

        if move.is_jump:
            self.halfmove_clock = 0
        else:
            self.halfmove_clock += 1

        self.active_jump_piece = None
        prev_turn = self.turn
        self.turn = BLACK if self.turn == RED else RED

        move_record = {
            'from': list(move.from_pos),
            'to': list(move.to_pos),
            'path': [list(p) for p in move.path],
            'piece': piece,
            'color': piece_color,
            'captured': [list(c) for c in move.captured_positions],
            'is_promotion': promoted,
            'multi_jump_continuing': False,
            'notation': move.get_notation()
        }
        self.history.append(move_record)

        self._check_game_status()

        return {
            'success': True,
            'move': move_record,
            'current_turn': self.turn,
            'previous_turn': prev_turn,
            'game_over': self.game_over,
            'winner': self.winner,
            'win_reason': self.win_reason,
            'piece_counts': self.get_piece_count()
        }

    def _check_game_status(self):
        """Checks for win, loss, or draw."""
        counts = self.get_piece_count()
        if counts[RED]['total'] == 0:
            self.game_over = True
            self.winner = BLACK
            self.win_reason = 'All Red pieces captured'
            return

        if counts[BLACK]['total'] == 0:
            self.game_over = True
            self.winner = RED
            self.win_reason = 'All Black pieces captured'
            return

        legal = self.get_legal_moves(self.turn)
        if len(legal) == 0:
            self.game_over = True
            self.winner = BLACK if self.turn == RED else RED
            self.win_reason = f'{self.turn.capitalize()} has no legal moves remaining'
            return

        if self.halfmove_clock >= 80:
            self.game_over = True
            self.winner = 'draw'
            self.win_reason = 'Draw by 40-move rule without captures'

    def get_state(self) -> Dict[str, Any]:
        """Serializes current game state for frontend API."""
        return {
            'board': self.board,
            'turn': self.turn,
            'game_over': self.game_over,
            'winner': self.winner,
            'win_reason': self.win_reason,
            'piece_counts': self.get_piece_count(),
            'legal_moves': [m.to_dict() for m in self.get_legal_moves(self.turn)],
            'active_jump_piece': list(self.active_jump_piece) if self.active_jump_piece else None,
            'history': self.history,
            'mandatory_jumps': self.mandatory_jumps
        }
