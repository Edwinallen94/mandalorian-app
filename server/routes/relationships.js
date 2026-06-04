const express = require("express");
const router = express.Router();
const db = require("../db");

// GET all relationships with character names
router.get("/", (req, res) => {
  const rows = db.prepare(`
    SELECT r.id, r.type,
      r.source_id, s.name as source_name, s.image_url as source_image,
      r.target_id, t.name as target_name, t.image_url as target_image
    FROM relationships r
    JOIN characters s ON s.id = r.source_id
    JOIN characters t ON t.id = r.target_id
  `).all();
  res.json(rows);
});

// POST - add relationship
router.post("/", (req, res) => {
  const { source_id, target_id, type } = req.body;
  if (!source_id || !target_id || !type)
    return res.status(400).json({ error: "source_id, target_id, and type are required" });
  if (source_id === target_id)
    return res.status(400).json({ error: "A character cannot relate to themselves" });
  try {
    const result = db
      .prepare("INSERT INTO relationships (source_id, target_id, type) VALUES (?, ?, ?)")
      .run(source_id, target_id, type);
    req.io.emit("relationship:added");
    res.json({ id: result.lastInsertRowid, message: "Relationship added!" });
  } catch {
    res.status(409).json({ error: "Relationship already exists" });
  }
});

// DELETE - remove relationship
router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM relationships WHERE id = ?").run(req.params.id);
  req.io.emit("relationship:deleted");
  res.json({ message: "Relationship removed!" });
});

module.exports = router;
