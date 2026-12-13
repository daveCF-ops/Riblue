# Preguntas del profesor

**¿Por qué el servidor valida si el formulario también valida?** El usuario puede llamar directamente a la API. La base recibe datos válidos incluso sin el formulario.

**¿Qué diferencia hay entre pedido y recepción?** Un pedido registra lo planeado. La recepción registra lo que llegó y cambia existencias.

**¿Qué ocurre si falla una partida?** El rollback revierte las escrituras de la transacción, incluido cualquier descuento anterior de ese mismo movimiento.

**¿Cómo evitan el stock negativo y la doble recepción?** Se verifican estado y existencias bajo la transacción. El estado recibido impide aplicar una segunda entrada, y una referencia de venta identifica reintentos.

**¿Por qué hay NULL históricos?** Falta evidencia para asociar partidas antiguas. Usar cero o elegir un artículo por similitud falsearía el historial.

**¿Dónde se guarda una sesión?** El navegador guarda la cookie. MySQL conserva el hash del token, la cuenta y el vencimiento.

**¿Por qué el secreto TOTP se cifra si la contraseña se hashea?** El servidor necesita recuperar el secreto TOTP para verificar códigos. Para la contraseña puede comparar una huella derivada.

**¿Por qué usar TLS al conectar MySQL?** Cifra la conexión y valida al servidor con la CA que se distribuye por separado.

**¿Qué se mantiene al apagar Docker?** El volumen retiene el esquema y los datos.

**¿Cómo probaron que Express conserva la API?** La suite ejecuta solicitudes HTTP reales, compara estados y revisa los resultados persistidos en MySQL.
