const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const crypto = require('crypto'); // Modul nativ pentru criptare
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Configurare Bază de Date
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// Configurare Criptare Simetrică (AES-256-CBC)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'v-o_cheie_de_32_caractere_secreta'; 
const IV_LENGTH = 16; 

function encrypt(text) {
    let iv = crypto.randomBytes(IV_LENGTH);
    let cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    // Salvăm IV-ul alături de textul criptat pentru a putea decripta ulterior
    return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text) {
    try {
        let textParts = text.split(':');
        let iv = Buffer.from(textParts.shift(), 'hex');
        let encryptedText = Buffer.from(textParts.join(':'), 'hex');
        let decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString();
    } catch (e) {
        return "Eroare decriptare (parolă veche?)";
    }
}

pool.connect((err) => {
    if (err) return console.error('Eroare conectare DB:', err.stack);
    console.log('Conexiune reușită la PostgreSQL');
});

// --- RUTA: INREGISTRARE ---
app.post('/api/register', async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const queryText = 'INSERT INTO public.utilizatori(username, email, parola_hash) VALUES($1, $2, $3) RETURNING id';
        const result = await pool.query(queryText, [username, email, hashedPassword]);
        res.status(201).json({ message: "Utilizator creat!", userId: result.rows[0].id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Username sau Email deja existent." });
    }
});

// --- RUTA: LOGIN ---
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const userQuery = await pool.query('SELECT * FROM public.utilizatori WHERE username = $1', [username]);
        if (userQuery.rows.length > 0) {
            const user = userQuery.rows[0];
            const valid = await bcrypt.compare(password, user.parola_hash);
            if (valid) return res.json({ message: "Logat!", userId: user.id });
            return res.status(401).json({ error: "Parolă incorectă!" });
        }
        res.status(404).json({ error: "Utilizator negăsit!" });
    } catch (err) {
        res.status(500).json({ error: "Eroare server." });
    }
});

// --- RUTA: SALVARE PAROLĂ (CRIPTATĂ) ---
app.post('/api/save-password', async (req, res) => {
    const { userId, siteName, siteUser, sitePass } = req.body;
    try {
        const encryptedPass = encrypt(sitePass);
        const queryText = 'INSERT INTO public.passwords (user_id, site_name, site_username, site_password) VALUES ($1, $2, $3, $4) RETURNING *';
        await pool.query(queryText, [userId, siteName, siteUser, encryptedPass]);
        res.status(201).json({ message: "Salvat securizat!" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Eroare la salvare." });
    }
});

// --- RUTA: RECUPERARE PAROLE (CU DECRIPTARE) ---
app.get('/api/get-passwords/:userId', async (req, res) => {
    const userId = req.params.userId;
    try {
        const result = await pool.query('SELECT * FROM public.passwords WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
        const decryptedRows = result.rows.map(row => ({
            ...row,
            site_password: decrypt(row.site_password)
        }));
        res.json(decryptedRows);
    } catch (err) {
        res.status(500).json({ error: "Eroare la încărcare." });
    }
});

// --- RUTA: ȘTERGERE PAROLĂ ---
app.delete('/api/delete-password/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM public.passwords WHERE id = $1', [id]);
        res.status(200).send("Șters cu succes");
    } catch (err) {
        res.status(500).send("Eroare la ștergere");
    }
});

// --- RUTA: UPDATE PAROLĂ (OPȚIONAL) ---
app.put('/api/update-password/:id', async (req, res) => {
    const { id } = req.params;
    const { newPass } = req.body;
    try {
        const encrypted = encrypt(newPass);
        await pool.query('UPDATE public.passwords SET site_password = $1 WHERE id = $2', [encrypted, id]);
        res.status(200).json({ message: "Actualizat!" });
    } catch (err) {
        res.status(500).json({ error: "Eroare la update." });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server SafeVault activ pe portul ${PORT}`);
});