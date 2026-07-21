# AquaLavado · Servidor del autolavado

App con **base de datos central en tu PC**, **login por roles** (cajero y administrador) y **sincronización en tiempo real** entre la computadora y los celulares (todos en la misma red WiFi).

---

## 1. Qué necesitas (una sola vez)

1. **Instala Node.js** (versión LTS) desde https://nodejs.org → descarga el instalador, siguiente, siguiente, listo.
   - Para verificar: abre una terminal y escribe `node -v`. Debe mostrar un número de versión (ej. `v20.x`).
2. **Copia esta carpeta** (`autolavado-server`) a tu PC, por ejemplo en el Escritorio.

---

## 2. Preparar el proyecto (una sola vez)

Abre una terminal **dentro de la carpeta** `autolavado-server`:

- **Windows:** abre la carpeta en el Explorador, escribe `cmd` en la barra de direcciones y presiona Enter.
- **Mac:** clic derecho sobre la carpeta → “Nuevo terminal en la carpeta”.

Y ejecuta:

```
npm install
```

Esto descarga las piezas que necesita el servidor (tarda 1–2 minutos la primera vez).

> **No necesitas Visual Studio ni herramientas de compilación.** Todas las librerías son de JavaScript puro y la base de datos es un archivo, así que `npm install` no compila nada y funciona en cualquier versión de Node.
>
> **Si `npm install` marca errores `EPERM` (operación no permitida):** suele ser el antivirus o **OneDrive** bloqueando archivos cuando la carpeta está en el Escritorio/Documentos sincronizados. Solución: mueve la carpeta `autolavado-server` a una ruta fuera de OneDrive, por ejemplo `C:\autolavado-server`, borra la carpeta `node_modules` si quedó a medias, y vuelve a correr `npm install` ahí.

---

## 3. Encender el servidor (cada vez que abras el negocio)

En la misma terminal, dentro de la carpeta:

```
npm start
```

Verás algo como esto:

```
==================================================
  AquaLavado · servidor encendido
==================================================
  En esta PC:      http://localhost:3000
  En celulares:    http://192.168.1.50:3000   (misma red WiFi)
--------------------------------------------------
  Usuarios iniciales:
    Administrador →  admin  / admin123
    Cajero        →  cajero / cajero123
==================================================
```

Para **apagarlo**: presiona `Ctrl + C` en esa terminal. (Mientras esté encendido, deja esa ventana abierta.)

---

## 4. Abrir la aplicación

- **En la PC (caja principal):** abre el navegador en `http://localhost:3000`
- **En los celulares:** conéctalos a la **misma red WiFi** que la PC y abre el navegador en la dirección que aparece como “En celulares”, por ejemplo `http://192.168.1.50:3000`.
  - Tip: en el celular puedes “Agregar a pantalla de inicio” para que se vea como una app.

### Usuarios para entrar
| Rol | Usuario | Contraseña | Puede hacer |
|---|---|---|---|
| Administrador | `admin` | `admin123` | Todo: cobrar, ver, editar precios, registrar **gastos**, gestionar usuarios, borrar, exportar |
| Trabajador | `cajero` | `cajero123` | Cobrar lavados (lava y cobra), ver historial, imprimir tickets y ver reportes de ingresos |

> El **trabajador** es la persona que lava y cobra. No ve los gastos ni la ganancia neta; eso es solo del administrador.
>
> **Importante:** cambia estas contraseñas en cuanto entres, desde la pestaña **Usuarios** (solo visible para el administrador).

---

## 5. Cómo funciona la sincronización

Todos los dispositivos hablan con el **mismo servidor**, así que comparten la misma información. Cuando el trabajador cobra un lavado en su celular, **aparece al instante** en la pantalla del administrador (y al revés). El indicador “En vivo” en la cabecera confirma la conexión.

## 5.1 Cobro rápido

Para que sea rápido, lo único obligatorio es **el tipo de vehículo** y **el monto**. El monto se llena solo con el precio que el administrador define en la pestaña **Precios** (lo puedes ajustar a mano). Los datos del cliente (nombre, placa, etc.) son opcionales y están ocultos bajo “Datos del cliente y vehículo (opcional)”.

## 5.2 Tickets

Al cobrar, si la casilla **“Imprimir ticket al cobrar”** está marcada, se abre el diálogo de impresión con un ticket angosto (apto para impresora térmica de 58/80 mm o cualquier impresora normal). También puedes:
- Imprimir desde la vista previa con el botón **“Imprimir ticket”**.
- **Reimprimir** cualquier venta desde el **Historial** (botón de impresora en cada fila).

