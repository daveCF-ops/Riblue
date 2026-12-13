# Instalación para compañeros

## Docker Desktop

1. Extrae el ZIP en una carpeta nueva. Abre PowerShell allí.
2. Ejecuta `Copy-Item compose.env.example .env` la primera vez. Abre `notepad .env` y asigna contraseñas propias a MySQL y al administrador. Puedes dejar vacío el segundo factor durante la primera demostración.
3. Ejecuta `docker compose up -d --build`. Comprueba `docker compose ps` y visita `http://localhost:8080`.
4. Entra con el correo y la contraseña inicial configurados. Usa `docker compose down` al terminar.

## MySQL instalado y Node

Crea una base vacía con UTF8MB4. En `Backend`, ejecuta `Copy-Item .env.example .env` la primera vez, ajusta la conexión, y ejecuta `npm.cmd ci`, `npm.cmd run db:setup` y `npm.cmd start`. Desde otra terminal, ve a `Frontend`, ejecuta `npm.cmd ci` y luego `npm.cmd run dev`. Abre el enlace que indique Vite.

La instalación trae roles, tipos y una cuenta inicial. El ZIP es un entorno de trabajo desde cero. Para una demostración con registros, usa los ejemplos ficticios de la colección Postman.
