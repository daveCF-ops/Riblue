import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '../src/domain.js';
import {editCatalog,removeCatalog,can} from '../src/catalog.js';
test('roles: vendedor no modifica productos, consulta no registra ventas',()=>{const db=seed();assert.equal(can(db,db.empleados[1],'productos',true),false);assert.equal(can(db,db.empleados[1],'ventas',true),true);assert.equal(can(db,db.empleados[2],'ventas',true),false);});
test('producto conserva stock al editar y valida relaciones y oferta',()=>{const db=seed(),p=db.productos[0],actor=db.empleados[0];assert.equal(editCatalog(db,'productos',p.id,{...p,stockBarra:999},actor).record.stockBarra,p.stockBarra);assert.throws(()=>editCatalog(db,'productos',p.id,{...p,precioOferta:999},actor));assert.throws(()=>editCatalog(db,'productos',p.id,{...p,idCategoria:'x'},actor));});
test('protege administrador y relaciones',()=>{const db=seed(),e=db.empleados[0];assert.throws(()=>removeCatalog(db,'empleados','e1',e));assert.throws(()=>removeCatalog(db,'categorias','ca1',e));assert.throws(()=>editCatalog(db,'empleados','e1',{...e,estado:false},e));});
