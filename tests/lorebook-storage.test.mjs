import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, copyFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

test('native auxiliary lorebook storage preserves independent links and detects conflicts', async()=>{
    const root=await mkdtemp(join(tmpdir(),'folio-lore-'));
    const ext=join(root,'scripts/extensions/third-party/folio');
    await mkdir(ext,{recursive:true});
    const oldFetch=globalThis.fetch,oldContext=globalThis.SillyTavern;
    try{
        await writeFile(join(root,'package.json'),'{"type":"module"}');
        for(const file of ['request-text.mjs','people-core.mjs','people-translation.mjs','slothDebug.mjs'])await copyFile(new URL('../'+file,import.meta.url),join(ext,file));
        await writeFile(join(root,'scripts/world-info.js'),'export const world_info=globalThis.fixture.world; export const world_names=["A","B","C"];');
        await writeFile(join(root,'script.js'),'export async function saveSettings(){if(!globalThis.fixture.fail)globalThis.fixture.disk=structuredClone(globalThis.fixture.world);}');
        const world={globalSelect:['A'],charLore:[{name:'name.with.dots',extraBooks:['B'],metadata:1},{name:'other',extraBooks:['A']}]};
        globalThis.fixture={world,disk:structuredClone(world),fail:false};
        globalThis.SillyTavern={getContext:()=>({characters:[{avatar:'name.with.dots.png'}],getRequestHeaders:()=>({})})};
        globalThis.fetch=async()=>({ok:true,json:async()=>({settings:JSON.stringify({world_info:fixture.disk})})});
        const core=await import(pathToFileURL(join(ext,'people-core.mjs')));
        const id='name.with.dots.png';
        assert.deepEqual(await core.readAdditionalLorebooks(id),['B']);
        assert.deepEqual(await core.saveAdditionalLorebooks(id,['B'],['B','C','C']),['B','C']);
        assert.deepEqual(fixture.disk.charLore,[{name:'name.with.dots',extraBooks:['B','C'],metadata:1},{name:'other',extraBooks:['A']}]);
        assert.deepEqual(fixture.disk.globalSelect,['A']);
        await assert.rejects(core.saveAdditionalLorebooks(id,['B'],[]),/error.conflict/);
        fixture.disk.charLore[1].extraBooks=['C'];
        await assert.rejects(core.saveAdditionalLorebooks(id,['B','C'],[]),/error.conflict/);
        fixture.disk=structuredClone(world);
        fixture.fail=true;
        await assert.rejects(core.saveAdditionalLorebooks(id,['B','C'],[]),/error.verify/);
        assert.deepEqual(await core.readAdditionalLorebooks(id),['B','C']);
        fixture.fail=false;
        assert.deepEqual(await core.saveAdditionalLorebooks(id,['B','C'],[]),[]);
        assert.deepEqual(fixture.disk.charLore,[{name:'other',extraBooks:['A']}]);
        assert.deepEqual(await core.saveAdditionalLorebooks(id,[],['A']),['A']);
        assert.deepEqual(fixture.disk.charLore,[{name:'other',extraBooks:['A']},{name:'name.with.dots',extraBooks:['A']}]);
    }finally{
        globalThis.fetch=oldFetch;globalThis.SillyTavern=oldContext;delete globalThis.fixture;
        await rm(root,{recursive:true,force:true});
    }
});
