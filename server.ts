import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("disaster_relief.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS camps (
    id TEXT PRIMARY KEY,
    location TEXT NOT NULL,
    max_capacity INTEGER NOT NULL,
    food_packets INTEGER DEFAULT 0,
    medical_kits INTEGER DEFAULT 0,
    volunteers INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS victims (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    age INTEGER NOT NULL,
    health_condition TEXT CHECK(health_condition IN ('normal', 'critical')),
    camp_id TEXT,
    FOREIGN KEY(camp_id) REFERENCES camps(id)
  );

  CREATE TABLE IF NOT EXISTS distribution_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    victim_id TEXT,
    item_type TEXT, -- 'food' or 'medical'
    quantity INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(victim_id) REFERENCES victims(id)
  );
`);

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // API Routes
  
  // Camps
  app.get("/api/camps", (req, res) => {
    const camps = db.prepare(`
      SELECT c.*, (SELECT COUNT(*) FROM victims WHERE camp_id = c.id) as current_occupancy 
      FROM camps c
    `).all();
    res.json(camps);
  });

  app.post("/api/camps", (req, res) => {
    const { id, location, max_capacity, food_packets, medical_kits, volunteers } = req.body;
    try {
      db.prepare(`
        INSERT INTO camps (id, location, max_capacity, food_packets, medical_kits, volunteers)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, location, max_capacity, food_packets, medical_kits, volunteers);
      res.status(201).json({ message: "Camp added successfully" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Victims
  app.get("/api/victims", (req, res) => {
    const victims = db.prepare(`
      SELECT v.*, c.location as camp_location 
      FROM victims v 
      LEFT JOIN camps c ON v.camp_id = c.id
    `).all();
    res.json(victims);
  });

  app.post("/api/victims", (req, res) => {
    const { id, name, age, health_condition, camp_id } = req.body;
    
    // Check capacity
    const camp = db.prepare("SELECT max_capacity, (SELECT COUNT(*) FROM victims WHERE camp_id = ?) as current FROM camps WHERE id = ?").get(camp_id, camp_id) as any;
    
    if (!camp) return res.status(404).json({ error: "Camp not found" });
    if (camp.current >= camp.max_capacity) {
      return res.status(400).json({ error: "Camp is at maximum capacity" });
    }

    try {
      db.prepare(`
        INSERT INTO victims (id, name, age, health_condition, camp_id)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, name, age, health_condition, camp_id);
      res.status(201).json({ message: "Victim registered successfully" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Distribution
  app.post("/api/distribute", (req, res) => {
    const { victim_id, item_type, quantity } = req.body;
    
    const victim = db.prepare("SELECT * FROM victims WHERE id = ?").get(victim_id) as any;
    if (!victim) return res.status(404).json({ error: "Victim not found" });

    const camp = db.prepare("SELECT * FROM camps WHERE id = ?").get(victim.camp_id) as any;
    
    if (item_type === 'food') {
      if (camp.food_packets < quantity) return res.status(400).json({ error: "Insufficient food packets" });
      db.prepare("UPDATE camps SET food_packets = food_packets - ? WHERE id = ?").run(quantity, victim.camp_id);
    } else if (item_type === 'medical' || item_type === 'emergency_med') {
      const required = item_type === 'emergency_med' ? quantity * 2 : quantity; // Emergency kits use more resources or are just prioritized
      if (camp.medical_kits < required) return res.status(400).json({ error: "Insufficient medical kits" });
      db.prepare("UPDATE camps SET medical_kits = medical_kits - ? WHERE id = ?").run(required, victim.camp_id);
    }

    db.prepare("INSERT INTO distribution_logs (victim_id, item_type, quantity) VALUES (?, ?, ?)").run(victim_id, item_type, quantity);
    
    res.json({ message: "Resources distributed successfully" });
  });

  // Analytics Report
  app.get("/api/report", (req, res) => {
    const totalCamps = db.prepare("SELECT COUNT(*) as count FROM camps").get() as any;
    const totalVictims = db.prepare("SELECT COUNT(*) as count FROM victims").get() as any;
    const criticalVictims = db.prepare("SELECT COUNT(*) as count FROM victims WHERE health_condition = 'critical'").get() as any;
    
    const highestOccupancy = db.prepare(`
      SELECT id, location, (SELECT COUNT(*) FROM victims WHERE camp_id = camps.id) as count 
      FROM camps 
      ORDER BY count DESC LIMIT 1
    `).get() as any;

    const totalFoodDistributed = db.prepare("SELECT SUM(quantity) as sum FROM distribution_logs WHERE item_type = 'food'").get() as any;
    const totalMedicalDistributed = db.prepare("SELECT SUM(quantity) as sum FROM distribution_logs WHERE item_type = 'medical'").get() as any;

    res.json({
      totalCamps: totalCamps.count,
      totalVictims: totalVictims.count,
      criticalVictims: criticalVictims.count,
      highestOccupancyCamp: highestOccupancy || { location: "N/A", count: 0 },
      totalFoodDistributed: totalFoodDistributed.sum || 0,
      totalMedicalDistributed: totalMedicalDistributed.sum || 0
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
