const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const rooms = new Map();
const makeCode = () => crypto.randomBytes(3).toString("hex").toUpperCase();

io.on("connection", (socket) => {
  socket.on("create-room", (callback) => {
    let code;
    do { code = makeCode(); } while (rooms.has(code));
    rooms.set(code, { host: socket.id, controller: null });
    socket.join(`room:${code}`);
    socket.data.room = code;
    if (typeof callback === "function") callback({ ok: true, code });
  });

  socket.on("join-room", ({ code }, callback) => {
    code = String(code || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      if (typeof callback === "function") callback({ ok: false, message: "No encuentro esa partida. Revisa el QR o el código." });
      return;
    }
    if (room.controller && io.sockets.sockets.has(room.controller)) {
      if (typeof callback === "function") callback({ ok: false, message: "Esta partida ya tiene un celular conectado." });
      return;
    }
    room.controller = socket.id;
    socket.join(`room:${code}`);
    socket.data.room = code;
    io.to(room.host).emit("controller-status", { connected: true });
    if (typeof callback === "function") callback({ ok: true });
  });

  socket.on("slash", (data) => {
    const code = socket.data.room;
    if (!code) return;
    const room = rooms.get(code);
    if (!room || room.controller !== socket.id) return;
    io.to(room.host).emit("slash", {
      dx: Math.max(-1, Math.min(1, Number(data.dx) || 0)),
      dy: Math.max(-1, Math.min(1, Number(data.dy) || 0)),
      power: Math.max(0.2, Math.min(1, Number(data.power) || 0.5)),
      at: Date.now()
    });
  });

  socket.on("disconnect", () => {
    const code = socket.data.room;
    if (!code) return;
    const room = rooms.get(code);
    if (!room) return;
    if (room.host === socket.id) {
      rooms.delete(code);
      io.to(`room:${code}`).emit("room-closed");
    } else if (room.controller === socket.id) {
      room.controller = null;
      io.to(room.host).emit("controller-status", { connected: false });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Slash Arena listo en el puerto ${PORT}`);
});
