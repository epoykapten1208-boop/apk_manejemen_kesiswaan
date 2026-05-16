const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// === DATABASE ===
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_ahGlT7mC8yOg@ep-frosty-rice-aoazenh5-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  ssl: { rejectUnauthorized: false }
});

// === MIDDLEWARE ===
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'kesiswaan-secret-key-xi-pplg-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// === INIT DATABASE TABLES ===
async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(10) NOT NULL DEFAULT 'siswa',
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS siswa (
        id SERIAL PRIMARY KEY,
        nisn VARCHAR(20) UNIQUE NOT NULL,
        nama VARCHAR(100) NOT NULL,
        kelas VARCHAR(20) NOT NULL,
        jurusan VARCHAR(50) NOT NULL DEFAULT 'PPLG',
        alamat TEXT,
        no_hp VARCHAR(20),
        email VARCHAR(100),
        tanggal_lahir DATE,
        jenis_kelamin VARCHAR(10),
        foto_url TEXT,
        status VARCHAR(20) DEFAULT 'aktif',
        user_id INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Seed admin jika belum ada
    const adminExists = await client.query("SELECT id FROM users WHERE username = 'admin'");
    if (adminExists.rows.length === 0) {
      const hashed = await bcrypt.hash('admin123', 10);
      await client.query(
        "INSERT INTO users (username, password, role) VALUES ($1, $2, 'admin')",
        ['admin', hashed]
      );
      console.log('[DB] Admin default dibuat: admin / admin123');
    }
const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// === DATABASE ===
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_ahGlT7mC8yOg@ep-frosty-rice-aoazenh5-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  ssl: { rejectUnauthorized: false }
});

// === MIDDLEWARE ===
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  // PENTING: Gunakan environment variable untuk secret di production
  secret: process.env.SESSION_SECRET || 'kesiswaan-secret-key-xi-pplg-2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    // Di Vercel (HTTPS), set secure: true agar cookie berjalan dengan benar
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// === INIT DATABASE TABLES ===
// Di Vercel (serverless), fungsi ini dipanggil saat request pertama masuk
// karena tidak ada "server start" yang persisten.
let dbInitialized = false;

async function initDB() {
  if (dbInitialized) return;
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(10) NOT NULL DEFAULT 'siswa',
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS siswa (
        id SERIAL PRIMARY KEY,
        nisn VARCHAR(20) UNIQUE NOT NULL,
        nama VARCHAR(100) NOT NULL,
        kelas VARCHAR(20) NOT NULL,
        jurusan VARCHAR(50) NOT NULL DEFAULT 'PPLG',
        alamat TEXT,
        no_hp VARCHAR(20),
        email VARCHAR(100),
        tanggal_lahir DATE,
        jenis_kelamin VARCHAR(10),
        foto_url TEXT,
        status VARCHAR(20) DEFAULT 'aktif',
        user_id INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Seed admin jika belum ada
    const adminExists = await client.query("SELECT id FROM users WHERE username = 'admin'");
    if (adminExists.rows.length === 0) {
      const hashed = await bcrypt.hash('admin123', 10);
      await client.query(
        "INSERT INTO users (username, password, role) VALUES ($1, $2, 'admin')",
        ['admin', hashed]
      );
      console.log('[DB] Admin default dibuat: admin / admin123');
    }

    // Seed siswa contoh
    const siswaExists = await client.query("SELECT id FROM siswa LIMIT 1");
    if (siswaExists.rows.length === 0) {
      const pw1 = await bcrypt.hash('123456789012', 10);
      const pw2 = await bcrypt.hash('210987654321', 10);
      const u1 = await client.query(
        "INSERT INTO users (username, password, role) VALUES ($1, $2, 'siswa') RETURNING id",
        ['budi.santoso', pw1]
      );
      const u2 = await client.query(
        "INSERT INTO users (username, password, role) VALUES ($1, $2, 'siswa') RETURNING id",
        ['siti.rahayu', pw2]
      );
      await client.query(`
        INSERT INTO siswa (nisn, nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir, jenis_kelamin, status, user_id)
        VALUES 
          ('123456789012', 'Budi Santoso', 'XI PPLG 1', 'PPLG', 'Jl. Merdeka No. 10, Jakarta', '081234567890', 'budi@example.com', '2008-03-15', 'L', 'aktif', $1),
          ('210987654321', 'Siti Rahayu', 'XI PPLG 2', 'PPLG', 'Jl. Sudirman No. 5, Jakarta', '089876543210', 'siti@example.com', '2008-07-22', 'P', 'aktif', $2)
      `, [u1.rows[0].id, u2.rows[0].id]);
      console.log('[DB] Data siswa contoh dibuat');
    }

    dbInitialized = true;
    console.log('[DB] Database siap');
  } catch (err) {
    console.error('[DB] Error init:', err.message);
  } finally {
    client.release();
  }
}

