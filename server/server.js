const express = require("express");
const cors = require("cors");
const path = require("path");
const charactersRouter = require("./routes/characters");

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use("/images", express.static("public/images"));
// Serve frontend files
app.use(express.static(path.join(__dirname, "..")));

// Routes
app.use("/api/characters", charactersRouter);

const axios = require("axios");

app.get("/proxy-image", async (req, res) => {
  try {
    const response = await axios.get(req.query.url, {
      responseType: "stream",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });
    response.data.pipe(res);
  } catch (e) {
    res.status(404).send("Image not found");
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
