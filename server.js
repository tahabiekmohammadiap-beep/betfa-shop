const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const db = new Database("betfa.db");
db.exec(`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
)`);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-secret-before-publishing",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 86400000 }
}));

app.post("/api/register", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || password.length < 8)
    return res.status(400).json({ message: "نام، ایمیل و رمز حداقل ۸ کاراکتری وارد کن." });
  const normalizedEmail = String(email).trim().toLowerCase();
  try {
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare("INSERT INTO users (name,email,password) VALUES (?,?,?)")
      .run(String(name).trim(), normalizedEmail, hash);
    req.session.user = { id: result.lastInsertRowid, name: String(name).trim(), email: normalizedEmail };
    res.json({ message: "حساب کاربری ساخته شد.", user: req.session.user });
  } catch (e) {
    if (String(e.code).includes("CONSTRAINT"))
      return res.status(409).json({ message: "این ایمیل قبلاً ثبت شده است." });
    res.status(500).json({ message: "خطای سرور؛ دوباره تلاش کن." });
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(String(email || "").trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password || "", user.password)))
    return res.status(401).json({ message: "ایمیل یا رمز عبور اشتباه است." });
  req.session.user = { id: user.id, name: user.name, email: user.email };
  res.json({ message: "با موفقیت وارد شدی.", user: req.session.user });
});

app.get("/api/me", (req, res) => res.json({ user: req.session.user || null }));
app.post("/api/logout", (req, res) => req.session.destroy(() => res.json({ message: "خارج شدی." })));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`BETFA Shop: http://localhost:${PORT}`));
