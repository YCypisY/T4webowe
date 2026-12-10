const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');


require('dotenv').config();
const pool = require('./db');


const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.JWT_SECRET;

app.use(cors()); //pozowlenie na laczenie z angularem 4200
app.use(express.json()); //przesylanie danych w formacie json

// inicjowanie tabeli w pg
async function initDatabase(){
    await pool.query(`create table IF NOT EXISTS users(
	id SERIAL primary key,
	email VARCHAR(255) unique not null,
	password_hash VARCHAR(255) not null,
	created_at TIMESTAMP default current_timestamp 
)`);


    // dodawanie admina do bazy
    const checkUser = await pool.query('SELECT id FROM users WHERE email = $1', ['admin@example.com']);
    if(checkUser.rows.length == 0){
        const hash = await bcrypt.hash('Admin123!', 10);
        await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', ['admin@example.com', hash]);
        console.log("Utworzono konto admina...");

    }
}

// endpoint rejerstracja użytkownika
app.post('/api/register', async(req, res)=> {
    const {email, password} = req.body;
    if(!email || !password){
        return res.status(400).json({message: 'Email i haslo sa wymagae.', });
    }

    try{
        const passwordHash = await bcrypt.hash(password, 10);
        const result = await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id,email', [email, passwordHash] );
        return res.status(201).json({message: 'Uzytkownik zostal dodany do bazy.', user:result.rows[0]}); 


    }catch(err){
        if(err.code === '23505'){ //blad z Pg - zlamanie unique
            return res.status(409).json({message: 'Uzytkownik o takim adresie juz istnieje...'})
        }
        console.error(err);
        return res.status(500).json({message: 'Blad wewnetrzny serwera...'});
    }


})


// endpoint logowania
app.post('/api/login', async(req, res)=>{
    const {email, password} = req.body;
    try{
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0]
        if(!user){
            return res.status(401).json({message: "Nieprawidlowy email lub haslo."})
        }

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if(!isPasswordValid){
            return res.status(401).json({message: "Nieprawidlowy email lub haslo."})
        }

        // generowanie tokena JWT np. 1h
        const token = jwt.sign({id:user.id, email: user.email}, SECRET_KEY, {
            expiresIn: '1h'
        });

        return res.json({token, email: user.email});
        // return res.status(200).json({message: "Zalogowano..."});



    }catch(err){
        console.error(err);
        return res.status(500).json({message: "Błąd serwera w czasie logowania."})
    }

});


// Middleware do weryfikacji tokenu JWT
const verifyToken = (req, res,next)=>{
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];  //Bearer Token
    if(!token){
        return res.status(403).json({message: "Brak tokenu."});
    }
    jwt.verify(token, SECRET_KEY, (err,decoded) =>{
        if(err){
            return res.status(401).json({message: "Token nieprawidlowy lub wygasl."});
        }
        req.user = decoded;
        next();

    });
};


// endpoint do profilu
app.get('/api/profile', verifyToken, async(req,res)=>{
    try{
        const result = await pool.query('SELECT id,email,created_at FROM users where id = $1', [req.user.id]);
        if(result.rows.length === 0){
            return res.status(404).json({message: 'Uzytkownik nie istnieje lub profil nie moze byc zaladowany.'})
        }
        return res.json({message: 'Witaj w profilu...', user:result.rows[0] });

    }catch(err){
        console.error(err);
        return res.status(500).json({message: "Wystapil nieoczekiwany blad. Przykro nam... Skrucha.."})
    }
});


//wyswietlanie wszystkich uzytkownikow: id, email, created_at

app.get('/api/users', verifyToken, async(req,res)=>{
  
    try{
        const result = await pool.query('Select id,email,created_at from users');
        if(result.rows.length === 0){
            return res.status(404).json({message: 'Nie mozna zadnych uzytkownikow.'})
            
        }
        return res.status(200).json({message: "Uzytkownicy przeslani", users:result.rows})
        
    }catch(err){
        console.log(err);
        return res.status(500).json({message: "Wystapil nieoczekiwany blad. Przykro nam... Skrucha.."})
    }

});

app.get('/api/user', verifyToken, async(req,res)=>{

    const {email} = req.body;
    
    try{
        const result = await pool.query('Select * from users where email = $1', [email]);
        if(result.rows.length === 0){
            return res.status(404).json({message: 'Nie ma uzytkownika.'})
            
        }
        return res.status(200).json({message: "Uzytkownik przeslany", user:result.rows[0]})

    }catch(err){
        console.log(err);
        return res.status(500).json({message: "Wystapil nieoczekiwany blad. Przykro nam... Skrucha.."})
    }

});


// inicjacja

initDatabase()
.then(() => {
    app.listen(PORT, () => {
       console.log("Serwer działa na http://localhost") 
    });
}).
catch((err) =>{
    console.log("Nie udało sie polaczyc z baza...", err)
});
