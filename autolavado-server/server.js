/* ============================================================
   AquaLavado · Servidor central
   Node.js + Express + JWT + Socket.io
   Almacenamiento en archivo JSON (sin dependencias nativas:
   funciona en cualquier versión de Node, sin compilar nada).
   ============================================================ */
const express = require('express');
const http = require('http');
const path = require('path');
const os = require('os');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const DATA_PATH = path.join(__dirname, 'autolavado-data.json');

/* ---------------- Base de datos (archivo JSON) ---------------- */
let DB = { users: [], records: [], expenses: [], config: {} };

function load(){
  try {
    if (fs.existsSync(DATA_PATH)) DB = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  } catch(e){
    console.error('No se pudo leer autolavado-data.json:', e.message);
    // respaldo del archivo dañado para no perderlo
    try { fs.copyFileSync(DATA_PATH, DATA_PATH + '.corrupto-' + Date.now()); } catch(_){}
  }
  DB.users = DB.users || [];
  DB.records = DB.records || [];
  DB.expenses = DB.expenses || [];
  DB.config = DB.config || {};
}

function save(){
  // escritura atómica: escribe a un temporal y luego renombra
  try {
    const tmp = DATA_PATH + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(DB));
    fs.renameSync(tmp, DATA_PATH);
  } catch(e){
    console.error('No se pudo guardar la base de datos:', e.message);
  }
}

function getConfig(key){ return DB.config[key] != null ? DB.config[key] : null; }
function setConfig(key, value){ DB.config[key] = value; save(); }

load();

/* ---- secreto JWT persistente ---- */
let JWT_SECRET = getConfig('jwt_secret');
if (!JWT_SECRET){ JWT_SECRET = crypto.randomBytes(32).toString('hex'); setConfig('jwt_secret', JWT_SECRET); }

/* ---- valores por defecto ---- */
const DEFAULT_PRICES = {
  moto:      { normal:70,  cera:90  },
  auto:      { normal:85,  cera:120 },
  cam_ch:    { normal:120, cera:170 },
  cam_gr:    { normal:150, cera:200 },
  trailer_p: { normal:200, cera:250 },
  trailer_m: { normal:300, cera:360 },
  trailer_g: { normal:400, cera:480 }
};
if (getConfig('biz') === null) setConfig('biz', 'Mi Autolavado');
if (getConfig('prices') === null) setConfig('prices', DEFAULT_PRICES);
else {
  // migración de formato plano {clave:numero} -> {clave:{normal,cera}}
  const p = getConfig('prices'); let changed = false;
  for (const k of Object.keys(p)) if (typeof p[k] === 'number'){ p[k] = { normal:p[k], cera:p[k] }; changed = true; }
  if (changed) setConfig('prices', p);
}
if (getConfig('ownerPct') === null) setConfig('ownerPct', 50);             // % de ingresos para el dueño
if (getConfig('gastosDe') === null) setConfig('gastosDe', 'trabajadores'); // quién absorbe los gastos

/* ---- usuarios por defecto (cámbialos al primer uso) ---- */
function nextUserId(){ return DB.users.reduce((m,u)=>Math.max(m,u.id),0) + 1; }
function ensureUser(username, name, pw, role){
  if (!DB.users.find(u => u.username === username)){
    DB.users.push({
      id: nextUserId(), username, name,
      password_hash: bcrypt.hashSync(pw, 10),
      role, created_at: new Date().toISOString()
    });
    save();
    console.log(`  · Usuario creado: ${username} / ${pw}  (rol: ${role})`);
  }
}
ensureUser('admin',  'Administrador', 'admin123',  'admin');
ensureUser('cajero', 'Cajero',        'cajero123', 'cajero');

/* ---------------- Servidor HTTP + Express ---------------- */
const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* ---- middleware de autenticación ---- */
function auth(req, res, next){
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Falta sesión' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch(e){ return res.status(401).json({ error: 'Sesión expirada' }); }
}
function adminOnly(req, res, next){
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Solo el administrador puede hacer esto' });
  next();
}

