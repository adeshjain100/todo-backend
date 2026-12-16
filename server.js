const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

// ====== CONFIG: fill these in ======
const DB_CONFIG = {
  host: "process.env.DB_HOST ", // MySQL VM IP
  port: 3306,
  user: "adesh",
  password: "nx2Tech123!",        // <-- enter your MySQL password here
  database: "adesh_db",
    allowPublicKeyRetrieval: true,

};
const PORT = 5000;
// ===================================

const app = express();
app.use(cors());
app.use(express.json());

let pool;

async function initDb() {
  pool = mysql.createPool({ ...DB_CONFIG, waitForConnections: true, connectionLimit: 10 });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      completed TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log("MySQL connected, table ready");
}

// Get all todos
app.get("/api/todos", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM todos ORDER BY id DESC");
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Add a todo
app.post("/api/todos", async (req, res) => {
  try {
    const { title } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ error: "Title required" });
    const [result] = await pool.query("INSERT INTO todos (title) VALUES (?)", [title.trim()]);
    const [rows] = await pool.query("SELECT * FROM todos WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Update a todo (title and/or completed)
app.put("/api/todos/:id", async (req, res) => {
  try {
    const { title, completed } = req.body;
    await pool.query(
      "UPDATE todos SET title = COALESCE(?, title), completed = COALESCE(?, completed) WHERE id = ?",
      [title ?? null, completed === undefined ? null : completed ? 1 : 0, req.params.id]
    );
    const [rows] = await pool.query("SELECT * FROM todos WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Delete a todo
app.delete("/api/todos/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM todos WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

initDb()
  .then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error("DB connection failed:", err.message);
    process.exit(1);
  });
