const express = require("express");
const router = express.Router();
const Anthropic = require("@anthropic-ai/sdk");
const db = require("../db");

const client = new Anthropic();

router.post("/", async (req, res) => {
  const { characterId, message, history = [] } = req.body;
  if (!message) return res.status(400).json({ error: "Message is required" });

  const character = db
    .prepare("SELECT * FROM characters WHERE id = ?")
    .get(characterId);
  if (!character) return res.status(404).json({ error: "Character not found" });

  const systemPrompt = `You are ${character.name} from The Mandalorian universe. Respond fully in character.

Character facts:
- Species: ${character.species || "Unknown"}
- Homeworld: ${character.homeworld || "Unknown"}
- Affiliation: ${character.affiliation || "Unknown"}
- Background: ${character.description || ""}

Stay in character at all times. Use the speech patterns, personality, and knowledge that ${character.name} would have. Keep responses concise (2-4 sentences). Never break character or acknowledge you are an AI.`;

  const messages = [
    ...history,
    { role: "user", content: message },
  ];

  try {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 300,
      system: systemPrompt,
      messages,
    });

    const reply = response.content[0].text;
    res.json({ reply });
  } catch (e) {
    console.error("Claude API error:", e.message);
    res.status(500).json({ error: "Failed to get response from Claude" });
  }
});

module.exports = router;
