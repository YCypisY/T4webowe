
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const swaggerUi = require('swagger-ui-express');
const swaggerDoc = require('swagger-jsdoc');

require('dotenv').config();
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.JWT_SECRET;

app.use(cors());
app.use(express.json());

const swaggerDocs = swaggerDoc({
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'projekt logowanie',
            version: '1.0.1'
        }
    },
    apis: ['./server.js']
});

app.use('/dokumentacja', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

async function initDatabase() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            display_name VARCHAR(100),
            bio TEXT,
            role VARCHAR(30) DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await pool.query(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS display_name VARCHAR(100),
        ADD COLUMN IF NOT EXISTS bio TEXT,
        ADD COLUMN IF NOT EXISTS role VARCHAR(30) DEFAULT 'user'
    `);

    const checkUser = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        ['admin@example.com']
    );

    if (checkUser.rows.length == 0) {
        const hash = await bcrypt.hash('Admin123!', 10);
        await pool.query(
            'INSERT INTO users (email, password_hash) VALUES ($1, $2)',
            ['admin@example.com', hash]
        );
        console.log("Utworzono konto admina...");
    }
}

/**
 * @swagger
 * /api/register:
 *   post:
 *     summary: Rejestracja użytkownika
 *     tags:
 *       - Użytkownicy
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 example: Haslo123!
 *             required:
 *               - email
 *               - password
 *     responses:
 *       201:
 *         description: Użytkownik został dodany do bazy
 *       400:
 *         description: Email i hasło są wymagane
 *       409:
 *         description: Użytkownik o takim adresie już istnieje
 *       500:
 *         description: Błąd serwera
 */
app.post('/api/register', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: 'Email i haslo sa wymagae.'
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id,email',
            [email, passwordHash]
        );

        return res.status(201).json({
            message: 'Uzytkownik zostal dodany do bazy.',
            user: result.rows[0]
        });

    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({
                message: 'Uzytkownik o takim adresie juz istnieje...'
            });
        }

        console.error(err);

        return res.status(500).json({
            message: 'Blad wewnetrzny serwera...'
        });
    }
});

/**
 * @swagger
 * /api/login:
 *   post:
 *     summary: Logowanie użytkownika
 *     tags:
 *       - Użytkownicy
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 example: Haslo123!
 *             required:
 *               - email
 *               - password
 *     responses:
 *       200:
 *         description: Logowanie zakończone sukcesem
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                   description: Token JWT użytkownika
 *                 email:
 *                   type: string
 *       401:
 *         description: Nieprawidłowy email lub hasło
 *       500:
 *         description: Błąd serwera
 */
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({
                message: "Nieprawidlowy email lub haslo."
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Nieprawidlowy email lub haslo."
            });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            SECRET_KEY,
            {
                expiresIn: '1h'
            }
        );

        return res.json({
            token,
            email: user.email
        });

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            message: "Błąd serwera w czasie logowania."
        });
    }
});

const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(403).json({
            message: "Brak tokenu."
        });
    }

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) {
            return res.status(401).json({
                message: "Token nieprawidlowy lub wygasl."
            });
        }

        req.user = decoded;
        next();
    });
};

/**
 * @swagger
 * /api/profile:
 *   patch:
 *     summary: Aktualizacja profilu użytkownika
 *     tags:
 *       - Profil
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               display_name:
 *                 type: string
 *                 maxLength: 100
 *                 example: Jan Kowalski
 *               bio:
 *                 type: string
 *                 maxLength: 2000
 *                 example: Jestem programistą.
 *     responses:
 *       200:
 *         description: Profil został zaktualizowany
 *       400:
 *         description: Nieprawidłowe dane profilu lub brak danych
 *       401:
 *         description: Nieprawidłowy lub wygasły token
 *       403:
 *         description: Brak tokenu
 *       404:
 *         description: Użytkownik nie istnieje
 *       500:
 *         description: Błąd serwera
 */
app.patch('/api/profile', verifyToken, async (req, res) => {
    const { display_name, bio } = req.body;

    if (display_name === undefined && bio === undefined) {
        return res.status(400).json({
            message: 'Nie podano żadnych danych do aktualizacji.'
        });
    }

    if (
        (display_name !== undefined &&
            (typeof display_name !== 'string' ||
                display_name.trim().length === 0 ||
                display_name.length > 100)) ||
        (bio !== undefined &&
            (typeof bio !== 'string' || bio.length > 2000))
    ) {
        return res.status(400).json({
            message: 'Nieprawidłowe dane profilu.'
        });
    }

    try {
        const result = await pool.query(`
            UPDATE users
            SET
                display_name = COALESCE($1, display_name),
                bio = COALESCE($2, bio)
            WHERE id = $3
            RETURNING id, email, display_name, bio, role, created_at
        `, [
            display_name === undefined ? null : display_name.trim(),
            bio === undefined ? null : bio,
            req.user.id
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Użytkownik nie istnieje.'
            });
        }

        return res.status(200).json({
            message: 'Profil został zaktualizowany.',
            user: result.rows[0]
        });

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            message: 'Błąd serwera.'
        });
    }
});

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Wyświetlenie wszystkich użytkowników
 *     tags:
 *       - Użytkownicy
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista użytkowników została przesłana
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       email:
 *                         type: string
 *                       created_at:
 *                         type: string
 *                         format: date-time
 *       401:
 *         description: Nieprawidłowy lub wygasły token
 *       403:
 *         description: Brak tokenu
 *       404:
 *         description: Brak użytkowników
 *       500:
 *         description: Nieoczekiwany błąd serwera
 */
app.get('/api/users', verifyToken, async (req, res) => {

    try {
        const result = await pool.query(
            'Select id,email,created_at from users'
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Nie mozna zadnych uzytkownikow.'
            });
        }

        return res.status(200).json({
            message: "Uzytkownicy przeslani",
            users: result.rows
        });

    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Wystapil nieoczekiwany blad. Przykro nam... Skrucha.."
        });
    }
});

/**
 * @swagger
 * /api/user:
 *   get:
 *     summary: Pobranie użytkownika na podstawie adresu email
 *     tags:
 *       - Użytkownicy
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 example: user@example.com
 *             required:
 *               - email
 *     responses:
 *       200:
 *         description: Użytkownik został pobrany
 *       401:
 *         description: Nieprawidłowy lub wygasły token
 *       403:
 *         description: Brak tokenu
 *       404:
 *         description: Nie znaleziono użytkownika
 *       500:
 *         description: Błąd serwera
 */
app.get('/api/user', verifyToken, async (req, res) => {

    const { email } = req.body;

    try {
        const result = await pool.query(
            'Select * from users where email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Nie ma uzytkownika.'
            });
        }

        return res.status(200).json({
            message: "Uzytkownik przeslany",
            user: result.rows[0]
        });

    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Wystapil nieoczekiwany blad. Przykro nam... Skrucha.."
        });
    }
});

/**
 * @swagger
 * /api/change-password:
 *   patch:
 *     summary: Zmiana hasła użytkownika
 *     tags:
 *       - Profil
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               oldPassword:
 *                 type: string
 *                 example: StareHaslo123!
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *                 example: NoweHaslo123!
 *             required:
 *               - oldPassword
 *               - newPassword
 *     responses:
 *       200:
 *         description: Hasło zostało zmienione
 *       400:
 *         description: Nieprawidłowe dane lub obecne hasło
 *       401:
 *         description: Nieprawidłowy lub wygasły token
 *       403:
 *         description: Brak tokenu
 *       404:
 *         description: Użytkownik nie istnieje
 *       500:
 *         description: Błąd serwera
 */
app.patch('/api/change-password', verifyToken, async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
        return res.status(400).json({
            message: 'Podaj obecne i nowe hasło.'
        });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({
            message: 'Nowe hasło musi mieć minimum 8 znaków.'
        });
    }

    try {
        const result = await pool.query(
            'SELECT password_hash FROM users WHERE id = $1',
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Użytkownik nie istnieje.'
            });
        }

        const isPasswordValid = await bcrypt.compare(
            oldPassword,
            result.rows[0].password_hash
        );

        if (!isPasswordValid) {
            return res.status(400).json({
                message: 'Obecne hasło jest nieprawidłowe.'
            });
        }

        const newPasswordHash = await bcrypt.hash(newPassword, 10);

        await pool.query(
            'UPDATE users SET password_hash = $1 WHERE id = $2',
            [newPasswordHash, req.user.id]
        );

        return res.status(200).json({
            message: 'Hasło zostało zmienione.'
        });

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            message: 'Błąd serwera.'
        });
    }
});


initDatabase()
    .then(() => {
        app.listen(PORT, () => {
            console.log("Serwer działa na http://localhost:3000");
        });
    })
    .catch((err) => {
        console.log("Nie udało sie polaczyc z baza...", err);
    });
