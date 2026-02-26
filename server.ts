import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Database setup
const db = new Database("health_history.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_email TEXT,
    symptoms TEXT,
    risk_level TEXT,
    guidance TEXT,
    language TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// API Routes
app.post("/api/history/save", (req, res) => {
  const { symptoms, risk_level, guidance, language, userEmail } = req.body;
  
  try {
    const stmt = db.prepare(`
      INSERT INTO history (user_email, symptoms, risk_level, guidance, language)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(userEmail || "anonymous", symptoms, risk_level, guidance, language);
    res.json({ success: true });
  } catch (error) {
    console.error("Save history error:", error);
    res.status(500).json({ error: "Failed to save history" });
  }
});

app.get("/api/history", (req, res) => {
  const { email } = req.query;
  try {
    const stmt = db.prepare("SELECT * FROM history WHERE user_email = ? ORDER BY timestamp DESC LIMIT 10");
    const history = stmt.all(email || "anonymous");
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

app.delete("/api/history/:id", (req, res) => {
  const { id } = req.params;
  try {
    const stmt = db.prepare("DELETE FROM history WHERE id = ?");
    stmt.run(id);
    res.json({ success: true });
  } catch (error) {
    console.error("Delete history error:", error);
    res.status(500).json({ error: "Failed to delete history" });
  }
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
