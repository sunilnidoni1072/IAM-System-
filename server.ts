import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const db = new Database('iam.db');
const JWT_SECRET = 'iam-prototype-secret-key';

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resource TEXT,
    action TEXT, -- read, write, admin
    role_id INTEGER,
    FOREIGN KEY(role_id) REFERENCES roles(id)
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    full_name TEXT,
    role_id INTEGER,
    status TEXT DEFAULT 'active', -- active, disabled
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(role_id) REFERENCES roles(id)
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action TEXT,
    details TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Seed Initial Data
const seedData = () => {
  const rolesCount = db.prepare('SELECT count(*) as count FROM roles').get() as { count: number };
  if (rolesCount.count === 0) {
    const roles = [
      { name: 'Admin', desc: 'Full system access' },
      { name: 'Manager', desc: 'Manage projects and employees' },
      { name: 'Employee', desc: 'Standard access to project files' },
      { name: 'Intern', desc: 'Limited read-only access' },
      { name: 'HR Staff', desc: 'Access to HR systems' },
      { name: 'IT Support', desc: 'Server and system maintenance' }
    ];

    const insertRole = db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)');
    roles.forEach(r => insertRole.run(r.name, r.desc));

    // Permissions Matrix
    const perms = [
      // Admin: Everything
      { role: 'Admin', res: 'Admin Dashboard', act: 'admin' },
      { role: 'Admin', res: 'Email System', act: 'admin' },
      { role: 'Admin', res: 'HR System', act: 'admin' },
      { role: 'Admin', res: 'Project Files', act: 'admin' },
      { role: 'Admin', res: 'Server Access', act: 'admin' },
      
      // Manager
      { role: 'Manager', res: 'Email System', act: 'write' },
      { role: 'Manager', res: 'Project Files', act: 'write' },
      { role: 'Manager', res: 'HR System', act: 'read' },

      // Employee
      { role: 'Employee', res: 'Email System', act: 'write' },
      { role: 'Employee', res: 'Project Files', act: 'read' },

      // Intern
      { role: 'Intern', res: 'Email System', act: 'read' },
      { role: 'Intern', res: 'Project Files', act: 'read' },

      // HR Staff
      { role: 'HR Staff', res: 'HR System', act: 'write' },
      { role: 'HR Staff', res: 'Email System', act: 'write' },

      // IT Support
      { role: 'IT Support', res: 'Server Access', act: 'admin' },
      { role: 'IT Support', res: 'Email System', act: 'read' }
    ];

    const insertPerm = db.prepare(`
      INSERT INTO permissions (resource, action, role_id) 
      VALUES (?, ?, (SELECT id FROM roles WHERE name = ?))
    `);
    perms.forEach(p => insertPerm.run(p.res, p.act, p.role));

    // Default Admin User
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (username, password, full_name, role_id) 
      VALUES (?, ?, ?, (SELECT id FROM roles WHERE name = 'Admin'))
    `).run('admin', hashedPassword, 'System Administrator');
  }
};
seedData();

async function startServer() {
  const app = express();
  app.use(express.json());

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (e) {
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  // Logging Helper
  const logActivity = (userId: number, action: string, details: string) => {
    db.prepare('INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)').run(userId, action, details);
  };

  // API Routes
  app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare(`
      SELECT u.*, r.name as role_name 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE u.username = ?
    `).get(username) as any;

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.status === 'disabled') {
      return res.status(403).json({ error: 'Account disabled' });
    }

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role_name }, JWT_SECRET);
    logActivity(user.id, 'LOGIN', 'User logged into the system');
    res.json({ token, user: { id: user.id, username: user.username, role: user.role_name, fullName: user.full_name } });
  });

  // User Management (Admin Only)
  app.get('/api/users', authenticate, (req: any, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Forbidden' });
    const users = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.status, u.created_at, r.name as role_name, r.id as role_id
      FROM users u
      JOIN roles r ON u.role_id = r.id
    `).all();
    res.json(users);
  });

  app.post('/api/users', authenticate, (req: any, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Forbidden' });
    const { username, password, fullName, roleId } = req.body;
    const hashedPassword = bcrypt.hashSync(password, 10);
    try {
      const result = db.prepare(`
        INSERT INTO users (username, password, full_name, role_id) 
        VALUES (?, ?, ?, ?)
      `).run(username, hashedPassword, fullName, roleId);
      logActivity(req.user.id, 'USER_CREATE', `Created user: ${username}`);
      res.json({ id: result.lastInsertRowid });
    } catch (e) {
      res.status(400).json({ error: 'Username already exists' });
    }
  });

  app.patch('/api/users/:id', authenticate, (req: any, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Forbidden' });
    const { status, roleId, fullName } = req.body;
    const id = req.params.id;
    
    db.prepare(`
      UPDATE users SET status = COALESCE(?, status), role_id = COALESCE(?, role_id), full_name = COALESCE(?, full_name)
      WHERE id = ?
    `).run(status, roleId, fullName, id);
    
    logActivity(req.user.id, 'USER_UPDATE', `Updated user ID: ${id}`);
    res.json({ success: true });
  });

  // Roles & Permissions
  app.get('/api/roles', authenticate, (req, res) => {
    const roles = db.prepare('SELECT * FROM roles').all();
    res.json(roles);
  });

  app.get('/api/permissions', authenticate, (req, res) => {
    const perms = db.prepare(`
      SELECT p.*, r.name as role_name 
      FROM permissions p 
      JOIN roles r ON p.role_id = r.id
    `).all();
    res.json(perms);
  });

  app.get('/api/my-permissions', authenticate, (req: any, res) => {
    const perms = db.prepare(`
      SELECT resource, action 
      FROM permissions 
      WHERE role_id = (SELECT role_id FROM users WHERE id = ?)
    `).all(req.user.id);
    res.json(perms);
  });

  // Logs
  app.get('/api/logs', authenticate, (req: any, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Forbidden' });
    const logs = db.prepare(`
      SELECT l.*, u.username 
      FROM activity_logs l 
      JOIN users u ON l.user_id = u.id 
      ORDER BY l.timestamp DESC 
      LIMIT 100
    `).all();
    res.json(logs);
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(3000, '0.0.0.0', () => {
    console.log('Server running on http://localhost:3000');
  });
}

startServer();