// === MIDDLEWARE: jalankan initDB sebelum setiap request ===
// Diperlukan karena Vercel serverless tidak memiliki lifecycle "onStart"
app.use(async (req, res, next) => {
  try {
    await initDB();
    next();
  } catch (err) {
    console.error('[DB] Gagal inisialisasi:', err.message);
    res.status(500).json({ error: 'Database tidak tersedia' });
  }
});

// === AUTH MIDDLEWARE ===
function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin')
    return res.status(403).json({ error: 'Forbidden - Admin only' });
  next();
}

// === ROUTES: HALAMAN ===
app.get('/', (req, res) => {
  res.redirect('/auth');
});

app.get('/auth', (req, res) => {
  if (req.session.user) {
    return req.session.user.role === 'admin'
      ? res.redirect('/dashboard')
      : res.redirect('/profile');
  }
  res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

app.get('/dashboard', (req, res) => {
  if (!req.session.user) return res.redirect('/auth');
  if (req.session.user.role !== 'admin') return res.redirect('/profile');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/profile', (req, res) => {
  if (!req.session.user) return res.redirect('/auth');
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});

// === API: AUTH ===
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: 'Username dan password wajib diisi' });

  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    if (result.rows.length === 0)
      return res.status(401).json({ error: 'Username tidak ditemukan' });

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ error: 'Password salah' });

    req.session.user = { id: user.id, username: user.username, role: user.role };

    if (user.role === 'admin') {
      return res.json({ success: true, role: 'admin', redirect: '/dashboard' });
    } else {
      const siswaData = await pool.query('SELECT * FROM siswa WHERE user_id = $1', [user.id]);
      return res.json({
        success: true,
        role: 'siswa',
        redirect: '/profile',
        nisn: siswaData.rows[0]?.nisn
      });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, redirect: '/auth' });
});

app.get('/api/auth/me', requireLogin, (req, res) => {
  res.json({ user: req.session.user });
});

// === API: SISWA (CRUD) ===

