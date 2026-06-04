const express = require("express");
const cors = require("cors");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
const axios = require("axios");
const charactersRouter = require("./routes/characters");
const chatRouter = require("./routes/chat");
const relationshipsRouter = require("./routes/relationships");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use("/images", express.static("public/images"));
app.use(express.static(path.join(__dirname, "..")));

// Attach io to requests so routes can emit events
app.use((req, _res, next) => { req.io = io; next(); });

// Routes
app.use("/api/characters", charactersRouter);
app.use("/api/chat", chatRouter);
app.use("/api/relationships", relationshipsRouter);

app.get("/proxy-image", async (req, res) => {
  try {
    const response = await axios.get(req.query.url, {
      responseType: "stream",
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
    });
    response.data.pipe(res);
  } catch (e) {
    res.status(404).send("Image not found");
  }
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.on("disconnect", () => console.log("Client disconnected:", socket.id));
});

server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
