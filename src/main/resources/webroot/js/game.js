/* global Rules, Bot, joinRoom */
// Game page. Modes:
//   /game.html?bot=easy|medium|hard     — you (dark) against the computer
//   /game.html?room=new                 — create an online game, you play dark
//   /game.html?room=<code>&side=light   — join a friend's game (the invite link)
const params = new URLSearchParams(location.search);
const level = Bot.LEVELS.includes(params.get("bot")) ? params.get("bot") : null;
const me = !level && params.get("side") === "light" ? Rules.LIGHT : Rules.DARK;
const them = Rules.other(me);
const CELL = 50;

let game = Rules.newGame();
let room = null; // online only
let net = null;
let here = false; // the friend has connected
let greeted = false; // we have answered the friend's hello
let offline = false; // connection lost
let botTimer = null;

if (!level) {
  room = /^[a-z0-9]{4,16}$/.test(params.get("room")) ? params.get("room") : Math.random().toString(36).slice(2, 8);
  history.replaceState(null, "", `?room=${room}${me === Rules.LIGHT ? "&side=light" : ""}`);
}

// ---------- board ----------

const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
svg.setAttribute("viewBox", `0 0 ${8 * CELL} ${8 * CELL}`);
const shape = (tag, attrs) => {
  const el = document.createElementNS(svg.namespaceURI, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return svg.appendChild(el);
};
for (let i = 1; i < 8; i++) {
  shape("line", { x1: 0, y1: i * CELL, x2: 8 * CELL, y2: i * CELL });
  shape("line", { x1: i * CELL, y1: 0, x2: i * CELL, y2: 8 * CELL });
}
const center = (cell, axis) => ((axis ? Math.floor(cell / 8) : cell % 8) + 0.5) * CELL;
const discs = [],
  hints = [];
for (let cell = 0; cell < 64; cell++) {
  hints.push(shape("circle", { cx: center(cell, 0), cy: center(cell, 1), r: 6, class: "hint" }));
  discs.push(shape("circle", { cx: center(cell, 0), cy: center(cell, 1), r: 20, class: "disc" }));
}
document.getElementById("board").prepend(svg);

svg.addEventListener("click", (event) => {
  const rect = svg.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * 8);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * 8);
  if (x >= 0 && x < 8 && y >= 0 && y < 8) myMove(y * 8 + x);
});

// ---------- moves ----------

const myTurn = () => game.turn === me && !offline && (level || here);

function myMove(cell) {
  if (!myTurn()) return;
  const n = game.history.length;
  const next = Rules.play(game, cell);
  if (!next) return;
  game = next;
  render();
  if (net) net.publish({ from: me, type: "move", cell, n });
}

function botMove() {
  if (!level || game.turn !== them || botTimer) return;
  botTimer = setTimeout(() => {
    botTimer = null;
    game = Rules.play(game, Bot.choose(game.board, them, level)) || game;
    render();
  }, 600);
}

// ---------- online ----------

if (room) {
  net = joinRoom(room, {
    onOpen: () => net.publish({ from: me, type: "hello" }),
    onClose: () => {
      offline = true;
      render();
    },
    onMessage: (msg) => {
      if (msg.from !== them) return; // our own echo, or a third tab with the same side
      here = true;
      if (msg.type === "hello") {
        if (!greeted) {
          greeted = true;
          net.publish({ from: me, type: "hello" });
        }
        if (game.history.length) net.publish({ from: me, type: "history", history: game.history });
      } else if (msg.type === "history") {
        // the friend reloaded or we missed moves: take the longer game if it continues ours
        const theirs = msg.history;
        if (theirs.length > game.history.length && game.history.every((c, i) => c === theirs[i])) {
          game = Rules.replay(theirs) || game;
        }
      } else if (msg.type === "move") {
        if (msg.n === game.history.length && game.turn === them) game = Rules.play(game, msg.cell) || game;
        else if (msg.n > game.history.length) net.publish({ from: me, type: "hello" }); // ask for the history
      }
      render();
    },
  });
}

// ---------- view ----------

const opponent = level ? "Computer" : "Friend";
const $ = (id) => document.getElementById(id);

function status() {
  if (offline) return "Connection lost. Reload the page to continue.";
  if (room && !here) return "Waiting for your friend…";
  if (!game.turn) return "";
  const passed = game.turn === game.moved;
  if (game.turn === me) return passed ? `${opponent} has no moves. Your turn again` : "Your turn";
  if (passed) return `You have no moves. ${opponent}'s turn`;
  return level ? "Computer is thinking…" : `${opponent}'s turn`;
}

function render() {
  const legal = myTurn() ? Rules.moves(game.board, me) : [];
  const flipped = new Set(game.flipped);
  for (let cell = 0; cell < 64; cell++) {
    const color = game.board[cell];
    const disc = discs[cell];
    disc.setAttribute("class", "disc " + ["empty", "dark", "light"][color] + (cell === game.last ? " last" : ""));
    // flips ripple outwards from the new disc
    const dist = Math.max(
      Math.abs((cell % 8) - (game.last % 8)),
      Math.abs(Math.floor(cell / 8) - Math.floor(game.last / 8)),
    );
    disc.style.transitionDelay = flipped.has(cell) ? `${(dist - 1) * 70}ms` : "0ms";
    hints[cell].classList.toggle("show", legal.includes(cell));
  }

  for (const color of [Rules.DARK, Rules.LIGHT]) {
    const card = $(color === Rules.DARK ? "dark" : "light");
    card.querySelector(".name").textContent = color === me ? "You" : opponent;
    card.querySelector(".score").textContent = Rules.count(game.board, color);
    card.classList.toggle("current", game.turn === color && (level || here));
  }

  $("status").textContent = status();
  $("invite").hidden = !room || here || me !== Rules.DARK;
  if (!game.turn) showResult();
  botMove();
}

function showResult() {
  const mine = Rules.count(game.board, me),
    theirs = Rules.count(game.board, them);
  $("result_title").textContent = mine > theirs ? "You win" : mine < theirs ? "You lose" : "Draw";
  $("result_score").textContent = `${mine} : ${theirs}`;
  $("result").classList.toggle("win", mine > theirs);
  $("again").hidden = !level;
  $("result").hidden = false;
}

$("mode").textContent = level ? level[0].toUpperCase() + level.slice(1) : `Room ${room}`;
if (room) {
  $("invite_link").value = `${location.origin}/game.html?room=${room}&side=light`;
  $("copy").addEventListener("click", () => {
    navigator.clipboard.writeText($("invite_link").value).then(() => {
      $("copy").textContent = "Copied";
    });
  });
}
$("again").addEventListener("click", () => location.reload());

render();
