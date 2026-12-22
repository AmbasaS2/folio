// Optional integration with STmulti-avatar's public v1 API (1.4.0+).
// All writes, cropping, file ownership and cleanup belong to Multi Avatar.
export const MULTI_AVATAR_CHANGED='multi_avatar_changed';
const methods=['personaKey','getImages','getCurrentImage','pickAndAdd','deleteImage','setListImage','setRandom'];
export function multiAvatarApi(){
    const api=globalThis.MultiAvatar;
    return api?.version===1&&methods.every(name=>typeof api[name]==='function')?api:null;
}
export function multiAvatarTarget(kind,id){
    const api=multiAvatarApi();
    if(!api||typeof id!=='string'||!id||id==='none'||!['char','persona'].includes(kind))return null;
    try{
        const key=kind==='persona'?api.personaKey(id):id;
        return typeof key==='string'&&key?{api,key}:null;
    }catch{return null;}
}
function imagePath(value){
    if(typeof value!=='string'||!value)return null;
    try{
        const url=new URL(value,location.origin);
        if(url.origin!==location.origin||!['http:','https:'].includes(url.protocol)||url.username||url.password)return null;
        if(!/^\/(?:user\/images\/|characters\/|User%20Avatars\/)/i.test(url.pathname))return null;
        return url.pathname+url.search;
    }catch{return null;}
}
export async function readAvatarLibrary(target){
    const raw=await target.api.getImages(target.key);
    const original=imagePath(raw?.original);
    if(!original||!Array.isArray(raw?.files))throw new Error('error.avatarData');
    const files=[],seen=new Set();
    for(const item of raw.files){
        const file=item?.file,url=imagePath(item?.url);
        if(typeof file!=='string'||!file||seen.has(file)||!url||!url.startsWith('/user/images/'))throw new Error('error.avatarData');
        seen.add(file);files.push({file,url});
    }
    if(raw.list!==null&&!seen.has(raw.list))throw new Error('error.avatarData');
    return {original,list:raw.list,random:raw.random===true,files};
}
export function representativeImage(state){
    return state.files.find(file=>file.file===state.list)?.url??state.original;
}
// Cache only representative URLs in memory. Reuse the shelf's existing lazy
// portrait observer; no polling, no scanning the full library or chat files.
const cache=new Map(),queue=[];
let apiIdentity=null,active=0;
const LIMIT=3,MAX_CACHE=256;
function updateApi(api){
    if(apiIdentity===api)return;
    apiIdentity=api;
    cache.clear();
}
function trimCache(){
    for(const [key,item]of cache){
        if(cache.size<=MAX_CACHE)break;
        if(item.done)cache.delete(key);
    }
}
function drain(){
    while(active<LIMIT&&queue.length){
        const item=queue.shift();
        if(cache.get(item.key)!==item||item.api!==multiAvatarApi()||!item.live.some(check=>check())){
            if(cache.get(item.key)===item)cache.delete(item.key);
            item.resolve(null);continue;
        }
        active++;
        Promise.resolve().then(()=>item.api.getCurrentImage(item.key,'list')).then(value=>{
            const path=imagePath(value);
            // Preserve Folio's native low/high quality behavior for originals.
            const replacement=path?.startsWith('/user/images/')?path:null;
            if(cache.get(item.key)===item&&item.api===multiAvatarApi())item.resolve(replacement);
            else item.resolve(null);
        },()=>{
            if(cache.get(item.key)===item)cache.delete(item.key);
            item.resolve(null);
        }).finally(()=>{item.done=true;item.live=[];active--;trimCache();drain();});
    }
}
export function listAvatarImage(kind,id,live=()=>true){
    const target=multiAvatarTarget(kind,id);
    updateApi(target?.api??null);
    if(!target)return Promise.resolve(null);
    let entry=cache.get(target.key);
    if(entry){
        cache.delete(target.key);cache.set(target.key,entry);
        if(!entry.done)entry.live.push(live);
        return entry.promise;
    }
    entry={...target,live:[live],done:false};
    entry.promise=new Promise(resolve=>entry.resolve=resolve);
    cache.set(entry.key,entry);queue.push(entry);trimCache();
    drain();
    return entry.promise;
}
// Reuse the authoritative image manager snapshot for the shelf. An older
// in-flight lookup cannot overwrite a subsequently refreshed portrait.
export function rememberAvatarLibrary(kind,id,state){
    const target=multiAvatarTarget(kind,id);
    updateApi(target?.api??null);
    if(!target)return;
    const replacement=state.list?representativeImage(state):null;
    cache.delete(target.key);
    cache.set(target.key,{...target,done:true,live:[],promise:Promise.resolve(replacement)});
    trimCache();
}
export function invalidateAvatarImages(...keys){
    for(const key of keys)if(typeof key==='string'&&key)cache.delete(key);
}
export function clearAvatarImages(){
    cache.clear();
    for(const item of queue.splice(0))item.resolve(null);
    apiIdentity=null;
}

