/* exported joinRoom */
// Online room over the Vert.x event bus bridge (plain WebSocket, no SockJS needed).
// Everyone in a room receives every message published to it, including their own.
function joinRoom(room, { onOpen, onMessage, onClose }) {
  const address = "room." + room;
  const ws = new WebSocket(location.origin.replace(/^http/, "ws") + "/eventbus/websocket");
  const send = (frame) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(frame));
  let ping;

  ws.onopen = () => {
    send({ type: "register", address });
    ping = setInterval(() => send({ type: "ping" }), 5000); // keeps the bridge session alive
    onOpen();
  };
  ws.onmessage = async (event) => {
    // the bridge sends binary frames, so the payload may arrive as a Blob
    const frame = JSON.parse(typeof event.data === "string" ? event.data : await event.data.text());
    if (frame.type === "rec" && frame.address === address) onMessage(frame.body);
  };
  ws.onclose = () => {
    clearInterval(ping);
    onClose();
  };

  return { publish: (body) => send({ type: "publish", address, body }) };
}
