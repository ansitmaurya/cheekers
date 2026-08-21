/**
 * src/components/Board.jsx
 * Interactive 3D Perspective Checkers Board matching all CSS selectors in style.css.
 * Supports Drag & Drop, Click-to-Move, Animated Legal Move Targets, King Crowns, and AI Hint highlights.
 */

const { useState } = React;

export function Board({
    board = [],
    turn = 'red',
    legalMoves = [],
    selectedPos = null,
    onSelectSquare,
    onMove,
    lastMove = null,
    hintMove = null,
    isFlipped = false,
    activeJumpPiece = null,
    disabled = false
}) {
    const [draggedPos, setDraggedPos] = useState(null);

    const isDark = (r, c) => (r + c) % 2 === 1;

    // Filter valid destination moves for the currently selected origin square
    const currentSquareMoves = selectedPos
        ? legalMoves.filter(m => m.from[0] === selectedPos[0] && m.from[1] === selectedPos[1])
        : [];

    const handleSquareClick = (r, c) => {
        if (disabled) return;

        const piece = board[r]?.[c] || 0;
        const pieceColor = (piece === 1 || piece === 2) ? 'red' : (piece === -1 || piece === -2) ? 'black' : null;

        // If a piece is already selected, check if (r, c) is one of its legal destinations
        if (selectedPos) {
            const matchedMove = currentSquareMoves.find(m => m.to[0] === r && m.to[1] === c);
            if (matchedMove) {
                onMove(selectedPos, [r, c]);
                return;
            }
        }

        // If clicking on current turn's piece
        if (pieceColor === turn) {
            if (activeJumpPiece && (r !== activeJumpPiece[0] || c !== activeJumpPiece[1])) {
                return;
            }
            onSelectSquare([r, c]);
        } else {
            if (selectedPos && !activeJumpPiece) {
                onSelectSquare(null);
            }
        }
    };

    const handleDragStart = (e, r, c) => {
        if (disabled) {
            e.preventDefault();
            return;
        }
        const piece = board[r]?.[c] || 0;
        const pieceColor = (piece === 1 || piece === 2) ? 'red' : (piece === -1 || piece === -2) ? 'black' : null;

        if (pieceColor !== turn) {
            e.preventDefault();
            return;
        }
        if (activeJumpPiece && (r !== activeJumpPiece[0] || c !== activeJumpPiece[1])) {
            e.preventDefault();
            return;
        }

        setDraggedPos([r, c]);
        onSelectSquare([r, c]);
        e.dataTransfer.setData('text/plain', JSON.stringify({ r, c }));
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e, r, c) => {
        if (isDark(r, c)) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        }
    };

    const handleDrop = (e, r, c) => {
        e.preventDefault();
        let fromPos = draggedPos;
        if (!fromPos) {
            try {
                const data = JSON.parse(e.dataTransfer.getData('text/plain'));
                fromPos = [data.r, data.c];
            } catch (err) {}
        }
        if (!fromPos) return;

        const validMovesFrom = legalMoves.filter(m => m.from[0] === fromPos[0] && m.from[1] === fromPos[1]);
        const matchedMove = validMovesFrom.find(m => m.to[0] === r && m.to[1] === c);

        if (matchedMove) {
            onMove(fromPos, [r, c]);
        }
        setDraggedPos(null);
    };

    const handleDragEnd = () => {
        setDraggedPos(null);
    };

    const rowIndices = isFlipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const colIndices = isFlipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

    const colLabels = isFlipped ? ['H', 'G', 'F', 'E', 'D', 'C', 'B', 'A'] : ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const rowLabels = isFlipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];

    // Check if mandatory jump exists for current turn
    const hasAnyJumps = legalMoves.some(m => m.is_jump);

    return (
        <div className="board-perspective-wrapper">
            <div className={`board-frame ${isFlipped ? 'flipped' : ''}`} id="board-frame">
                {/* Board Edge Coordinates */}
                <div className="board-coords coords-top">
                    {colLabels.map(l => <span key={l}>{l}</span>)}
                </div>
                <div className="board-coords coords-left">
                    {rowLabels.map(l => <span key={l}>{l}</span>)}
                </div>

                {/* 8x8 Playable Board Grid */}
                <div className="board-grid" id="board-grid" role="grid" aria-label="Checkers Board">
                    {rowIndices.map(r => (
                        colIndices.map(c => {
                            const dark = isDark(r, c);
                            const pieceVal = board[r]?.[c] || 0;
                            const isRed = pieceVal === 1 || pieceVal === 2;
                            const isBlack = pieceVal === -1 || pieceVal === -2;
                            const isKingPiece = pieceVal === 2 || pieceVal === -2;
                            const pieceColor = isRed ? 'red' : isBlack ? 'black' : null;

                            const isSelected = selectedPos && selectedPos[0] === r && selectedPos[1] === c;
                            const moveTarget = currentSquareMoves.find(m => m.to[0] === r && m.to[1] === c);
                            const isLegalMove = !!moveTarget;
                            const isJumpMove = moveTarget?.is_jump;

                            const isLastMoveSquare = lastMove && ((lastMove.from[0] === r && lastMove.from[1] === c) || (lastMove.to[0] === r && lastMove.to[1] === c));
                            const isHintTarget = hintMove && (hintMove.to[0] === r && hintMove.to[1] === c);
                            const isHintOrigin = hintMove && (hintMove.from[0] === r && hintMove.from[1] === c);

                            const pieceLegalMoves = (!disabled && pieceColor === turn)
                                ? legalMoves.filter(m => m.from[0] === r && m.from[1] === c)
                                : [];
                            const hasLegalMovesAsTurn = pieceLegalMoves.length > 0;
                            const isMandatoryJumper = hasAnyJumps && pieceLegalMoves.some(m => m.is_jump);
                            const isDraggingThis = draggedPos && draggedPos[0] === r && draggedPos[1] === c;

                            let squareClasses = `board-square ${dark ? 'dark-square' : 'light-square'}`;
                            if (isSelected) squareClasses += ' selected-origin';
                            if (isLegalMove) squareClasses += isJumpMove ? ' jump-target' : ' valid-target';
                            if (isLastMoveSquare) squareClasses += ' last-move-square';
                            if (isHintTarget || isHintOrigin) squareClasses += ' hint-target';

                            let pieceClasses = 'checker-piece';
                            if (pieceColor === 'red') pieceClasses += ' red-piece';
                            if (pieceColor === 'black') pieceClasses += ' black-piece';
                            if (isKingPiece) pieceClasses += ' is-king';
                            if (isSelected) pieceClasses += ' piece-selected';
                            if (hasLegalMovesAsTurn) pieceClasses += ' piece-selectable';
                            if (isMandatoryJumper) pieceClasses += ' piece-mandatory-jump';
                            if (isDraggingThis) pieceClasses += ' dragging';

                            return (
                                <div
                                    key={`${r}-${c}`}
                                    className={squareClasses}
                                    data-row={r}
                                    data-col={c}
                                    onClick={() => handleSquareClick(r, c)}
                                    onDragOver={(e) => handleDragOver(e, r, c)}
                                    onDrop={(e) => handleDrop(e, r, c)}
                                >
                                    {pieceVal !== 0 && (
                                        <div
                                            className={pieceClasses}
                                            draggable={hasLegalMovesAsTurn}
                                            onDragStart={(e) => handleDragStart(e, r, c)}
                                            onDragEnd={handleDragEnd}
                                        >
                                            {isKingPiece && (
                                                <i className="fa-solid fa-crown king-crown-icon"></i>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    ))}
                </div>

                <div className="board-coords coords-right">
                    {rowLabels.map(l => <span key={l}>{l}</span>)}
                </div>
                <div className="board-coords coords-bottom">
                    {colLabels.map(l => <span key={l}>{l}</span>)}
                </div>
            </div>
        </div>
    );
}

if (typeof window !== 'undefined') {
    window.Board = Board;
}
