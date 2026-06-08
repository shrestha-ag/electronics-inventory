const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'inventory.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS parts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT,
    value TEXT,
    quantity INTEGER DEFAULT 0,
    location TEXT,
    datasheet TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'Active',
    schematic TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS project_components (
    projectId INTEGER NOT NULL,
    partId INTEGER NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (projectId, partId),
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (partId) REFERENCES parts(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS project_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    projectId INTEGER NOT NULL,
    dataUrl TEXT NOT NULL,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
  );
`);

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' })); // for photos
app.use(express.static(path.join(__dirname, 'public')));

// ---------- PARTS ----------
app.get('/api/parts', (req, res) => {
  res.json(db.prepare('SELECT * FROM parts ORDER BY name').all());
});

app.get('/api/parts/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM parts WHERE id = ?').get(req.params.id);
  row ? res.json(row) : res.status(404).json({ error: 'Not found' });
});

app.post('/api/parts', (req, res) => {
  const { name, category, value, quantity, location, datasheet, notes } = req.body;
  const info = db.prepare(`
    INSERT INTO parts (name, category, value, quantity, location, datasheet, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(name, category, value, quantity||0, location, datasheet, notes);
  res.json({ id: info.lastInsertRowid });
});

app.put('/api/parts/:id', (req, res) => {
  const { name, category, value, quantity, location, datasheet, notes } = req.body;
  db.prepare(`
    UPDATE parts SET name=?, category=?, value=?, quantity=?, location=?, datasheet=?, notes=?
    WHERE id=?
  `).run(name, category, value, quantity||0, location, datasheet, notes, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/parts/:id', (req, res) => {
  db.prepare('DELETE FROM parts WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---------- PROJECTS ----------
app.get('/api/projects', (req, res) => {
  const projects = db.prepare('SELECT * FROM projects ORDER BY createdAt DESC').all();
  const compStmt = db.prepare('SELECT partId, qty FROM project_components WHERE projectId=?');
  const photoStmt = db.prepare('SELECT id, dataUrl FROM project_photos WHERE projectId=?');
  for (const p of projects) {
    p.components = compStmt.all(p.id);
    p.photos = photoStmt.all(p.id);
    if (p.schematic) { try { p.schematic = JSON.parse(p.schematic); } catch {} }
  }
  res.json(projects);
});

app.get('/api/projects/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM projects WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  p.components = db.prepare('SELECT partId, qty FROM project_components WHERE projectId=?').all(p.id);
  p.photos = db.prepare('SELECT id, dataUrl FROM project_photos WHERE projectId=?').all(p.id);
  if (p.schematic) { try { p.schematic = JSON.parse(p.schematic); } catch {} }
  res.json(p);
});

app.post('/api/projects', (req, res) => {
  const { name, description, status } = req.body;
  const info = db.prepare(`
    INSERT INTO projects (name, description, status) VALUES (?, ?, ?)
  `).run(name, description, status || 'Active');
  res.json({ id: info.lastInsertRowid });
});

app.put('/api/projects/:id', (req, res) => {
  const { name, description, status } = req.body;
  db.prepare(`
    UPDATE projects SET name=?, description=?, status=? WHERE id=?
  `).run(name, description, status, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/projects/:id', (req, res) => {
  db.prepare('DELETE FROM projects WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// Schematic save
app.put('/api/projects/:id/schematic', (req, res) => {
  db.prepare('UPDATE projects SET schematic=? WHERE id=?')
    .run(JSON.stringify(req.body), req.params.id);
  res.json({ ok: true });
});

// Components
app.post('/api/projects/:id/components', (req, res) => {
  const { partId, qty } = req.body;
  db.prepare(`
    INSERT INTO project_components (projectId, partId, qty) VALUES (?, ?, ?)
    ON CONFLICT(projectId, partId) DO UPDATE SET qty = qty + excluded.qty
  `).run(req.params.id, partId, qty || 1);
  res.json({ ok: true });
});

app.delete('/api/projects/:id/components/:partId', (req, res) => {
  db.prepare('DELETE FROM project_components WHERE projectId=? AND partId=?')
    .run(req.params.id, req.params.partId);
  res.json({ ok: true });
});

// Photos
app.post('/api/projects/:id/photos', (req, res) => {
  const { dataUrl } = req.body;
  const info = db.prepare('INSERT INTO project_photos (projectId, dataUrl) VALUES (?, ?)')
    .run(req.params.id, dataUrl);
  res.json({ id: info.lastInsertRowid });
});

app.delete('/api/projects/:id/photos/:photoId', (req, res) => {
  db.prepare('DELETE FROM project_photos WHERE id=? AND projectId=?')
    .run(req.params.photoId, req.params.id);
  res.json({ ok: true });
});

// Backup / Restore
app.get('/api/export', (req, res) => {
  res.json({
    parts: db.prepare('SELECT * FROM parts').all(),
    projects: db.prepare('SELECT * FROM projects').all(),
    project_components: db.prepare('SELECT * FROM project_components').all(),
    project_photos: db.prepare('SELECT * FROM project_photos').all(),
    exportedAt: new Date().toISOString()
  });
});

app.post('/api/import', (req, res) => {
  const data = req.body;
  const importTx = db.transaction((d) => {
    if (d.parts) for (const p of d.parts) {
      db.prepare(`INSERT INTO parts (name,category,value,quantity,location,datasheet,notes)
                  VALUES (?,?,?,?,?,?,?)`)
        .run(p.name, p.category, p.value, p.quantity, p.location, p.datasheet, p.notes);
    }
    // (Projects with relationships left simple — extend if needed)
  });
  importTx(data);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`\n⚡ Electronics Inventory running at http://localhost:${PORT}`);
  console.log(`📁 Database file: ${DB_PATH}\n`);
});