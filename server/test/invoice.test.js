import test from 'node:test';import assert from 'node:assert/strict';import {calculate,dateValue,paymentStatus} from '../src/utils/invoice.js';
const input={items:[{description:'Economy Umrah',quantity:2,rate:'90000'}],discount:'5000',taxRate:0,paid:'50000'};
test('calculates two pilgrims and partial payment exactly',()=>{const i=calculate(input);assert.equal(i.totalPaise,17500000);assert.equal(i.totalPaise-i.paidPaise,12500000);assert.equal(paymentStatus(i),'partial');});
test('tax and decimal rounding',()=>{const i=calculate({items:[{description:'service',quantity:3,rate:'19.99'}],taxRate:5,discount:'1.01'});assert.equal(i.taxPaise,295);assert.equal(i.totalPaise,6191);});
test('rejects invalid payment, discount, quantity and dates',()=>{assert.throws(()=>calculate({...input,paid:'999999'}));assert.throws(()=>calculate({...input,discount:'999999'}));assert.throws(()=>calculate({...input,items:[{description:'a',quantity:0,rate:'2'}]}));assert.throws(()=>dateValue('2026-02-30'));});
