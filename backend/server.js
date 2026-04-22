require("dotenv").config();
const http = require("http");
const { app } = require("./src/app");
const { connectDb } = require("./src/config/db");
const { initSocket } = require("./src/sockets/socketServer");

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDb();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Failed to start backend:", error.message);
  process.exit(1);
});
