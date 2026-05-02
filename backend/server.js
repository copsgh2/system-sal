const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

// Klucz do szyfrowania tokenów logowania
const JWT_SECRET = 'projekt_2026_klucz';

// Połączenie z bazą danych
const pool = mysql.createPool({
  host: 'localhost', 
  user: 'root', 
  password: '', 
  database: 'room_reservations_pro'
});

// ZABEZPIECZENIE (Middleware): Sprawdza, czy użytkownik ma ważny token
const auth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ message: 'Zaloguj się najpierw!' });
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Sesja wygasła. Zaloguj się ponownie.' });
    req.user = user; 
    next();
  });
};

// --- LOGOWANIE I REJESTRACJA ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    await pool.query('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, hash]);
    res.status(201).json({ message: 'Konto zostało utworzone pomyślnie!' });
  } catch (e) { 
    res.status(500).json({ error: 'Błąd rejestracji. Taki email może już istnieć.' }); 
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (rows.length > 0 && await bcrypt.compare(password, rows[0].password_hash)) {
      const token = jwt.sign({ id: rows[0].id }, JWT_SECRET, { expiresIn: '24h' });
      res.json({ token });
    } else {
      res.status(401).json({ message: 'Błędny email lub hasło' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- SALE I REZERWACJE ---

// Pobieranie listy dostępnych sal
app.get('/api/rooms', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM rooms');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Globalna lista rezerwacji (Harmonogram)
app.get('/api/all-reservations', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT res.id, COALESCE(r.name, 'Nieznana sala') as room_name, res.start_time, res.end_time, res.total_price 
      FROM reservations res 
      LEFT JOIN rooms r ON res.room_id = r.id 
      ORDER BY res.start_time DESC
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 🟢 NOWE: Pobieranie detali JEDNEGO rekordu (Wymóg z PDF)
app.get('/api/reservations/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM reservations WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Nie znaleziono rezerwacji' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dodawanie nowej rezerwacji
app.post('/api/reservations', auth, async (req, res) => {
  try {
    const { room_id, start_time, end_time, total_price } = req.body;

    if (new Date(end_time) <= new Date(start_time)) {
      return res.status(400).json({ message: 'Błąd: Czas zakończenia musi być późniejszy!' });
    }

    const [conflict] = await pool.query(
      `SELECT id FROM reservations WHERE room_id = ? AND (start_time < ? AND end_time > ?)`,
      [room_id, end_time, start_time]
    );

    if (conflict.length > 0) return res.status(400).json({ message: 'SALA ZAJĘTA: Termin już zarezerwowany!' });

    await pool.query(
      'INSERT INTO reservations (user_id, room_id, start_time, end_time, total_price) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, room_id, start_time, end_time, total_price]
    );
    res.status(201).json({ message: 'Rezerwacja utworzona pomyślnie!' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 🟢 NOWE: Edycja rekordu (Wymóg z PDF)
app.put('/api/reservations/:id', auth, async (req, res) => {
  try {
    const { room_id, start_time, end_time, total_price } = req.body;
    const resId = req.params.id;

    if (new Date(end_time) <= new Date(start_time)) {
      return res.status(400).json({ message: 'Błąd: Czas zakończenia musi być późniejszy!' });
    }

    // Sprawdzamy kolizję, ale OMIJAMY edytowaną rezerwację (id != ?)
    const [conflict] = await pool.query(
      `SELECT id FROM reservations WHERE room_id = ? AND id != ? AND (start_time < ? AND end_time > ?)`,
      [room_id, resId, end_time, start_time]
    );

    if (conflict.length > 0) return res.status(400).json({ message: 'SALA ZAJĘTA: Termin nachodzi na inną rezerwację!' });

    await pool.query(
      'UPDATE reservations SET room_id = ?, start_time = ?, end_time = ?, total_price = ? WHERE id = ?',
      [room_id, start_time, end_time, total_price, resId]
    );
    res.json({ message: 'Rezerwacja zaktualizowana pomyślnie!' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Usuwanie rezerwacji
app.delete('/api/reservations/:id', auth, async (req, res) => {
  try {
    await pool.query('DELETE FROM reservations WHERE id = ?', [req.params.id]);
    res.json({ message: 'Rezerwacja usunięta pomyślnie' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.listen(3000, () => console.log('SERWER BACKEND DZIAŁA NA PORCIE 3000'));