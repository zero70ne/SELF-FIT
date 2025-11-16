const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.'));

// Database setup
const db = new sqlite3.Database('./fitness.db');

// Initialize database tables
db.serialize(() => {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Contact messages table
    db.run(`CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Workout logs table
    db.run(`CREATE TABLE IF NOT EXISTS workout_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        workout_type TEXT NOT NULL,
        duration INTEGER,
        calories_burned INTEGER,
        date DATE DEFAULT CURRENT_DATE,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )`);

    // BMI records table
    db.run(`CREATE TABLE IF NOT EXISTS bmi_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        height REAL NOT NULL,
        weight REAL NOT NULL,
        bmi REAL NOT NULL,
        category TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )`);
});

// Routes

// Contact form submission
app.post('/api/contact', (req, res) => {
    const { name, email, message } = req.body;
    
    db.run('INSERT INTO contacts (name, email, message) VALUES (?, ?, ?)', 
        [name, email, message], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Failed to save message' });
        }
        res.json({ success: true, message: 'Message sent successfully!' });
    });
});

// User registration
app.post('/api/register', async (req, res) => {
    const { name, email, password } = req.body;
    
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        
        db.run('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', 
            [name, email, hashedPassword], function(err) {
            if (err) {
                if (err.code === 'SQLITE_CONSTRAINT') {
                    return res.status(400).json({ error: 'Email already exists' });
                }
                return res.status(500).json({ error: 'Registration failed' });
            }
            
            const token = jwt.sign({ userId: this.lastID }, JWT_SECRET);
            res.json({ success: true, token, user: { id: this.lastID, name, email } });
        });
    } catch (error) {
        res.status(500).json({ error: 'Registration failed' });
    }
});

// User login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
        if (err || !user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }
        
        const token = jwt.sign({ userId: user.id }, JWT_SECRET);
        res.json({ 
            success: true, 
            token, 
            user: { id: user.id, name: user.name, email: user.email } 
        });
    });
});

// Save BMI record
app.post('/api/bmi', (req, res) => {
    const { height, weight, bmi, category, userId } = req.body;
    
    db.run('INSERT INTO bmi_records (user_id, height, weight, bmi, category) VALUES (?, ?, ?, ?, ?)', 
        [userId || null, height, weight, bmi, category], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Failed to save BMI record' });
        }
        res.json({ success: true, id: this.lastID });
    });
});

// Get user's BMI history
app.get('/api/bmi/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.all('SELECT * FROM bmi_records WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', 
        [userId], (err, records) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to fetch BMI records' });
        }
        res.json(records);
    });
});

// Log workout
app.post('/api/workout', (req, res) => {
    const { userId, workoutType, duration, caloriesBurned } = req.body;
    
    db.run('INSERT INTO workout_logs (user_id, workout_type, duration, calories_burned) VALUES (?, ?, ?, ?)', 
        [userId || null, workoutType, duration, caloriesBurned], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Failed to log workout' });
        }
        res.json({ success: true, id: this.lastID });
    });
});

// Get workout stats
app.get('/api/stats/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.all(`SELECT 
                COUNT(*) as total_workouts,
                SUM(duration) as total_duration,
                SUM(calories_burned) as total_calories,
                AVG(calories_burned) as avg_calories
            FROM workout_logs 
            WHERE user_id = ?`, [userId], (err, stats) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to fetch stats' });
        }
        res.json(stats[0]);
    });
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🏋️ SELF-FIT Server running on http://localhost:${PORT}`);
});