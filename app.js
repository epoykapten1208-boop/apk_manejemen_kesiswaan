const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://neondb_owner:npg_bsrQ90cnXwEW@ep-solitary-waterfall-aoowamp4-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'kesiswaan-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 jam
}));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// ==================== INIT DATABASE ====================
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS siswa (
        id SERIAL PRIMARY KEY,
        nisn VARCHAR(20) UNIQUE NOT NULL,
        nama VARCHAR(100) NOT NULL,
        kelas VARCHAR(20),
        jurusan VARCHAR(50),
        jenis_kelamin VARCHAR(10),
        tempat_lahir VARCHAR(50),
        tanggal_lahir DATE,
        alamat TEXT,
        no_telp VARCHAR(20),
        email VARCHAR(100),
        nama_ortu VARCHAR(100),
        foto VARCHAR(255),
        status VARCHAR(20) DEFAULT 'aktif',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(10) NOT NULL DEFAULT 'siswa',
        nisn VARCHAR(20),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Buat akun admin default jika belum ada
    const adminExist = await pool.query("SELECT id FROM users WHERE username = 'admin'");
    if (adminExist.rows.length === 0) {
      const hash = await bcrypt.hash('admin123', 10);
      await pool.query(
        "INSERT INTO users (username, password, role) VALUES ('admin', $1, 'admin')",
        [hash]
      );
      console.log('Admin default dibuat: username=admin, password=admin123');
    }

    console.log('Database berhasil diinisialisasi');
  } catch (err) {
    console.error('Error inisialisasi database:', err.message);
  }
}

// ==================== MIDDLEWARE AUTH ====================
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) return next();
  res.status(401).json({ success: false, message: 'Unauthorized' });
}

function isAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') return next();
  res.status(403).json({ success: false, message: 'Forbidden - Admin only' });
}

// ==================== ROUTE ROOT ====================
app.get('/', (req, res) => {
  res.redirect('/auth.html');
});

// ==================== API AUTH ====================

// Login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    if (result.rows.length === 0) {
      return res.json({ success: false, message: 'Username tidak ditemukan' });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.json({ success: false, message: 'Password salah' });
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role,
      nisn: user.nisn
    };

    res.json({
      success: true,
      role: user.role,
      redirect: user.role === 'admin' ? '/index.html' : '/profile.html'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error server: ' + err.message });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, redirect: '/auth.html' });
});

// Cek sesi aktif
app.get('/api/auth/me', (req, res) => {
  if (req.session && req.session.user) {
    res.json({ success: true, user: req.session.user });
  } else {
    res.json({ success: false });
  }
});

// ==================== API SISWA (Admin) ====================

// GET semua siswa
app.get('/api/siswa', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { search, kelas, status } = req.query;
    let query = 'SELECT * FROM siswa WHERE 1=1';
    const params = [];
    let i = 1;

    if (search) {
      query += ` AND (nama ILIKE $${i} OR nisn ILIKE $${i})`;
      params.push(`%${search}%`);
      i++;
    }
    if (kelas) {
      query += ` AND kelas = $${i}`;
      params.push(kelas);
      i++;
    }
    if (status) {
      query += ` AND status = $${i}`;
      params.push(status);
      i++;
    }

    query += ' ORDER BY nama ASC';
    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET siswa by ID
app.get('/api/siswa/:id', isAuthenticated, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM siswa WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.json({ success: false, message: 'Siswa tidak ditemukan' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET profil siswa (untuk siswa yang login)
app.get('/api/siswa/profil/saya', isAuthenticated, async (req, res) => {
  try {
    const nisn = req.session.user.nisn;
    if (!nisn) return res.json({ success: false, message: 'NISN tidak terdaftar pada akun ini' });
    const result = await pool.query('SELECT * FROM siswa WHERE nisn = $1', [nisn]);
    if (result.rows.length === 0) return res.json({ success: false, message: 'Data siswa tidak ditemukan' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST tambah siswa
app.post('/api/siswa', isAuthenticated, isAdmin, async (req, res) => {
  const { nisn, nama, kelas, jurusan, jenis_kelamin, tempat_lahir, tanggal_lahir, alamat, no_telp, email, nama_ortu, status, password } = req.body;
  try {
    // Cek NISN duplikat
    const cek = await pool.query('SELECT id FROM siswa WHERE nisn = $1', [nisn]);
    if (cek.rows.length > 0) return res.json({ success: false, message: 'NISN sudah terdaftar' });

    const result = await pool.query(
      `INSERT INTO siswa (nisn, nama, kelas, jurusan, jenis_kelamin, tempat_lahir, tanggal_lahir, alamat, no_telp, email, nama_ortu, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [nisn, nama, kelas, jurusan, jenis_kelamin, tempat_lahir, tanggal_lahir, alamat, no_telp, email, nama_ortu, status || 'aktif']
    );

    // Buat akun user untuk siswa
    const pw = password || nisn; // default password = nisn
    const hash = await bcrypt.hash(pw, 10);
    await pool.query(
      "INSERT INTO users (username, password, role, nisn) VALUES ($1, $2, 'siswa', $3) ON CONFLICT (username) DO NOTHING",
      [nisn, hash, nisn]
    );

    res.json({ success: true, message: 'Siswa berhasil ditambahkan', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT update siswa
app.put('/api/siswa/:id', isAuthenticated, isAdmin, async (req, res) => {
  const { nisn, nama, kelas, jurusan, jenis_kelamin, tempat_lahir, tanggal_lahir, alamat, no_telp, email, nama_ortu, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE siswa SET nisn=$1, nama=$2, kelas=$3, jurusan=$4, jenis_kelamin=$5,
       tempat_lahir=$6, tanggal_lahir=$7, alamat=$8, no_telp=$9, email=$10, nama_ortu=$11, status=$12
       WHERE id=$13 RETURNING *`,
      [nisn, nama, kelas, jurusan, jenis_kelamin, tempat_lahir, tanggal_lahir, alamat, no_telp, email, nama_ortu, status, req.params.id]
    );
    if (result.rows.length === 0) return res.json({ success: false, message: 'Siswa tidak ditemukan' });
    res.json({ success: true, message: 'Data siswa berhasil diupdate', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE siswa
app.delete('/api/siswa/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const siswa = await pool.query('SELECT nisn FROM siswa WHERE id = $1', [req.params.id]);
    if (siswa.rows.length === 0) return res.json({ success: false, message: 'Siswa tidak ditemukan' });

    await pool.query('DELETE FROM users WHERE nisn = $1', [siswa.rows[0].nisn]);
    await pool.query('DELETE FROM siswa WHERE id = $1', [req.params.id]);

    res.json({ success: true, message: 'Siswa berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET statistik dashboard
app.get('/api/dashboard/stats', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const total = await pool.query('SELECT COUNT(*) FROM siswa');
    const aktif = await pool.query("SELECT COUNT(*) FROM siswa WHERE status = 'aktif'");
    const perKelas = await pool.query('SELECT kelas, COUNT(*) as jumlah FROM siswa GROUP BY kelas ORDER BY kelas');
    const perJurusan = await pool.query('SELECT jurusan, COUNT(*) as jumlah FROM siswa GROUP BY jurusan ORDER BY jurusan');

    res.json({
      success: true,
      data: {
        total: parseInt(total.rows[0].count),
        aktif: parseInt(aktif.rows[0].count),
        per_kelas: perKelas.rows,
        per_jurusan: perJurusan.rows
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== START SERVER ====================
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
    console.log(`Akses: http://localhost:${PORT}/auth.html`);
  });
});