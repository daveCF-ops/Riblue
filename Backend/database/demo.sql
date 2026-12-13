-- Solo en riblue_demo recién preparada. El cargador proporciona el hash local del empleado.
USE riblue_demo;
INSERT INTO empleados (id_empleado,id_rol,nombre,telefono,estado) VALUES (2,2,'Luna Romero','5500000002',1);
INSERT INTO usuarios (id_empleado,email,clave) VALUES (2,'empleado@riblue.test',@clave_empleado);
INSERT INTO clientes (nombre,apellido,telefono,email,fecha_registro) VALUES
 ('Clara','Naranjo','5500000011','clara@example.test',UTC_TIMESTAMP()-INTERVAL 6 MONTH),
 ('Leo','Soto','5500000012','leo@example.test',UTC_TIMESTAMP()-INTERVAL 5 MONTH);
INSERT INTO proveedores (nombre_comercial,contacto_vendedor,telefono,email,ciudad,estado) VALUES
 ('Huerta del Valle','Ana Gil','5500000021','huerta@example.test','Puebla',1),
 ('Cristal del Sur','Luis Mora','5500000022','cristal@example.test','Oaxaca',1);
INSERT INTO categorias (nombre,descripcion) VALUES
 ('Frutales','Preparaciones de fruta'),('Botánicos','Bebidas e infusiones'),('Regalos','Selecciones de temporada'),('Talleres','Experiencias presenciales');
INSERT INTO tipo_producto (nombre,descripcion) VALUES ('EDICIONES LIMITADAS','Lanzamientos especiales');
INSERT INTO productos (id_categoria,id_tipo,nombre,precio_regular,stock_actual,activo,fecha_baja) VALUES
 (1,1,'Concentrado de maracuyá',120,18,1,NULL),
 (2,1,'Bebida artesanal de jamaica y romero',65,27,1,NULL),
 (3,3,'Kit de degustación tropical',280,8,1,NULL),
 (4,2,'Curso de coctelería botánica',600,0,1,NULL),
 (1,1,'Concentrado de ciruela',95,0,0,UTC_TIMESTAMP()-INTERVAL 12 DAY);
INSERT INTO insumos (nombre,unidad,existencia) VALUES ('Flor de jamaica','kg',5),('Botella ámbar','pieza',0);
INSERT INTO pedidos (id_proveedor,proveedor,fecha_pedido,fecha_entrega,costo_total,estado) VALUES
 (1,'Huerta del Valle',UTC_TIMESTAMP()-INTERVAL 6 MONTH,UTC_TIMESTAMP()-INTERVAL 5 MONTH,2910,'Recibido'),
 (2,'Cristal del Sur',UTC_TIMESTAMP()-INTERVAL 1 DAY,UTC_TIMESTAMP()+INTERVAL 5 DAY,240,'En tránsito'),
 (1,'Huerta del Valle',UTC_TIMESTAMP()-INTERVAL 10 DAY,UTC_TIMESTAMP()-INTERVAL 7 DAY,150,'Cancelado');
INSERT INTO detalle_pedido (id_pedido,nombre,unidad,costo,id_insumo,id_producto,cantidad,cantidad_recibida) VALUES
 (1,'Flor de jamaica','kg',250,1,NULL,5,5),
 (1,'Concentrado de maracuyá','pieza',1000,NULL,1,20,20),
 (1,'Bebida artesanal de jamaica y romero','pieza',750,NULL,2,30,30),
 (1,'Kit de degustación tropical','pieza',910,NULL,3,8,8),
 (2,'Botella ámbar','pieza',240,2,NULL,24,NULL),
 (3,'Flor de jamaica','kg',150,1,NULL,3,NULL);
INSERT INTO ventas (id_cliente,cliente_nombre,id_empleado,fecha,total,subtotal,tipo_pago,estado_venta,fecha_cancelacion) VALUES
 (1,'Clara Naranjo',2,UTC_TIMESTAMP()-INTERVAL 3 MONTH,240,240,'Efectivo','Entregada',NULL),
 (2,'Leo Soto',1,UTC_TIMESTAMP()-INTERVAL 2 MONTH,195,195,'Tarjeta','Entregada',NULL),
 (1,'Clara Naranjo',2,UTC_TIMESTAMP()-INTERVAL 1 MONTH,280,280,'Efectivo','Cancelada',UTC_TIMESTAMP()-INTERVAL 20 DAY),
 (2,'Leo Soto',1,UTC_TIMESTAMP(),600,600,'Transferencia','Registrada',NULL);
INSERT INTO detalle_venta (id_venta,id_producto,nombre,categoria,tipo,cantidad,precio_unitario,subtotal,stock_gestionado)
 SELECT p.id_producto,p.id_producto,p.nombre,c.nombre,t.nombre,
   CASE p.id_producto WHEN 1 THEN 2 WHEN 2 THEN 3 ELSE 1 END,p.precio_regular,v.total,t.codigo <> 'servicio'
 FROM productos p JOIN categorias c USING(id_categoria) JOIN tipo_producto t ON t.id_tipo=p.id_tipo
 JOIN ventas v ON v.id_venta=p.id_producto;