/* ---------------- Rutas de autenticación ---------------- */
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Faltan datos' });
  const u = DB.users.find(x => x.username === String(username).trim().toLowerCase());
  if (!u || !bcrypt.compareSync(password, u.password_hash))
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
  const token = jwt.sign({ id: u.id, username: u.username, name: u.name, role: u.role }, JWT_SECRET, { expiresIn: '12h' });
  res.json({ token, user: { id: u.id, username: u.username, name: u.name, role: u.role } });
});

app.get('/api/me', auth, (req, res) => res.json({ user: req.user }));

/* ---------------- Configuración / precios / reparto ---------------- */
function configPayload(){
  return {
    biz: getConfig('biz'),
    prices: getConfig('prices'),
    ownerPct: Number(getConfig('ownerPct') ?? 50),
    gastosDe: getConfig('gastosDe') || 'trabajadores'
  };
}
app.get('/api/config', auth, (req, res) => res.json(configPayload()));

app.put('/api/config', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  if (typeof b.biz === 'string') setConfig('biz', b.biz.trim() || 'Mi Autolavado');
  if (b.prices && typeof b.prices === 'object'){
    const clean = {};
    for (const k of Object.keys(b.prices)){
      const v = b.prices[k];
      if (v && typeof v === 'object') clean[k] = { normal: Number(v.normal)||0, cera: Number(v.cera)||0 };
      else clean[k] = { normal: Number(v)||0, cera: Number(v)||0 };
    }
    setConfig('prices', clean);
  }
  if (b.ownerPct != null){ let n = Number(b.ownerPct); if (isNaN(n)) n = 50; setConfig('ownerPct', Math.max(0, Math.min(100, n))); }
  if (typeof b.gastosDe === 'string' && ['trabajadores','dueno','total'].includes(b.gastosDe)) setConfig('gastosDe', b.gastosDe);
  const payload = configPayload();
  io.emit('config:updated', payload);
  res.json(payload);
});

/* ---------------- Registros de lavados ---------------- */
function recordsDesc(){ return [...DB.records].sort((a,b) => String(b.fecha).localeCompare(String(a.fecha))); }

app.get('/api/records', auth, (req, res) => res.json(recordsDesc()));

app.post('/api/records', auth, (req, res) => {
  const b = req.body || {};
  if (!b.price_key || !b.vehiculo)
    return res.status(400).json({ error: 'Falta el tipo de vehículo' });
  const rec = {
    id: 'r_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex'),
    fecha: new Date().toISOString(),
    cliente: String(b.cliente || '').trim(),
    tel: (b.tel || '').toString().trim(),
    price_key: String(b.price_key),
    vehiculo: String(b.vehiculo),
    servicio: String(b.servicio || 'Normal'),
    placa: (b.placa || '').toString().trim().toUpperCase(),
    descripcion: (b.descripcion || '').toString().trim(),
    pago: String(b.pago || 'Efectivo'),
    precio: Number(b.precio) || 0,
    notas: (b.notas || '').toString().trim(),
    cajero: req.user.name,
    created_at: new Date().toISOString()
  };
  DB.records.push(rec); save();
  io.emit('record:new', rec);          // sincroniza a todos los dispositivos
  res.json(rec);
});

app.delete('/api/records/:id', auth, adminOnly, (req, res) => {
  const n = DB.records.length;
  DB.records = DB.records.filter(r => r.id !== req.params.id);
  if (DB.records.length === n) return res.status(404).json({ error: 'No encontrado' });
  save();
  io.emit('record:deleted', { id: req.params.id });
  res.json({ ok: true });
});

app.delete('/api/records', auth, adminOnly, (req, res) => {
  DB.records = []; save();
  io.emit('records:cleared', {});
  res.json({ ok: true });
});

/* ---------------- Gastos operativos (solo admin) ---------------- */
function expensesDesc(){ return [...DB.expenses].sort((a,b) => String(b.fecha).localeCompare(String(a.fecha))); }

app.get('/api/expenses', auth, adminOnly, (req, res) => res.json(expensesDesc()));

