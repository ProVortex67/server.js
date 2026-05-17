const express = require("express");
const crypto = require("crypto");

const app = express();
app.use(express.json());
app.use(express.static("public"));

const sessions = {};
const messages = [];

// 👑 Admin Accounts
const ADMINS = {
  duck: "1234",
  owner: "supersecret"
};

// 🚪 LOGIN
app.post("/login", (req, res) => {
  const { name, password } = req.body;

  let role = "user";

  if (ADMINS[name] && ADMINS[name] === password) {
    role = "admin";
  }

  const token = crypto.randomBytes(24).toString("hex");
  const uid = crypto.randomUUID();

  sessions[token] = { name, role, uid };

  res.json({ token, name, role, uid });
});

// 🔐 AUTH MIDDLEWARE
function auth(req, res, next) {
  const token = req.headers["authorization"];
  if (!token || !sessions[token]) {
    return res.status(401).json({ error: "not authorized" });
  }
  req.user = sessions[token];
  next();
}

// 💬 GET MESSAGES
app.get("/messages", (req, res) => {
  res.json(messages.slice(-50));
});

// 💬 SEND MESSAGE
app.post("/send", auth, (req, res) => {
  const msg = {
    id: crypto.randomUUID(),
    name: req.user.name,
    uid: req.user.uid,
    role: req.user.role,
    text: req.body.text,
    ts: Date.now()
  };

  messages.push(msg);
  res.json(msg);
});

// 🛑 BAN USER (admin only)
const banned = new Set();

app.post("/ban", auth, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "no permission" });
  }

  banned.add(req.body.uid);
  res.json({ ok: true });
});

// 🚫 block banned users
app.use((req, res, next) => {
  if (req.user && banned.has(req.user.uid)) {
    return res.status(403).json({ error: "banned" });
  }
  next();
});

app.listen(3000, () => {
  console.log("Chat running on http://localhost:3000");
});