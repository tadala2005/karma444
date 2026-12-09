import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import type {Prisma} from '@prisma/client';
import {assertAvailable,ReservationUnavailable,type StockLine} from '../lib/reservations';
function fake(holds:StockLine[]){return {product:{findMany:async()=>[{id:'p',price:1000,stock:3,variants:[{id:'v',stock:2,active:true}]}]},event:{findMany:async()=>[{id:'e',remaining:2,price:1000,ticketingMode:'KARMA',date:new Date(Date.now()+86400000)}]},orderItem:{findMany:async()=>holds}} as unknown as Prisma.TransactionClient;}
const line:StockLine={kind:'PRODUCT',catalogId:'p',variantId:'v',quantity:1,unitPrice:1000};
test('held inventory prevents overselling variants',async()=>{await assertAvailable(fake([]),[line]);await assert.rejects(assertAvailable(fake([{...line,quantity:2}]),[line]),ReservationUnavailable);});
test('total product and event capacity are bounded',async()=>{await assert.rejects(assertAvailable(fake([]),[{...line,variantId:null,quantity:4}]),ReservationUnavailable);await assert.rejects(assertAvailable(fake([{kind:'TICKET',catalogId:'e',quantity:2}]),[{kind:'TICKET',catalogId:'e',quantity:1}]),ReservationUnavailable);});
test('checkout detects changed price',async()=>{await assert.rejects(assertAvailable(fake([]),[{...line,unitPrice:900}],undefined,true),ReservationUnavailable);});
