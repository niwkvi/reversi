/* exported Rules */
// Reversi rules. The single source of truth for the game, the bot and online play.
// A board is 64 cells: 0 empty, 1 dark, 2 light. Dark moves first.
// Opening: the first four discs are placed on the four centre squares, one per turn.
// After that every move must flip at least one disc. A player with no move passes;
// the game ends when neither player can move.
const Rules = (() => {
  const EMPTY = 0,
    DARK = 1,
    LIGHT = 2;
  const CENTER = [27, 28, 35, 36];
  const DIRS = [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
  ];

  const other = (color) => 3 - color;
  const count = (board, color) => board.filter((c) => c === color).length;
  const inside = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;

  // discs that a move at `cell` would flip, ordered by distance
  function flips(board, cell, color) {
    if (board[cell] !== EMPTY) return [];
    const out = [];
    for (const [dx, dy] of DIRS) {
      const line = [];
      let x = (cell % 8) + dx,
        y = Math.floor(cell / 8) + dy;
      while (inside(x, y) && board[y * 8 + x] === other(color)) {
        line.push(y * 8 + x);
        x += dx;
        y += dy;
      }
      if (line.length && inside(x, y) && board[y * 8 + x] === color) out.push(...line);
    }
    return out;
  }

  function moves(board, color) {
    if (board.filter(Boolean).length < 4) {
      return CENTER.filter((cell) => board[cell] === EMPTY);
    }
    const out = [];
    for (let cell = 0; cell < 64; cell++) if (flips(board, cell, color).length) out.push(cell);
    return out;
  }

  // board after `color` plays `cell` (assumes the move is legal)
  function place(board, cell, color) {
    const next = board.slice();
    next[cell] = color;
    for (const f of flips(board, cell, color)) next[f] = color;
    return next;
  }

  // who moves after `color` has moved: the opponent, the same player if the opponent must pass, or 0 = game over
  function nextTurn(board, color) {
    if (moves(board, other(color)).length) return other(color);
    if (moves(board, color).length) return color;
    return 0;
  }

  // moved: who made the last move; turn === moved means the other player had to pass
  const newGame = () => ({ board: Array(64).fill(EMPTY), turn: DARK, moved: 0, history: [], last: null, flipped: [] });

  // a game is fully described by its list of moves; returns null for an illegal move
  function play(game, cell) {
    if (!game.turn || !moves(game.board, game.turn).includes(cell)) return null;
    const board = place(game.board, cell, game.turn);
    return {
      board,
      turn: nextTurn(board, game.turn),
      moved: game.turn,
      history: [...game.history, cell],
      last: cell,
      flipped: flips(game.board, cell, game.turn),
    };
  }

  function replay(history) {
    let game = newGame();
    for (const cell of history) {
      const next = play(game, cell);
      if (!next) return null;
      game = next;
    }
    return game;
  }

  return { EMPTY, DARK, LIGHT, other, count, flips, moves, place, nextTurn, newGame, play, replay };
})();
