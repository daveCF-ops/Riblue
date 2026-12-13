# Flujos

## Iniciar sesión

```mermaid
sequenceDiagram
  participant R as React
  participant E as Express
  participant M as MySQL
  R->>E: POST login
  E->>M: Buscar cuenta activa
  E->>E: Verificar Scrypt y TOTP si aplica
  E->>M: Guardar hash del token y vencimiento
  E-->>R: Cookie HttpOnly y cuenta pública
  R->>E: GET sesion al recargar
```

## Registrar cliente

```mermaid
sequenceDiagram
  participant F as FormularioCliente
  participant A as API
  participant M as MySQL
  F->>A: POST clientes
  A->>A: Validar nombre, correo y teléfono
  A->>M: INSERT parametrizado
  A-->>F: Cliente creado
  F->>A: GET clientes para refrescar la tabla
```

## Registrar y cancelar una venta

```mermaid
flowchart LR
  A[POST ventas] --> B[Validar método y partidas]
  B --> C[Revisar referencia y stock en transacción]
  C --> D[Guardar venta, detalles y descuento]
  D --> E[COMMIT]
  C -->|Sin existencias| F[ROLLBACK y 409]
  E --> G[PATCH Cancelada]
  G --> H[Devolver solo stock que fue descontado]
```

## Registrar un pedido

```mermaid
flowchart LR
  A[Elegir proveedor activo] --> B[Elegir productos o insumos y cantidad]
  B --> C[Validar referencias y calcular total]
  C --> D[Guardar pedido y partidas en tránsito]
```

## Recibir mercancía

```mermaid
flowchart LR
  P[Abrir pedido en tránsito] --> R[Capturar cantidades realmente recibidas]
  R --> V[Verificar partidas vigentes y referencias]
  V --> U[Sumar existencias y guardar cantidades]
  U --> C[Confirmar estado recibido y COMMIT]
```

## Actualizar el almacén al elaborar

```mermaid
flowchart LR
  A[Seleccionar resultado e insumos] --> B[Validar cantidades]
  B --> C[Descontar materiales]
  C --> D[Sumar resultado y guardar referencia]
  C -->|Saldo insuficiente| E[ROLLBACK]
```

## Descargar informe

```mermaid
flowchart LR
  A[Informes] --> B[Consultar API autenticada]
  B --> C[Aplicar filtros y formato]
  C --> D[Cargar plantilla React PDF]
  D --> E[Generar y descargar el archivo]
```