// GET semua siswa (admin)
app.get('/api/siswa', requireAdmin, async (req, res) => {
  try {
    const { search, kelas, status, page = 1, limit = 10 } = req.query;
    let query = 'SELECT * FROM siswa WHERE 1=1';
    const params = [];
    let idx = 1;

    if (search) {
      query += ` AND (nama ILIKE $${idx} OR nisn ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }
    if (kelas) { query += ` AND kelas = $${idx}`; params.push(kelas); idx++; }
    if (status) { query += ` AND status = $${idx}`; params.push(status); idx++; }

    const countResult = await pool.query(query.replace('SELECT *', 'SELECT COUNT(*)'), params);
    const total = parseInt(countResult.rows[0].count);

    query += ` ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const result = await pool.query(query, params);
    res.json({ data: result.rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data siswa' });
  }
});

// GET siswa by ID atau NISN
app.get('/api/siswa/:id', requireLogin, async (req, res) => {
  try {
    const { id } = req.params;
    let result;

    if (req.session.user.role === 'siswa') {
      result = await pool.query('SELECT * FROM siswa WHERE user_id = $1', [req.session.user.id]);
    } else {
      result = await pool.query('SELECT * FROM siswa WHERE id = $1 OR nisn = $1', [id]);
    }

    if (result.rows.length === 0) return res.status(404).json({ error: 'Siswa tidak ditemukan' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data siswa' });
  }
});

// GET profil siswa sendiri
app.get('/api/siswa/me/profile', requireLogin, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM siswa WHERE user_id = $1', [req.session.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Data siswa tidak ditemukan' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST tambah siswa (admin)
app.post('/api/siswa', requireAdmin, async (req, res) => {
  const { nisn, nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir, jenis_kelamin, status, username_login } = req.body;
  if (!nisn || !nama || !kelas) return res.status(400).json({ error: 'NISN, nama, dan kelas wajib diisi' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const uname = username_login || nisn;
    const hashedPw = await bcrypt.hash(nisn, 10);
    const userResult = await client.query(
      "INSERT INTO users (username, password, role) VALUES ($1, $2, 'siswa') RETURNING id",
      [uname, hashedPw]
    );

    const siswaResult = await client.query(
      `INSERT INTO siswa (nisn, nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir, jenis_kelamin, status, user_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [nisn, nama, kelas, jurusan || 'PPLG', alamat, no_hp, email, tanggal_lahir || null, jenis_kelamin, status || 'aktif', userResult.rows[0].id]
    );

    await client.query('COMMIT');
    res.status(201).json({
      message: 'Siswa berhasil ditambahkan',
      data: siswaResult.rows[0],
      login_info: { username: uname, password: nisn }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'NISN atau username sudah terdaftar' });
    console.error(err);
    res.status(500).json({ error: 'Gagal menambahkan siswa' });
  } finally {
    client.release();
  }
});

// PUT update siswa (admin)
app.put('/api/siswa/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir, jenis_kelamin, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE siswa SET nama=$1, kelas=$2, jurusan=$3, alamat=$4, no_hp=$5, email=$6, 
       tanggal_lahir=$7, jenis_kelamin=$8, status=$9, updated_at=NOW()
       WHERE id=$10 RETURNING *`,
      [nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir || null, jenis_kelamin, status, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Siswa tidak ditemukan' });
    res.json({ message: 'Data siswa diperbarui', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal memperbarui data siswa' });
  }
});

// DELETE siswa (admin)
app.delete('/api/siswa/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const siswa = await client.query('SELECT user_id FROM siswa WHERE id = $1', [id]);
    if (siswa.rows.length === 0) return res.status(404).json({ error: 'Siswa tidak ditemukan' });

    await client.query('DELETE FROM siswa WHERE id = $1', [id]);
    if (siswa.rows[0].user_id) {
      await client.query('DELETE FROM users WHERE id = $1', [siswa.rows[0].user_id]);
    }
    await client.query('COMMIT');
    res.json({ message: 'Siswa berhasil dihapus' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Gagal menghapus siswa' });
  } finally {
    client.release();
  }
});

// GET statistik dashboard (admin)
app.get('/api/dashboard/stats', requireAdmin, async (req, res) => {
  try {
    const total = await pool.query('SELECT COUNT(*) FROM siswa');
    const aktif = await pool.query("SELECT COUNT(*) FROM siswa WHERE status = 'aktif'");
    const laki = await pool.query("SELECT COUNT(*) FROM siswa WHERE jenis_kelamin = 'L'");
    const perempuan = await pool.query("SELECT COUNT(*) FROM siswa WHERE jenis_kelamin = 'P'");
    const perKelas = await pool.query("SELECT kelas, COUNT(*) as jumlah FROM siswa GROUP BY kelas ORDER BY kelas");

    res.json({
      total: parseInt(total.rows[0].count),
      aktif: parseInt(aktif.rows[0].count),
      laki: parseInt(laki.rows[0].count),
      perempuan: parseInt(perempuan.rows[0].count),
      per_kelas: perKelas.rows
    });
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil statistik' });
  }
});

// === EXPORT untuk Vercel Serverless ===
// Vercel membutuhkan module.exports, bukan app.listen()
// Untuk local development, tetap jalankan listen() jika bukan di Vercel
if (process.env.VERCEL) {
  module.exports = app;
} else {
  initDB().then(() => {
    app.listen(PORT, () => {
      console.log(`[SERVER] Aplikasi Kesiswaan XI PPLG berjalan di http://localhost:${PORT}`);
      console.log(`[SERVER] Login admin: admin / admin123`);
    });
  });
}
    // Seed siswa contoh
    const siswaExists = await client.query("SELECT id FROM siswa LIMIT 1");
    if (siswaExists.rows.length === 0) {
      const pw1 = await bcrypt.hash('123456789012', 10); // nisn sebagai pw
      const pw2 = await bcrypt.hash('210987654321', 10);
      const u1 = await client.query(
        "INSERT INTO users (username, password, role) VALUES ($1, $2, 'siswa') RETURNING id",
        ['budi.santoso', pw1]
      );
      const u2 = await client.query(
        "INSERT INTO users (username, password, role) VALUES ($1, $2, 'siswa') RETURNING id",
        ['siti.rahayu', pw2]
      );
      await client.query(`
        INSERT INTO siswa (nisn, nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir, jenis_kelamin, status, user_id)
        VALUES 
          ('123456789012', 'Budi Santoso', 'XI PPLG 1', 'PPLG', 'Jl. Merdeka No. 10, Jakarta', '081234567890', 'budi@example.com', '2008-03-15', 'L', 'aktif', $1),
          ('210987654321', 'Siti Rahayu', 'XI PPLG 2', 'PPLG', 'Jl. Sudirman No. 5, Jakarta', '089876543210', 'siti@example.com', '2008-07-22', 'P', 'aktif', $2)
      `, [u1.rows[0].id, u2.rows[0].id]);
      console.log('[DB] Data siswa contoh dibuat');
    }

    console.log('[DB] Database siap');
  } catch (err) {
    console.error('[DB] Error init:', err.message);
  } finally {
    client.release();
  }
}

// === AUTH MIDDLEWARE ===
function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin')
    return res.status(403).json({ error: 'Forbidden - Admin only' });
  next();
}

// === ROUTES: HALAMAN ===
// Redirect / ke /auth
app.get('/', (req, res) => {
  res.redirect('/auth');
});

app.get('/auth', (req, res) => {
  if (req.session.user) {
    return req.session.user.role === 'admin'
      ? res.redirect('/dashboard')
      : res.redirect('/profile');
  }
  res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

app.get('/dashboard', (req, res) => {
  if (!req.session.user) return res.redirect('/auth');
  if (req.session.user.role !== 'admin') return res.redirect('/profile');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/profile', (req, res) => {
  if (!req.session.user) return res.redirect('/auth');
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});

// === API: AUTH ===
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: 'Username dan password wajib diisi' });

  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    if (result.rows.length === 0)
      return res.status(401).json({ error: 'Username tidak ditemukan' });

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ error: 'Password salah' });

    req.session.user = { id: user.id, username: user.username, role: user.role };

    if (user.role === 'admin') {
      return res.json({ success: true, role: 'admin', redirect: '/dashboard' });
    } else {
      // Cari data siswa berdasarkan user_id
      const siswaData = await pool.query('SELECT * FROM siswa WHERE user_id = $1', [user.id]);
      return res.json({ 
        success: true, 
        role: 'siswa', 
        redirect: '/profile',
        nisn: siswaData.rows[0]?.nisn 
      });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, redirect: '/auth' });
});

app.get('/api/auth/me', requireLogin, (req, res) => {
  res.json({ user: req.session.user });
});

// === API: SISWA (CRUD) ===

// GET semua siswa (admin)
app.get('/api/siswa', requireAdmin, async (req, res) => {
  try {
    const { search, kelas, status, page = 1, limit = 10 } = req.query;
    let query = 'SELECT * FROM siswa WHERE 1=1';
    const params = [];
    let idx = 1;

    if (search) {
      query += ` AND (nama ILIKE $${idx} OR nisn ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }
    if (kelas) { query += ` AND kelas = $${idx}`; params.push(kelas); idx++; }
    if (status) { query += ` AND status = $${idx}`; params.push(status); idx++; }

    const countResult = await pool.query(query.replace('SELECT *', 'SELECT COUNT(*)'), params);
    const total = parseInt(countResult.rows[0].count);

    query += ` ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const result = await pool.query(query, params);
    res.json({ data: result.rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data siswa' });
  }
});

// GET siswa by ID atau NISN
app.get('/api/siswa/:id', requireLogin, async (req, res) => {
  try {
    const { id } = req.params;
    let result;

    if (req.session.user.role === 'siswa') {
      // Siswa hanya bisa lihat datanya sendiri
      result = await pool.query('SELECT * FROM siswa WHERE user_id = $1', [req.session.user.id]);
    } else {
      result = await pool.query('SELECT * FROM siswa WHERE id = $1 OR nisn = $1', [id]);
    }

    if (result.rows.length === 0) return res.status(404).json({ error: 'Siswa tidak ditemukan' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data siswa' });
  }
});

// GET profil siswa sendiri (untuk halaman profile)
app.get('/api/siswa/me/profile', requireLogin, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM siswa WHERE user_id = $1', [req.session.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Data siswa tidak ditemukan' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST tambah siswa (admin)
app.post('/api/siswa', requireAdmin, async (req, res) => {
  const { nisn, nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir, jenis_kelamin, status, username_login } = req.body;
  if (!nisn || !nama || !kelas) return res.status(400).json({ error: 'NISN, nama, dan kelas wajib diisi' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Buat user login dengan NISN sebagai password
    const uname = username_login || nisn;
    const hashedPw = await bcrypt.hash(nisn, 10);
    const userResult = await client.query(
      "INSERT INTO users (username, password, role) VALUES ($1, $2, 'siswa') RETURNING id",
      [uname, hashedPw]
    );

    const siswaResult = await client.query(
      `INSERT INTO siswa (nisn, nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir, jenis_kelamin, status, user_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [nisn, nama, kelas, jurusan || 'PPLG', alamat, no_hp, email, tanggal_lahir || null, jenis_kelamin, status || 'aktif', userResult.rows[0].id]
    );

    await client.query('COMMIT');
    res.status(201).json({ 
      message: 'Siswa berhasil ditambahkan', 
      data: siswaResult.rows[0],
      login_info: { username: uname, password: nisn }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'NISN atau username sudah terdaftar' });
    console.error(err);
    res.status(500).json({ error: 'Gagal menambahkan siswa' });
  } finally {
    client.release();
  }
});

// PUT update siswa (admin)
app.put('/api/siswa/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir, jenis_kelamin, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE siswa SET nama=$1, kelas=$2, jurusan=$3, alamat=$4, no_hp=$5, email=$6, 
       tanggal_lahir=$7, jenis_kelamin=$8, status=$9, updated_at=NOW()
       WHERE id=$10 RETURNING *`,
      [nama, kelas, jurusan, alamat, no_hp, email, tanggal_lahir || null, jenis_kelamin, status, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Siswa tidak ditemukan' });
    res.json({ message: 'Data siswa diperbarui', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal memperbarui data siswa' });
  }
});

// DELETE siswa (admin)
app.delete('/api/siswa/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const siswa = await client.query('SELECT user_id FROM siswa WHERE id = $1', [id]);
    if (siswa.rows.length === 0) return res.status(404).json({ error: 'Siswa tidak ditemukan' });
    
    await client.query('DELETE FROM siswa WHERE id = $1', [id]);
    if (siswa.rows[0].user_id) {
      await client.query('DELETE FROM users WHERE id = $1', [siswa.rows[0].user_id]);
    }
    await client.query('COMMIT');
    res.json({ message: 'Siswa berhasil dihapus' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Gagal menghapus siswa' });
  } finally {
    client.release();
  }
});

// GET statistik dashboard (admin)
app.get('/api/dashboard/stats', requireAdmin, async (req, res) => {
  try {
    const total = await pool.query('SELECT COUNT(*) FROM siswa');
    const aktif = await pool.query("SELECT COUNT(*) FROM siswa WHERE status = 'aktif'");
    const laki = await pool.query("SELECT COUNT(*) FROM siswa WHERE jenis_kelamin = 'L'");
    const perempuan = await pool.query("SELECT COUNT(*) FROM siswa WHERE jenis_kelamin = 'P'");
    const perKelas = await pool.query("SELECT kelas, COUNT(*) as jumlah FROM siswa GROUP BY kelas ORDER BY kelas");

    res.json({
      total: parseInt(total.rows[0].count),
      aktif: parseInt(aktif.rows[0].count),
      laki: parseInt(laki.rows[0].count),
      perempuan: parseInt(perempuan.rows[0].count),
      per_kelas: perKelas.rows
    });
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil statistik' });
  }
});

// === START ===
initDB().then(() => {
  app.listen(3001, () => {
    console.log(`[SERVER] Aplikasi Kesiswaan XI PPLG berjalan di http://localhost:${PORT}`);
    console.log(`[SERVER] Login admin: admin / admin123`);
  });
});