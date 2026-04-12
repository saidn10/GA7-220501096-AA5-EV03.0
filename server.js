const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// ================= FRONTEND =================
// Servir todos los archivos estáticos (HTML, CSS, JS) desde la misma carpeta
app.use(express.static(__dirname));

// Ruta principal → index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// ================= ARCHIVOS JSON =================
const FILE = "usuarios.json";
const FILE_RESERVAS = "reservas.json";

if (!fs.existsSync(FILE)) {
  fs.writeFileSync(FILE, JSON.stringify([
    { usuario: "admin", clave: "123456", rol: "admin" }
  ], null, 2));
}

if (!fs.existsSync(FILE_RESERVAS)) {
  fs.writeFileSync(FILE_RESERVAS, JSON.stringify([], null, 2));
}

// ================= FUNCIONES =================
const leer = () => JSON.parse(fs.readFileSync(FILE));
const guardar = (data) => fs.writeFileSync(FILE, JSON.stringify(data, null, 2));

const readData = () => JSON.parse(fs.readFileSync(FILE_RESERVAS));
const writeData = (data) => fs.writeFileSync(FILE_RESERVAS, JSON.stringify(data, null, 2));

// ================= LOGIN =================
app.post("/api/login", (req, res) => {
  const { usuario, clave } = req.body;
  const usuarios = leer();

  const user = usuarios.find(u => u.usuario === usuario && u.clave === clave);

  if (!user) {
    return res.json({ error: "Datos incorrectos" });
  }

  res.json({ mensaje: "Login correcto", rol: user.rol });
});

// ================= REGISTRO =================
app.post("/api/register", (req, res) => {
  const { usuario, correo, clave } = req.body;
  let usuarios = leer();

  if (!usuario || !correo || !clave) {
    return res.json({ error: "Todos los campos son obligatorios" });
  }

  if (usuarios.find(u => u.usuario === usuario)) {
    return res.json({ error: "El usuario ya existe" });
  }

  usuarios.push({ usuario, correo, clave, rol: "usuario" });
  guardar(usuarios);

  res.json({ mensaje: "Registro exitoso" });
});

// ================= RESERVAS =================
app.get("/api/reservas", (req, res) => {
  res.json(readData());
});

app.post("/api/reservas", (req, res) => {
  const { usuario, puesto, computador, fecha, inicio, fin } = req.body;
  let reservas = readData();

  const nueva = {
    id: Date.now(),
    usuario,
    puesto,
    computador,
    fecha,
    inicio,
    fin,
    estado: "Activa"
  };

  reservas.push(nueva);
  writeData(reservas);

  res.json({ mensaje: "Reserva creada" });
});

app.put("/api/reservas/:id", (req, res) => {
  let reservas = readData();

  reservas = reservas.map(r => {
    if (r.id == req.params.id) {
      r.estado = "Cancelada";
    }
    return r;
  });

  writeData(reservas);
  res.json({ mensaje: "Cancelada" });
});

app.get("/api/misReservas/:usuario", (req, res) => {
  const usuario = req.params.usuario;
  const filtradas = readData().filter(r => r.usuario === usuario);
  res.json(filtradas);
});

app.put("/api/modificar/:id", (req, res) => {
  let reservas = readData();
  const { fecha, inicio, fin } = req.body;
  let reserva = reservas.find(r => r.id == req.params.id);

  if (!reserva) {
    return res.json({ error: "Reserva no encontrada" });
  }

  const ahora = new Date();
  const fechaReserva = new Date(reserva.fecha + "T" + reserva.inicio);
  const diff = (fechaReserva - ahora) / (1000 * 60 * 60);

  if (diff < 3) {
    return res.json({ error: "No puedes modificar con menos de 3 horas de anticipación" });
  }

  const ocupado = reservas.find(r =>
    r.id != reserva.id &&
    r.fecha === fecha &&
    r.inicio === inicio &&
    r.estado === "Activa"
  );

  if (ocupado) {
    return res.json({ error: "Ese horario ya está ocupado" });
  }

  reserva.fecha = fecha;
  reserva.inicio = inicio;
  reserva.fin = fin;

  writeData(reservas);
  res.json({ mensaje: "Reserva modificada correctamente" });
});

// ================= SERVER =================
app.listen(3000, () => {
  console.log("Servidor corriendo en http://localhost:3000");
});
