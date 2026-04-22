let ioRef = null;

function initSocket(server) {
  const { Server } = require("socket.io");
  ioRef = new Server(server, { cors: { origin: "*" } });

  ioRef.on("connection", (socket) => {
    socket.emit("message", { text: "Connected to Smart Fleet socket" });
  });
}

function getIo() {
  return ioRef;
}

module.exports = { initSocket, getIo };
