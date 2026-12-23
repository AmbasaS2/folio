import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../people-ui.mjs',import.meta.url),'utf8');
const start=source.indexOf('const words=')+'const words='.length;
const end=source.indexOf('\n};',start)+2;
const words=new Function('return '+source.slice(start,end))();
const variables=s=>[...s.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort();
test('every person-management UI key has locale data, including dynamic placeholders',()=>{
 for(const locale of ['ko-kr','ja-jp','zh-cn','zh-tw','es-es']){
  const catalog=JSON.parse(readFileSync(new URL('../i18n/'+locale+'.json',import.meta.url),'utf8'));
  for(const [key,[ko,en]] of Object.entries(words)){
   const value=catalog['folio.people.'+key];assert.ok(value?.trim(),locale+': '+key);
   assert.deepEqual(variables(value),variables(en),locale+': '+key);
   if(locale==='ko-kr')assert.equal(value,ko,key);
  }
 }
});
