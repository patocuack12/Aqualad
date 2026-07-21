<div align="center">
  <img src="public/favicon.png" width="96" alt="AquaLavado">

  # AquaLavado

  **Sistema de gestión para autolavado** — registro de servicios, control de ingresos y gastos, cortes de caja, reparto de utilidades e impresión de tickets, todo sincronizado en tiempo real entre la computadora y los celulares del negocio.
</div>

---

Aplicación web **cliente-servidor** para administrar la operación diaria de un autolavado. Funciona sobre la **red local** del negocio (no requiere internet): un servidor central corre en la PC y las pantallas —computadora y celulares— se conectan a él y comparten la misma información al instante.

## Características

- **Cobro rápido** de lavados por tipo de vehículo (moto, auto, camioneta, trailer) y servicio (normal / con cera), con precios configurables. Solo el vehículo y el monto son obligatorios.
- **Autenticación con roles**: administrador (control total) y trabajador (cobra, consulta e imprime tickets).
- **Control de ingresos y gastos operativos**, con cálculo automático de **utilidad neta**.
- **Reportes** por periodo (hoy / semana / mes / todo), **producción por trabajador** y **corte de caja diario imprimible**.
- **Reparto de utilidades** configurable entre dueño y trabajadores, indicando quién absorbe los gastos.
- **Tickets imprimibles** (aptos para impresora térmica de 58/80 mm) y **exportación a CSV**.
- **Sincronización en tiempo real** entre todos los dispositivos mediante WebSockets.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Node.js, Express, Socket.io, JSON Web Tokens, bcrypt |
| Frontend | HTML, CSS y JavaScript (sin frameworks) |
| Persistencia | Almacenamiento en archivo JSON (sin dependencias nativas) |

## Arquitectura

Un único servidor en **Node.js** expone una **API REST** para las operaciones (crear/consultar lavados, gastos, usuarios, configuración) y un canal de **WebSockets** para propagar los cambios en vivo a todos los dispositivos. El mismo servidor sirve una interfaz web **responsive**. Los datos se guardan en un archivo JSON local con escritura atómica.

```
Celular ─┐                         ┌─ REST  (crear / leer / borrar)
         ├─► Servidor Node.js ─────┤
   PC  ──┘   (Express + Socket.io) └─ WebSocket (avisos en tiempo real)
                     │
                     └─► autolavado-data.json  (usuarios, lavados, gastos, config)
```

Detalle de diseño: se eligió almacenamiento en archivo JSON en vez de una base de datos que requiera compilación nativa, priorizando **cero configuración y despliegue en un clic** para un volumen de datos pequeño. Node.js procesa las peticiones en un solo hilo, por lo que no hay escrituras concurrentes en conflicto.

## Requisitos

- [Node.js](https://nodejs.org) (versión LTS o superior).

## Instalación y uso

```bash
# 1. Instalar dependencias (una sola vez)
npm install

# 2. Iniciar el servidor
npm start
```

Al arrancar, la consola muestra las direcciones de acceso:

- **En la PC:** `http://localhost:3000`
- **En los celulares** (misma red WiFi): `http://<IP-de-la-PC>:3000`

En Windows también puedes usar el lanzador **`iniciar.bat`** (doble clic): instala lo necesario la primera vez, enciende el servidor y abre el navegador automáticamente.

### Usuarios iniciales

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `admin123` |
| Trabajador | `cajero` | `cajero123` |

> Cámbialos desde la pestaña **Usuarios** en cuanto entres.

Para instrucciones detalladas (conexión de celulares, firewall, punto de acceso sin router, respaldos, acceso directo en el escritorio), consulta **[MANUAL_DE_USO.md](MANUAL_DE_USO.md)**.

## Estructura del proyecto

```
autolavado-server/
├── server.js            · servidor: API REST, WebSockets, auth y datos
├── package.json         · dependencias y scripts
├── public/
│   ├── index.html       · toda la aplicación (HTML + CSS + JS)
│   └── favicon.png      · ícono
├── iniciar.bat          · lanzador de un clic (Windows)
├── aqualavado.ico       · ícono para el acceso directo
├── MANUAL_DE_USO.md     · manual operativo detallado
└── autolavado-data.json · base de datos (se crea sola; NO se sube al repo)
```

## Seguridad

- Las contraseñas se almacenan **hasheadas con bcrypt**, nunca en texto plano.
- Las sesiones usan **JSON Web Tokens** firmados con un secreto generado aleatoriamente.
- El control de acceso por rol se valida **en el servidor**, no solo en la interfaz.
- El archivo `autolavado-data.json` contiene datos reales del negocio y está excluido del repositorio vía `.gitignore`.

## Respaldos

Toda la información vive en `autolavado-data.json`. Copiar ese archivo equivale a respaldar todo (usuarios, lavados, gastos y configuración).

## Licencia

Distribuido bajo la licencia MIT. Consulta el archivo [LICENSE](LICENSE).

---

<div align="center">
  Proyecto desarrollado como sistema de control operativo para un autolavado real.
</div>
