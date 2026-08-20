"""
app.py
Flask Web Application for Checkers Game.
Provides RESTful APIs for board state, move execution, AI computation, hints, and undo.
"""
import uuid
from typing import Dict
from flask import Flask, render_template, request, jsonify, session
from checkers_engine import CheckersGame, RED, BLACK
from ai_engine import CheckersAI

app = Flask(__name__)
app.secret_key = 'checkers-super-secret-quantum-key-2026'

# In-memory storage for active game sessions
games: Dict[str, Dict] = {}

def get_or_create_game(session_id: str) -> Dict:
    if session_id not in games:
        game = CheckersGame(mandatory_jumps=True)
        ai = CheckersAI(difficulty='medium')
        games[session_id] = {
            'game': game,
            'ai': ai,
            'mode': 'pve',             # 'pve', 'pvp', 'eve'
            'player_color': RED,       # Human player color in PvE
            'ai_difficulty': 'medium',
            'history_snapshots': []    # For robust full-state undo
        }
    return games[session_id]

@app.route('/')
def index():
    if 'session_id' not in session:
        session['session_id'] = str(uuid.uuid4())
    return render_template('index.html')

@app.route('/api/game/new', methods=['POST'])
def new_game():
    if 'session_id' not in session:
        session['session_id'] = str(uuid.uuid4())
    session_id = session['session_id']

    data = request.get_json() or {}
    mode = data.get('mode', 'pve')
    player_color = data.get('player_color', RED)
    difficulty = data.get('difficulty', 'medium')
    mandatory_jumps = bool(data.get('mandatory_jumps', True))

    game = CheckersGame(mandatory_jumps=mandatory_jumps)
    ai = CheckersAI(difficulty=difficulty)

    games[session_id] = {
        'game': game,
        'ai': ai,
        'mode': mode,
        'player_color': player_color,
        'ai_difficulty': difficulty,
        'history_snapshots': [game.clone()]
    }

    state = game.get_state()
    state.update({
        'mode': mode,
        'player_color': player_color,
        'ai_difficulty': difficulty,
        'session_id': session_id
    })
    return jsonify(state)

@app.route('/api/game/state', methods=['GET'])
def get_state():
    session_id = session.get('session_id')
    if not session_id or session_id not in games:
        return jsonify({'error': 'No active game session'}), 404

    game_data = games[session_id]
    game = game_data['game']
    state = game.get_state()
    state.update({
        'mode': game_data['mode'],
        'player_color': game_data['player_color'],
        'ai_difficulty': game_data['ai_difficulty']
    })
    return jsonify(state)

@app.route('/api/game/move', methods=['POST'])
def make_move():
    session_id = session.get('session_id')
    if not session_id or session_id not in games:
        return jsonify({'error': 'No active game'}), 400

    game_data = games[session_id]
    game = game_data['game']

    data = request.get_json() or {}
    from_pos = data.get('from')
    to_pos = data.get('to')

    if not from_pos or not to_pos or len(from_pos) != 2 or len(to_pos) != 2:
        return jsonify({'success': False, 'message': 'Invalid coordinates provided'}), 400

    # Save state snapshot before move if this is start of turn (not mid multi-jump)
    if game.active_jump_piece is None:
        game_data['history_snapshots'].append(game.clone())
        # Cap snapshot history size
        if len(game_data['history_snapshots']) > 100:
            game_data['history_snapshots'].pop(0)

    result = game.make_step_move(tuple(from_pos), tuple(to_pos))
    if not result['success']:
        return jsonify(result), 400

    # Add full state context
    result.update({
        'board': game.board,
        'legal_moves': [m.to_dict() for m in game.get_legal_moves(game.turn)],
        'history': game.history
    })
    return jsonify(result)

@app.route('/api/game/ai-move', methods=['POST'])
def ai_move():
    session_id = session.get('session_id')
    if not session_id or session_id not in games:
        return jsonify({'error': 'No active game'}), 400

    game_data = games[session_id]
    game = game_data['game']
    ai = game_data['ai']

    if game.game_over:
        return jsonify({'success': False, 'message': 'Game is already over'})

    # Compute AI best move
    best_move = ai.get_best_move(game, game.turn)
    if not best_move:
        return jsonify({'success': False, 'message': 'No moves available for AI'})

    game_data['history_snapshots'].append(game.clone())
    result = game.execute_complete_sequence_move(best_move)

    result.update({
        'board': game.board,
        'legal_moves': [m.to_dict() for m in game.get_legal_moves(game.turn)],
        'history': game.history
    })
    return jsonify(result)

@app.route('/api/game/hint', methods=['POST'])
def get_hint():
    session_id = session.get('session_id')
    if not session_id or session_id not in games:
        return jsonify({'error': 'No active game'}), 400

    game_data = games[session_id]
    game = game_data['game']
    ai = CheckersAI(difficulty='hard')  # Always use strong evaluation for hint

    if game.game_over:
        return jsonify({'success': False, 'message': 'Game is over'})

    hint_move = ai.get_best_move(game, game.turn)
    if not hint_move:
        return jsonify({'success': False, 'message': 'No legal moves found'})

    return jsonify({
        'success': True,
        'hint': hint_move.to_dict(),
        'from': list(hint_move.from_pos),
        'to': list(hint_move.to_pos),
        'path': [list(p) for p in hint_move.path]
    })

@app.route('/api/game/undo', methods=['POST'])
def undo_move():
    session_id = session.get('session_id')
    if not session_id or session_id not in games:
        return jsonify({'error': 'No active game'}), 400

    game_data = games[session_id]
    snapshots = game_data['history_snapshots']

    if not snapshots:
        return jsonify({'success': False, 'message': 'No moves to undo'}), 400

    # In PvE mode, undo back to player's turn (usually 2 snapshots if AI moved)
    target_snapshot = None
    if game_data['mode'] == 'pve' and len(snapshots) >= 2:
        # Pop current state and AI move state to restore before player's last move
        snapshots.pop()
        target_snapshot = snapshots.pop()
    else:
        target_snapshot = snapshots.pop()

    game_data['game'] = target_snapshot.clone()
    game = game_data['game']

    state = game.get_state()
    state.update({
        'success': True,
        'mode': game_data['mode'],
        'player_color': game_data['player_color'],
        'ai_difficulty': game_data['ai_difficulty']
    })
    return jsonify(state)

if __name__ == '__main__':
    print("Starting Checkers Game Server on http://127.0.0.1:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
