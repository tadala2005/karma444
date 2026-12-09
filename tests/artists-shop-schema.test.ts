import test from 'node:test';
import assert from 'node:assert/strict';
import {artistProfileSchema} from '../lib/artist-profile-schema';
import {productVariantSchema,productSchema} from '../lib/schemas';
import {emptyRelease} from '../lib/artist-profile';
test('listener statistics require evidence and date',()=>{assert.equal(artistProfileSchema.safeParse({monthlyListeners:'12000'}).success,false);assert.equal(artistProfileSchema.safeParse({monthlyListeners:'12000',statsSource:'https://example.com/stats',statsDate:'2026-01-01'}).success,true);});
test('release requires official URL, valid platform host and unique id',()=>{assert.equal(artistProfileSchema.safeParse({releases:[{...emptyRelease,id:'a',title:'EP'}]}).success,false);assert.equal(artistProfileSchema.safeParse({releases:[{...emptyRelease,id:'a',title:'EP',spotify:'https://open.spotify.com.evil.example/a'}]}).success,false);});
test('variant media accepts valid hex and HTTPS, rejects unsafe input',()=>{assert.equal(productVariantSchema.safeParse({size:'Small',color:'Black',stock:5,image:'https://example.com/black.webp',swatch:'#123456'}).success,true);assert.equal(productVariantSchema.safeParse({size:'Small',color:'Black',stock:5,image:'javascript:alert(1)'}).success,false);assert.equal(productVariantSchema.safeParse({size:'Small',color:'Black',stock:5,swatch:'red;'}).success,false);});
test('normalised duplicate combinations are rejected',()=>{assert.equal(productSchema.safeParse({name:'Karma cap',slug:'karma-cap',description:'An example description',image:'https://example.com/cap.webp',category:'Headwear',price:20000,stock:3,variants:[{size:'Small',color:'Black',stock:1},{size:'small',color:'black',stock:2}]}).success,false);});
