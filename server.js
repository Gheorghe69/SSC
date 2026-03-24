const express=require('express');
const cors = require('cors');
const {Pool}=require('pg');
const bcrypt=require('bcrypt');
require('dotenv').config();

const app=express();
app.use(cors());
app.use(express.json());
const pool =new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});
pool.connect((err,client,release)=>{
    if(err){
        return console.error('Eroare la conectarea cu baza de date',err.stack);

    }
    console.log('Conexiune reusite la PostgreSQL');
    release();
});
app.post('/api/register', async (req, res) => {
    const { username, email, password } = req.body;

    try {
        
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

     
        const queryText = 'INSERT INTO utilizatori(username, email, parola_hash) VALUES($1, $2, $3)';
        await pool.query(queryText, [username, email, hashedPassword]);

        res.status(201).json({ message: "Utilizator înregistrat cu succes!" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Eroare la înregistrare. Poate user-ul există deja?" });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Serverul SafeVault pornit pe http://localhost:${PORT}`);
});

