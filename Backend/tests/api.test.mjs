import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID, createDecipheriv } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import mysql from 'mysql2/promise';
import { authenticator } from 'otplib';

test('API Express sobre un esquema aislado: roles, CRUD, stock, TOTP y correo', {
  skip: process.env.RIBLUE_INTEGRATION !== '1' && 'activa RIBLUE_INTEGRATION=1',
  timeout: 45000,
}, async t => {
  const dbName = 'riblue_test_' + randomUUID().replaceAll('-', '');
  const ssl = process.env.MYSQL_TLS_CA ? { ca: await readFile(process.env.MYSQL_TLS_CA) } : undefined;
  const user = process.env.MYSQL_TEST_USER || process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_TEST_PASSWORD ?? process.env.MYSQL_PASSWORD ?? '';
  const admin = await mysql.createConnection({ host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306), user, password, ssl });
  const outbox = await mkdtemp(join(tmpdir(), 'riblue-test-mail-'));
  let pool, server, created = false;
  try {
    await admin.query('CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [dbName]);
    created = true;
    const clave = randomUUID();
    Object.assign(process.env, {
      MYSQL_DATABASE: dbName, MYSQL_USER: user, MYSQL_PASSWORD: password,
      RIBLUE_ADMIN_EMAIL: 'admin@riblue.test', RIBLUE_ADMIN_PASSWORD: clave,
      RIBLUE_SECURITY_KEY: randomBytes(32).toString('hex'), RIBLUE_MAIL_MODE: 'local',
      RIBLUE_MAIL_OUTBOX: outbox, RIBLUE_SECURE_COOKIE: '0', RIBLUE_PUBLIC_URL: 'http://localhost:5173',
    });
    ({ pool } = await import('../config/db.mjs'));
    const { initializeSchema } = await import('../database/preparar.mjs');
    const { prepararAdministrador } = await import('../services/sesiones.mjs');
    await initializeSchema();
    await prepararAdministrador();
    const { app } = await import('../app.mjs');
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = 'http://127.0.0.1:' + server.address().port + '/api/';
    function cliente() {
      let cookie;
      return async (path, method = 'GET', body, expected = method === 'POST' && !['login','salir','seguridad','recuperacion','restablecimiento'].includes(path) ? 201 : 200, extra = {}) => {
        const response = await fetch(url + path, { method, headers: { ...extra, ...(cookie && { cookie }),
          ...(body !== undefined && { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
        if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
        const json = await response.json();
        assert.equal(response.status, expected, method + ' ' + path + ' ' + (json.error ?? ''));
        return json;
      };
    }
    const api = cliente();
    const invitado = cliente();
    const login = { email: process.env.RIBLUE_ADMIN_EMAIL, password: clave };
    await t.test('sesión, cabeceras, HTTP y permisos', async () => {
      const health = await fetch(url + 'salud');
      assert.equal(health.headers.get('cache-control'), 'no-store');
      assert.equal(health.headers.get('x-powered-by'), null);
      await invitado('clientes','GET',undefined,401);
      await invitado('login','POST',login,403,{ Origin:'https://otro.test' });
      await invitado('login','POST',{...login,password:'incorrecta'},401);
      const cuenta = await api('login','POST',login);
      assert.equal(cuenta.rol,'Administrador');
      assert.equal(cuenta.clave,undefined);
      await api('sesion');
      const empleado = await api('empleados','POST',{ email:'empleado@riblue.test', nombre:'Empleado', password:clave, rol:'Empleado' });
      await invitado('login','POST',{email:empleado.email,password:clave});
      await invitado('empleados','GET',undefined,403);
      await invitado('productos','POST',{nombre:'NO AUTORIZADO'},403);
      await api('empleados/'+empleado.id,'DELETE');
      await invitado('sesion','GET',undefined,401);
      await api('productos','OPTIONS',undefined,405);
    });

    let producto, proveedor, insumo, concentrado;
    await t.test('CRUD, fechas de baja y reactivación de catálogos', async () => {
      await api('clientes','POST',{nombre:'Ada',apellido:'López',email:'ada@example.test',telefono:'123'},400);
      const clienteNuevo = await api('clientes','POST',{nombre:'Ada',apellido:'López',email:'ada@example.test',telefono:'5553332211'});
      await api('clientes','POST',{nombre:'Ada',apellido:'López',email:'ada@example.test',telefono:'5553332211'},409);
      const clientePath = 'clientes/' + clienteNuevo.id_cliente;
      assert.equal((await api(clientePath,'PUT',{...clienteNuevo,nombre:'Alicia'})).nombre,'ALICIA');
      await api(clientePath,'DELETE');
      const baja = (await api('clientes'))[0];
      assert.equal(baja.activo,0);
      assert.ok(Number.isFinite(Date.parse(baja.fecha_baja)));
      await api(clientePath,'DELETE');
      assert.equal((await api('clientes'))[0].fecha_baja,baja.fecha_baja);
      await api(clientePath,'PATCH',{activo:true});
      assert.equal((await api('clientes'))[0].activo,1);
      assert.equal((await api('clientes'))[0].fecha_baja,null);
      proveedor = await api('proveedores','POST',{empresa:'Fruta y helado',contacto:'Ana',telefono:'5550001111'});
      const categoria = await api('categorias','POST',{nombre:'Helados'});
      await api('categorias','POST',{nombre:'helados'},409);
      const descartable = await api('tipos','POST',{nombre:'Tipo descartable'});
      const tipoPath = 'tipos/' + descartable.id;
      await api(tipoPath,'PATCH',{direccion:'arriba'});
      await api(tipoPath,'DELETE');
      const tipoArchivado = (await api('tipos')).find(row => row.id === descartable.id);
      assert.equal(tipoArchivado.activo,0);
      assert.ok(tipoArchivado.fecha_baja);
      await api(tipoPath,'PATCH',{activo:true});
      assert.equal((await api('tipos')).find(row => row.id === descartable.id).activo,1);
      assert.equal((await api('tipos')).find(row => row.id === descartable.id).fecha_baja,null);
      const tipo = (await api('tipos')).find(row => row.codigo === 'fisico');
      producto = await api('productos','POST',{nombre:'Helado de mango',id_categoria:categoria.id_categoria,id_tipo:tipo.id,precio:40,stock:0});
      const custom = await api('tipos','POST',{nombre:'Tipo temporal'});
      const customPath = 'tipos/' + custom.id;
      await api('tipos','PATCH',{orden:[custom.id]},409);
      const orden = (await api('tipos')).filter(row => row.activo).map(row => row.id).reverse();
      assert.deepEqual((await api('tipos','PATCH',{orden})).filter(row => row.activo).map(row => row.id), orden);
      const articulo = await api('productos','POST',{nombre:'Helado temporal',id_categoria:categoria.id_categoria,id_tipo:custom.id,precio:1,stock:0});
      const articuloPath = 'productos/' + articulo.id;
      await api(customPath,'DELETE',undefined,409);
      await api(articuloPath,'DELETE');
      await api(customPath,'DELETE');
      await api(customPath,'DELETE',{definitiva:true},409);
      assert.equal((await api(articuloPath,'PUT',{id_tipo:tipo.id})).id_tipo,tipo.id);
      await api(customPath,'DELETE',{definitiva:true});
      assert.ok(!(await api('tipos')).some(row => row.id === custom.id));
      await api('tipos/' + tipo.id,'DELETE',undefined,409);
      insumo = await api('insumos','POST',{nombre:'Mango',unidad:'kg'});
      concentrado = await api('insumos','POST',{nombre:'Concentrado de mango',unidad:'litro'});
    });

    await t.test('recepción concurrente, cantidades reales, rollback y elaboración', async () => {
      const order = await api('pedidos','POST',{ id_proveedor:proveedor.id, fechaEntrega:new Date().toISOString(),
        productos:[{id_insumo:insumo.id,cantidad:4.5,costo:125},{id_producto:producto.id,cantidad:24,costo:500}] });
      const stock = async id => (await api('insumos')).find(row => row.id === id).existencia;
      assert.equal(await stock(insumo.id),0);
      const path = 'pedidos/' + order.id;
      const partidas = order.productos.map(line => ({id:line.id,cantidad:line.id_producto ? 2 : 4.25}));
      await api(path,'PATCH',{estado:'Recibido',partidas:[partidas[0],{...partidas[1],cantidad:2.5}]},400);
      assert.equal(await stock(insumo.id),0);
      const recibidos = await Promise.all([api(path,'PATCH',{estado:'Recibido',partidas}),api(path,'PATCH',{estado:'Recibido',partidas})]);
      assert.deepEqual(recibidos[0].productos.map(row => row.cantidad_recibida),[4.25,2]);
      assert.equal(await stock(insumo.id),4.25);
      assert.equal((await api('productos')).find(row => row.id === producto.id).stock,2);
      const lote = { referencia:randomUUID(),resultado:{id_insumo:concentrado.id,cantidad:1.5},insumos:[{id_insumo:insumo.id,cantidad:2.25}] };
      await Promise.all([api('elaboraciones','POST',lote),api('elaboraciones','POST',lote)]);
      assert.equal(await stock(insumo.id),2);
      assert.equal(await stock(concentrado.id),1.5);
      await api('elaboraciones','POST',{...lote,referencia:randomUUID(),insumos:[{id_insumo:insumo.id,cantidad:2.5}]},409);
      assert.equal(await stock(insumo.id),2);
    });

    await t.test('ventas concurrentes, referencia de reintento y cancelación', async () => {
      const venta = {metodo_pago:'Efectivo',items:[{id_producto:producto.id,cantidad:2}]};
      const resultados = await Promise.allSettled([
        api('ventas','POST',{...venta,referencia:randomUUID()}), api('ventas','POST',{...venta,referencia:randomUUID()}) ]);
      assert.equal(resultados.filter(row => row.status === 'fulfilled').length,1);
      assert.match(resultados.find(row => row.status === 'rejected').reason.message,/Stock insuficiente/);
      const registro = resultados.find(row => row.status === 'fulfilled').value;
      assert.equal(registro.total,80);
      const path = 'ventas/' + registro.id_venta;
      await api(path,'DELETE',undefined,405);
      await Promise.all([api(path,'PATCH',{estado:'Cancelada'}),api(path,'PATCH',{estado:'Cancelada'})]);
      const detalle = await api(path);
      assert.equal(detalle.estado,'Cancelada');
      assert.equal(detalle.items.length,1);
      assert.ok(detalle.empleado && detalle.fecha_cancelacion);
      assert.equal((await api('productos')).find(row => row.id === producto.id).stock,2);
      const misma = {...venta,referencia:randomUUID()};
      const [a,b] = await Promise.all([api('ventas','POST',misma),api('ventas','POST',misma)]);
      assert.equal(a.id_venta,b.id_venta);
      assert.equal((await api('productos')).find(row => row.id === producto.id).stock,0);
    });

    await t.test('TOTP sin reutilización, código de respaldo y correo local de un solo uso', async () => {
      const preparation = await api('seguridad','POST',{accion:'preparar',password:clave});
      assert.match(preparation.qr,/^data:image\/png;base64,/);
      const [[row]] = await pool.query('SELECT pendiente FROM seguridad_usuarios');
      const bytes = Buffer.from(row.pendiente,'base64');
      const decoder = createDecipheriv('aes-256-gcm',Buffer.from(process.env.RIBLUE_SECURITY_KEY,'hex'),bytes.subarray(0,12));
      decoder.setAuthTag(bytes.subarray(-16));
      const key = Buffer.concat([decoder.update(bytes.subarray(12,-16)),decoder.final()]).toString();
      const reloj = authenticator.clone();
      const epoch = Date.now();
      reloj.options = {epoch};
      const activated = await api('seguridad','POST',{accion:'confirmar',codigo:reloj.generate(key)});
      assert.equal(activated.codigos.length,8);
      const externo = cliente();
      assert.deepEqual(await externo('login','POST',login),{segundoFactor:true});
      await externo('sesion','GET',undefined,401);
      reloj.options = {epoch:epoch+30000};
      const codigo = reloj.generate(key);
      await externo('login','POST',{...login,codigo});
      await externo('login','POST',{...login,codigo},401);
      const respaldo = activated.codigos[0];
      await externo('login','POST',{...login,codigo:respaldo});
      await externo('login','POST',{...login,codigo:respaldo},401);
      await externo('recuperacion','POST',{email:login.email});
      const messages = await Promise.all((await readdir(outbox)).map(async name => JSON.parse(await readFile(join(outbox,name),'utf8'))));
      const mail = messages.find(message => message.subject.startsWith('Recuperación'));
      assert.ok(mail);
      const token = /#recuperar=([0-9a-f]{64})/.exec(mail.text)?.[1];
      assert.ok(token);
      const nueva = randomUUID();
      await externo('restablecimiento','POST',{token,password:nueva});
      await externo('restablecimiento','POST',{token,password:nueva},400);
      await externo('sesion','GET',undefined,401);
      await externo('login','POST',{...login,password:nueva,codigo:activated.codigos[1]});
      await externo('seguridad','POST',{accion:'desactivar',password:nueva,codigo:activated.codigos[2]});
      assert.equal((await externo('seguridad')).activo,false);
    });
  } finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    if (pool) await pool.end();
    if (created) await admin.query('DROP DATABASE ??',[dbName]);
    await admin.end();
    await rm(outbox,{recursive:true,force:true});
  }
});
