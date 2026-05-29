const Database = require("better-sqlite3");
const db = new Database("mandalorian.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS characters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    species TEXT,
    homeworld TEXT,
    affiliation TEXT,
    description TEXT,
    image_url TEXT
  )
`);

const count = db.prepare("SELECT COUNT(*) as count FROM characters").get();
if (count.count === 0) {
  const insert = db.prepare(`
    INSERT INTO characters (name, species, homeworld, affiliation, description, image_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insert.run(
    "Din Djarin",
    "Human",
    "Aq Vetina",
    "Mandalorian Covert",
    "The Mandalorian bounty hunter known as Mando.",
    "",
  );
  insert.run(
    "Grogu",
    "Unknown",
    "Coruscant",
    "Jedi Order",
    "A Force-sensitive foundling, formerly known as Baby Yoda.",
    "",
  );
  insert.run(
    "Bo-Katan Kryze",
    "Human",
    "Mandalore",
    "Nite Owls",
    "Mandalorian warrior and rightful heir to Mandalore.",
    "",
  );
  insert.run(
    "Greef Karga",
    "Human",
    "Unknown",
    "Bounty Hunters Guild",
    "Leader of the Bounty Hunters Guild on Nevarro.",
    "",
  );
  insert.run(
    "Cara Dune",
    "Human",
    "Alderaan",
    "New Republic",
    "Former Rebel shock trooper turned Marshal.",
    "",
  );
}

module.exports = db;
