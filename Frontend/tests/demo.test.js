import test from 'node:test';
import assert from 'node:assert/strict';
import {price,round,nameOf} from '../src/services/demo.js';
test('precio de oferta y formato numérico',()=>{assert.equal(price({precioRegular:500,precioOferta:450}),450);assert.equal(price({precioRegular:500,precioOferta:''}),500);assert.equal(round(0.1+0.2),0.3);});
test('resuelve referencias para la vista',()=>assert.equal(nameOf({categorias:[{id:'a',nombre:'A'}]},'categorias','a'),'A'));
