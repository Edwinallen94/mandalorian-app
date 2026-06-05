const Database = require("better-sqlite3");
const db = new Database("mandalorian.db");

// Create the characters table if it doesn't exist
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

// Migrate: add threat_level column if it doesn't exist yet
try {
  db.exec("ALTER TABLE characters ADD COLUMN threat_level INTEGER DEFAULT 5");
  db.exec(`
    UPDATE characters SET threat_level = 9 WHERE name = 'Din Djarin';
    UPDATE characters SET threat_level = 10 WHERE name = 'Grogu';
    UPDATE characters SET threat_level = 8 WHERE name = 'Bo-Katan Kryze';
    UPDATE characters SET threat_level = 6 WHERE name = 'Greef Karga';
    UPDATE characters SET threat_level = 8 WHERE name = 'Cara Dune';
  `);
} catch {}

// Migrate: add seasons column if it doesn't exist yet
try {
  db.exec("ALTER TABLE characters ADD COLUMN seasons TEXT DEFAULT ''");
  db.exec(`
    UPDATE characters SET seasons = '1,2,3' WHERE name = 'Din Djarin';
    UPDATE characters SET seasons = '1,2,3' WHERE name = 'Grogu';
    UPDATE characters SET seasons = '2,3'   WHERE name = 'Bo-Katan Kryze';
    UPDATE characters SET seasons = '1,2,3' WHERE name = 'Greef Karga';
    UPDATE characters SET seasons = '1,2'   WHERE name = 'Cara Dune';
  `);
} catch {}

// Seed some starter characters if the table is empty
const count = db.prepare("SELECT COUNT(*) as count FROM characters").get();
if (count.count === 0) {
  const insert = db.prepare(`
    INSERT INTO characters (name, species, homeworld, affiliation, description, image_url, threat_level)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insert.run("Din Djarin","Human","Aq Vetina","Mandalorian Covert","The Mandalorian bounty hunter known as Mando.","/images/din-djarin.jpg",9);
  insert.run("Grogu","Unknown","Coruscant","Jedi Order","A Force-sensitive foundling, formerly known as Baby Yoda.","/images/grogu.jpg",10);
  insert.run("Bo-Katan Kryze","Human","Mandalore","Nite Owls","Mandalorian warrior and rightful heir to Mandalore.","/images/bo-katan.jpg",8);
  insert.run("Greef Karga","Human","Unknown","Bounty Hunters Guild","Leader of the Bounty Hunters Guild on Nevarro.","/images/greef-karga.jpg",6);
  insert.run("Cara Dune","Human","Alderaan","New Republic","Former Rebel shock trooper turned Marshal.","/images/cara-dune.jpg",8);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS relationships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id INTEGER NOT NULL,
    target_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    FOREIGN KEY (source_id) REFERENCES characters(id) ON DELETE CASCADE,
    FOREIGN KEY (target_id) REFERENCES characters(id) ON DELETE CASCADE,
    UNIQUE(source_id, target_id)
  )
`);

// Seed starter relationships if none exist
const relCount = db.prepare("SELECT COUNT(*) as count FROM relationships").get();
if (relCount.count === 0) {
  const rel = db.prepare("INSERT OR IGNORE INTO relationships (source_id, target_id, type) VALUES (?, ?, ?)");
  rel.run(1, 2, "guardian");  // Din Djarin → Grogu
  rel.run(1, 3, "ally");      // Din Djarin → Bo-Katan
  rel.run(1, 4, "ally");      // Din Djarin → Greef Karga
  rel.run(1, 5, "ally");      // Din Djarin → Cara Dune
  rel.run(3, 5, "ally");      // Bo-Katan → Cara Dune
}

module.exports = db;