> Para que salga directo en la térmica, configúrala como impresora **predeterminada** del dispositivo. En el celular, el ticket sale por el sistema de impresión de Android/iOS.

## 5.3 Gastos operativos (solo administrador)

En la pestaña **Gastos**, el administrador registra los egresos del negocio (agua, luz, insumos, sueldos, renta, mantenimiento, etc.) con concepto, categoría, monto y fecha. En **Reportes** verás dos tarjetas extra: **Gastos** y **Ganancia neta** (ingresos − gastos) del periodo elegido. Los gastos también se pueden exportar a CSV.

## 5.4 Servicios y precios

Cada lavado tiene un **servicio**: **Normal** (lavado + aspirado) o **Con cera**. El monto se autocompleta según el vehículo *y* el servicio. Los precios iniciales son:

| Vehículo | Normal | Con cera |
|---|---|---|
| Moto | $70 | $90 |
| Auto | $85 | $120 |
| Camioneta chica | $120 | $170 |
| Camioneta grande | $150 | $200 |
| Trailer pequeño / mediano / grande | $200 / $300 / $400 | $250 / $360 / $480 |

Todo esto se edita en **Ajustes → Lista de precios** (solo administrador) y se sincroniza a todos los dispositivos.

## 5.5 Reporte por trabajador

En **Reportes** (solo administrador) hay una sección **“Producción por trabajador”** que muestra, en el periodo elegido, cuántos autos atendió cada persona y cuánto dinero generó. Sirve para ver quién produce más.

## 5.6 Corte de caja diario

En la pestaña **Corte** (solo administrador) eliges una fecha y obtienes el resumen del día: autos, ingresos, gastos, utilidad neta, desglose por trabajador y por método de pago, y el reparto. Con **“Imprimir corte”** sale un comprobante tipo Z para la impresora.

## 5.7 Reparto dueño / trabajadores

En **Ajustes → Reparto de ingresos** (solo administrador) defines el **% que le toca al dueño** y **quién absorbe los gastos** (los trabajadores, el dueño, o ambos del total). Con eso el sistema calcula automáticamente, en cada reporte y corte, **cuánto recibe realmente el dueño** y cuánto los trabajadores — justo lo que hoy nadie sabe con certeza.

---

## 6. Si los celulares no se conectan

Casi siempre es el **Firewall de Windows** bloqueando el puerto. La primera vez que enciendas el servidor, Windows preguntará si permites a Node acceder a la red → marca **Redes privadas** y **Permitir acceso**.

Si ya lo bloqueaste o no aparece la pregunta:
1. Asegúrate de que PC y celular están en la **misma red WiFi** (no datos móviles).
2. Confirma la IP de la PC:
   - **Windows:** en la terminal escribe `ipconfig` → busca “Dirección IPv4” (algo como `192.168.x.x`).
   - **Mac:** `ifconfig | grep "inet "` → busca la `192.168.x.x`.
3. En Firewall de Windows: permite el puerto **3000** para Node, o desactiva temporalmente el firewall para probar.

> Para cambiar el puerto (ej. al 8080): en Windows ejecuta `set PORT=8080 && npm start`; en Mac/Linux `PORT=8080 npm start`.

---

## 7. Respaldos (muy importante)

Toda la información vive en el archivo **`autolavado-data.json`** dentro de la carpeta. Para respaldar, **copia ese archivo** a una USB o a la nube de vez en cuando. Para restaurar, reemplázalo (con el servidor apagado).

> No borres `autolavado-data.json`: es la base de datos completa (usuarios, lavados, gastos y configuración).

---

## 8. Estructura de la carpeta

```
autolavado-server/
├── package.json        · lista de dependencias
├── server.js           · el servidor (no necesitas editarlo)
├── autolavado-data.json · base de datos (se crea sola al primer arranque)
├── public/
│   └── index.html      · la aplicación que ven los usuarios
└── README.md           · estas instrucciones
```

---

## Preguntas frecuentes

**¿Funciona sin internet?** Sí. Solo necesita que los dispositivos estén en la misma red WiFi local. (Las fuentes de letra sí se ven mejor con internet, pero la app funciona igual sin ellas.)

**¿Puedo dejar el servidor encendido todo el día?** Sí, déjalo corriendo. Si reinicias la PC, vuelve a ejecutar `npm start`.

**¿Cómo agrego más trabajadores?** Entra como administrador → pestaña **Usuarios** → “Crear usuario” → elige el rol “Trabajador”.

**Olvidé la contraseña del admin.** Si queda otro administrador, él puede cambiarla desde Usuarios. Si no, dime y te paso un pequeño comando para restablecerla.
