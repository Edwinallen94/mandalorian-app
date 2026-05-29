const express = require("express");
const router = express.Router();
const db = require("../db");

// GET all characters
router.get("/", (req, res) => {
  const characters = db.prepare("SELECT * FROM characters").all();
  res.json(characters);
});

// GET single character
router.get("/:id", (req, res) => {
  const character = db
    .prepare("SELECT * FROM characters WHERE id = ?")
    .get(req.params.id);
  if (!character) return res.status(404).json({ error: "Character not found" });
  res.json(character);
});

// POST - add a new character
router.post("/", (req, res) => {
  const { name, species, homeworld, affiliation, description, image_url } =
    req.body;
  if (!name) return res.status(400).json({ error: "Name is required" });
  const result = db
    .prepare(
      `
    INSERT INTO characters (name, species, homeworld, affiliation, description, image_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `,
    )
    .run(name, species, homeworld, affiliation, description, image_url);
  res.json({ id: result.lastInsertRowid, message: "Character added!" });
});

// DELETE a character
router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM characters WHERE id = ?").run(req.params.id);
  res.json({ message: "Character deleted!" });
});

module.exports = router;
