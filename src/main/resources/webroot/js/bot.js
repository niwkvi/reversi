/* global Rules */
/* exported Bot */
// Computer opponent built on Rules.
//   easy   — random legal move
//   medium — best square by a classic position table
//   hard   — 4-ply negamax search with alpha-beta pruning, position + mobility evaluation
const Bot = (() => {
  // corners are gold, the squares next to them are traps
  // prettier-ignore
  const WEIGHTS = [
    100, -20, 10,  5,  5, 10, -20, 100,
    -20, -50, -2, -2, -2, -2, -50, -20,
     10,  -2,  1,  1,  1,  1,  -2,  10,
      5,  -2,  1,  0,  0,  1,  -2,   5,
      5,  -2,  1,  0,  0,  1,  -2,   5,
     10,  -2,  1,  1,  1,  1,  -2,  10,
    -20, -50, -2, -2, -2, -2, -50, -20,
    100, -20, 10,  5,  5, 10, -20, 100,
  ];
  const LEVELS = ["easy", "medium", "hard"];
  const DEPTH = 4;

  function evaluate(board, color) {
    const mine = Rules.moves(board, color).length;
    const theirs = Rules.moves(board, Rules.other(color)).length;
    if (!mine && !theirs) {
      return (Rules.count(board, color) - Rules.count(board, Rules.other(color))) * 10000; // final: only discs count
    }
    let position = 0;
    for (let i = 0; i < 64; i++) {
      if (board[i] === color) position += WEIGHTS[i];
      else if (board[i]) position -= WEIGHTS[i];
    }
    return position + 5 * (mine - theirs);
  }

  // score of the position for `color`, who is to move
  function negamax(board, color, depth, alpha, beta) {
    const options = Rules.moves(board, color);
    if (!depth) return evaluate(board, color);
    if (!options.length) {
      if (!Rules.moves(board, Rules.other(color)).length) return evaluate(board, color);
      return -negamax(board, Rules.other(color), depth - 1, -beta, -alpha); // pass
    }
    for (const cell of options) {
      const score = -negamax(Rules.place(board, cell, color), Rules.other(color), depth - 1, -beta, -alpha);
      alpha = Math.max(alpha, score);
      if (alpha >= beta) break;
    }
    return alpha;
  }

  // highest score wins, ties are broken at random so the bot doesn't repeat itself
  function best(options, score) {
    let top = -Infinity,
      picks = [];
    for (const cell of options) {
      const s = score(cell);
      if (s > top) {
        top = s;
        picks = [cell];
      } else if (s === top) picks.push(cell);
    }
    return picks[Math.floor(Math.random() * picks.length)];
  }

  // a legal move for `color`, or null if there is none
  function choose(board, color, level) {
    const options = Rules.moves(board, color);
    if (!options.length) return null;
    if (level === "easy") return options[Math.floor(Math.random() * options.length)];
    if (level === "medium") return best(options, (c) => WEIGHTS[c] + Rules.flips(board, c, color).length);
    return best(
      options,
      (c) => -negamax(Rules.place(board, c, color), Rules.other(color), DEPTH - 1, -Infinity, Infinity),
    );
  }

  return { LEVELS, choose };
})();
