# SLASH ARENA

Juego arcade para computadora controlado por los sensores de movimiento del celular.

## Requisitos
- Node.js 18 o superior
- Un navegador moderno
- Conexión a internet
- Para sensores del celular: publicar el proyecto con HTTPS (por ejemplo, Render) o usar un túnel HTTPS durante pruebas.

## Ejecutar en tu computadora
1. Instala Node.js desde https://nodejs.org/
2. Descomprime el proyecto y abre una terminal dentro de la carpeta `slash-arena`.
3. Ejecuta:
   ```bash
   npm install
   npm start
   ```
4. Abre `http://localhost:3000` en la computadora.

## Para conectar el celular
El QR usa la misma dirección web que la computadora. Para que otro dispositivo pueda abrirla, el servidor debe estar publicado en una dirección accesible desde internet. Además, los sensores de movimiento requieren un contexto seguro (HTTPS) en la mayoría de navegadores móviles.

### Publicarlo con Render
1. Sube esta carpeta a un repositorio de GitHub.
2. En Render crea un **Web Service** conectado a ese repositorio.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Publica el servicio y abre su dirección `https://...onrender.com` en la computadora.
6. Escanea el QR con el celular. Ambos entran a la misma página publicada.

## Cómo jugar
1. En la computadora, espera a que aparezca el QR.
2. En el celular, escanéalo. Si no puedes escanearlo, escribe el código de seis caracteres.
3. Pulsa **Activar movimiento** y acepta los permisos del sensor.
4. En la computadora pulsa **Iniciar partida**.
5. Haz movimientos controlados en el aire para generar cortes.

## Seguridad
Sujeta bien el celular, deja espacio libre alrededor y no hagas movimientos cerca de otras personas, mascotas, ventanas u objetos frágiles. El juego es una simulación visual; no uses una espada u objeto real.
