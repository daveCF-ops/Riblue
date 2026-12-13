# Seguridad

- Scrypt usa una sal aleatoria de 16 bytes y comparación de tiempo constante. Solo se conserva el hash de las contraseñas. Las cuentas existentes conservan sus credenciales protegidas.
- Express autoriza cada petición con una cookie HttpOnly y SameSite Strict. Configura `RIBLUE_SECURE_COOKIE=1` cuando publiques detrás de HTTPS. La sesión vence a las ocho horas. Cierre, desactivación y cambios de credencial invalidan sesiones según corresponda.
- La API usa un solo origen. Rechaza escrituras de origen inesperado. Las consultas reciben parámetros y los códigos de error no exponen datos internos.
- Configura `RIBLUE_SECURITY_KEY` con 32 bytes en hexadecimal. Puedes generar la clave con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y guardarla en el archivo privado. TOTP se habilita por cuenta, cifra el secreto con AES-256-GCM y registra el ?ltimo intervalo aceptado. Se entregan ocho códigos de respaldo de un solo uso. Un cambio de clave exige conservar la anterior o planificar una recuperación de cuentas.
- Para correo de prueba usa `RIBLUE_MAIL_MODE=local` y `RIBLUE_MAIL_OUTBOX` con una carpeta privada absoluta fuera del proyecto. El enlace vence en 15 minutos y es de un solo uso. Las respuestas no identifican si el correo existe.
- Para SMTP real configura host, puerto, credenciales y remitente. Usa HTTPS para el enlace público y TLS para el SMTP. La verificación se hizo con transporte local.
- El historial de Git llegó a contener `Backend/.env`. El archivo se retiró del índice y se conservó localmente. Cambia cualquier credencial que se haya compartido. La entrega omite secretos e historial de Git.
