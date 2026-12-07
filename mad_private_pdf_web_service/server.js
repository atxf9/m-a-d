const express = require("express");
const session = require("express-session");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 10000;
const PASSWORD = process.env.SITE_PASSWORD;
const SECRET = process.env.SESSION_SECRET;

if (!PASSWORD) { console.error("Missing SITE_PASSWORD environment variable."); process.exit(1); }
if (!SECRET || SECRET.length < 32) { console.error("Missing or weak SESSION_SECRET. Set at least 32 characters in Render."); process.exit(1); }

const pdfPath = path.join(__dirname, "private", "MAD.pdf");
if (!fs.existsSync(pdfPath)) { console.error("PDF missing: private/MAD.pdf"); process.exit(1); }

app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
  scriptSrc: ["'self'", "'unsafe-inline'"], frameSrc: ["'self'"],
  objectSrc: ["'self'"], imgSrc: ["'self'", "data:"]
}}}));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(session({
  name: "mad.sid", secret: SECRET, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", maxAge: 2 * 60 * 60 * 1000 }
}));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10,
  standardHeaders: "draft-7", legacyHeaders: false });

function auth(req, res, next) {
  if (req.session && req.session.authenticated) return next();
  res.redirect("/");
}

app.get("/", (req, res) => {
  if (req.session && req.session.authenticated) return res.redirect("/viewer");
  res.type("html").send(`<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>MAD Practical Login</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;font-family:Arial;background:linear-gradient(135deg,#080f1e,#172554);color:#f8fafc}
.card{width:min(100%,440px);padding:34px;background:#101b30;border:1px solid #334155;border-radius:20px;box-shadow:0 24px 70px #0008}
h1{margin:0 0 10px;font-size:28px}p{color:#cbd5e1;line-height:1.6}input{width:100%;padding:15px;margin:14px 0;border-radius:10px;border:1px solid #475569;background:#020617;color:white;font-size:20px;letter-spacing:5px;text-align:center}
button{width:100%;padding:14px;border:0;border-radius:10px;background:#2563eb;color:white;font-size:16px;font-weight:bold;cursor:pointer}.hint{font-size:12px;color:#94a3b8;margin-top:18px}
</style></head><body><main class="card"><h1>MAD Practical PDF</h1>
<p>Enter the password to access the Mobile Application Development practical journal.</p>
<form method="post" action="/login"><input type="password" name="password" placeholder="Enter password" required autofocus><button>Unlock PDF</button></form>
${req.query.error ? '<p style="color:#fca5a5">Incorrect password. Please try again.</p>' : ''}
<div class="hint">Secure login · No QR code required · Works on computers and phones</div></main></body></html>`);
});

app.post("/login", limiter, (req, res, next) => {
  if (req.body.password !== PASSWORD) return res.redirect("/?error=1");
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.authenticated = true;
    res.redirect("/viewer");
  });
});

app.get("/viewer", auth, (req, res) => {
  res.type("html").send(`<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>MAD Practical PDF</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:18px;background:#0b1220;color:#f8fafc;font-family:Arial}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}
h1{font-size:22px;margin:0}.actions{display:flex;gap:10px;flex-wrap:wrap}
a,button{display:inline-block;padding:12px 16px;border:0;border-radius:9px;background:#2563eb;color:white;text-decoration:none;font-weight:bold;cursor:pointer;font-size:14px}button{background:#475569}
iframe{width:100%;height:calc(100vh - 100px);min-height:520px;border:1px solid #475569;border-radius:12px;background:white}
@media(max-width:600px){iframe{height:78vh;min-height:420px}}
</style></head><body><header><h1>MAD Practical Journal</h1><div class="actions">
<a href="/pdf?download=1">Download PDF</a><form method="post" action="/logout"><button>Lock / Logout</button></form>
</div></header><iframe src="/pdf" title="MAD Practical PDF"></iframe></body></html>`);
});

app.get("/pdf", auth, (req, res) => {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.type("application/pdf");
  res.setHeader("Content-Disposition", req.query.download === "1" ?
    'attachment; filename="MAD.pdf"' : 'inline; filename="MAD.pdf"');
  res.sendFile(pdfPath);
});

app.post("/logout", (req, res) => {
  if (!req.session) return res.redirect("/");
  req.session.destroy(() => { res.clearCookie("mad.sid"); res.redirect("/"); });
});

app.get("/health", (req, res) => res.status(200).send("OK"));
app.listen(PORT, "0.0.0.0", () => console.log(`MAD PDF service listening on ${PORT}`));