app.post('/api/expenses', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  if (!b.concepto || b.monto == null) return res.status(400).json({ error: 'Falta concepto o monto' });
  const monto = Number(b.monto) || 0;
  if (monto <= 0) return res.status(400).json({ error: 'El monto debe ser mayor a 0' });
  let fecha = new Date().toISOString();
  if (b.fecha){ const d = new Date(b.fecha); if (!isNaN(d)) fecha = d.toISOString(); }
  const exp = {
    id: 'g_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex'),
    fecha,
    concepto: String(b.concepto).trim(),
    categoria: String(b.categoria || 'Otros'),
    monto,
    usuario: req.user.name,
    created_at: new Date().toISOString()
  };
  DB.expenses.push(exp); save();
  io.emit('expense:new', exp);
  res.json(exp);
});

app.delete('/api/expenses/:id', auth, adminOnly, (req, res) => {
  const n = DB.expenses.length;
  DB.expenses = DB.expenses.filter(e => e.id !== req.params.id);
  if (DB.expenses.length === n) return res.status(404).json({ error: 'No encontrado' });
  save();
  io.emit('expense:deleted', { id: req.params.id });
  res.json({ ok: true });
});

/* ---------------- Gestión de usuarios (solo admin) ---------------- */
app.get('/api/users', auth, adminOnly, (req, res) => {
  res.json(DB.users.map(u => ({ id:u.id, username:u.username, name:u.name, role:u.role, created_at:u.created_at }))
                   .sort((a,b)=>a.id-b.id));
});

app.post('/api/users', auth, adminOnly, (req, res) => {
  const { username, name, password, role } = req.body || {};
  if (!username || !password || !name) return res.status(400).json({ error: 'Faltan datos' });
  const uname = String(username).trim().toLowerCase();
  if (!/^[a-z0-9_]+$/.test(uname)) return res.status(400).json({ error: 'Usuario: solo letras, números y _' });
  if (DB.users.find(u => u.username === uname)) return res.status(409).json({ error: 'Ese usuario ya existe' });
  const r = (role === 'admin') ? 'admin' : 'cajero';
  DB.users.push({ id: nextUserId(), username: uname, name: String(name).trim(),
    password_hash: bcrypt.hashSync(String(password), 10), role: r, created_at: new Date().toISOString() });
  save();
  res.json({ ok: true });
});

app.put('/api/users/:id/password', auth, adminOnly, (req, res) => {
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ error: 'Falta la contraseña' });
  const u = DB.users.find(x => x.id === Number(req.params.id));
  if (!u) return res.status(404).json({ error: 'No encontrado' });
  u.password_hash = bcrypt.hashSync(String(password), 10); save();
  res.json({ ok: true });
});

app.delete('/api/users/:id', auth, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta' });
  const target = DB.users.find(u => u.id === id);
  if (!target) return res.status(404).json({ error: 'No encontrado' });
  const admins = DB.users.filter(u => u.role === 'admin').length;
  if (target.role === 'admin' && admins <= 1) return res.status(400).json({ error: 'Debe quedar al menos un administrador' });
  DB.users = DB.users.filter(u => u.id !== id); save();
  res.json({ ok: true });
});

/* ---------------- Socket.io (sincronización) ---------------- */
io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  try { socket.user = jwt.verify(token, JWT_SECRET); next(); }
  catch(e){ next(new Error('no-auth')); }
});
io.on('connection', () => { /* solo recibe difusiones */ });

/* ---------------- Arranque ---------------- */
function localIPs(){
  const nets = os.networkInterfaces(); const out = [];
  for (const name of Object.keys(nets))
    for (const n of nets[name])
      if (n.family === 'IPv4' && !n.internal) out.push(n.address);
  return out;
}

server.listen(PORT, '0.0.0.0', () => {
  const ips = localIPs();
  console.log('\n==================================================');
  console.log('  AquaLavado · servidor encendido');
  console.log('==================================================');
  console.log(`  En esta PC:      http://localhost:${PORT}`);
  ips.forEach(ip => console.log(`  En celulares:    http://${ip}:${PORT}   (misma red WiFi)`));
  console.log('--------------------------------------------------');
  console.log('  Usuarios iniciales:');
  console.log('    Administrador →  admin  / admin123');
  console.log('    Cajero        →  cajero / cajero123');
  console.log('  (cámbialos desde la pestaña «Usuarios»)');
  console.log('  Base de datos:   autolavado-data.json');
  console.log('  Para apagar:     Ctrl + C');
  console.log('==================================================\n');
});
