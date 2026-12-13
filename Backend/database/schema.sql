CREATE TABLE IF NOT EXISTS `ciudad` (
  `id_ciudad` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(500) DEFAULT NULL,
  `estado` varchar(80) DEFAULT NULL,
  `zona_cobertura` varchar(100) DEFAULT NULL
,
  PRIMARY KEY (`id_ciudad`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `roles` (
  `id_rol` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(500) DEFAULT NULL,
  `descripcion` TEXT DEFAULT NULL
,
  PRIMARY KEY (`id_rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categorias` (
  `id_categoria` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(500) DEFAULT NULL,
  `descripcion` TEXT DEFAULT NULL
,
  activo TINYINT NOT NULL DEFAULT 1,
  fecha_baja DATETIME(3) DEFAULT NULL,
  PRIMARY KEY (`id_categoria`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tipo_producto` (
  `id_Tipo` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(500) DEFAULT NULL,
  `descripcion` TEXT DEFAULT NULL
,
  codigo VARCHAR(20) UNIQUE, activo TINYINT NOT NULL DEFAULT 1,
  orden INT UNSIGNED DEFAULT NULL,
  fecha_baja DATETIME(3) DEFAULT NULL,
  PRIMARY KEY (`id_Tipo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `clientes` (
  `id_cliente` INT NOT NULL AUTO_INCREMENT,
  `id_ciudad` int(11) DEFAULT NULL,
  `nombre` VARCHAR(500) DEFAULT NULL,
  `telefono` VARCHAR(12) DEFAULT NULL,
  `email` VARCHAR(254) DEFAULT NULL,
  `direccion` varchar(150) DEFAULT NULL,
  `colonia` varchar(80) DEFAULT NULL,
  `fecha_registro` datetime DEFAULT NULL
,
  apellido VARCHAR(500), empresa VARCHAR(500), activo TINYINT NOT NULL DEFAULT 1,
  fecha_baja DATETIME(3) DEFAULT NULL,
  PRIMARY KEY (`id_cliente`),
  CONSTRAINT `clientes_ibfk_1` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudad` (`id_ciudad`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `empleados` (
  `id_empleado` INT NOT NULL AUTO_INCREMENT,
  `id_rol` int(11) DEFAULT NULL,
  `nombre` VARCHAR(500) DEFAULT NULL,
  `telefono` VARCHAR(12) DEFAULT NULL,
  `estado` tinyint(1) DEFAULT NULL
,
  activo TINYINT NOT NULL DEFAULT 1,
  fecha_baja DATETIME(3) DEFAULT NULL,
  PRIMARY KEY (`id_empleado`),
  CONSTRAINT `empleados_ibfk_1` FOREIGN KEY (`id_rol`) REFERENCES `roles` (`id_rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `proveedores` (
  `id_proveedor` INT NOT NULL AUTO_INCREMENT,
  `id_ciudad` int(11) DEFAULT NULL,
  `nombre_comercial` VARCHAR(500) DEFAULT NULL,
  `contacto_vendedor` VARCHAR(500) DEFAULT NULL,
  `telefono` VARCHAR(12) DEFAULT NULL,
  `web_redes` varchar(150) DEFAULT NULL,
  `email` VARCHAR(254) DEFAULT NULL,
  `direccion_colonia` varchar(150) DEFAULT NULL,
  `condiciones_pago` varchar(50) DEFAULT NULL,
  `estado` tinyint(1) DEFAULT NULL
,
  ciudad VARCHAR(500), activo TINYINT NOT NULL DEFAULT 1,
  fecha_baja DATETIME(3) DEFAULT NULL,
  PRIMARY KEY (`id_proveedor`),
  CONSTRAINT `proveedores_ibfk_1` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudad` (`id_ciudad`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `productos` (
  `id_producto` INT NOT NULL AUTO_INCREMENT,
  `id_proveedor` int(11) DEFAULT NULL,
  `id_categoria` int(11) DEFAULT NULL,
  `id_tipo` int(11) DEFAULT NULL,
  `nombre` VARCHAR(500) DEFAULT NULL,
  `descripcion` text DEFAULT NULL,
  `presentacion` varchar(50) DEFAULT NULL,
  `medida` varchar(30) DEFAULT NULL,
  `precio_regular` DECIMAL(17,2) DEFAULT NULL,
  `precio_oferta` DECIMAL(17,2) DEFAULT NULL,
  `stock_actual` int(11) DEFAULT NULL,
  `aplica_personalizacion` tinyint(1) DEFAULT NULL,
  `estado` tinyint(1) DEFAULT NULL
,
  activo TINYINT NOT NULL DEFAULT 1,
  fecha_baja DATETIME(3) DEFAULT NULL,
  PRIMARY KEY (`id_producto`),
  CONSTRAINT `productos_ibfk_1` FOREIGN KEY (`id_proveedor`) REFERENCES `proveedores` (`id_proveedor`),
  CONSTRAINT `productos_ibfk_2` FOREIGN KEY (`id_categoria`) REFERENCES `categorias` (`id_categoria`),
  CONSTRAINT `productos_ibfk_3` FOREIGN KEY (`id_tipo`) REFERENCES `tipo_producto` (`id_Tipo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ventas` (
  `id_venta` INT NOT NULL AUTO_INCREMENT,
  `id_cliente` int(11) DEFAULT NULL,
  `id_empleado` int(11) DEFAULT NULL,
  `fecha` datetime DEFAULT NULL,
  `subtotal` DECIMAL(17,2) DEFAULT NULL,
  `descuento` DECIMAL(17,2) DEFAULT NULL,
  `total` DECIMAL(17,2) DEFAULT NULL,
  `tipo_pago` varchar(30) DEFAULT NULL,
  `estado_pago` varchar(30) DEFAULT NULL,
  `tipo_entrega` varchar(30) DEFAULT NULL,
  `direccion_entrega` varchar(200) DEFAULT NULL,
  `estado_venta` varchar(30) DEFAULT NULL
,
  fecha_cancelacion DATETIME(3),
  cliente_nombre VARCHAR(1000), activo TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY (`id_venta`),
  CONSTRAINT `ventas_ibfk_1` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`),
  CONSTRAINT `ventas_ibfk_2` FOREIGN KEY (`id_empleado`) REFERENCES `empleados` (`id_empleado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `detalle_venta` (
  `id_detalle` INT NOT NULL AUTO_INCREMENT,
  `id_venta` int(11) DEFAULT NULL,
  `id_producto` int(11) DEFAULT NULL,
  `cantidad` int(11) DEFAULT NULL,
  `precio_unitario` DECIMAL(17,2) DEFAULT NULL,
  `subtotal` DECIMAL(17,2) DEFAULT NULL,
  `personalizacion` varchar(255) DEFAULT NULL
,
  nombre VARCHAR(500), categoria VARCHAR(500), tipo VARCHAR(500), stock_gestionado TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY (`id_detalle`),
  CONSTRAINT `detalle_venta_ibfk_1` FOREIGN KEY (`id_venta`) REFERENCES `ventas` (`id_venta`),
  CONSTRAINT `detalle_venta_ibfk_2` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS referencias_venta (
  id_empleado INT NOT NULL,
  referencia CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  id_venta INT NOT NULL UNIQUE,
  PRIMARY KEY (id_empleado, referencia),
  FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado),
  FOREIGN KEY (id_venta) REFERENCES ventas(id_venta)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  id_empleado INT NOT NULL UNIQUE,
  email VARCHAR(254) NOT NULL UNIQUE,
  clave VARCHAR(161) NOT NULL,
  FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sesiones (
  token CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  empleado INT NOT NULL,
  vence BIGINT NOT NULL,
  FOREIGN KEY (empleado) REFERENCES empleados(id_empleado)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS seguridad_usuarios (
  empleado INT PRIMARY KEY,
  secreto VARCHAR(200),
  pendiente VARCHAR(200),
  vence_pendiente BIGINT,
  ultimo_paso BIGINT,
  FOREIGN KEY (empleado) REFERENCES empleados(id_empleado)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS codigos_recuperacion (
  empleado INT NOT NULL,
  codigo CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  PRIMARY KEY (empleado, codigo),
  FOREIGN KEY (empleado) REFERENCES empleados(id_empleado)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS restablecimientos (
  empleado INT PRIMARY KEY,
  token CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  vence BIGINT NOT NULL,
  FOREIGN KEY (empleado) REFERENCES empleados(id_empleado)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pedidos (
  id_pedido INT AUTO_INCREMENT PRIMARY KEY,
  id_proveedor INT NOT NULL,
  fecha_entrega DATETIME NOT NULL,
  fecha_pedido DATETIME NOT NULL,
  proveedor VARCHAR(500),
  costo_total DECIMAL(17,2) NOT NULL,
  estado VARCHAR(30) NOT NULL,
  activo TINYINT NOT NULL DEFAULT 1,
  FOREIGN KEY (id_proveedor) REFERENCES proveedores(id_proveedor)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS insumos (
  id_insumo INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(191) NOT NULL UNIQUE,
  unidad VARCHAR(50) NOT NULL,
  existencia DECIMAL(15,3) NOT NULL DEFAULT 0,
  fecha_baja DATETIME(3),
  activo TINYINT NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS elaboraciones (
  referencia CHAR(36) PRIMARY KEY
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalle_pedido (
  id_detalle INT AUTO_INCREMENT PRIMARY KEY,
  id_pedido INT NOT NULL,
  nombre VARCHAR(500) NOT NULL,
  unidad VARCHAR(500) NOT NULL,
  costo DECIMAL(17,2) NOT NULL,
  id_insumo INT DEFAULT NULL,
  id_producto INT DEFAULT NULL,
  cantidad DECIMAL(15,3) DEFAULT NULL,
  cantidad_recibida DECIMAL(15,3) DEFAULT NULL,
  FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido),
  CONSTRAINT pedido_insumo_fk FOREIGN KEY (id_insumo) REFERENCES insumos(id_insumo),
  CONSTRAINT pedido_producto_fk FOREIGN KEY (id_producto) REFERENCES productos(id_producto),
  CONSTRAINT pedido_partida_inventario CHECK (
    (id_insumo IS NULL AND id_producto IS NULL AND cantidad IS NULL AND cantidad_recibida IS NULL)
    OR ((id_insumo IS NULL) <> (id_producto IS NULL)
      AND cantidad IS NOT NULL AND cantidad > 0
      AND (cantidad_recibida IS NULL OR cantidad_recibida >= 0))
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS escritura (id INT PRIMARY KEY) ENGINE=InnoDB;
INSERT IGNORE INTO escritura VALUES (1);
INSERT IGNORE INTO roles (id_rol,nombre) VALUES (1,'Administrador'),(2,'Empleado');
INSERT IGNORE INTO tipo_producto (codigo,nombre) VALUES ('fisico','PRODUCTO FÍSICO'),('servicio','SERVICIO'),('kit','KIT');

CREATE OR REPLACE SQL SECURITY INVOKER VIEW cuentas AS
SELECT e.id_empleado AS id, e.nombre, u.email, u.clave, r.nombre AS rol, e.activo
FROM empleados e JOIN usuarios u ON u.id_empleado=e.id_empleado JOIN roles r ON r.id_rol=e.id_rol;
