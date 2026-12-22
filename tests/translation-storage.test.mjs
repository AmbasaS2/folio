import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as core from '../people-core.mjs';

const field=(text,pending=false)=>({source:'Original {{char}}\n한글',text,baseline:'기존 번역',sourceLanguage:'en',targetLanguage:'ko',pending,review:['punctuation']});
const sample=(kind,id,text='보존할 번역')=>({version:1,kind,id,fields:{description:field(text,true),'greeting:0':field('greeting')},previous:{description:field('previous')},extra:{future:[1,'metadata']}});
const context={characters:[{avatar:'a.png',name:'Regulus Black'},{avatar:'b.png',name:'Regulus Black'},{avatar:'c.png',name:'레귤러스 블랙 / ? Café'},{avatar:'long.png',name:'Z'.repeat(700)},{avatar:'reserved.png',name:'../CON:|?'}],powerUserSettings:{personas:{'a.png':'Regulus Black'}},getRequestHeaders:()=>({})};
const dirPrefix='/user/files/';
const legacy=(kind,id)=>core.legacyTranslationPath(kind,id);
const named=(kind,id)=>core.translationPath(kind,id);
const link=(kind,id)=>legacy(kind,id).replace('folio-people-','folio-people-link-').replace('.json','.txt');
async function fixture(work){
    const root=await mkdtemp(join(tmpdir(),'folio-storage-'));
    const files=join(root,'files');await mkdir(files);
    const oldFetch=globalThis.fetch,oldContext=globalThis.SillyTavern;
    const c=structuredClone({...context,getRequestHeaders:undefined});c.getRequestHeaders=()=>({});
    const pathFor=path=>{assert.ok(path.startsWith(dirPrefix));const name=path.slice(dirPrefix.length);assert.match(name,/^[a-zA-Z0-9_.-]+$/);return join(files,name);};
    const put=async(path,data)=>writeFile(pathFor(path),JSON.stringify(data),'utf8');
    const get=async path=>{try{return JSON.parse(await readFile(pathFor(path),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
    const exists=async path=>(await get(path))!==null;
    const calls=[],fault={};
    const json=(value,ok=true)=>({ok,json:async()=>structuredClone(value)});
    globalThis.SillyTavern={getContext:()=>c};
    core.configureTranslationStorage("SillyTavern 1.20.1");
    globalThis.fetch=async(path,options={})=>{
        const body=JSON.parse(options.body??'{}');calls.push({path,body});
        if(fault.before){const response=await fault.before(path,body);if(response)return response;}
        if(path==='/api/files/list')return json((await readdir(files)).filter(name=>name.startsWith(body.prefix)));
        if(path==='/api/files/verify')return json(Object.fromEntries(await Promise.all(body.urls.map(async url=>[url,await exists(url)]))));
        if(path==='/api/files/upload'){
            assert.ok(body.name.endsWith('.json'),'runtime must never upload a locator TXT');
            const target=dirPrefix+body.name;
            const data=JSON.parse(Buffer.from(body.data,'base64').toString('utf8'));
            await put(target,data);
            return json({path:target});
        }
        if(path==='/api/files/delete'){
            await unlink(pathFor(body.path));return {ok:true};
        }
        if(path.startsWith(dirPrefix)){const val=await get(path);return json(val,val!==null);}
        throw new Error('unexpected endpoint '+path);
    };
    try{await work({c,calls,fault,put,get,exists,names:()=>readdir(files),json});}
    finally{globalThis.fetch=oldFetch;globalThis.SillyTavern=oldContext;await rm(root,{recursive:true,force:true});}
}

test('migration copies the entire old record, keeps the same identity, removes only the verified legacy data, and never remigrates',()=>fixture(async f=>{
    const original=sample('char','a.png');
    await f.put(legacy('char','a.png'),original);
    const unrelated=sample('char','b.png');await f.put(legacy('char','b.png'),unrelated);
    const result=await core.loadTranslations('char','a.png');
    assert.deepEqual(result,original);
    assert.match(named('char','a.png'),/folio-people-Regulus_Black-[a-f0-9]{16}\.json$/);
    assert.deepEqual(await f.get(named('char','a.png')),original);
    assert.equal(await f.exists(legacy('char','a.png')),false);
    assert.deepEqual(await f.get(legacy('char','b.png')),unrelated);
    const n=f.calls.length;
    assert.deepEqual(await core.loadTranslations('char','a.png'),original);
    assert.equal(f.calls.slice(n).filter(x=>['/api/files/upload','/api/files/delete'].includes(x.path)).length,0);
    assert.equal((await f.names()).length,2);
}));

test('new records, duplicate names, same avatar across kinds, Korean, illegal symbols and long names stay safe',()=>fixture(async f=>{
    const pairs=[['char','a.png'],['char','b.png'],['persona','a.png'],['char','c.png'],['char','long.png'],['char','reserved.png']];
    const targets=pairs.map(([kind,id])=>named(kind,id));assert.equal(new Set(targets).size,pairs.length);
    for(const [i,[kind,id]] of pairs.entries()){
        assert.match(targets[i],/^\/user\/files\/folio-people-[a-zA-Z0-9_]+-[a-f0-9]{16}\.json$/);
        assert.ok(Buffer.byteLength(targets[i].slice(dirPrefix.length))<255);
        const empty=await core.loadTranslations(kind,id);
        const saved=await core.writeTranslations({...empty,fields:{description:field('value '+i)}},empty);
        assert.deepEqual(await f.get(targets[i]),saved);
    }
    assert.match(targets[3],/Reg|regyulleoseu|Caf[eE]/);
    assert.equal((await f.names()).filter(x=>x.endsWith('.json')).length,pairs.length);
    assert.equal((await f.names()).filter(x=>x.endsWith('.txt')).length,0);
}));

test('renaming a card and resetting settings does not orphan its saved data or create a second JSON',()=>fixture(async f=>{
    const old=sample('char','a.png');await f.put(legacy('char','a.png'),old);
    await core.loadTranslations('char','a.png');const actual=named('char','a.png');
    f.c.characters[0].name='A totally new name';f.c.extensionSettings={};
    const loaded=await core.loadTranslations('char','a.png');assert.deepEqual(loaded,old);
    const next=await core.writeTranslations({...loaded,fields:{...loaded.fields,description:field('changed')}},loaded);
    assert.deepEqual(await f.get(actual),next);
    assert.equal(await f.exists(named('char','a.png')),false);
    assert.equal((await f.names()).filter(x=>x.endsWith('.json')).length,1);
}));

test('failed named upload, mismatched path, invalid content and network loss never delete the old record',()=>fixture(async f=>{
    const old=sample('char','a.png');const original=legacy('char','a.png'),target=named('char','a.png');
    for(const mode of ['upload','wrong-path','wrong-content','lost-response']){
        await f.put(original,old);
        // Cleanup after each interrupted trial is simulated by restoring the
        // same initial directory using the real file API.
        for(const path of [target])if(await f.exists(path))await globalThis.fetch('/api/files/delete',{body:JSON.stringify({path})});
        f.fault.before=async(path,body)=>{
            if(path!=='/api/files/upload')return;
            if(!body.name.endsWith('.json'))return;
            if(mode==='upload')return f.json({},false);
            if(mode==='wrong-path')return f.json({path:target+'.incorrect'});
            if(mode==='wrong-content'){await f.put(target,{...old,extra:'bad'});return f.json({path:target});}
            if(mode==='lost-response'){await f.put(target,old);throw Error('network interrupted');}
        };
        const start=f.calls.length;
        assert.deepEqual(await core.loadTranslations('char','a.png'),old,mode);
        assert.deepEqual(await f.get(original),old,mode);
        assert.equal(f.calls.slice(start).some(x=>x.path==='/api/files/delete'),false,mode);
        f.fault.before=null;
    }
    assert.deepEqual(await core.loadTranslations('char','a.png'),old);
    assert.equal(await f.exists(original),false);
    assert.deepEqual(await f.get(target),old);
}));

test('failed deletion leaves identical files; no write can diverge them; a later retry succeeds',()=>fixture(async f=>{
    const old=sample('char','a.png'),original=legacy('char','a.png'),target=named('char','a.png');
    await f.put(original,old);f.fault.before=async path=>path==='/api/files/delete'?f.json({},false):undefined;
    const loaded=await core.loadTranslations('char','a.png');
    assert.deepEqual(await f.get(original),old);assert.deepEqual(await f.get(target),old);
    await assert.rejects(core.writeTranslations({...loaded,fields:{description:field('new')}},loaded),/error.verify/);
    assert.deepEqual(await f.get(original),old);assert.deepEqual(await f.get(target),old);
    f.fault.before=null;
    const saved=await core.writeTranslations({...loaded,fields:{description:field('new')}},loaded);
    assert.equal(await f.exists(original),false);assert.deepEqual(await f.get(target),saved);
    assert.deepEqual(saved.previous,loaded.fields);
}));

test('divergent copies and wrong character records are never overwritten or deleted',()=>fixture(async f=>{
    const old=sample('char','a.png'),original=legacy('char','a.png'),target=named('char','a.png');
    await f.put(original,old);await f.put(target,sample('char','a.png','different'));
    await assert.rejects(core.loadTranslations('char','a.png'),/error.conflict/);
    assert.deepEqual(await f.get(original),old);assert.equal((await f.get(target)).fields.description.text,'different');
    await f.put(target,old);
    await f.put(target,sample('char','b.png'));
    await assert.rejects(core.loadTranslations('char','a.png'),/error.translationFile/);
    assert.deepEqual(await f.get(original),old);assert.equal((await f.get(target)).id,'b.png');
    assert.equal(f.calls.some(x=>['/api/files/upload','/api/files/delete'].includes(x.path)),false);
}));

test('legacy changes during migration are detected before deletion; parallel opens serialize safely',()=>fixture(async f=>{
    const old=sample('char','a.png'),original=legacy('char','a.png'),target=named('char','a.png');
    await f.put(original,old);
    let edited=false;
    f.fault.before=async(path,body)=>{
        if(!edited&&path==='/api/files/upload'&&body.name.endsWith('.json')){
            edited=true;await f.put(original,sample('char','a.png','external edit'));
        }
    };
    await assert.rejects(core.loadTranslations('char','a.png'),/error.conflict/);
    assert.equal((await f.get(original)).fields.description.text,'external edit');
    assert.deepEqual(await f.get(target),old);
    assert.equal(f.calls.some(x=>x.path==='/api/files/delete'),false);
    f.fault.before=null;await f.put(original,old);
    const records=await Promise.all([core.loadTranslations('char','a.png'),core.loadTranslations('char','a.png')]);
    assert.deepEqual(records,[old,old]);
    assert.equal(f.calls.filter(x=>x.path==='/api/files/delete').length,1);
}));

test('unknown names and cancelled reads retain the original file without migration',()=>fixture(async f=>{
    const unknown=sample('char','missing.png');await f.put(legacy('char','missing.png'),unknown);
    assert.deepEqual(await core.loadTranslations('char','missing.png'),unknown);
    assert.equal((await f.names()).length,1);
    const controller=new AbortController();controller.abort();
    const n=f.calls.length;
    await assert.rejects(core.loadTranslations('char','a.png',{signal:controller.signal}),/error.cancelled/);
    assert.equal(f.calls.length,n);
}));

test('startup migration lists filenames once before selecting real old files and never reads people without old files',()=>fixture(async f=>{
    f.c.characters.push(...Array.from({length:520},(_,i)=>({avatar:'extra'+i+'.png',name:'Extra '+i})));
    const a=sample('char','a.png'),p=sample('persona','a.png'),orphan=sample('char','removed.png');
    await f.put(legacy('char','a.png'),a);await f.put(legacy('persona','a.png'),p);
    await f.put(legacy('char','removed.png'),orphan);
    const result=await core.migrateLegacyTranslations();
    assert.deepEqual(result,{complete:true,succeeded:2,failed:0,skipped:0});
    assert.deepEqual(await f.get(named('char','a.png')),a);
    assert.deepEqual(await f.get(named('persona','a.png')),p);
    assert.equal(await f.exists(legacy('char','a.png')),false);
    assert.equal(await f.exists(legacy('persona','a.png')),false);
    assert.deepEqual(await f.get(legacy('char','removed.png')),orphan);
    assert.equal(f.calls[0].path,'/api/files/list');
    assert.equal(f.calls.filter(x=>x.path==='/api/files/list').length,5,'one startup list and two lists per actual migration');
    assert.ok(f.calls.filter(x=>x.path.startsWith(dirPrefix)).every(x=>[
        legacy('char','a.png'),named('char','a.png'),
        legacy('persona','a.png'),named('persona','a.png')
    ].includes(x.path)));
    const start=f.calls.length;
    assert.deepEqual(await core.migrateLegacyTranslations(),{complete:true,succeeded:0,failed:0,skipped:0});
    assert.equal(f.calls.slice(start).length,1);
    assert.equal(f.calls[start].path,'/api/files/list');
}));

test('startup cancellation completes only the in-flight verified file and next session resumes old files',()=>fixture(async f=>{
    const a=sample('char','a.png'),b=sample('char','b.png');
    await f.put(legacy('char','a.png'),a);await f.put(legacy('char','b.png'),b);
    const controller=new AbortController();
    f.fault.before=async(path,body)=>{
        if(path==='/api/files/upload'&&body.name===named('char','a.png').slice(dirPrefix.length))controller.abort();
    };
    assert.deepEqual(await core.migrateLegacyTranslations({signal:controller.signal}),{complete:false,succeeded:1,failed:0,skipped:0});
    assert.deepEqual(await f.get(named('char','a.png')),a);
    assert.equal(await f.exists(legacy('char','a.png')),false);
    assert.deepEqual(await f.get(legacy('char','b.png')),b);
    const start=f.calls.length;
    f.fault.before=null;
    assert.deepEqual(await core.migrateLegacyTranslations(),{complete:true,succeeded:1,failed:0,skipped:0});
    assert.deepEqual(await f.get(named('char','b.png')),b);
    assert.ok(f.calls.slice(start).filter(x=>x.path==='/api/files/upload').every(x=>x.body.name.includes(legacy('char','b.png').split('-').at(-1).split('.')[0])));
}));

test('startup does not report completion on failed lookup or migration; successful siblings are preserved',()=>fixture(async f=>{
    const a=sample('char','a.png'),b=sample('char','b.png');
    await f.put(legacy('char','a.png'),a);await f.put(legacy('char','b.png'),b);
    f.fault.before=async(path,body)=>path==='/api/files/list'?f.json({},false):undefined;
    assert.deepEqual(await core.migrateLegacyTranslations(),{complete:false,succeeded:0,failed:1,skipped:0});
    assert.equal(f.calls.filter(x=>x.path==='/api/files/upload').length,0);
    f.fault.before=async(path,body)=>path==='/api/files/delete'&&body.path===legacy('char','a.png')?f.json({},false):undefined;
    assert.deepEqual(await core.migrateLegacyTranslations(),{complete:false,succeeded:1,failed:1,skipped:0});
    assert.deepEqual(await f.get(legacy('char','a.png')),a);
    assert.deepEqual(await f.get(named('char','a.png')),a);
    assert.deepEqual(await f.get(named('char','b.png')),b);
    assert.equal(await f.exists(legacy('char','b.png')),false);
    f.fault.before=null;
    const start=f.calls.length;
    assert.deepEqual(await core.migrateLegacyTranslations(),{complete:true,succeeded:1,failed:0,skipped:0});
    assert.equal(await f.exists(legacy('char','a.png')),false);
    assert.equal(f.calls.slice(start).filter(x=>x.path==='/api/files/upload').length,0,'identical copy is reused');
}));

test('startup never marks incomplete catalogs complete and leaves nameless or removed records untouched',()=>fixture(async f=>{
    const a=sample('char','a.png');await f.put(legacy('char','a.png'),a);
    f.c.powerUserSettings.personas=undefined;
    assert.deepEqual(await core.migrateLegacyTranslations(),{complete:false,succeeded:0,failed:0,skipped:0});
    assert.equal(f.calls.length,0);
    f.c.powerUserSettings.personas={};f.c.characters[0].name='';
    assert.deepEqual(await core.migrateLegacyTranslations(),{complete:true,succeeded:0,failed:0,skipped:1});
    assert.deepEqual(await f.get(legacy('char','a.png')),a);
    assert.equal(f.calls.filter(x=>x.path==='/api/files/upload'||x.path==='/api/files/delete').length,0);
}));

test('old host keeps hash-only JSON for existing and new records without any startup scan or TXT upload',()=>fixture(async f=>{
    core.configureTranslationStorage('SillyTavern 1.19.1');
    const old=sample('char','a.png');await f.put(legacy('char','a.png'),old);
    assert.deepEqual(await core.migrateLegacyTranslations(),{complete:false,succeeded:0,failed:0,skipped:0});
    assert.deepEqual(f.calls,[]);
    assert.deepEqual(await core.loadTranslations('char','a.png'),old);
    const empty=await core.loadTranslations('char','b.png');
    const saved=await core.writeTranslations({...empty,fields:{description:field('new')}},empty);
    assert.deepEqual(await f.get(legacy('char','b.png')),saved);
    assert.deepEqual((await f.names()).sort(),[legacy('char','a.png').slice(dirPrefix.length),legacy('char','b.png').slice(dirPrefix.length)].sort());
    assert.ok(f.calls.every(x=>x.path!=='/api/files/list'));
}));

test('prior locator is read-only compatibility for old ST after a display rename; modern ST no longer needs it',()=>fixture(async f=>{
    const old=sample('char','a.png'),previousPath=named('char','a.png');
    const pointer={version:1,kind:'char',id:'a.png',path:previousPath};
    await f.put(previousPath,old);await f.put(link('char','a.png'),pointer);
    f.c.characters[0].name='New name';
    core.configureTranslationStorage('SillyTavern 1.18.0');
    const read=await core.loadTranslations('char','a.png');assert.deepEqual(read,old);
    const saved=await core.writeTranslations({...read,fields:{description:field('edited')}},read);
    assert.deepEqual(await f.get(previousPath),saved);
    assert.deepEqual(await f.get(link('char','a.png')),pointer);
    assert.equal(await f.exists(named('char','a.png')),false);
    core.configureTranslationStorage('SillyTavern 1.20.0');
    await f.put(link('char','a.png'),{...pointer,path:'/user/files/../bad.json'});
    assert.deepEqual(await core.loadTranslations('char','a.png'),saved);
    assert.equal(f.calls.filter(x=>x.path==='/api/files/upload').length,1,'only actual JSON was written');
}));

test('modern list failure never falls back to a hash file or returns an empty translation',()=>fixture(async f=>{
    const old=sample('char','a.png');await f.put(named('char','a.png'),old);
    f.fault.before=async path=>path==='/api/files/list'?{ok:false,status:404}:undefined;
    await assert.rejects(core.loadTranslations('char','a.png'),/error.request/);
    assert.equal(f.calls.filter(x=>x.path==='/api/files/verify'||x.path==='/api/files/upload').length,0);
    assert.deepEqual(await f.get(named('char','a.png')),old);
}));

test('multiple matching readable files are a conflict; no overwrite or deletion',()=>fixture(async f=>{
    const old=sample('char','a.png'),first=named('char','a.png');await f.put(first,old);
    f.c.characters[0].name='Another name';const second=named('char','a.png');await f.put(second,sample('char','a.png','other'));
    await assert.rejects(core.loadTranslations('char','a.png'),/error.conflict/);
    assert.deepEqual(await f.get(first),old);assert.equal((await f.get(second)).fields.description.text,'other');
    assert.equal(f.calls.filter(x=>x.path==='/api/files/upload'||x.path==='/api/files/delete').length,0);
}));

test('downgrade with a completed named migration never creates an empty competing legacy record',()=>fixture(async f=>{
    const old=sample('char','a.png'),previousPath=named('char','a.png');await f.put(previousPath,old);
    f.c.characters[0].name='New display name';
    core.configureTranslationStorage('SillyTavern 1.19.1',true);
    await assert.rejects(core.loadTranslations('char','a.png'),/error.translationFile/);
    assert.equal(await f.exists(legacy('char','a.png')),false);
    core.configureTranslationStorage('SillyTavern 1.20.1',true);
    assert.deepEqual(await core.loadTranslations('char','a.png'),old);
}));
