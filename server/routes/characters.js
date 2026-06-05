const express = require("express");
const router = express.Router();
const db = require("../db");
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

// Helper: fetch image URL from Wookieepedia by character name
async function getWookieepediaImage(name) {
  try {
    const encoded = encodeURIComponent(name.replace(/ /g, "_"));

    // Try direct page lookup first
    const directRes = await fetch(
      `https://starwars.fandom.com/api.php?action=query&prop=pageimages&format=json&pithumbsize=600&titles=${encoded}`,
      { headers: { "User-Agent": "Mozilla/5.0" } },
    );
    const directData = await directRes.json();
    const directPage = Object.values(directData.query.pages)[0];
    if (directPage.thumbnail) return directPage.thumbnail.source;

    // Fall back to search to find the right page title
    const searchRes = await fetch(
      `https://starwars.fandom.com/api.php?action=query&list=search&srsearch=${encoded}&format=json&srlimit=1`,
      { headers: { "User-Agent": "Mozilla/5.0" } },
    );
    const searchData = await searchRes.json();
    const results = searchData.query.search;
    if (!results.length) return "";

    const pageTitle = encodeURIComponent(results[0].title.replace(/ /g, "_"));
    const imgRes = await fetch(
      `https://starwars.fandom.com/api.php?action=query&prop=pageimages&format=json&pithumbsize=600&titles=${pageTitle}`,
      { headers: { "User-Agent": "Mozilla/5.0" } },
    );
    const imgData = await imgRes.json();
    const imgPage = Object.values(imgData.query.pages)[0];
    return imgPage.thumbnail?.source || "";
  } catch (e) {
    return "";
  }
}

// Seed images only for characters that have none
async function seedImages() {
  const characters = db
    .prepare("SELECT * FROM characters WHERE image_url = '' OR image_url IS NULL")
    .all();
  for (const c of characters) {
    const image = await getWookieepediaImage(c.name);
    if (image) {
      db.prepare("UPDATE characters SET image_url = ? WHERE id = ?").run(image, c.id);
    }
  }
}

seedImages();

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

// POST - add new character
router.post("/", async (req, res) => {
  const { name, species, homeworld, affiliation, description, image_url, threat_level, seasons } =
    req.body;
  if (!name) return res.status(400).json({ error: "Name is required" });
  const image = image_url || (await getWookieepediaImage(name));
  const seasonsStr = Array.isArray(seasons) ? seasons.join(",") : (seasons || "");
  const result = db
    .prepare(
      `INSERT INTO characters (name, species, homeworld, affiliation, description, image_url, threat_level, seasons)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(name, species, homeworld, affiliation, description, image, threat_level ?? 5, seasonsStr);
  const newChar = db.prepare("SELECT * FROM characters WHERE id = ?").get(result.lastInsertRowid);
  req.io.emit("character:added", newChar);
  res.json({ id: result.lastInsertRowid, message: "Character added!" });
});

// PUT - edit a character
router.put("/:id", async (req, res) => {
  const { name, species, homeworld, affiliation, description, image_url, threat_level, seasons } =
    req.body;
  const existing = db
    .prepare("SELECT image_url FROM characters WHERE id = ?")
    .get(req.params.id);
  const image =
    image_url || (await getWookieepediaImage(name)) || existing?.image_url || "";
  const seasonsStr = Array.isArray(seasons) ? seasons.join(",") : (seasons || "");
  db.prepare(
    `UPDATE characters SET name=?, species=?, homeworld=?, affiliation=?, description=?, image_url=?, threat_level=?, seasons=?
     WHERE id=?`
  ).run(name, species, homeworld, affiliation, description, image, threat_level ?? 5, seasonsStr, req.params.id);
  const updated = db.prepare("SELECT * FROM characters WHERE id = ?").get(req.params.id);
  req.io.emit("character:updated", updated);
  res.json({ message: "Character updated!" });
});

// DELETE a character
router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM characters WHERE id = ?").run(req.params.id);
  req.io.emit("character:deleted", { id: parseInt(req.params.id) });
  res.json({ message: "Character deleted!" });
});

// GET stats
router.get("/stats/summary", (req, res) => {
  const total = db.prepare("SELECT COUNT(*) as count FROM characters").get().count;

  const byAffiliation = db
    .prepare("SELECT affiliation as label, COUNT(*) as count FROM characters WHERE affiliation != '' GROUP BY affiliation ORDER BY count DESC")
    .all();

  const bySpecies = db
    .prepare("SELECT species as label, COUNT(*) as count FROM characters WHERE species != '' GROUP BY species ORDER BY count DESC")
    .all();

  const byHomeworld = db
    .prepare("SELECT homeworld as label, COUNT(*) as count FROM characters WHERE homeworld != '' AND homeworld != 'Unknown' GROUP BY homeworld ORDER BY count DESC")
    .all();

  res.json({ total, byAffiliation, bySpecies, byHomeworld });
});

module.exports = router;
