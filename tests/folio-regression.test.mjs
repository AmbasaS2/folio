import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');
const debugSource = await readFile(new URL('../slothDebug.mjs', import.meta.url), 'utf8');
const peopleCore = await readFile(new URL('../people-core.mjs', import.meta.url), 'utf8');
const peopleUi = await readFile(new URL('../people-ui.mjs', import.meta.url), 'utf8');
const requestText = await readFile(new URL('../request-text.mjs', import.meta.url), 'utf8');
const peopleTranslation = await readFile(new URL('../people-translation.mjs', import.meta.url), 'utf8');
const multiAvatar = await readFile(new URL('../multi-avatar.mjs', import.meta.url), 'utf8');
const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
const settingsHtml = await readFile(new URL('../settings.html', import.meta.url), 'utf8');
const base = 'http://folio.test';
const modulePath = '/scripts/extensions/third-party/folio/index.js';
const stub = [
    "export const default_avatar = '/avatar/default.png';",
    "export const formatCharacterAvatar = name => '/avatar/' + encodeURIComponent(name);",
    "export const saveSettings = async () => window.host.saveSettings();",
    "export const setUserName = () => {};",
    "export const setActiveCharacter = avatar => window.host.stats.active.push(avatar);",
    "export const deleteCharacterChatByName = async (...args) => window.host.deleteChat(...args);",
    "export const renameGroupOrCharacterChat = async (...args) => window.host.renameChat(...args);",
    "export const updateRemoteChatName = async (...args) => window.host.updateRemoteChatName(...args);",
].join('\n');

let browser;
test.before(async () => {
    browser = await chromium.launch({
        headless: true,
        ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
    });
});
test.after(async () => { await browser?.close(); });

async function fixture({
    width = 1000, count = 37, settings = {}, defer = false, files = {},
    device = width < 608 ? 'mobile' : 'desktop',
    hasTouch = device === 'mobile',
    userAgent = device === 'mobile' ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1' : undefined,
    emulateWebKitMemo = false, composer = false,
    platform, maxTouchPoints, recentChats = '{"maxDisplayed":1,"collapsedDisplayed":1}', migrationComplete = true, stVersion = '1.20.1',
} = {}) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, hasTouch, userAgent });
    if (platform !== undefined || maxTouchPoints !== undefined) {
        await page.addInitScript(({ platform, maxTouchPoints }) => {
            if (platform !== undefined) Object.defineProperty(navigator, 'platform', { configurable: true, value: platform });
            if (maxTouchPoints !== undefined) Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: maxTouchPoints });
        }, { platform, maxTouchPoints });
    }
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aUZsAAAAASUVORK5CYII=', 'base64');
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== base) return route.abort();
        const files = {
            '/': ['text/html', '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body><main id="chat"><div class="welcomePanel"><div class="welcomeShortcuts"><button id="native-shortcut">Native shortcut</button></div></div></main><aside id="extensions_settings2"></aside></body></html>'],
            '/style.css': ['text/css', emulateWebKitMemo ? css.replace('@supports (-webkit-touch-callout: none)', '@supports (display: flex)') : css],
            [modulePath]: ['text/javascript', source],
            [modulePath.replace('index.js','slothDebug.mjs')]: ['text/javascript', debugSource],
            '/script.js': ['text/javascript', stub+'\nexport const displayVersion = '+JSON.stringify('SillyTavern '+stVersion)+';'],
            '/scripts/util/AccountStorage.js': ['text/javascript', 'export const accountStorage = { getItem: key => window.host.accountStorage.get(key) ?? null, setItem: (key, value) => { const h=window.host; if(h.accountStorage.get(key)!==String(value)){h.accountStorage.set(key,String(value));h.stats.accountWrites++;h.ctx.saveSettingsDebounced();} }, removeItem: key => {const h=window.host;if(h.accountStorage.delete(key)){h.stats.accountWrites++;h.ctx.saveSettingsDebounced();}} };'],
            '/scripts/group-chats.js': ['text/javascript', 'export async function openGroupById(id){window.host.ctx.groupId=id;}'],
            '/scripts/welcome-screen.js': ['text/javascript', 'export async function openWelcomeScreen({force=false}={}) { if(force && !window.host.ctx.getCurrentChatId()) window.host.stats.nativeWelcomeRefreshes++; }'],
            [modulePath.replace('index.js','people-core.mjs')]: ['text/javascript', peopleCore],
            [modulePath.replace('index.js','people-ui.mjs')]: ['text/javascript', peopleUi],
            [modulePath.replace('index.js','request-text.mjs')]: ['text/javascript', requestText],
        [modulePath.replace('index.js','people-translation.mjs')]: ['text/javascript', peopleTranslation],
            [modulePath.replace('index.js','multi-avatar.mjs')]: ['text/javascript', multiAvatar],
            '/scripts/personas.js': ['text/javascript', 'export let user_avatar = "persona-a.png"; export async function setUserAvatar(id){user_avatar=id;window.host.activePersona=id;window.host.emit("PERSONA_CHANGED",id);} export function setPersonaDescription(){} export async function getUserAvatars(){window.host.stats.avatarRefreshes++;}'],
            '/scripts/tokenizers.js': ['text/javascript', 'export async function getTokenCountAsync(value){return String(value).length;}'],
            '/scripts/world-info.js': ['text/javascript', 'export const world_names = window.host.worldNames; export const world_info = window.host.worldInfo;'],
            '/scripts/popup.js': ['text/javascript', 'export function fixToastrForDialogs(){const t=document.getElementById("toast-container");if(t)(Array.from(document.querySelectorAll("dialog[open]:not([closing])")).at(-1)??document.body).append(t);}'],
        };
        if (files[url.pathname]) {
            const [contentType, body] = files[url.pathname];
            return route.fulfill({ contentType, body });
        }
        if (url.pathname.startsWith('/avatar/') || url.pathname.startsWith('/thumbnail') || url.pathname.startsWith('/User%20Avatars/') || url.pathname.startsWith('/characters/') || url.pathname.startsWith('/user/images/')) {
            return route.fulfill({ contentType: 'image/png', body: pixel });
        }
        return route.abort();
    });
    await page.goto(base);
    if (composer) await page.evaluate(() => {
        const chat = document.getElementById('chat');
        const shell = document.createElement('div');
        shell.id = 'sheld';
        shell.style.cssText = 'height:500px;display:flex;flex-direction:column';
        chat.replaceWith(shell);
        shell.append(chat);
        chat.style.cssText = 'flex:1;min-height:0;overflow:auto';
        shell.insertAdjacentHTML('beforeend', '<form id="send_form"><textarea></textarea></form>');
    });
    await page.evaluate(({ count, settings, defer, settingsHtml, files, recentChats, migrationComplete, stVersion }) => {
        const stats = { requests: [], saves: 0, accountWrites: 0, nativeWelcomeRefreshes: 0, avatarRefreshes: 0, selections: [], opened: [], active: [], commands: [], deletes: [], renames: [], fastRenames: [], renameEvents: [], reloads: 0, remoteRenames: [], observers: [], notices: [] };
        const eventNames = ['APP_READY', 'EXTENSION_SETTINGS_LOADED', 'CHARACTER_RENAMED', 'CHARACTER_DELETED', 'CHAT_CHANGED', 'CHAT_RENAMED', 'CHAT_DELETED','CHARACTER_EDITED','PERSONA_CHANGED','PERSONA_UPDATED','PERSONA_CREATED','PERSONA_DELETED','PERSONA_RENAMED','multi_avatar_changed'];
        if(stVersion.startsWith('1.20.'))eventNames.push('PERSONA_LOCK_CHANGED','PERSONA_SELECTION_REQUESTED');
        const bindings = new Map(eventNames.map(name => [name, new Set()]));
        const characters = Array.from({ length: count }, (_, i) => ({
            avatar: 'char' + i + '.png', name: 'Character ' + i, date_last_chat: 1700000000 + i, chat: 'char' + i + ' Chat 1',
        }));
        const tags = [{ id: 'even', name: 'Even' }, { id: 'rare', name: 'Rare' }, ...Array.from({length: 15}, (_, i) => ({ id: 'long' + i, name: 'Long tag ' + i }))];
        const tagMap = Object.fromEntries(characters.map((c, i) => [c.avatar, [
            ...(i % 2 === 0 ? ['even'] : []), ...(i % 5 === 0 ? ['rare'] : []),
            ...(i === 0 ? tags.slice(2).map(t => t.id) : []),
        ]]));
        let chatId = 'Initial';
        const ctx = {
            characters, tags, tagMap, characterId: 0, groups:[{id:'group1',name:'Example Group',chats:['group chat']}],
            openGroupChat:async(groupId,id)=>{stats.opened.push(id);chatId=id;},
            powerUserSettings: {personas:{'persona-a.png':'Alice','persona-b.png':'Bob'},persona_descriptions:{'persona-a.png':{description:'Alice original',connections:[]},'persona-b.png':{description:'Bob original',connections:[]}},default_persona:'persona-a.png',persona_allow_multi_connections:false,persona_auto_lock:false,persona_show_notifications:true},
            getOneCharacter: async id => {
                const response=await window.fetch('/api/characters/get',{method:'POST',body:JSON.stringify({avatar_url:id})});
                const i=characters.findIndex(ch=>ch.avatar===id);
                if(response.ok&&i>=0){const raw=await response.json();characters[i]={...raw,json_data:JSON.stringify(raw.data)};}
            },
            extensionSettings: { folio: { sortMode: 'name-asc', desktopColumns: 4, mobileColumns: 2, portraitRows: 3, ...settings }, unrelated: { keep: true } },
            eventTypes: Object.fromEntries(eventNames.map(name => [name, name])),
            eventSource: {
                on(name, handler) { bindings.get(name)?.add(handler); },
                off(name, handler) { bindings.get(name)?.delete(handler); },
                async emit(name,...args){host.emit(name,...args);},
            },
            renderExtensionTemplateAsync: async () => settingsHtml,
            getRequestHeaders: () => ({'Content-Type':'application/json'}),
            getThumbnailUrl: (_type, name) => '/thumbnail?file=' + encodeURIComponent(name),
            saveSettingsDebounced: () => stats.saves++,
            Popup: { show: { input: async () => host.nextName, confirm: async () => host.confirm, text: async (...args) => stats.notices.push(args) } },
            POPUP_RESULT: { AFFIRMATIVE: 1 },
            getCurrentChatId: () => chatId,
            reloadCurrentChat: async () => { stats.reloads++; },
            selectCharacterById: async id => {
                stats.selections.push(id);
                if (window.host.beforeSelection) await window.host.beforeSelection;
                if (!window.host.refuseSelection) ctx.characterId = id;
            },
            openCharacterChat: async id => { stats.opened.push(id); chatId = id; },
            executeSlashCommandsWithOptions: async command => stats.commands.push(command),
        };
        window.SillyTavern = { getContext: () => ctx };
        const host = window.host = {
            ctx, stats, bindings, defer, refuseSelection: false,
            accountStorage: new Map([...(recentChats === null ? [] : [['recentChatsSettings', recentChats]]), ...(migrationComplete ? [['folioPeopleFilenameMigrationV2','1']] : [])]),
            files: structuredClone(files), nextName: null, confirm: true, failRename: false, failDelete: false, failSave: false,
            persisted: structuredClone(ctx.extensionSettings),
            persistedPower: structuredClone(ctx.powerUserSettings),
            worldInfo:{}, persistedWorld:{}, worldNames:["World A","World B", ...Array.from({length:20},(_,i)=>"Book "+i)],
            activePersona:'persona-a.png',
            peopleCards:Object.fromEntries(characters.map(ch=>[ch.avatar,{...ch,data:{name:ch.name,description:'Original description '+ch.avatar,first_mes:'Hello '+ch.avatar,alternate_greetings:[],extensions:{}}}])),
            translationFiles:{}, translationLinks:{},
            failPeopleSave:false,
            failTranslation:false,
            transformTranslation:(text,lang)=>text.replace(/Original description|Hello|Bob original|Edited translation/g,word=>lang==='ko'?('KO '+word):('EN '+word)).replace('KO Original description','KO 원래 설명'),
            setChatId(id) { chatId = id; },
            emit(name, ...args) { if(name==='CHAT_RENAMED')stats.renameEvents.push(args[0]);for (const fn of [...bindings.get(name) || []]) fn(...args); },
            listenerCount() { return [...bindings.values()].reduce((n, group) => n + group.size, 0); },
            activeObservers() { return stats.observers.filter(record => record.active).map(record => record.kind); },
            ids(avatar) {
                return this.files[avatar] ??= Array.from({length: 13}, (_, i) => avatar.replace('.png','') + ' Chat ' + (i + 1));
            },
            chats(avatar) {
                // Match ST 1.18/1.19 simple:true: file_id is already extension-free.
                return this.ids(avatar).map(file_id => ({file_id, file_name: file_id + '.jsonl'}));
            },
            sanitize(filename) {
                // Fixture models the server's relevant filename restrictions;
                // production asks the actual ST sanitizer rather than copying it.
                return filename.replace(/[\/\\?<>:*|"\u0000-\u001f\u0080-\u009f]/g, '');
            },
            saveSettings() {
                stats.saves++;
                if (!this.failSave) {this.persisted = structuredClone(ctx.extensionSettings);this.persistedPower=structuredClone(ctx.powerUserSettings);this.persistedWorld=structuredClone(this.worldInfo);}
            },
            deleteChat(characterId, fileId) {
                stats.deletes.push([characterId, fileId]);
                if (this.failDelete) return;
                const avatar = characters[Number(characterId)].avatar;
                this.files[avatar] = this.ids(avatar).filter(id => id !== fileId);
                if (this.replaceDeletedDefault && characters[Number(characterId)].chat === fileId) {
                    characters[Number(characterId)].chat = this.files[avatar][0];
                }
                this.emit('CHAT_DELETED', fileId);
            },
            renameChat(options) {
                stats.renames.push(options);
                if (this.failRename) return;
                const avatar = characters[Number(options.characterId)].avatar;
                this.files[avatar] = this.ids(avatar).map(id => id === options.oldFileName ? options.newFileName : id);
                if(ctx.characterId===Number(options.characterId)&&chatId===options.oldFileName){characters[Number(options.characterId)].chat=options.newFileName;chatId=options.newFileName;}
                if(chatId)stats.reloads++;
                if(!this.suppressRenameEvent)this.emit('CHAT_RENAMED', {avatarId: avatar, oldFileName: options.oldFileName + '.jsonl', newFileName: options.newFileName + '.jsonl'});
            },
            updateRemoteChatName(id, name) {
                stats.remoteRenames.push([id, name]);
                characters[Number(id)].chat = name;
            },
        };
        window.alert = message => stats.notices.push(message);
        // Wrap actual browser observers, not their callbacks: DOM timing and
        // observation behavior stay native, while tests can count ownership.
        for (const kind of ['MutationObserver', 'ResizeObserver', 'IntersectionObserver']) {
            const Native = window[kind];
            window[kind] = class extends Native {
                constructor(callback, options) {
                    super(callback, options);
                    this.record = {kind, active:false, targets:new Set(), stack:new Error().stack};
                    // Playwright also creates a document observer in its injected
                    // script. Count only observers constructed by Folio's module.
                    if (this.record.stack.includes('/third-party/folio/index.js:')) stats.observers.push(this.record);
                }
                observe(target, options) {
                    super.observe(target, options);
                    this.record.targets.add(target);
                    this.record.active = true;
                }
                unobserve(target) {
                    super.unobserve(target);
                    this.record.targets.delete(target);
                    this.record.active = this.record.targets.size > 0;
                }
                disconnect() {
                    super.disconnect();
                    this.record.targets.clear();
                    this.record.active = false;
                }
            };
        }
        // Keep the transport hermetic, even if a future build adds another
        // endpoint. Deferred replies deliberately ignore abort so the stale
        // request guard is tested independently of network cancellation.
        const pending = [];
        host.pending = pending;
        host.resolve = (index, data, ok = true) => pending[index].resolve({ok, status: ok ? 200 : 500, statusText: ok ? 'OK' : 'Error', json: async () => data});
        window.fetch = (path, options = {}) => {
            if(path==='/api/characters/edit-avatar'||path==='/api/avatars/upload'){
                stats.requests.push({path,method:options.method,body:{avatar:options.body.get('avatar_url')??options.body.get('overwrite_name')}});
                return Promise.resolve({ok:!host.failPeopleSave});
            }
            const body = JSON.parse(options.body || '{}');
            stats.requests.push({path: String(path), method: options.method, body});
            if (path === '/api/chats/search') {
                if (host.deferGlobalSearch) return new Promise(resolve => pending.push({resolve,signal:options.signal,global:true}));
                if (host.failGlobalSearch) return Promise.resolve({ok:false,status:500});
                return Promise.resolve({ok:true,json:async()=>structuredClone(host.globalSearchResults??[])});
            }
            if (path === '/api/files/sanitize-filename' && options.method === 'POST') {
                return Promise.resolve({ok:true,json:async()=>({fileName:host.sanitize(body.fileName)})});
            }
            if (path === '/api/settings/get' && options.method === 'POST') {
                return Promise.resolve({ok:true,json:async()=>({settings:JSON.stringify({extension_settings:host.persisted,power_user:host.persistedPower,world_info:host.persistedWorld,tag_map:ctx.tagMap})})});
            }
            const json = value => Promise.resolve({ok:true,json:async()=>structuredClone(value)});
            if(path==='/api/chats/rename'){
                stats.fastRenames.push(body);
                const oldId=host.sanitize(body.original_file).slice(0,-6),newId=host.sanitize(body.renamed_file).slice(0,-6);
                const ids=host.ids(body.avatar_url);
                if(host.failRename||!ids.includes(oldId)||ids.includes(newId))return Promise.resolve({ok:false,status:400,json:async()=>({error:true})});
                host.files[body.avatar_url]=ids.map(id=>id===oldId?newId:id);
                return json({ok:true,sanitizedFileName:newId});
            }
            if(path==='/api/characters/get')return json(host.peopleCards[body.avatar_url]);
            if(path==='/api/characters/merge-attributes'){
                if(host.failPeopleSave)return Promise.resolve({ok:false,status:500});
                const target=host.peopleCards[body.avatar];if(!target)throw Error('wrong character');
                const merge=(a,b)=>{for(const [k,v]of Object.entries(b)){if(v&&typeof v==='object'&&!Array.isArray(v)){a[k]??={};merge(a[k],v);}else a[k]=v;}};
                merge(target,body);return json({});
            }
            if(path==='/api/files/list')return json([...Object.keys(host.translationFiles),...Object.keys(host.translationLinks)].map(url=>url.split('/').at(-1)).filter(name=>name.startsWith(body.prefix)));
            if(path==='/api/files/verify')return json(Object.fromEntries(body.urls.map(url=>[url,(Object.hasOwn(host.translationFiles,url)||Object.hasOwn(host.translationLinks,url))])));
            if(path==='/api/files/upload'){
                if(body.name.endsWith('.txt'))throw Error('Unexpected locator TXT upload');
                if(host.failTranslationSave)return Promise.resolve({ok:false,status:500});
                const url='/user/files/'+body.name;
                host.translationFiles[url]=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.data),x=>x.charCodeAt(0))));return json({path:url});
            }
            if(path==='/api/files/delete'){
                if(!Object.hasOwn(host.translationFiles,body.path))return Promise.resolve({ok:false,status:404});
                delete host.translationFiles[body.path];return Promise.resolve({ok:true});
            }
            if(String(path).startsWith('/user/files/folio-people-'))return json(host.translationFiles[path]??host.translationLinks[path]);
            if(path==='/api/translate/google'){
                if(host.failTranslation)return Promise.resolve({ok:false,status:500});
                return Promise.resolve({ok:true,text:async()=>host.transformTranslation(body.text,body.lang)});
            }
            if (path !== '/api/characters/chats' || options.method !== 'POST' || body.simple !== true) {
                throw new Error('Unexpected request: ' + path);
            }
            if (!host.defer) return Promise.resolve({ok:true,json:async()=>host.chats(body.avatar_url)});
            return new Promise(resolve => pending.push({resolve, signal:options.signal, avatar:body.avatar_url}));
        };
    }, { count, settings, defer, settingsHtml, files, recentChats, migrationComplete, stVersion });
    await page.evaluate(async path => {
        window.folio = await import(path);
        window.folio.onActivate();
    }, modulePath);
    await page.waitForSelector('#character-folio-root');
    await page.waitForSelector('#folio-settings', {state:'attached'});
    const cards = () => page.locator('.folio-card').evaluateAll(nodes => nodes.map(node => node.dataset.avatar));
    const requests = () => page.evaluate(() => host.stats.requests);
    const select = async avatar => page.locator('.folio-card[data-avatar="' + avatar + '"] .folio-character-name').click();
    const tick = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const close = async () => {
        try { assert.deepEqual(errors, []); } finally { await page.close(); }
    };
    return {page,cards,requests,select,tick,close};
}

test('Folio activation owns only its native Recent Chats override and welcome panel', async () => {
    for (const recentChats of [null, '{"maxDisplayed":15,"collapsedDisplayed":3}', '{"maxDisplayed":9,"collapsedDisplayed":2,"future":true}']) {
        const f = await fixture({ recentChats });
        const { page } = f;
        try {
            const current = () => page.evaluate(() => host.accountStorage.get('recentChatsSettings') ?? null);
            const writes = () => page.evaluate(() => host.stats.accountWrites);
            const enabled = page.locator('#folio-enabled');
            const help = page.locator('.folio-enabled-help');
            assert.equal(await help.locator('.folio-enabled-help-text').textContent(), 'While Folio is enabled, both Recent Chats limits are set to 1 and the native welcome panel is hidden. Disabling Folio restores the previous limits unless they were changed elsewhere.');
            assert.equal(JSON.parse(await current()).maxDisplayed, 1);
            assert.equal(JSON.parse(await current()).collapsedDisplayed, 1);
            assert.equal(await writes(), 2);
            assert.equal(await page.locator('#chat > .welcomePanel').isVisible(), false);
            assert.equal(await page.locator('#folio-welcome-shortcuts-host #native-shortcut').isVisible(), true);
            await help.locator('summary').click();
            assert.equal(await enabled.isChecked(), true);
            assert.equal(await help.locator('.folio-enabled-help-text').isVisible(), true);
            await help.locator('summary').click();
            await page.evaluate(() => { host.setChatId(undefined); host.emit('APP_READY'); host.emit('EXTENSION_SETTINGS_LOADED'); });
            assert.equal(await writes(), 2);
            await enabled.uncheck();
            assert.equal(await current(), recentChats);
            assert.equal(await page.evaluate(() => host.accountStorage.has('folioRecentChatsPrevious')), false);
            assert.equal(await page.locator('#chat > .welcomePanel').isVisible(), true);
            assert.equal(await page.evaluate(() => host.stats.nativeWelcomeRefreshes), 1);
            await enabled.check();
            assert.equal(JSON.parse(await current()).maxDisplayed, 1);
            await page.evaluate(() => { host.accountStorage.set('recentChatsSettings', '{"maxDisplayed":8,"collapsedDisplayed":4}'); });
            await enabled.uncheck();
            assert.equal(await current(), '{"maxDisplayed":8,"collapsedDisplayed":4}');
            assert.equal(await page.evaluate(() => host.accountStorage.has('folioRecentChatsPrevious')), false);
            assert.equal(await page.evaluate(() => host.stats.nativeWelcomeRefreshes), 1);
        } finally { await f.close(); }
    }
});

test('welcome shelf reads only loaded metadata; repeated host events keep existing shelf and observers', async () => {
    const f = await fixture({count:240});
    try {
        assert.equal((await f.cards()).length, 12);
        assert.deepEqual(await f.requests(), []);
        assert.equal(await f.page.evaluate(()=>host.stats.saves), 0);
        const before = await f.page.locator('#character-folio-root').elementHandle();
        const observers = await f.page.evaluate(()=>host.stats.observers.length);
        await f.page.evaluate(()=>{
            for(let i=0;i<5;i++){folio.onActivate();host.emit('APP_READY');host.emit('CHAT_CHANGED');}
        });
        await f.tick();
        assert.equal(await before.evaluate(node=>node.isConnected),true);
        assert.equal(await f.page.evaluate(()=>host.stats.observers.length),observers);
        assert.equal(await f.page.locator('#character-folio-root').count(),1);
        assert.deepEqual(await f.requests(),[]);
        assert.equal(await f.page.locator('#folio-welcome-shortcuts-host #native-shortcut').count(),1);
    } finally { await f.close(); }
});

for (const width of [390,1000]) test('character pagination, search, pin ordering and resize: '+width+'px', async () => {
    const f = await fixture({width,settings:{pinnedAvatars:['char23.png','char31.png']}});
    try {
        const expected=width<608?6:12;
        assert.equal((await f.cards()).length,expected);
        assert.deepEqual((await f.cards()).slice(0,2),['char23.png','char31.png']);
        const next=f.page.locator('.folio-character-pager button').last();
        await next.click();
        assert.equal((await f.cards()).includes('char23.png'),false);
        const input=f.page.locator('.folio-search');
        const node=await input.elementHandle();
        await input.fill('Character 36');
        assert.deepEqual(await f.cards(),['char36.png']);
        assert.equal(await node.evaluate(el=>el.isConnected),true);
        assert.equal(await f.page.locator('.folio-character-pager').isVisible(),false);
        await input.fill('');
        assert.equal((await f.cards()).length,expected);
        const beforeResize = await f.cards();
        const cardBeforeResize = await f.page.locator('.folio-card').first().elementHandle();
        await f.page.setViewportSize({width:width<608?1000:390,height:850});
        await f.tick();
        assert.deepEqual(await f.cards(), beforeResize, 'viewport resize keeps the same device profile and cards');
        assert.equal(await cardBeforeResize.evaluate(node => node.isConnected), true);
        assert.deepEqual(await f.requests(),[]);
        assert.equal(await f.page.evaluate(()=>host.stats.saves),0);
    } finally { await f.close(); }
});

test('device profile is independent of viewport and touch-capable desktop hardware', async () => {
    const cases = [
        { width: 390, device: 'desktop', expected: 12 },
        { width: 390, device: 'desktop', hasTouch: true, platform: 'Win32', maxTouchPoints: 10, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', expected: 12 },
        { width: 1000, device: 'mobile', expected: 6 },
        { width: 1000, device: 'mobile', userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S921N) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36', expected: 6 },
        { width: 1000, device: 'mobile', userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-X710) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', expected: 6 },
        { width: 1000, device: 'mobile', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.6 Safari/605.1.15', platform: 'MacIntel', maxTouchPoints: 5, expected: 6 },
    ];
    for (const { expected, ...options } of cases) {
        const f = await fixture(options);
        try {
            const cards = await f.cards();
            assert.equal(cards.length, expected);
            const node = await f.page.locator('.folio-card').first().elementHandle();
            await f.page.setViewportSize({ width: options.width < 608 ? 1200 : 320, height: 850 });
            await f.tick();
            assert.deepEqual(await f.cards(), cards);
            assert.equal(await node.evaluate(el => el.isConnected), true);
            assert.equal(await f.page.evaluate(() => host.stats.saves), 0);
            assert.deepEqual(await f.requests(), []);
        } finally { await f.close(); }
    }
});

test('tag filter uses AND; name and tag filtering do not fetch chats', async () => {
    const f=await fixture();
    try {
        await f.page.locator('.folio-tag-filter').click();
        await f.page.getByRole('menuitemcheckbox',{name:'Even',exact:true}).click();
        await f.page.getByRole('menuitemcheckbox',{name:'Rare',exact:true}).click();
        assert.deepEqual(await f.cards(),['char0.png','char10.png','char20.png','char30.png']);
        await f.page.keyboard.press('Escape');
        await f.page.locator('.folio-search').fill('Character 2');
        assert.deepEqual(await f.cards(),['char20.png']);
        assert.deepEqual(await f.requests(),[]);
    } finally { await f.close(); }
});

test('character pin and memo persist without replacing an unchanged card on note save',async()=>{
    const f=await fixture();
    try {
        const target=f.page.locator('.folio-card[data-avatar="char3.png"]');
        await target.locator('.folio-card-open').click({button:'right'});
        await f.page.getByText('Pin to top',{exact:true}).click();
        assert.equal((await f.cards())[0],'char3.png');
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedAvatars),['char3.png']);
        const card=await target.elementHandle();
        await target.locator('.folio-memo-edit').click();
        await f.page.locator('.folio-memo-input').fill('A note for this character');
        await f.page.locator('.folio-memo-editor button[type="submit"]').click();
        assert.equal(await target.locator('.folio-memo').textContent(),'A note for this character');
        assert.equal(await card.evaluate(node=>node.isConnected),true);
        assert.equal(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.notesByAvatar['char3.png']),'A note for this character');
        assert.deepEqual(await f.requests(),[]);
    } finally { await f.close(); }
});

test('mobile WebKit memo layout stays stable through blur and saves both kinds of notes', async () => {
    // Enable the actual WebKit-only CSS in Chromium, then exercise pointer-down
    // and pointer-up separately. A user tap must not become an outside click.
    const f = await fixture({ width: 390, count: 3, emulateWebKitMemo: true });
    const { page } = f;
    try {
        for (const [kind, avatar, store] of [
            ['character', 'char0.png', 'notesByAvatar'],
            ['persona', 'persona-a.png', 'personaNotes'],
        ]) {
            if (kind === 'persona') {
                await page.locator('.folio-mode-button').click();
                await page.waitForFunction(() => document.querySelector('#character-folio-root').dataset.shelfMode === 'persona');
            }
            const card = page.locator(`.folio-card[data-avatar="${avatar}"]`);
            const input = page.locator('.folio-memo-input');
            const save = page.locator('.folio-memo-editor button[type="submit"]');
            const overlay = page.locator('.folio-overlay');
            const value = `A mobile ${kind} note`;
            await card.locator('.folio-memo-edit').click();
            await input.fill(value);
            // Check the used position, including the safe area, independent of CSSOM keyword spelling.
            const topOffset = await overlay.evaluate(el => {
                const drawer = el.querySelector('.folio-drawer').getBoundingClientRect();
                return drawer.top - el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).paddingTop);
            });
            assert.ok(Math.abs(topOffset) < 1, `Memo drawer must start at the top inset (offset: ${topOffset}px)`);
            const before = await save.boundingBox();
            assert.ok(before);
            await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
            await page.mouse.down();
            const after = await save.boundingBox();
            assert.ok(after);
            assert.ok(Math.abs(after.y - before.y) < 1, 'Save must not move when the textarea loses focus');
            assert.equal(await input.evaluate(el => el === document.activeElement), false);
            await page.mouse.up();
            assert.equal(await overlay.isVisible(), false);
            assert.equal(await card.locator('.folio-memo').textContent(), value);
            assert.equal(await page.evaluate(({ store, avatar }) => host.ctx.extensionSettings.folio[store][avatar], { store, avatar }), value);
            await card.locator('.folio-memo-edit').click();
            assert.equal(await input.inputValue(), value);
            await input.fill('Discard this edit');
            await page.locator('.folio-memo-actions button[type="button"]').click();
            assert.equal(await overlay.isVisible(), false);
            assert.equal(await card.locator('.folio-memo').textContent(), value);
        }
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('chat page defaults to five and preserves explicit saved sizes', async () => {
    for (const [stored, expected] of [[undefined, 5], [10, 10], [15, 15], [20, 20]]) {
        const settings = stored === undefined ? {} : { chatPageSize: stored };
        const f = await fixture({ settings, files: {
            'char1.png': Array.from({ length: 23 }, (_, i) => 'Chapter ' + (i + 1)),
        } });
        const { page } = f;
        try {
            const picker = page.locator('#folio-desktop-chat-page-size');
            assert.equal(await picker.evaluate(node => node.tagName), 'SELECT');
            assert.deepEqual(await picker.locator('option').evaluateAll(nodes => nodes.map(node => Number(node.value))), [5,10,15,20]);
            assert.equal(await picker.inputValue(), String(expected));
            assert.equal(await page.evaluate(() => host.ctx.extensionSettings.folio.chatPageSize), stored);
            assert.equal(await page.evaluate(() => host.stats.saves), 0);
            await f.select('char1.png');
            await page.waitForSelector('.folio-chat-row');
            assert.equal(await page.locator('.folio-chat-row').count(), expected);
            assert.equal(await page.locator('.folio-chat-pager .folio-page-status').textContent(), '1 / ' + Math.ceil(23 / expected));
            assert.equal((await f.requests()).filter(r => r.path === '/api/characters/chats').length, 1);
        } finally { await f.close(); }
    }
});

test('chat page selection saves once and repaginates the existing local list', async () => {
    const f = await fixture({ files: { 'char1.png': Array.from({length:23}, (_,i) => 'Chapter ' + (i + 1)) } });
    const { page } = f;
    try {
        const picker = page.locator('#folio-desktop-chat-page-size');
        await picker.selectOption('10');
        assert.equal(await page.evaluate(() => host.ctx.extensionSettings.folio.desktopChatPageSize), 10);
        assert.equal(await page.evaluate(() => host.stats.saves), 1);
        assert.deepEqual(await f.requests(), []);
        await f.select('char1.png');
        await page.waitForSelector('.folio-chat-row');
        assert.equal(await page.locator('.folio-chat-row').count(), 10);
        await page.locator('.folio-chat-pager button').last().click();
        assert.equal(await page.locator('.folio-chat-pager .folio-page-status').textContent(), '2 / 3');
        await picker.evaluate(node => { node.value = '15'; node.dispatchEvent(new Event('change', {bubbles:true})); });
        assert.equal(await page.locator('.folio-chat-row').count(), 15);
        assert.equal(await page.locator('.folio-chat-pager .folio-page-status').textContent(), '1 / 2');
        assert.equal(await page.evaluate(() => host.ctx.extensionSettings.folio.desktopChatPageSize), 15);
        assert.equal(await page.evaluate(() => host.stats.saves), 2);
        assert.equal((await f.requests()).filter(r => r.path === '/api/characters/chats').length, 1);
    } finally { await f.close(); }
});

test('font sliders lead each device panel and cleanup help is a safe native disclosure', async () => {
    for (const width of [320,1000]) {
        const f = await fixture({width, settings:{notesByAvatar:{'char0.png':'Keep me'}}});
        const {page}=f;
        try {
            for (const device of ['desktop','mobile']) {
                const panel=page.locator(`details[data-folio-device="${device}"]`);
                assert.equal(await panel.locator('.folio-settings-callout-body').evaluate(el=>el.firstElementChild.querySelector('input[type="range"]')?.id),`folio-${device}-font-scale`);
            }
            const common=page.locator('[aria-labelledby="folio-settings-common-title"]');
            const help=common.locator('.folio-cleanup-help');
            const summary=help.locator('summary');
            const text=help.locator('.folio-cleanup-help-text');
            assert.equal(await help.getAttribute('open'),null);
            assert.equal(await text.isVisible(),false);
            const geometry=await common.evaluate(node=>{
                const button=node.querySelector('#folio-data-cleanup').getBoundingClientRect();
                const info=node.querySelector('.folio-cleanup-help > summary').getBoundingClientRect();
                const enabled=node.querySelector('.folio-enabled-setting').getBoundingClientRect();
                const bounds=node.getBoundingClientRect();
                return {gap:button.top-enabled.bottom,adjacent:info.left>=button.right-1 && info.left-button.right<=12,aligned:Math.abs(info.top-button.top)<=5,inside:info.right<=bounds.right+1};
            });
            assert.ok(geometry.gap>=12,'activation and cleanup have separate rows');
            assert.ok(geometry.adjacent&&geometry.aligned&&geometry.inside,'info stays beside cleanup');
            await summary.click();
            assert.equal(await text.isVisible(),true);
            assert.match(await text.textContent(),/Characters and chats will not be deleted/);
            const fits=await common.evaluate(node=>{
                const button=node.querySelector('#folio-data-cleanup').getBoundingClientRect();
                const text=node.querySelector('.folio-cleanup-help-text').getBoundingClientRect();
                const bounds=node.getBoundingClientRect();
                return text.top>=button.bottom-1 && text.right<=bounds.right+1 && text.width>bounds.width*.8;
            });
            assert.ok(fits,'help wraps below the row inside the callout');
            await summary.press('Enter');
            assert.equal(await text.isVisible(),false);
            assert.equal(await page.evaluate(()=>host.stats.saves),0);
            assert.equal(await page.evaluate(()=>host.ctx.extensionSettings.folio.notesByAvatar['char0.png']),'Keep me');
            assert.deepEqual(await f.requests(),[]);
        } finally { await f.close(); }
    }
});

test('device preferences migrate lazily, stay independent, and use native collapsible sections', async () => {
    const legacy = { imageQuality:'low', portraitRatio:'square', portraitRows:4, cornerStyle:'sharp', chatPageSize:20 };
    const files = { 'char1.png': Array.from({length:23}, (_,i) => 'Chapter ' + (i + 1)) };
    const f = await fixture({ device:'desktop', count:60, settings:legacy, files });
    const { page } = f;
    const group = (p,d) => p.locator(`details[data-folio-device="${d}"]`);
    const select = (p,d,k) => group(p,d).locator(`select[data-folio-preference="${k}"]`);
    const root = p => p.locator('#character-folio-root');
    try {
        assert.equal(await group(page,'desktop').getAttribute('open'),'');
        assert.equal(await group(page,'mobile').getAttribute('open'),null);
        assert.equal(await select(page,'mobile','portraitRatio').isVisible(),false);
        for (const d of ['desktop','mobile']) {
            for (const [k,v] of Object.entries(legacy)) assert.equal(await select(page,d,k).inputValue(),String(v));
        }
        assert.equal(await page.evaluate(()=>host.stats.saves),0);
        assert.equal(await root(page).getAttribute('data-portrait-ratio'),'square');
        assert.equal(await root(page).getAttribute('data-corner-style'),'sharp');
        assert.equal((await f.cards()).length,16);
        const initialCard=await page.locator('.folio-card').first().elementHandle();
        await group(page,'mobile').locator('summary').click();
        assert.equal(await select(page,'mobile','portraitRatio').isVisible(),true);
        const mobile = { imageQuality:'high', portraitRatio:'portrait', portraitRows:2, cornerStyle:'round', chatPageSize:5 };
        for (const [k,v] of Object.entries(mobile)) await select(page,'mobile',k).selectOption(String(v));
        assert.equal(await root(page).getAttribute('data-portrait-ratio'),'square');
        assert.equal(await root(page).getAttribute('data-corner-style'),'sharp');
        assert.equal((await f.cards()).length,16);
        assert.equal(await initialCard.evaluate(node=>node.isConnected),true);
        assert.deepEqual(await f.requests(),[]);
        await group(page,'mobile').locator('summary').click();
        await group(page,'mobile').locator('summary').click();
        assert.equal(await select(page,'mobile','portraitRows').inputValue(),'2');
        await select(page,'desktop','portraitRows').selectOption('3');
        await select(page,'desktop','chatPageSize').selectOption('10');
        assert.equal((await f.cards()).length,12);
        await f.select('char1.png');
        await page.waitForSelector('.folio-chat-row');
        assert.equal(await page.locator('.folio-chat-row').count(),10);
        const stored=await page.evaluate(()=>structuredClone(host.ctx.extensionSettings.folio));
        for(const [k,v] of Object.entries(legacy)) assert.equal(stored[k],v);
        for(const [k,v] of Object.entries(mobile)) assert.equal(stored['mobile'+k[0].toUpperCase()+k.slice(1)],v);
        assert.equal(stored.desktopPortraitRows,3);
        assert.equal(stored.desktopChatPageSize,10);
        const phone=await fixture({device:'mobile',width:390,count:60,settings:stored,files});
        try {
            assert.equal(await group(phone.page,'desktop').getAttribute('open'),null);
            assert.equal(await group(phone.page,'mobile').getAttribute('open'),'');
            assert.equal(await root(phone.page).getAttribute('data-portrait-ratio'),'portrait');
            assert.equal(await root(phone.page).getAttribute('data-corner-style'),'round');
            assert.equal((await phone.cards()).length,4);
            assert.equal(await select(phone.page,'desktop','chatPageSize').inputValue(),'10');
            assert.equal(await select(phone.page,'mobile','chatPageSize').inputValue(),'5');
            assert.equal(await phone.page.evaluate(()=>host.stats.saves),0);
            await phone.select('char1.png');
            await phone.page.waitForSelector('.folio-chat-row');
            assert.equal(await phone.page.locator('.folio-chat-row').count(),5);
            assert.equal((await phone.requests()).length,1);
        } finally { await phone.close(); }
    } finally { await f.close(); }
});

test('only chosen character filenames requested; chat search, pinned order and paging remain local',async()=>{
    const f=await fixture({settings:{pinnedChatsByAvatar:{'char1.png':['char1 Chat 3']}}});
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        assert.deepEqual(await f.requests(),[{path:'/api/characters/chats',method:'POST',body:{avatar_url:'char1.png',simple:true}}]);
        assert.equal(await f.page.locator('.folio-chat-row').count(),5);
        assert.equal(await f.page.locator('.folio-chat-title').first().textContent(),'char1 Chat 3');
        await f.page.locator('.folio-chat-pager button').last().click();
        assert.equal(await f.page.locator('.folio-chat-pager .folio-page-status').textContent(),'2 / 3');
        const input=f.page.locator('.folio-chat-search'), node=await input.elementHandle();
        await input.fill('Chat 12');
        assert.deepEqual(await f.page.locator('.folio-chat-title').allTextContents(),['char1 Chat 12']);
        assert.equal(await node.evaluate(el=>el.isConnected),true);
        assert.equal((await f.requests()).length,1);
        await f.page.locator('.folio-chat-row').click();
        await f.page.waitForFunction(()=>host.stats.opened.length===1);
        assert.deepEqual(await f.page.evaluate(()=>({selections:host.stats.selections,opened:host.stats.opened})),{selections:[1],opened:['char1 Chat 12']});
        assert.equal(await f.page.locator('#character-folio-overlay').isVisible(),false);
    }finally{await f.close();}
});

test('mobile searches fit their controls with compact text and retain native input focus', async () => {
    const f = await fixture({ width: 393, files: { 'char1.png': ['Opening chapter', 'Epilogue'] } });
    const { page } = f;
    try {
        await page.addStyleTag({content: ':where(#chat) input[type="search"] { background-color: rgb(255,255,255) !important; border: 1px solid rgb(10,10,10) !important; }'});
        await page.evaluate(() => {
            document.documentElement.style.setProperty('--SmartThemeBlurTintColor', 'rgb(246,249,252)');
            document.documentElement.style.setProperty('--SmartThemeBodyColor', 'rgb(48,52,58)');
        });
        const shelfSearch = page.locator('.folio-search');
        await shelfSearch.fill('Character 1');
        await f.select('char1.png');
        await page.locator('.folio-chat-row').first().waitFor();

        const chatSearch = page.locator('.folio-chat-search');
        const appearance = el => {
            const css = getComputedStyle(el);
            return { background: css.backgroundColor, border: css.borderTopColor, radius: css.borderTopLeftRadius };
        };
        assert.deepEqual(await shelfSearch.evaluate(appearance), await chatSearch.evaluate(appearance));
        for (const search of [shelfSearch, chatSearch]) {
            const layout = await search.evaluate(input => {
                const field = input.getBoundingClientRect();
                const wrapper = input.parentElement.getBoundingClientRect();
                const font = parseFloat(getComputedStyle(input).fontSize);
                return {
                    font,
                    visualFont: font * field.width / input.offsetWidth,
                    transform: getComputedStyle(input).transform,
                    tapHeight: field.height,
                    fits: field.left >= wrapper.left - 1 && field.right <= wrapper.right + 1,
                    noPageOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
                };
            });
            assert.ok(layout.font >= 12 && layout.font <= 14, 'actual input font remains compact');
            assert.ok(layout.visualFont >= 12 && layout.visualFont <= 14, 'visible search text has compact mobile sizing');
            assert.equal(layout.transform, 'none', 'no scaled input workaround');
            assert.equal(Math.round(layout.tapHeight), search === shelfSearch ? 27 : 28, 'both search inputs use compact native sizing');
            assert.ok(layout.fits, 'the real field stays inside its wrapper');
            assert.ok(layout.noPageOverflow, 'the input does not widen the page');
        }

        const input = await chatSearch.elementHandle();
        await chatSearch.fill('epilogue');
        assert.deepEqual(await page.locator('.folio-chat-title').allTextContents(), ['Epilogue']);
        assert.equal(await input.evaluate(el => document.activeElement === el && el.value === 'epilogue'), true);
        assert.equal((await f.requests()).length, 1);
    } finally { await f.close(); }
});

test('mobile drawer fits short chat lists and scrolls long lists below the viewport cap', async () => {
    const f = await fixture({
        width: 393,
        settings: { chatPageSize: 20 },
        files: {
            'char1.png': ['Opening chapter', 'Epilogue'],
            'char2.png': Array.from({ length: 20 }, (_, index) => `Chapter ${index + 1}`),
        },
    });
    const { page } = f;
    try {
        await page.setViewportSize({ width: 393, height: 852 });
        const drawer = page.locator('.folio-drawer');
        const rows = page.locator('.folio-chat-row');
        const layout = () => drawer.evaluate(element => {
            const sheet = element.getBoundingClientRect();
            const list = element.querySelector('.folio-chat-content');
            const footer = element.querySelector('.folio-chat-footer').getBoundingClientRect();
            const lastRow = list.querySelector('.folio-chat-item:last-child').getBoundingClientRect();
            return {
                height: sheet.height,
                bottom: sheet.bottom,
                footerBottom: footer.bottom,
                footerGap: footer.top - lastRow.bottom,
                listsScroll: list.scrollHeight > list.clientHeight,
                cap: Math.min(innerHeight * .78, parseFloat(getComputedStyle(document.documentElement).fontSize) * 38),
            };
        });

        await f.select('char1.png');
        await rows.last().waitFor();
        assert.equal(await rows.count(), 2);
        const short = await layout();
        assert.ok(short.height < 426, 'two rows do not leave a mostly empty bottom sheet');
        assert.ok(short.footerGap >= -1 && short.footerGap <= 24, 'actions follow the final row closely');
        assert.equal(short.listsScroll, false);
        await page.locator('.folio-close').click();

        await f.select('char2.png');
        await rows.last().waitFor();
        assert.equal(await rows.count(), 20);
        for (const height of [852, 460]) {
            await page.setViewportSize({ width: 393, height });
            const long = await layout();
            assert.ok(long.height <= long.cap + 1, 'the sheet respects the height cap');
            assert.ok(long.bottom <= height + 1 && long.footerBottom <= long.bottom, 'actions stay inside the visible sheet');
            assert.ok(long.listsScroll, 'long lists scroll independently of the drawer');
        }
        assert.equal((await f.requests()).length, 2);
    } finally { await f.close(); }
});

test('mobile pin badges stay outside portraits across card styles and list view', async () => {
    const f = await fixture({ width: 393, settings: { pinnedAvatars: ['char1.png'] } });
    const { page } = f;
    try {
        // SillyTavern's icon font is not part of the fixture.
        await page.addStyleTag({ content: '.fa-thumbtack::before { content: "●"; }' });
        const root = page.locator('#character-folio-root');
        const card = root.locator('.folio-card[data-avatar="char1.png"]');
        const stylePicker = page.locator('[data-folio-device="mobile"] [data-folio-appearance="style"]');
        const checkPin = async view => {
            const geometry = await card.evaluate(element => {
                const portrait = element.querySelector('.folio-portrait-wrap');
                const badge = element.querySelector('.folio-pin-badge');
                const image = portrait.getBoundingClientRect();
                const pin = badge.getBoundingClientRect();
                return {
                    badgeInPortrait: portrait.contains(badge),
                    badgeVisible: pin.width > 0 && pin.height > 0,
                    below: pin.top >= image.bottom - 1,
                    toSide: pin.left >= image.right - 1 || pin.right <= image.left + 1,
                };
            });
            assert.equal(geometry.badgeInPortrait, false);
            assert.ok(geometry.badgeVisible && (view === 'list' ? geometry.toSide : geometry.below));
            const nameButton = card.locator('.folio-character-name');
            const openButton = await nameButton.isVisible() ? nameButton : card.locator('.folio-card-open');
            assert.equal(await openButton.getAttribute('aria-label'), "Open Character 1's chats · Pinned");
            assert.equal(await root.locator('.folio-card[data-avatar="char2.png"] .folio-pin-badge').count(), 0);
        };
        for (const style of ['basic', 'minimal', 'portrait']) {
            await stylePicker.selectOption(style);
            assert.equal(await root.getAttribute('data-card-style'), style);
            await checkPin('grid');
        }
        await page.getByRole('button', { name: 'List view', exact: true }).click();
        assert.equal(await root.getAttribute('data-view'), 'list');
        await checkPin('list');
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('the 320px toolbar and settings fit without covering the shelf search', async () => {
    const f = await fixture({ width: 320, count: 260 });
    const { page } = f;
    try {
        const header = page.locator('.folio-header');
        assert.equal(await header.locator('.folio-mode-button .fa-chess-knight').count(), 1);
        const layout = await header.evaluate(node => {
            const search = node.querySelector('.folio-search-wrap');
            const shell = node.querySelector('.folio-filter-controls');
            const buttons = [...node.querySelectorAll('.folio-tag-filter, .folio-sort-control, .folio-view-button')];
            const searchRect = search.getBoundingClientRect();
            const right = (shell ?? node).getBoundingClientRect().right;
            return {
                searchWidth: searchRect.width,
                icon: search.querySelectorAll('.folio-search-mode > .fa-user').length,
                simpleSearch: search.querySelector('input')?.type === 'search' && search.children.length === 2,
                controls: buttons.map(button => {
                    const rect = button.getBoundingClientRect();
                    return rect.left >= searchRect.right - 1 && rect.right <= right + 1;
                }),
            };
        });
        assert.ok(layout.searchWidth >= 60 && layout.searchWidth <= 104 && layout.simpleSearch);
        assert.equal(layout.icon, 1);
        assert.deepEqual(layout.controls, [true, true, true, true]);

        const settings = page.locator('#folio-settings');
        assert.equal(await settings.locator('.folio-settings-callout').count(), 3);
        const common = settings.locator('[aria-labelledby="folio-settings-common-title"]');
        assert.equal(await common.locator('#folio-enabled').count(), 1);
        assert.equal(await common.locator('#folio-data-cleanup').count(), 1);
        assert.equal(await common.locator('select').count(), 4);
        await common.locator('.folio-people-section summary').first().click();
        assert.equal(await settings.locator('input[type="range"]').count(), 2);
        for (const device of ['desktop','mobile']) {
            const group = settings.locator(`details[data-folio-device="${device}"]`);
            assert.equal(await group.locator('input[type="range"]').count(), 1);
            for (const suffix of ['image-quality','portrait-ratio','portrait-rows','corner-style','chat-page-size']) {
                assert.equal(await group.locator('#folio-'+device+'-'+suffix).count(), 1);
            }
            if (device === 'desktop') await group.locator('summary').click();
        }
        for (const fieldset of await settings.locator('.folio-settings-callout').all()) {
            const fits = await fieldset.evaluate(node => {
                const parent = node.getBoundingClientRect();
                return [...node.querySelectorAll('select')].filter(select => select.getClientRects().length).every(select => {
                    const bounds = select.getBoundingClientRect();
                    return bounds.left >= parent.left && bounds.right <= parent.right && bounds.width > 60;
                });
            });
            assert.ok(fits);
        }
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('external floating badge visibility and position never change Folio layout', async () => {
    for (const width of [320, 393, 1000]) {
        const f = await fixture({ width });
        const { page } = f;
        try {
            const header = page.locator('.folio-header');
            const search = page.locator('.folio-search-wrap');
            const grid = page.locator('.folio-grid');
            await page.evaluate(() => {
                const chat = document.getElementById('chat');
                const host = document.createElement('div');
                host.id = 'sheld';
                chat.before(host);
                host.appendChild(chat);
            });
            const geometry = async () => [await header.boundingBox(), await search.boundingBox(), await grid.boundingBox()];
            const before = await geometry();
            await page.evaluate(() => {
                const badge = document.createElement('button');
                badge.id = 'stng_badge';
                badge.className = 'stng-badge-top stng-badge-left';
                badge.style.cssText = 'position:absolute;left:8px;top:10px;width:106px;height:28px;z-index:100';
                document.getElementById('sheld').appendChild(badge);
            });
            assert.deepEqual(await geometry(), before, 'top-left overlay must not reserve shelf space');
            await page.locator('#stng_badge').evaluate(node => {
                node.className = 'stng-badge-bottom stng-badge-right';
                node.style.top = 'auto';
                node.style.left = 'auto';
                node.style.bottom = '10px';
                node.style.right = '8px';
            });
            assert.deepEqual(await geometry(), before, 'moving the overlay must not change shelf geometry');
            await page.locator('#stng_badge').evaluate(node => { node.hidden = true; });
            assert.deepEqual(await geometry(), before, 'hiding the overlay must not change shelf geometry');
            await page.locator('#stng_badge').evaluate(node => node.remove());
            assert.deepEqual(await geometry(), before, 'removing the overlay must not change shelf geometry');
        } finally { await f.close(); }
    }
});

test('desktop drawer grows with content and marks the last chat without reserving an action column', async () => {
    const exactTitle = 'char1 Chat 1';
    const longTitle = 'A long imported filename should wrap without crowding the chat row actions';
    const f = await fixture({ width: 1100, settings: { chatPageSize: 20 }, files: {
        'char0.png': [],
        'char1.png': [exactTitle, longTitle],
        'char2.png': Array.from({ length: 20 }, (_, i) => 'Archived chat ' + (i + 1)),
    } });
    const { page } = f;
    try {
        const drawer = page.locator('.folio-drawer');
        const close = async () => page.locator('.folio-close').click();
        await f.select('char0.png');
        await drawer.locator('.folio-start-chat').waitFor();
        const emptyHeight = (await drawer.boundingBox()).height;
        await close();

        await f.select('char1.png');
        await drawer.locator('.folio-chat-row').last().waitFor();
        const shortHeight = (await drawer.boundingBox()).height;
        const active = drawer.locator('.folio-chat-item.is-last');
        assert.equal(await active.locator('.folio-chat-title').textContent(), exactTitle);
        assert.equal(await active.locator('.folio-chat-last.fa-solid.fa-clock').getAttribute('aria-hidden'), 'true');
        await page.evaluate(() => {
            document.documentElement.style.setProperty('--SmartThemeBodyColor', 'rgb(48, 52, 58)');
            document.documentElement.style.setProperty('--SmartThemeQuoteColor', 'rgb(62, 124, 191)');
        });
        assert.equal(await active.locator('.folio-chat-last').evaluate(el => getComputedStyle(el).color), 'rgb(48, 52, 58)');
        assert.equal(await active.evaluate(el => getComputedStyle(el).boxShadow), 'none');
        const clockGeometry = await active.evaluate(el => {
            const clock = el.querySelector('.folio-chat-last').getBoundingClientRect();
            const title = el.querySelector('.folio-chat-title').getBoundingClientRect();
            const row = el.querySelector('.folio-chat-row').getBoundingClientRect();
            const other = el.parentElement.querySelector('.folio-chat-item:not(.is-last) .folio-chat-title').getBoundingClientRect();
            return { left: clock.left, right: clock.right, rowLeft: row.left, rowRight: row.right,
                titleLeft: title.left, titleRight: title.right, otherTitleLeft: other.left };
        });
        assert.ok(Math.abs(clockGeometry.titleLeft - clockGeometry.otherTitleLeft) <= 1
            && clockGeometry.titleLeft - clockGeometry.rowLeft <= 12
            && clockGeometry.left >= clockGeometry.titleRight
            && clockGeometry.right <= clockGeometry.rowRight, JSON.stringify(clockGeometry));
        assert.equal(await active.evaluate(el => getComputedStyle(el).borderBottomWidth), '0px');
        assert.notEqual(await active.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
        assert.match(await active.locator('.folio-chat-row').getAttribute('aria-label'), /Last opened/i);
        const longRow = drawer.locator('.folio-chat-item').filter({ hasText: longTitle });
        const longGeometry = await longRow.evaluate(node => {
            const bounds = node.querySelector('.folio-chat-title').getBoundingClientRect();
            const menu = node.querySelector('.folio-chat-more').getBoundingClientRect();
            return { gap: menu.left - bounds.right, titleWidth: bounds.width, rowWidth: node.clientWidth };
        });
        assert.ok(longGeometry.gap >= -1 && longGeometry.titleWidth >= longGeometry.rowWidth - 65);
        assert.ok(shortHeight > emptyHeight && shortHeight < 350);
        await longRow.hover();
        const hoverGap = await longRow.evaluate(node => {
            const title = node.querySelector('.folio-chat-title').getBoundingClientRect();
            const rename = node.querySelector('.folio-chat-rename').getBoundingClientRect();
            return rename.left - title.right;
        });
        assert.ok(hoverGap >= -1, 'quick actions stay outside the title when shown');
        await close();

        await f.select('char2.png');
        await drawer.locator('.folio-chat-row').last().waitFor();
        assert.ok((await drawer.boundingBox()).height > shortHeight);
        const scrolls = await drawer.locator('.folio-chat-content').evaluate(node => node.scrollHeight > node.clientHeight);
        assert.ok(scrolls);
        assert.equal((await f.requests()).length, 3);
    } finally { await f.close(); }
});

test('late A response cannot overwrite B drawer even when transport ignores abort',async()=>{
    const f=await fixture({defer:true});
    try{
        // Invoke production click handlers directly while the drawer is open
        // to simulate rapid/reentrant selection without bypassing the handler.
        await f.select('char1.png');
        await f.page.waitForFunction(()=>host.pending.length===1);
        await f.page.locator('.folio-card[data-avatar="char2.png"] .folio-character-name').evaluate(node=>node.click());
        await f.page.waitForFunction(()=>host.pending.length===2);
        assert.equal(await f.page.evaluate(()=>host.pending[0].signal.aborted),true);
        await f.page.evaluate(()=>host.resolve(1,[{file_id:'B only'}]));
        await f.page.waitForSelector('.folio-chat-row');
        await f.page.evaluate(()=>host.resolve(0,[{file_id:'A stale'}]));
        await f.tick();
        assert.deepEqual(await f.page.locator('.folio-chat-title').allTextContents(),['B only']);
        assert.equal(await f.page.locator('#folio-drawer-title').textContent(),'Character 2');
    }finally{await f.close();}
});

test('closing drawer aborts request; late reply cannot reopen or populate it',async()=>{
    const f=await fixture({defer:true});
    try{
        await f.select('char0.png');
        await f.page.waitForFunction(()=>host.pending.length===1);
        await f.page.locator('.folio-close').click();
        assert.equal(await f.page.evaluate(()=>host.pending[0].signal.aborted),true);
        await f.page.evaluate(()=>host.resolve(0,[{file_id:'Late'}]));
        await f.tick();
        assert.equal(await f.page.locator('#character-folio-overlay').isVisible(),false);
        assert.equal(await f.page.locator('.folio-chat-row').count(),0);
    }finally{await f.close();}
});

test('empty/duplicate filenames normalize; title filtering never reads contents',async()=>{
    const f=await fixture({defer:true});
    try{
        await f.select('char0.png');
        await f.page.waitForFunction(()=>host.pending.length===1);
        await f.page.evaluate(()=>host.resolve(0,[' Alpha.jsonl','Alpha.jsonl',{file_name:'Beta.JSONL',messages:['ignored']},null,{},'']));
        await f.page.waitForSelector('.folio-chat-row');
        assert.deepEqual((await f.page.locator('.folio-chat-title').allTextContents()).sort(),[' Alpha','Alpha','Beta']);
        await f.page.locator('.folio-chat-search').fill('not found');
        assert.equal(await f.page.locator('.folio-chat-row').count(),0);
        assert.equal((await f.requests()).length,1);
    }finally{await f.close();}
});

test('disable aborts pending list, disconnects observers and restores shortcuts; re-enable binds once',async()=>{
    const f=await fixture({defer:true});
    try{
        const originalCount=await f.page.evaluate(()=>host.listenerCount());
        assert.ok(originalCount>0);
        assert.equal(await f.page.evaluate(()=>host.activeObservers().filter(k=>k==='MutationObserver').length),1);
        assert.equal(await f.page.evaluate(()=>host.activeObservers().includes('ResizeObserver')), false);
        await f.select('char0.png');
        await f.page.waitForFunction(()=>host.pending.length===1);
        await f.page.evaluate(()=>folio.onDisable());
        assert.equal(await f.page.evaluate(()=>host.pending[0].signal.aborted),true);
        assert.deepEqual(await f.page.evaluate(()=>host.activeObservers()),[]);
        assert.equal(await f.page.evaluate(()=>host.listenerCount()),0);
        assert.equal(await f.page.locator('#character-folio-root').count(),0);
        assert.equal(await f.page.locator('#character-folio-overlay').count(),0);
        assert.equal(await f.page.locator('.welcomePanel .welcomeShortcuts #native-shortcut').count(),1);
        await f.page.evaluate(()=>host.resolve(0,[{file_id:'Late'}]));
        await f.tick();
        await f.page.evaluate(()=>{folio.onEnable();folio.onEnable();});
        await f.page.waitForSelector('#character-folio-root');
        await f.tick();
        assert.equal(await f.page.evaluate(()=>host.listenerCount()),originalCount);
        assert.equal(await f.page.locator('#character-folio-root').count(),1);
        assert.equal(await f.page.locator('.folio-chat-row').count(),0);
        assert.equal((await f.requests()).length,1);
        assert.equal(await f.page.evaluate(()=>host.activeObservers().filter(k=>k==='MutationObserver').length),1);
    }finally{await f.close();}
});

test('height-only viewport changes do not rebuild cards; tag overflow is bounded',async()=>{
    const f=await fixture({width:390});
    try{
        const node=await f.page.locator('.folio-card[data-avatar="char0.png"]').elementHandle();
        await f.page.waitForFunction(()=>Number(document.querySelector('.folio-card[data-avatar="char0.png"]').dataset.hiddenTagCount)>0);
        const rows=await f.page.locator('.folio-card[data-avatar="char0.png"] .folio-card-meta').evaluate(meta=>{
            const elements=[meta.querySelector('.folio-character-name'),...meta.querySelectorAll('.folio-card-tag:not([hidden])')];
            const centers=[];
            for(const el of elements){
                const r=el.getBoundingClientRect();
                if(r.width&&r.height&&!centers.some(y=>Math.abs(y-(r.top+r.height/2))<=2))centers.push(r.top+r.height/2);
            }
            return centers.length;
        });
        assert.ok(rows<=2,`name and tag overflow must fit the two-line contract (saw ${rows})`);
        const count=await f.page.evaluate(()=>host.stats.observers.length);
        await f.page.setViewportSize({width:390,height:500});
        await f.tick();
        assert.equal(await node.evaluate(el=>el.isConnected),true);
        assert.equal(await f.page.evaluate(()=>host.stats.observers.length),count);
        assert.deepEqual(await f.requests(),[]);
    }finally{await f.close();}
});

test('native welcome replacement retires old drawer and its in-flight request',async()=>{
    const f=await fixture({defer:true});
    try{
        await f.select('char0.png');
        await f.page.waitForFunction(()=>host.pending.length===1);
        const old=await f.page.locator('#character-folio-root').elementHandle();
        await f.page.evaluate(()=>{
            const next=document.createElement('div');
            next.className='welcomePanel';
            next.innerHTML='<div class="welcomeShortcuts"><button id="new-shortcut">New shortcut</button></div>';
            document.getElementById('chat').replaceChildren(next);
        });
        await f.page.waitForFunction(()=>document.querySelector('#folio-welcome-shortcuts-host #new-shortcut'));
        assert.equal(await old.evaluate(el=>el.isConnected),false);
        assert.equal(await f.page.evaluate(()=>host.pending[0].signal.aborted),true);
        await f.page.evaluate(()=>host.resolve(0,[{file_id:'Old welcome response'}]));
        await f.tick();
        assert.equal(await f.page.locator('#character-folio-overlay').isVisible(),false);
        assert.equal(await f.page.locator('.folio-chat-row').count(),0);
        assert.equal(await f.page.locator('#character-folio-root').count(),1);
        assert.equal(await f.page.evaluate(()=>host.activeObservers().filter(k=>k==='MutationObserver').length),1);
    }finally{await f.close();}
});

test('refused host character switch cannot open a filename on the wrong character',async()=>{
    const f=await fixture();
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        await f.page.evaluate(()=>host.refuseSelection=true);
        await f.page.locator('.folio-chat-row').first().click();
        await f.page.waitForSelector('.folio-state.is-error');
        assert.deepEqual(await f.page.evaluate(()=>({selections:host.stats.selections,opened:host.stats.opened,active:host.stats.active})),{selections:[1],opened:[],active:[]});
        assert.equal(await f.page.evaluate(()=>host.ctx.characterId),0);
        assert.equal((await f.requests()).length,1);
    }finally{await f.close();}
});

test('enabled preference removes shelf observers and restores them without duplicate event bindings',async()=>{
    const f=await fixture();
    try{
        const count=await f.page.evaluate(()=>host.listenerCount());
        await f.page.locator('#folio-enabled').uncheck();
        assert.equal(await f.page.locator('#character-folio-root').count(),0);
        assert.deepEqual(await f.page.evaluate(()=>host.activeObservers()),[]);
        assert.equal(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.enabled),false);
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.unrelated),{keep:true});
        await f.page.locator('#folio-enabled').check();
        await f.page.waitForSelector('#character-folio-root');
        assert.equal(await f.page.evaluate(()=>host.listenerCount()),count);
        assert.equal(await f.page.evaluate(()=>host.activeObservers().filter(k=>k==='MutationObserver').length),1);
        assert.deepEqual(await f.requests(),[]);
    }finally{await f.close();}
});

test('exact server file IDs stay distinct and open the requested chat',async()=>{
    const f=await fixture({files:{'char1.png':['X','X.jsonl',' X']}});
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        assert.deepEqual((await f.page.locator('.folio-chat-title').allTextContents()).sort(),[' X','X','X.jsonl']);
        await f.page.locator('.folio-chat-row').filter({has:f.page.locator('.folio-chat-title[title="X.jsonl"]')}).click();
        await f.page.waitForFunction(()=>host.stats.opened.length===1);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.opened),['X.jsonl']);
    }finally{await f.close();}
});

test('failed native deletion keeps pinned row; cancellation performs no deletion',async()=>{
    const f=await fixture({files:{'char1.png':['old','other']},settings:{pinnedChatsByAvatar:{'char1.png':['old']}}});
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        await f.page.evaluate(()=>{host.confirm=false;host.failDelete=true;});
        const row=f.page.locator('.folio-chat-item').filter({has:f.page.locator('.folio-chat-title[title="old"]')});
        await row.hover();
        await row.locator('.folio-chat-delete').click();
        await f.page.waitForFunction(()=>!document.querySelector('.folio-chat-delete[aria-busy]'));
        assert.deepEqual(await f.page.evaluate(()=>host.stats.deletes),[]);
        await f.page.evaluate(()=>host.confirm=true);
        await row.hover();
        await row.locator('.folio-chat-delete').click();
        await f.page.waitForFunction(()=>host.stats.notices.length===1);
        assert.equal(await row.locator('.is-pinned').count(),1);
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']),['old']);
        assert.deepEqual(await f.page.evaluate(()=>host.ids('char1.png')),['old','other']);
        await f.page.evaluate(()=>host.failDelete=false);
        await row.hover();
        await row.locator('.folio-chat-delete').click();
        await f.page.waitForFunction(()=>!document.querySelector('.folio-chat-title[title="old"]'));
        assert.deepEqual(await f.page.evaluate(()=>host.ids('char1.png')),['other']);
        assert.equal(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar?.['char1.png']),undefined);
        assert.equal((await f.requests()).filter(x=>x.path==='/api/characters/chats').length,2);
    }finally{await f.close();}
});

test('rename verifies success, preserves pin on failure, and uses sanitized target',async()=>{
    const f=await fixture({files:{'char1.png':['char1 Chat 1','other']},settings:{pinnedChatsByAvatar:{'char1.png':['char1 Chat 1']}}});
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        const row=f.page.locator('.folio-chat-item').filter({has:f.page.locator('.folio-chat-title[title="char1 Chat 1"]')});
        await f.page.evaluate(()=>{host.nextName='new?';host.failRename=true;});
        await row.hover();await row.locator('.folio-chat-rename').click();
        await f.page.waitForFunction(()=>host.stats.notices.length===1);
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']),['char1 Chat 1']);
        assert.equal(await row.locator('.is-pinned').count(),1);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.remoteRenames),[]);
        await f.page.evaluate(()=>host.failRename=false);
        await row.hover();await row.locator('.folio-chat-rename').click();
        await f.page.waitForFunction(()=>document.querySelector('.folio-chat-title[title="new"]'));
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']),['new']);
        assert.deepEqual(await f.page.evaluate(()=>host.ids('char1.png')),['new','other']);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.remoteRenames),[['1','new']]);
        assert.equal(await f.page.locator('.folio-chat-row.is-pinned .folio-chat-title').textContent(),'new');
        assert.deepEqual(await f.page.evaluate(()=>host.stats.fastRenames.map(x=>x.renamed_file)),['new.jsonl','new.jsonl']);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.renames),[]);
        assert.equal(await f.page.evaluate(()=>host.stats.reloads),0);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.renameEvents.map(x=>[x.avatarId,x.oldFileName,x.newFileName])),[['char1.png','char1 Chat 1.jsonl','new.jsonl']]);
        assert.equal((await f.requests()).filter(x=>x.path==='/api/characters/chats').length,1);
    }finally{await f.close();}
});

test('blank and duplicate sanitized rename never call native mutation',async()=>{
    const f=await fixture({files:{'char1.png':['old','other']},settings:{pinnedChatsByAvatar:{'char1.png':['old']}}});
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        const row=f.page.locator('.folio-chat-item').filter({has:f.page.locator('.folio-chat-title[title="old"]')});
        for(const [name,n] of [['  ',1],['oth?er',2]]){
            await f.page.evaluate(value=>host.nextName=value,name);
            await row.hover();await row.locator('.folio-chat-rename').click();
            await f.page.waitForFunction(n=>host.stats.notices.length===n,n);
            await f.page.waitForFunction(()=>!document.querySelector('.folio-chat-rename[aria-busy]'));
        }
        assert.deepEqual(await f.page.evaluate(()=>host.stats.renames),[]);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.fastRenames),[]);
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']),['old']);
    }finally{await f.close();}
});

test('unsafe imported filename cannot open, rename or delete a different sanitized file',async()=>{
    const f=await fixture({files:{'char1.png':['odd?','odd']},settings:{pinnedChatsByAvatar:{'char1.png':['odd?']}}});
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        const row=f.page.locator('.folio-chat-item').filter({has:f.page.locator('.folio-chat-title[title="odd?"]')});
        await f.page.evaluate(()=>host.nextName='renamed');
        await row.hover();await row.locator('.folio-chat-rename').click();
        await f.page.waitForFunction(()=>host.stats.notices.length===1);
        await row.hover();await row.locator('.folio-chat-delete').click();
        await f.page.waitForFunction(()=>host.stats.notices.length===2);
        assert.deepEqual(await f.page.evaluate(()=>({deletes:host.stats.deletes,renames:host.stats.renames,fast:host.stats.fastRenames})),{deletes:[],renames:[],fast:[]});
        await row.locator('.folio-chat-row').click();
        await f.page.waitForSelector('.folio-state.is-error');
        assert.deepEqual(await f.page.evaluate(()=>({opened:host.stats.opened,selections:host.stats.selections})),{opened:[],selections:[]});
        assert.deepEqual(await f.page.evaluate(()=>host.ids('char1.png')),['odd?','odd']);
    }finally{await f.close();}
});

test('native HTTP 200 error object differs from an authoritative empty list; retry works',async()=>{
    const f=await fixture({defer:true,settings:{pinnedChatsByAvatar:{'char0.png':['existing']}}});
    try{
        await f.select('char0.png');
        await f.page.waitForFunction(()=>host.pending.length===1);
        await f.page.evaluate(()=>host.resolve(0,{error:true}));
        await f.page.waitForSelector('.folio-state.is-error');
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char0.png']),['existing']);
        await f.page.getByRole('button',{name:'Retry',exact:true}).click();
        await f.page.waitForFunction(()=>host.pending.length===2);
        await f.page.evaluate(()=>host.resolve(1,[]));
        await f.page.waitForSelector('.folio-state.is-empty');
        assert.equal(await f.page.locator('.folio-start-chat').count(),1);
        await f.page.locator('.folio-start-chat').click();
        await f.page.waitForFunction(()=>host.stats.active.length===1);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.commands),[]);
    }finally{await f.close();}
});

test('external rename migrates only matching pin; filename-only deletion verifies matching avatars',async()=>{
    const f=await fixture({files:{'char1.png':['shared','other'],'char2.png':['shared']},settings:{pinnedChatsByAvatar:{'char1.png':['shared'],'char2.png':['shared']}}});
    try{
        await f.page.evaluate(()=>{
            host.files['char1.png']=['new','other'];
            host.emit('CHAT_RENAMED',{avatarId:'char1.png',oldFileName:'shared.jsonl',newFileName:'new?.jsonl'});
        });
        await f.page.waitForFunction(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']?.[0]==='new');
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char2.png']),['shared']);
        assert.deepEqual((await f.requests()).filter(x=>x.path==='/api/characters/chats').map(x=>x.body.avatar_url),[]);
        await f.page.evaluate(()=>host.emit('CHAT_DELETED','unrelated'));
        await f.tick();
        assert.equal((await f.requests()).length,1);
        await f.page.evaluate(()=>{
            host.files['char1.png']=['shared','other'];
            host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']=['shared'];
            host.files['char2.png']=[];
            host.emit('CHAT_DELETED','shared');
        });
        await f.page.waitForFunction(()=>!host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char2.png']);
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']),['shared']);
        assert.deepEqual((await f.requests()).filter(x=>x.path==='/api/characters/chats').map(x=>x.body.avatar_url).sort(),['char1.png','char2.png']);
    }finally{await f.close();}
});

test('cleanup cancel and silent save failure preserve data; successful retry clears only Folio',async()=>{
    const f=await fixture({settings:{notesByAvatar:{'char0.png':'keep me'},pinnedAvatars:['char0.png']}});
    try{
        await f.page.evaluate(()=>host.confirm=false);
        await f.page.locator('#folio-data-cleanup').click();
        await f.page.waitForFunction(()=>!document.querySelector('#folio-data-cleanup').disabled);
        assert.equal(await f.page.evaluate(()=>host.stats.saves),0);
        await f.page.evaluate(()=>{host.confirm=true;host.failSave=true;});
        await f.page.locator('#folio-data-cleanup').click();
        await f.page.waitForFunction(()=>host.stats.notices.length===1);
        await f.page.waitForFunction(()=>!document.querySelector('#folio-data-cleanup').disabled);
        assert.equal(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.notesByAvatar['char0.png']),'keep me');
        assert.equal(await f.page.evaluate(()=>host.persisted.folio.notesByAvatar['char0.png']),'keep me');
        await f.page.evaluate(()=>host.failSave=false);
        await f.page.locator('#folio-data-cleanup').click();
        await f.page.waitForFunction(()=>!host.ctx.extensionSettings.folio&&!document.querySelector('#folio-data-cleanup').disabled);
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings),{unrelated:{keep:true}});
        assert.deepEqual(await f.page.evaluate(()=>host.persisted),{unrelated:{keep:true}});
        assert.equal((await f.requests()).filter(x=>x.path==='/api/settings/get').length,2);
        assert.equal((await f.requests()).filter(x=>x.path==='/api/characters/chats').length,0);
    }finally{await f.close();}
});

test('menu releases keyboard when focus leaves; disabled touch press cannot reopen it',async()=>{
    const f=await fixture({width:390});
    try{
        await f.page.locator('.folio-sort-control').click();
        await f.page.waitForSelector('.folio-menu');
        await f.page.locator('.folio-search').focus();
        assert.equal(await f.page.locator('.folio-menu').count(),0);
        await f.page.locator('.folio-card-open').first().dispatchEvent('pointerdown',{pointerType:'touch',button:0,clientX:20,clientY:30});
        await f.page.evaluate(()=>{folio.onDisable();folio.onEnable();});
        await f.page.waitForSelector('#character-folio-root');
        await f.page.waitForTimeout(650);
        assert.equal(await f.page.locator('.folio-menu').count(),0);
        assert.equal(await f.page.evaluate(()=>host.activeObservers().filter(k=>k==='MutationObserver').length),1);
        assert.deepEqual(await f.requests(),[]);
    }finally{await f.close();}
});

test('chained native renames preserve pin order without loading any chat lists',async()=>{
    const f=await fixture({files:{'char1.png':['A','other']},settings:{pinnedChatsByAvatar:{'char1.png':['A','other']}}});
    try{
        await f.page.evaluate(()=>{
            host.files['char1.png']=['C','other'];
            host.emit('CHAT_RENAMED',{avatarId:'char1.png',oldFileName:'A.jsonl',newFileName:'B?.jsonl'});
            host.emit('CHAT_RENAMED',{avatarId:'char1.png',oldFileName:'B.jsonl',newFileName:'C.jsonl'});
        });
        await f.page.waitForFunction(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']?.[0]==='C');
        assert.deepEqual(await f.page.evaluate(()=>host.ctx.extensionSettings.folio.pinnedChatsByAvatar['char1.png']),['C','other']);
        assert.equal((await f.requests()).filter(x=>x.path==='/api/characters/chats').length,0);
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        assert.deepEqual(await f.page.locator('.folio-chat-row.is-pinned .folio-chat-title').allTextContents(),['C','other']);
    }finally{await f.close();}
});

test('style profiles and views stay independent, preserving legacy columns and settings', async () => {
    const f = await fixture({ count: 260, settings: { desktopColumns: 6, mobileColumns: 4, portraitRatio: 'square', fontScale: 120 } });
    const { page } = f;
    try {
        const root = page.locator('#character-folio-root');
        const desktop = page.locator('[data-folio-device="desktop"]');
        const mobile = page.locator('[data-folio-device="mobile"]');
        const appearance = (device, key) => device.locator(`[data-folio-appearance="${key}"]`);
        assert.equal(await appearance(desktop, 'columns').inputValue(), '6');
        assert.equal(await appearance(mobile, 'columns').inputValue(), '4');
        assert.equal(await root.getAttribute('data-portrait-ratio'), 'square');
        assert.equal(await page.locator('.folio-recent').isVisible(), false);
        assert.equal(await desktop.locator('[data-folio-i18n="settings.showRecent"]').textContent(), 'Show recently chatted characters');
        assert.equal(await page.evaluate(() => host.stats.saves), 0);
        await appearance(desktop, 'style').selectOption('minimal');
        assert.equal(await appearance(desktop, 'columns').inputValue(), '5');
        await appearance(desktop, 'columns').selectOption('7');
        await appearance(desktop, 'showTags').uncheck();
        await appearance(desktop, 'showMemo').uncheck();
        await appearance(desktop, 'showResume').uncheck();
        await appearance(desktop, 'showRecent').check();
        assert.equal(await page.locator('.folio-recent-button').count(), 3);
        assert.equal(await page.locator('.folio-card-tags, .folio-memo-edit, .folio-resume').count(), 0);
        await page.getByRole('button', { name: 'List view', exact: true }).click();
        assert.equal(await root.getAttribute('data-view'), 'list');
        await page.setViewportSize({ width: 390, height: 780 });
        await f.tick();
        assert.equal(await root.getAttribute('data-view'), 'list');
        assert.equal(await root.getAttribute('data-card-style'), 'minimal');
        assert.equal(await appearance(mobile, 'columns').inputValue(), '4');
        await mobile.locator('summary').click();
        await appearance(mobile, 'style').selectOption('portrait');
        assert.equal(await appearance(mobile, 'columns').inputValue(), '2');
        assert.equal(await root.getAttribute('data-card-style'), 'minimal', 'editing an inactive device profile does not switch the shelf');
        const saved = await page.evaluate(() => structuredClone(host.ctx.extensionSettings.folio));
        const phone = await fixture({ width: 1000, device: 'mobile', count: 260, settings: saved });
        try {
            const phoneRoot = phone.page.locator('#character-folio-root');
            assert.equal(await phoneRoot.getAttribute('data-view'), 'grid');
            assert.equal(await phoneRoot.getAttribute('data-card-style'), 'portrait');
            assert.equal(await phone.page.locator('.folio-portrait-name').first().isVisible(), true);
            assert.equal(await phone.page.locator('.folio-recent').isVisible(), false);
            await phone.page.setViewportSize({ width: 390, height: 780 });
            await phone.tick();
            assert.equal(await phoneRoot.getAttribute('data-card-style'), 'portrait');
            assert.equal(await phoneRoot.getAttribute('data-view'), 'grid');
            assert.deepEqual(await phone.requests(), []);
        } finally { await phone.close(); }
        await page.setViewportSize({ width: 1000, height: 780 });
        await f.tick();
        assert.equal(await root.getAttribute('data-view'), 'list');
        await appearance(desktop, 'style').selectOption('basic');
        assert.equal(await appearance(desktop, 'columns').inputValue(), '6');
        await appearance(desktop, 'style').selectOption('minimal');
        assert.equal(await appearance(desktop, 'columns').inputValue(), '7');
        assert.equal(await appearance(desktop, 'showRecent').isChecked(), true);
        assert.equal(await appearance(desktop, 'showMemo').isChecked(), false);
        await page.evaluate(() => { folio.onDisable(); folio.onEnable(); });
        await root.waitFor();
        assert.equal(await root.getAttribute('data-card-style'), 'minimal');
        assert.equal(await root.getAttribute('data-view'), 'list');
        assert.equal(await page.evaluate(() => host.ctx.extensionSettings.folio.fontScale), 120);
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('font scales are independent per device, preserve legacy values, and accept 60 to 150 percent', async () => {
    const f = await fixture({ device: 'desktop', settings: { fontScale: 120 } });
    const { page } = f;
    const setScale = async (page, device, value) => {
        await page.locator(`#folio-${device}-font-scale`).evaluate((control, value) => {
            control.value = String(value);
            control.dispatchEvent(new Event('input', { bubbles: true }));
            control.dispatchEvent(new Event('change', { bubbles: true }));
        }, value);
    };
    const gridScale = page => page.locator('#character-folio-root').evaluate(el => el.style.getPropertyValue('--folio-content-font-size'));
    try {
        const desktop = page.locator('#folio-desktop-font-scale');
        const mobile = page.locator('#folio-mobile-font-scale');
        assert.equal(await desktop.inputValue(), '120');
        assert.equal(await mobile.inputValue(), '120');
        assert.equal(await desktop.getAttribute('min'), '60');
        assert.equal(await mobile.getAttribute('min'), '60');
        assert.equal(await gridScale(page), '120%');
        assert.equal(await page.evaluate(() => host.stats.saves), 0);
        await setScale(page, 'mobile', 60);
        assert.equal(await mobile.inputValue(), '60');
        assert.equal(await mobile.getAttribute('aria-valuetext'), '60%');
        assert.equal(await gridScale(page), '120%', 'inactive device must not affect current display');
        await setScale(page, 'desktop', 100);
        assert.equal(await gridScale(page), '100%');
        assert.equal(await page.locator('#folio-desktop-font-scale-value').textContent(), '100%');
        await page.setViewportSize({ width: 390, height: 780 });
        await f.tick();
        assert.equal(await gridScale(page), '100%', 'resizing desktop does not change its device profile');
        const saved = await page.evaluate(() => structuredClone(host.ctx.extensionSettings.folio));
        assert.equal(saved.fontScale, 120, 'keep the legacy fallback intact');
        assert.equal(saved.desktopFontScale, 100, 'explicit default overrides the legacy value');
        assert.equal(saved.mobileFontScale, 60);
        const phone = await fixture({ width: 1000, device: 'mobile', settings: saved });
        try {
            assert.equal(await gridScale(phone.page), '60%');
            await phone.page.setViewportSize({ width: 390, height: 780 });
            await phone.tick();
            assert.equal(await gridScale(phone.page), '60%');
            await phone.page.locator('.folio-sort-control').click();
            assert.equal(await phone.page.locator('.folio-menu').evaluate(el => el.style.fontSize), '60%');
            await phone.page.keyboard.press('Escape');
            await phone.select('char1.png');
            await phone.page.locator('.folio-chat-row').first().waitFor();
            assert.equal(await phone.page.locator('.folio-overlay').evaluate(el => el.style.fontSize), '60%');
            await setScale(phone.page, 'desktop', 150);
            assert.equal(await gridScale(phone.page), '60%');
            await setScale(phone.page, 'mobile', 150);
            assert.equal(await gridScale(phone.page), '150%');
            assert.equal(await phone.page.locator('.folio-overlay').evaluate(el => el.style.fontSize), '150%');
            assert.equal(await phone.page.locator('#folio-desktop-font-scale').inputValue(), '150');
        } finally { await phone.close(); }
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('recent shortcuts, memo text and shelf search follow the active device font without changing card name and tag ratios', async () => {
    for (const device of ['desktop', 'mobile']) {
        const f = await fixture({ width: device === 'mobile' ? 390 : 1000, device, settings: { notesByAvatar: { 'char0.png': 'A readable note' } } });
        const { page } = f;
        try {
            await page.addStyleTag({ content: 'body { font-size: 20px; } button, input { font-size: 18px; }' });
            await page.locator(`[data-folio-device="${device}"] [data-folio-appearance="showRecent"]`).check();
            const root = page.locator('#character-folio-root');
            const originalCard = await root.locator('.folio-card[data-avatar="char0.png"]').elementHandle();
            for (const scale of [100, 60, 150, 90]) {
                await page.locator(`#folio-${device}-font-scale`).evaluate((control, value) => {
                    control.value = String(value);
                    control.dispatchEvent(new Event('input', { bubbles: true }));
                    control.dispatchEvent(new Event('change', { bubbles: true }));
                }, scale);
                const sizes = await root.evaluate(el => {
                    const card = el.querySelector('.folio-card[data-avatar="char0.png"]');
                    const size = node => parseFloat(getComputedStyle(node).fontSize);
                    const search = el.querySelector('.folio-search');
                    const recent = el.querySelector('.folio-recent-button');
                    return {
                        grid: size(el.querySelector('.folio-grid')),
                        name: size(card.querySelector('.folio-character-name')),
                        tag: size(card.querySelector('.folio-card-tag')),
                        memo: size(card.querySelector('.folio-memo')),
                        recent: size(recent),
                        search: size(search),
                        searchHeight: search.getBoundingClientRect().height,
                        recentHeight: recent.getBoundingClientRect().height,
                    };
                });
                const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < .06, label + ': ' + actual + ' vs ' + expected);
                close(sizes.grid, 20 * scale / 100, 'grid scale');
                close(sizes.name, sizes.grid * .94, 'existing name size');
                close(sizes.tag, sizes.grid * .69, 'existing tag size');
                close(sizes.memo, sizes.grid * .76, 'memo follows the card scale, not host button defaults');
                close(sizes.recent, sizes.grid * .76, 'recent shortcuts follow the same scale');
                close(sizes.search, 12 * scale / 100, 'search uses a scaled compact baseline');
                assert.equal(sizes.searchHeight, 27);
                assert.ok(sizes.recentHeight >= 24);
                assert.ok(await originalCard.evaluate(el => el.isConnected), 'font change must not replace cards');
            }
            assert.deepEqual(await f.requests(), []);
        } finally { await f.close(); }
    }
});

test('resume verifies the persisted exact chat ID, and a missing or changed ID falls back to the same list', async () => {
    const f = await fixture({
        defer: true,
        files: { 'char0.png': ['char0 Chat 1', 'Other'], 'char1.png': ['Rescued'], 'char2.png': ['char2 Chat 1', 'Different'] },
    });
    const { page } = f;
    try {
        const resume = avatar => page.locator(`.folio-card[data-avatar="${avatar}"] .folio-resume`);
        await resume('char0.png').click();
        await page.waitForFunction(() => host.pending.length === 1);
        await page.evaluate(() => host.resolve(0, host.chats('char0.png')));
        await page.waitForFunction(() => host.stats.opened.includes('char0 Chat 1'));
        await page.locator('.folio-overlay').waitFor({ state: 'hidden' });

        await resume('char1.png').click();
        await page.waitForFunction(() => host.pending.length === 2);
        await page.evaluate(() => host.resolve(1, host.chats('char1.png')));
        await page.locator('.folio-chat-row').filter({ hasText: 'Rescued' }).waitFor();
        assert.equal(await page.locator('.folio-chat-last').count(), 0);
        await page.locator('.folio-close').click();

        await resume('char2.png').click();
        await page.waitForFunction(() => host.pending.length === 3);
        await page.evaluate(() => {
            host.ctx.characters[2].chat = 'Different';
            host.resolve(2, host.chats('char2.png'));
        });
        await page.locator('.folio-chat-item.is-last').filter({ hasText: 'Different' }).waitFor();
        assert.deepEqual(await page.evaluate(() => host.stats.opened), ['char0 Chat 1']);
        assert.deepEqual((await f.requests()).filter(r => r.path === '/api/characters/chats').map(r => r.body.avatar_url),
            ['char0.png', 'char1.png', 'char2.png']);
    } finally { await f.close(); }
});

test('resume confirms the exact chat without showing a drawer or starting duplicate work', async () => {
    const f = await fixture({ defer: true });
    const { page } = f;
    try {
        const resume = page.locator('[data-avatar="char1.png"] .folio-resume');
        await resume.click();
        await page.waitForFunction(() => host.pending.length === 1);
        assert.equal(await resume.getAttribute('aria-busy'), 'true');
        assert.equal(await page.locator('#character-folio-overlay').isVisible(), false);
        await resume.evaluate(button => button.click());
        assert.equal(await page.evaluate(() => host.pending.length), 1);

        await page.evaluate(() => host.resolve(0, host.chats('char1.png')));
        await page.waitForFunction(() => host.stats.opened.length === 1);
        assert.deepEqual(await page.evaluate(() => host.stats.opened), ['char1 Chat 1']);
        assert.equal(await page.locator('#character-folio-overlay').isVisible(), false);
        assert.equal((await f.requests()).filter(request => request.path === '/api/characters/chats').length, 1);
    } finally { await f.close(); }
});

test('opening then closing a list cancels both it and an earlier resume', async () => {
    const f = await fixture({ defer: true });
    const { page } = f;
    try {
        await page.locator('[data-avatar="char1.png"] .folio-resume').click();
        await page.waitForFunction(() => host.pending.length === 1);
        await f.select('char2.png');
        await page.waitForFunction(() => host.pending.length === 2);
        await page.locator('.folio-close').click();
        assert.deepEqual(await page.evaluate(() => host.pending.map(request => request.signal.aborted)), [true, true]);

        await page.evaluate(() => {
            host.resolve(1, host.chats('char2.png'));
            host.resolve(0, host.chats('char1.png'));
        });
        await f.tick();
        assert.equal(await page.locator('#character-folio-overlay').isVisible(), false);
        assert.deepEqual(await page.evaluate(() => host.stats.opened), []);
    } finally { await f.close(); }
});

test('closing the drawer during native selection prevents a later explicit chat open', async () => {
    const f = await fixture();
    const { page } = f;
    try {
        await f.select('char1.png');
        const row = page.locator('.folio-chat-row').first();
        await row.waitFor();
        await page.evaluate(() => {
            host.beforeSelection = new Promise(resolve => { host.finishSelection = resolve; });
        });
        await row.click();
        await page.waitForFunction(() => host.stats.selections.length === 1);
        await page.locator('.folio-close').click();
        await page.evaluate(() => host.finishSelection());
        await page.waitForFunction(() => host.ctx.characterId === 1);
        await f.tick();

        assert.deepEqual(await page.evaluate(() => host.stats.opened), []);
        assert.equal(await page.locator('#character-folio-overlay').isVisible(), false);
    } finally { await f.close(); }
});

test('deletion of the last chat leaves an unopened native substitute in the drawer', async () => {
    const f = await fixture({ files: { 'char0.png': ['char0 Chat 1', 'Replacement'] } });
    const { page } = f;
    try {
        await page.evaluate(() => { host.replaceDeletedDefault = true; });
        await f.select('char0.png');
        const last = page.locator('.folio-chat-item.is-last');
        await last.locator('.folio-chat-row').click({ button: 'right' });
        await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
        await page.locator('.folio-chat-row').filter({ hasText: 'Replacement' }).waitFor();
        await last.waitFor({ state: 'detached' });
        await page.locator('.folio-close').click();
        await page.evaluate(() => { folio.onDisable(); folio.onEnable(); });
        await page.locator('.folio-card[data-avatar="char0.png"] .folio-resume').click();
        const replacement = page.locator('.folio-chat-row').filter({ hasText: 'Replacement' });
        await replacement.waitFor();
        assert.deepEqual(await page.evaluate(() => host.stats.opened), []);
        await replacement.click();
        await page.waitForFunction(() => host.stats.opened.includes('Replacement'));
        await page.locator('.folio-overlay').waitFor({ state: 'hidden' });
        await f.select('char0.png');
        await page.locator('.folio-chat-item.is-last').filter({ hasText: 'Replacement' }).waitFor();
    } finally { await f.close(); }
});

test('shelf return restores search, tags, sort, and page and matching search keeps its card nodes', async () => {
    const f = await fixture({ count: 260 });
    const { page } = f;
    try {
        const first = await page.locator('.folio-card').first().elementHandle();
        await page.locator('.folio-search').fill('character');
        assert.equal(await first.evaluate(card => card.isConnected), true);
        await page.locator('.folio-tag-filter').click();
        await page.getByRole('menuitemcheckbox', {name: 'Even', exact: true}).click();
        await page.keyboard.press('Escape');
        await page.locator('.folio-sort-control').click();
        await page.getByRole('menuitemradio', {name: 'Name (Z–A)', exact: true}).click();
        await page.locator('.folio-character-pager .folio-page-button').last().click();
        const cards = await f.cards();
        await page.evaluate(() => {
            const chat = document.querySelector('#chat');
            chat.replaceChildren(document.createElement('div'));
            host.emit('CHAT_CHANGED');
            const welcome = document.createElement('div');
            welcome.className = 'welcomePanel';
            welcome.innerHTML = '<div class="welcomeShortcuts"><button id="native-shortcut">Native shortcut</button></div>';
            chat.replaceChildren(welcome);
            host.emit('CHAT_CHANGED');
        });
        await page.locator('#character-folio-root').waitFor();
        assert.equal(await page.locator('.folio-search').inputValue(), 'character');
        assert.equal(await page.locator('.folio-tag-filter').getAttribute('title'), 'Even');
        assert.equal(await page.locator('.folio-sort-control').getAttribute('title'), 'Name (Z–A)');
        assert.deepEqual(await f.cards(), cards);
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('native chat opening leaves the character metadata untouched by Folio', async () => {
    const f = await fixture({ files: { 'char1.png': ['char1 Chat 1', 'Other chapter'] } });
    const { page } = f;
    try {
        await page.evaluate(() => {
            host.ctx.characters[1].shallow = true;
            host.ctx.unshallowCharacter = async () => { throw new Error('Unexpected speculative hydration'); };
            const select = host.ctx.selectCharacterById;
            host.ctx.selectCharacterById = async (id) => {
                host.selectedOriginalChat = host.ctx.characters[id].chat;
                return select(id);
            };
        });
        await f.select('char1.png');
        await page.locator('.folio-chat-row').filter({ hasText: 'Other chapter' }).click();
        await page.waitForFunction(() => host.stats.opened.includes('Other chapter'));
        assert.equal(await page.evaluate(() => host.selectedOriginalChat), 'char1 Chat 1');
        assert.equal(await page.evaluate(() => host.ctx.characters[1].chat), 'char1 Chat 1');
    } finally { await f.close(); }
});

test('compact toolbar keeps normal geometry even under a large inherited host font', async () => {
    const f = await fixture({ width: 320, count: 260 });
    const { page } = f;
    try {
        await page.addStyleTag({ content: 'body { font-size: 20px; } input, button { font-size: inherit; }' });
        for (const width of [320,375,390,430,1000]) {
            await page.setViewportSize({ width, height: 852 });
            const layout = await page.locator('.folio-header').evaluate(header => {
                const title = header.querySelector('.folio-title');
                const input = header.querySelector('.folio-search');
                const row = header.querySelector('.folio-filter-controls');
                const rowRect = row.getBoundingClientRect(), rect = input.getBoundingClientRect();
                const titleRect = title.getBoundingClientRect(), headerRect = header.getBoundingClientRect();
                const tag = row.querySelector('.folio-tag-filter').getBoundingClientRect();
                const sort = row.querySelector('.folio-sort-control').getBoundingClientRect();
                const controls = [...row.querySelectorAll('button')].filter(el=>el.getClientRects().length).map(el => el.getBoundingClientRect());
                return {
                    titleRight: titleRect.right,
                    titleMiddle: (titleRect.top + titleRect.bottom) / 2,
                    headerRight: headerRect.right,
                    headerHeight: headerRect.height,
                    rowMiddle: (rowRect.top + rowRect.bottom) / 2,
                    rowLeft: rowRect.left,
                    controlsInRow: controls.every(b => b.top >= headerRect.top - 1 && b.bottom <= headerRect.bottom + 1),
                    tagSortGap: sort.left - tag.right,
                    tagSortDistance: (sort.left + sort.right - tag.left - tag.right) / 2,
                    rowRight: rowRect.right,
                    searchWidth: rect.width,
                    height: rect.height,
                    font: parseFloat(getComputedStyle(input).fontSize),
                    transform: getComputedStyle(input).transform,
                    right: Math.max(...[...row.querySelectorAll('button')].map(el => el.getBoundingClientRect().right)),
                };
            });
            assert.ok(layout.titleRight <= layout.rowLeft + 1, 'Folio heading stays left of controls');
            assert.ok(Math.abs(layout.titleMiddle - layout.rowMiddle) <= 1, 'same row');
            assert.ok(layout.headerHeight <= 34 && layout.controlsInRow, 'no second toolbar row');
            assert.ok(layout.searchWidth >= 54 && layout.searchWidth <= (width < 608 ? 104 : 128), 'search width is bounded');
            if (width < 608) assert.ok(layout.tagSortGap >= -1 && layout.tagSortGap <= 2, 'compact mobile gap');
            else assert.ok(layout.tagSortGap >= 5 && layout.tagSortGap <= 7, 'desktop controls have breathing room');
            if (width < 608) assert.ok(layout.tagSortDistance <= 23, 'compact adjacent mobile icons');
            assert.ok(layout.right <= layout.headerRight + 1);
            assert.equal(layout.height, 27);
            assert.equal(layout.font, 12);
            assert.equal(layout.transform, 'none');
            assert.ok(layout.right <= layout.rowRight + 1);
        }
        // Only the control group and recent chats have surfaces; the heading remains free.
        for (const width of [320, 390, 1000]) {
            await page.setViewportSize({ width, height: 852 });
            const recentSetting = page.locator('[data-folio-device="mobile"] [data-folio-appearance="showRecent"]');
            for (const showRecent of [true, false]) {
                await recentSetting.setChecked(showRecent);
                for (const [surface, border] of [['rgba(250, 245, 235, 0.72)', 'rgb(190, 175, 160)'], ['rgba(30, 35, 40, 0.65)', 'rgb(95, 105, 120)'], ['rgb(249, 247, 240)', 'rgba(204, 198, 228, 0.3)'], ['rgb(249, 247, 240)', 'rgb(204, 198, 228)']]) {
                    const colors = await page.locator('.folio-shelf-controls').evaluate((panel, { surface, border }) => {
                        document.documentElement.style.setProperty('--SmartThemeBlurTintColor', surface);
                        document.documentElement.style.setProperty('--SmartThemeBorderColor', border);
                        const root = panel.closest('#character-folio-root');
                        const header = panel.querySelector('.folio-header');
                        const row = panel.querySelector('.folio-filter-controls');
                        const recent = panel.querySelector('.folio-recent');
                        const grid = root.querySelector('.folio-grid');
                        const bounds = panel.getBoundingClientRect();
                        const rootBounds = root.getBoundingClientRect();
                        const headerBounds = header.getBoundingClientRect();
                        const style = getComputedStyle(panel);
                        const rootStyle = getComputedStyle(root);
                        const cardBackground = getComputedStyle(grid.querySelector('.folio-card-body')).backgroundColor;
                        // Resolve the reference through CSS as well. Mixing a serialized card color
                        // again in Canvas loses precision and can change a translucent channel.
                        const reference = document.createElement('span');
                        reference.hidden = true;
                        panel.append(reference);
                        const cardMix = `color-mix(in srgb, ${surface} 80%, ${border} 20%)`;
                        reference.style.backgroundColor = cardMix;
                        const expectedCard = getComputedStyle(reference).backgroundColor;
                        reference.style.backgroundColor = `color-mix(in srgb, ${cardMix} 86%, var(--SmartThemeBodyColor, CanvasText) 14%)`;
                        const expectedRow = getComputedStyle(reference).backgroundColor;
                        reference.remove();
                        const canvas = document.createElement('canvas');
                        canvas.width = canvas.height = 1;
                        const ctx = canvas.getContext('2d');
                        const rgba = color => {
                            ctx.clearRect(0, 0, 1, 1);
                            ctx.fillStyle = color;
                            ctx.fillRect(0, 0, 1, 1);
                            return [...ctx.getImageData(0, 0, 1, 1).data];
                        };
                        return {
                            background: style.backgroundColor,
                            cardBackground,
                            rootRgba: rgba(rootStyle.backgroundColor),
                            expectedCard, expectedRow,
                            radius: rootStyle.borderRadius,
                            expectedRadius: rootStyle.getPropertyValue('--folio-radius-large').trim(),
                            rootContainsGrid: root.contains(grid),
                            rootContainsPanel: root.contains(panel),
                            topInset: bounds.top - rootBounds.top,
                            leftInset: bounds.left - rootBounds.left,
                            rightInset: rootBounds.right - bounds.right,
                            header: getComputedStyle(header).backgroundColor,
                            row: getComputedStyle(row).backgroundColor,
                            recent: getComputedStyle(recent).backgroundColor,
                            recentHidden: recent.hidden,
                            containsRecent: panel.contains(recent),
                            containsGrid: panel.contains(grid),
                            headerHeight: headerBounds.height,
                            panelHeight: bounds.height,
                            panelPadding: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom),
                            gridBelow: grid.getBoundingClientRect().top >= bounds.bottom,
                            shadow: style.boxShadow,
                        };
                    }, { surface, border });
                    assert.equal(colors.background, 'rgba(0, 0, 0, 0)', 'no enclosing shelf-control fill');
                    assert.equal(colors.rootRgba[3], 0, 'no outer callout behind the title');
                    assert.equal(colors.cardBackground, colors.expectedCard, 'card follows the live surface and border mix');
                    assert.equal(colors.row, colors.expectedRow, 'toolbar group has a stronger live theme tint');
                    assert.ok(colors.rootContainsGrid && colors.rootContainsPanel);
                    assert.ok(colors.topInset >= 6 - 0.01, 'toolbar stays inside the top of the outer callout');
                    assert.ok(colors.leftInset >= 4 - 0.01 && colors.rightInset >= 4 - 0.01, 'preserve horizontal inset');
                    assert.equal(colors.radius, colors.expectedRadius, 'respect the selected corner style');
                    assert.equal(colors.header, 'rgba(0, 0, 0, 0)');
                    assert.notEqual(colors.row, 'rgba(0, 0, 0, 0)', 'control group has its own fill');
                    assert.equal(colors.recent, colors.row, 'recent chats and the toolbar share the same live theme fill');
                    assert.equal(colors.recentHidden, !showRecent);
                    assert.ok(colors.containsRecent && !colors.containsGrid && colors.gridBelow);
                    assert.ok(colors.headerHeight <= 34, 'single-row toolbar');
                    if (!showRecent) assert.equal(colors.panelHeight, colors.headerHeight + colors.panelPadding, 'no empty recent space');
                    assert.equal(colors.shadow, 'none');
                }
            }
        }
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('the whole information bubble uses the theme tint in every style and preserves notes', async () => {
    const f = await fixture({ width: 390, settings: { notesByAvatar: { 'char0.png': 'Original note' } } });
    const { page } = f;
    try {
        await page.evaluate(() => {
            document.documentElement.style.setProperty('--SmartThemeBlurTintColor', 'rgb(250, 245, 235)');
            document.documentElement.style.setProperty('--SmartThemeBorderColor', 'rgb(190, 175, 160)');
            document.documentElement.style.setProperty('--SmartThemeUnderlineColor', 'rgb(145, 120, 175)');
            document.documentElement.style.setProperty('--SmartThemeChatTintColor', 'rgba(207, 232, 218, 0.65)');
            document.documentElement.style.setProperty('--SmartThemeBotMesBlurTintColor', 'rgba(180, 201, 219, 0.7)');
            document.documentElement.style.setProperty('--SmartThemeUserMesBlurTintColor', 'rgba(245, 216, 187, 0.8)');
            document.documentElement.style.setProperty('--SmartThemeQuoteColor', 'rgb(115, 90, 70)');
            document.documentElement.style.setProperty('--SmartThemeBodyColor', 'rgb(45, 40, 35)');
        });
        const card = page.locator('.folio-card[data-avatar="char0.png"]');
        const mobile = page.locator('[data-folio-device="mobile"]');
        const style = mobile.locator('[data-folio-appearance="style"]');
        const check = async () => {
            const memo = card.locator('.folio-memo-edit');
            assert.equal(await memo.count(), 1);
            assert.equal(await memo.textContent(), 'Original note');
            return await memo.evaluate(el => {
                const bubble = el.closest('.folio-card-body');
                const css = getComputedStyle(bubble);
                const arrow = bubble.querySelector('.folio-resume');
                const image = bubble.parentElement.querySelector('.folio-portrait-wrap').getBoundingClientRect();
                const bounds = bubble.getBoundingClientRect();
                const ar = arrow.getBoundingClientRect();
                const view = bubble.closest('#character-folio-root').dataset.view;
                const imageStyle = getComputedStyle(bubble.parentElement.querySelector('.folio-portrait-wrap'));
                return { bg: css.backgroundColor, radius: parseFloat(css.borderBottomLeftRadius), padding: parseFloat(css.paddingInlineStart), memoBg: getComputedStyle(el).backgroundColor,
                    imageJoined: view !== 'grid' || (bounds.top < image.bottom && parseFloat(imageStyle.borderBottomLeftRadius) > 0 && parseFloat(imageStyle.borderTopLeftRadius) > 0),
                    tagBg: getComputedStyle(bubble.querySelector('.folio-card-tag')).backgroundColor,
                    tagColor: getComputedStyle(bubble.querySelector('.folio-card-tag')).color,
                    outline: css.boxShadow, tagBorder: getComputedStyle(bubble.querySelector('.folio-card-tag')).borderTopColor,
                    nameInside: !!bubble.querySelector('.folio-character-name'), tagsInside: !!bubble.querySelector('.folio-card-tags'),
                    arrowInside: !!arrow.closest('.folio-name-line'), arrowOutsidePhoto: ar.top >= image.bottom - 1 || ar.left >= image.right - 1,
                    arrowOnRight: ar.right >= bounds.right - 12, arrowIcon: !!arrow.querySelector('.fa-arrow-right'), arrowBg: getComputedStyle(arrow).backgroundColor };
            });
        };
        const light = await check();
        // Relative CSS colors can serialize differently across browser versions.
        const rgb = async value => page.evaluate(color => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const context = canvas.getContext('2d');
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            return [...context.getImageData(0, 0, 1, 1).data];
        }, value);
        const mix = (base, accent, percentage) => 'color-mix(in srgb, ' + base + ' ' + (100 - percentage) + '%, ' + accent + ' ' + percentage + '%)';
        const lightBubble = mix('rgb(250,245,235)', 'rgb(190,175,160)', 20);
        const lightTag = mix(lightBubble, 'rgb(145,120,175)', 28);
        assert.deepEqual(await rgb(light.bg), await rgb(lightBubble), 'UI surface with 20% theme border');
        assert.deepEqual(await rgb(light.tagBg), await rgb(lightTag), 'distinct underline-tinted tag fill');
        assert.notEqual(light.bg, light.tagBg);
        assert.equal(light.outline, 'none');
        assert.equal(light.tagBorder, 'rgba(0, 0, 0, 0)');
        assert.deepEqual(await rgb(light.tagColor), await rgb(mix('rgb(45,40,35)', lightTag, 15)), 'softened theme body text');
        assert.ok(light.radius > 0 && light.padding >= 4);
        assert.deepEqual(await rgb(light.memoBg), await rgb(mix(lightBubble, 'rgb(45,40,35)', 12)), 'memo has a separate readable theme tint');
        assert.ok(light.imageJoined, 'rounded portrait joins the information surface');
        assert.ok(light.nameInside && light.tagsInside && light.arrowInside && light.arrowOutsidePhoto && light.arrowOnRight && light.arrowIcon, JSON.stringify(light));
        assert.equal(light.arrowBg, 'rgba(0, 0, 0, 0)');
        for (const value of ['minimal','portrait','basic']) {
            await style.selectOption(value);
            const appearance = await check();
            assert.equal(appearance.bg, light.bg);
            assert.equal(appearance.tagBg, light.tagBg);
            assert.equal(appearance.memoBg, light.memoBg);
            assert.ok(appearance.imageJoined);
            assert.ok(appearance.arrowOutsidePhoto && appearance.arrowOnRight);
        }
        await page.getByRole('button',{name:'List view',exact:true}).click();
        const list = await check();
        assert.equal(list.bg, light.bg);
        assert.equal(list.tagBg, light.tagBg);
        assert.equal(list.memoBg, light.memoBg);
        assert.ok(list.arrowOutsidePhoto && list.arrowOnRight);
        await page.evaluate(() => {
            document.documentElement.style.setProperty('--SmartThemeBlurTintColor', 'rgb(30, 35, 40)');
            document.documentElement.style.setProperty('--SmartThemeBorderColor', 'rgb(95, 105, 120)');
            document.documentElement.style.setProperty('--SmartThemeUnderlineColor', 'rgb(160, 190, 210)');
            document.documentElement.style.setProperty('--SmartThemeChatTintColor', 'rgba(45, 77, 64, 0.5)');
            document.documentElement.style.setProperty('--SmartThemeBodyColor', 'rgb(225, 230, 235)');
            document.documentElement.style.setProperty('--SmartThemeBotMesBlurTintColor', 'rgb(52, 65, 79)');
            document.documentElement.style.setProperty('--SmartThemeUserMesBlurTintColor', 'rgb(95, 65, 52)');
            document.documentElement.style.setProperty('--SmartThemeQuoteColor', 'rgb(160, 190, 210)');
        });
        const dark = await check();
        const darkBubble = mix('rgb(30,35,40)', 'rgb(95,105,120)', 20);
        const darkTag = mix(darkBubble, 'rgb(160,190,210)', 28);
        assert.deepEqual(await rgb(dark.bg), await rgb(darkBubble), 'UI and border tints follow live theme changes without rerender');
        assert.deepEqual(await rgb(dark.tagBg), await rgb(darkTag));
        assert.deepEqual(await rgb(dark.memoBg), await rgb(mix(darkBubble, 'rgb(225,230,235)', 12)));
        assert.deepEqual(await rgb(dark.tagColor), await rgb(mix('rgb(225,230,235)', darkTag, 15)));
        await page.evaluate(() => {
            // ST stores RGB channels even when the color-picker opacity is zero.
            document.documentElement.style.setProperty('--SmartThemeChatTintColor', 'rgba(76, 110, 98, 0)');
            document.documentElement.style.setProperty('--SmartThemeUserMesBlurTintColor', 'rgba(124, 87, 65, 0)');
            document.documentElement.style.setProperty('--SmartThemeBotMesBlurTintColor', 'rgba(76, 110, 98, 0)');
            document.documentElement.style.setProperty('--SmartThemeBodyColor', 'rgb(200, 200, 200)');
        });
        const transparent = await check();
        assert.deepEqual(await rgb(transparent.bg), await rgb(darkBubble), 'transparent message tints do not hide the card fill');
        assert.deepEqual(await rgb(transparent.tagBg), await rgb(darkTag));
        assert.deepEqual(await rgb(transparent.tagColor), await rgb(mix('rgb(200,200,200)', darkTag, 15)));
        await page.evaluate(() => {
            document.documentElement.style.removeProperty('--SmartThemeChatTintColor');
            document.documentElement.style.removeProperty('--SmartThemeUserMesBlurTintColor');
            document.documentElement.style.removeProperty('--SmartThemeBotMesBlurTintColor');
            document.documentElement.style.removeProperty('--SmartThemeBorderColor');
            document.documentElement.style.removeProperty('--SmartThemeUnderlineColor');
        });
        const fallback = await check();
        const fallbackBubble = mix('rgb(30,35,40)', 'rgb(200,200,200)', 20);
        const fallbackTag = mix(fallbackBubble, 'rgb(160,190,210)', 28);
        assert.deepEqual(await rgb(fallback.bg), await rgb(fallbackBubble));
        assert.deepEqual(await rgb(fallback.tagBg), await rgb(fallbackTag));
        // Representative iRiver palette: very pale user tint and strong border.
        // Test the colors actually painted on the background, not only variable names.
        await page.evaluate(() => {
            const root = document.documentElement.style;
            root.setProperty('--SmartThemeBlurTintColor', 'rgb(246,249,252)');
            root.setProperty('--SmartThemeUserMesBlurTintColor', 'rgba(238,245,252,0.7)');
            root.setProperty('--SmartThemeBotMesBlurTintColor', 'rgba(251,253,255,0.7)');
            root.setProperty('--SmartThemeUnderlineColor', 'rgb(46,110,166)');
            root.setProperty('--SmartThemeQuoteColor', 'rgb(108,127,149)');
            root.setProperty('--SmartThemeBodyColor', 'rgb(48,52,58)');
            root.setProperty('--SmartThemeBorderColor', 'rgb(0,0,0)');
        });
        const pale = await check();
        const paleBubble = mix('rgb(246,249,252)', 'rgb(0,0,0)', 20);
        const paleTag = mix(paleBubble, 'rgb(46,110,166)', 28);
        assert.deepEqual(await rgb(pale.bg), await rgb(paleBubble));
        assert.deepEqual(await rgb(pale.tagBg), await rgb(paleTag));
        const contrast = await page.evaluate(({ bg, tagBg }) => {
            const c = document.createElement('canvas');
            c.width = c.height = 1;
            const ctx = c.getContext('2d');
            const paint = color => { ctx.fillStyle = color; ctx.fillRect(0,0,1,1); return [...ctx.getImageData(0,0,1,1).data]; };
            const base = paint('rgb(246,249,252)');
            const bubble = paint(bg);
            const tag = paint(tagBg);
            const diff = (a,b) => Math.max(...a.slice(0,3).map((v,i)=>Math.abs(v-b[i])));
            return [diff(base,bubble), diff(bubble,tag)];
        }, pale);
        // The information surface and its tags should be visually distinct.
        assert.ok(contrast[0] >= 15 && contrast[1] >= 15, JSON.stringify(contrast));
        assert.equal(pale.outline, 'none');
        assert.equal(pale.tagBorder, 'rgba(0, 0, 0, 0)');
        const toggle = mobile.locator('[data-folio-appearance="showMemo"]');
        await toggle.uncheck();
        assert.equal(await card.locator('.folio-memo-edit').count(),0);
        assert.equal(await page.evaluate(()=>host.ctx.extensionSettings.folio.notesByAvatar['char0.png']),'Original note');
        await toggle.check();
        await check();
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('the name, tags and note occupy a single compact bubble with no photo action', async () => {
    const f = await fixture({ width: 320, settings: { notesByAvatar: { 'char1.png': 'Keep this note' } } });
    const { page } = f;
    try {
        assert.equal(await page.locator('#character-folio-root h2.folio-title .fa-chess-knight').count(), 1);
        const card = page.locator('.folio-card[data-avatar="char1.png"]');
        assert.equal(await card.locator('.folio-portrait-wrap .folio-resume, .folio-card-open .folio-resume').count(),0);
        assert.equal(await card.locator('.folio-card-body .folio-name-line .folio-resume').count(),1);
        assert.equal(await card.locator('.folio-card-body .folio-memo-edit').textContent(),'Keep this note');
        const geometry = await page.locator('#character-folio-root').evaluate(root => {
            const header = root.querySelector('.folio-header'), search = root.querySelector('.folio-search');
            return { top: parseFloat(getComputedStyle(root).paddingTop), height: header.getBoundingClientRect().height, search: search.getBoundingClientRect().height };
        });
        assert.equal(geometry.top, 6, 'preserve the shelf inset');
        assert.equal(geometry.height,33);
        assert.equal(geometry.search,27);
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('desktop bottom sheet spans the host chat area, keeps compact controls and keyboard access', async () => {
    const f = await fixture({ width: 1280, settings: { chatPageSize: 5 } });
    const { page } = f;
    try {
        await page.addStyleTag({ content: '#chat { width: 68vw; height: 70vh; margin: 60px 0 0 7vw; overflow: auto; }' });
        await f.select('char1.png');
        const drawer = page.locator('.folio-drawer');
        await drawer.locator('.folio-chat-row').first().waitFor();
        assert.equal(await drawer.evaluate(el => document.activeElement === el), true);
        const layout = () => drawer.evaluate(el => {
            const r = el.getBoundingClientRect();
            const host = document.querySelector('#chat').getBoundingClientRect();
            const controls = [...el.querySelector('.folio-drawer-header').children].map(n => n.getBoundingClientRect());
            const pager = el.querySelector('.folio-chat-pager').getBoundingClientRect();
            const start = el.querySelector('.folio-start-chat').getBoundingClientRect();
            return { right: r.right, left: r.left, top: r.top, bottom: r.bottom, hostTop: host.top, hostBottom: host.bottom, hostRight: host.right, hostLeft: host.left,
                sameRow: controls.every(b => Math.abs((b.top+b.bottom)/2-(controls[0].top+controls[0].bottom)/2) <= 1),
                gap: start.left-pager.right, pagerInset: pager.left-r.left, startInset: r.right-start.right, overlay: getComputedStyle(el.parentElement).backgroundColor };
        });
        for (const width of [1600, 1280, 1000]) {
            await page.setViewportSize({ width, height: 850 });
            await page.waitForFunction(() => Math.abs(document.querySelector('.folio-drawer').getBoundingClientRect().right - document.querySelector('#chat').getBoundingClientRect().right) <= 1);
            const l = await layout();
            assert.ok(Math.abs(l.left-l.hostLeft) <= 1 && l.top >= l.hostTop-1 && Math.abs(l.bottom-l.hostBottom) <= 1 && l.sameRow && l.gap >= 0 && l.pagerInset <= 15 && l.startInset <= 15, JSON.stringify(l));
            assert.ok(l.bottom-l.top <= 850*.55+1, 'bottom sheet height cap');
            assert.equal(l.overlay, 'rgba(0, 0, 0, 0)');
            const expected = l.hostRight-l.hostLeft;
            assert.ok(Math.abs(l.right-l.left-expected) <= 2, JSON.stringify({ l, expected }));
            const appearance = await drawer.evaluate(el => {
                const css = getComputedStyle(el);
                const item = el.querySelector('.folio-chat-item');
                const row = item.querySelector('.folio-chat-row');
                return { radius: css.borderTopRightRadius, bottomRadius: css.borderBottomRightRadius, border: getComputedStyle(item).borderBottomWidth,
                    minRow: parseFloat(getComputedStyle(row).minHeight),
                    sortBorder: getComputedStyle(el.querySelector('.folio-drawer-sort-control')).borderTopWidth };
            });
            assert.ok(parseFloat(appearance.radius) > 0);
            assert.equal(appearance.bottomRadius, '0px');
            assert.equal(appearance.border, '0px');
            assert.equal(appearance.minRow, 40);
            assert.equal(appearance.sortBorder, '0px');
        }
        await page.keyboard.press('Tab');
        assert.equal(await page.locator('.folio-chat-search').evaluate(el => document.activeElement === el), true);
        await page.keyboard.press('Escape');
        assert.equal(await drawer.isVisible(), false);
        assert.equal((await f.requests()).length, 1);
    } finally { await f.close(); }
});

test('tag and sort menus fit their labels and remain anchored within the viewport', async () => {
    const f = await fixture({ width: 1000, count: 37 });
    const { page } = f;
    try {
        for (const width of [1000, 393, 320]) {
            await page.setViewportSize({ width, height: 850 });
            for (const selector of ['.folio-tag-filter', '.folio-sort-control']) {
                const trigger = page.locator(selector);
                await trigger.click();
                const menu = page.locator('.folio-menu-filter');
                await menu.waitFor();
                const layout = await menu.evaluate(el => {
                    const r = el.getBoundingClientRect();
                    const a = el.folioAnchor.getBoundingClientRect();
                    return { width: r.width, left: r.left, right: r.right, anchorRight: a.right,
                        min: getComputedStyle(el).minWidth,
                        fits: [...el.querySelectorAll('button')].every(b => b.scrollWidth <= b.clientWidth + 1) };
                });
                assert.equal(layout.min, '0px');
                assert.ok(layout.width > 40 && layout.width < 176, JSON.stringify(layout));
                assert.ok(layout.left >= 11 && layout.right <= width - 11 && layout.fits, JSON.stringify(layout));
                assert.ok(Math.abs(layout.right - Math.max(12 + layout.width, Math.min(layout.anchorRight, width - 12))) <= 2, JSON.stringify(layout));
                await page.keyboard.press('Escape');
                assert.equal(await menu.count(), 0);
            }
        }
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('mobile bottom sheet highlights the last chat without shifting titles and places the clock after the title', async () => {
    const f = await fixture({ width: 390, files: { 'char1.png': ['char1 Chat 1', 'Another title'] } });
    const { page } = f;
    try {
        await f.select('char1.png');
        const active = page.locator('.folio-chat-item.is-last');
        await active.waitFor();
        const layout = await active.evaluate(el => {
            const row = el.querySelector('.folio-chat-row').getBoundingClientRect();
            const title = el.querySelector('.folio-chat-title').getBoundingClientRect();
            const clock = el.querySelector('.folio-chat-last').getBoundingClientRect();
            const sheet = el.closest('.folio-drawer').getBoundingClientRect();
            const css = getComputedStyle(el);
            const other = el.parentElement.querySelector('.folio-chat-item:not(.is-last) .folio-chat-title').getBoundingClientRect();
            return { clockLeft: clock.left, clockRight: clock.right, titleLeft: title.left, titleRight: title.right,
                otherTitleLeft: other.left, rowLeft: row.left, rowRight: row.right, sheetLeft: sheet.left, sheetRight: sheet.right,
                sheetBottom: sheet.bottom, shadow: css.boxShadow, fill: css.backgroundColor };
        });
        assert.ok(Math.abs(layout.titleLeft - layout.otherTitleLeft) <= 1
            && layout.titleLeft-layout.rowLeft <= 12 && layout.clockLeft >= layout.titleRight
            && layout.clockRight <= layout.rowRight, JSON.stringify(layout));
        assert.equal(layout.shadow, 'none');
        assert.notEqual(layout.fill, 'rgba(0, 0, 0, 0)');
        assert.ok(Math.abs(layout.sheetLeft) <= 1 && Math.abs(layout.sheetRight-390) <= 1 && Math.abs(layout.sheetBottom-850) <= 1, JSON.stringify(layout));
        assert.equal((await f.requests()).length, 1);
    } finally { await f.close(); }
});

test('drawer sort and close are matching compact Font Awesome controls across widths', async () => {
    const f = await fixture({ width: 1000 });
    const {page} = f;
    try {
        await f.select('char1.png');
        const header = page.locator('.folio-drawer-header-with-search');
        await header.waitFor();
        for (const width of [1440, 1000, 629, 490, 390, 320]) {
            await page.setViewportSize({ width, height: 850 });
            const a = await header.evaluate(el => {
                const search = el.querySelector('.folio-chat-search');
                const sort = el.querySelector('.folio-drawer-sort-control');
                const close = el.querySelector('.folio-close');
                const [q,s,c] = [search,sort,close].map(n=>n.getBoundingClientRect());
                return { gap1: s.left-q.right, gap2:c.left-s.right, sortWidth:s.width, closeWidth:c.width,
                    sortHeight:s.height, closeHeight:c.height, sortFont:getComputedStyle(sort.querySelector('i')).fontSize,
                    closeFont:getComputedStyle(close.querySelector('i')).fontSize,
                    sortIcon:!!sort.querySelector('.fa-solid.fa-sort'), closeIcon:!!close.querySelector('.fa-solid.fa-xmark'),
                    closeLabel:close.getAttribute('aria-label'), right:c.right, headerRight:el.getBoundingClientRect().right };
            });
            assert.ok(a.sortIcon && a.closeIcon && a.closeLabel, JSON.stringify(a));
            assert.equal(a.sortFont,a.closeFont);
            assert.equal(a.sortFont,'12px');
            assert.equal(a.sortWidth,a.closeWidth);
            assert.equal(a.sortHeight,a.closeHeight);
            assert.ok(a.gap1>=0 && a.gap1<=2 && a.gap2>=0 && a.gap2<=2 && a.right<=a.headerRight, JSON.stringify(a));
        }
        await header.locator('.folio-close').click();
        assert.equal(await page.locator('.folio-drawer').isVisible(),false);
        assert.equal((await f.requests()).length,1);
    } finally {await f.close();}
});

test('welcome observer releases during chats and re-arms for late or forced welcome rendering', async () => {
    const f = await fixture();
    const { page } = f;
    const activeMutations = () => page.evaluate(() => host.activeObservers().filter(kind => kind === 'MutationObserver').length);
    try {
        const listeners = await page.evaluate(() => host.listenerCount());
        assert.equal(await activeMutations(), 1);
        for (let i = 0; i < 2; i++) {
            await page.evaluate(() => {
                host.setChatId('Open chat');
                document.querySelector('#chat').replaceChildren(document.createElement('div'));
                host.emit('CHAT_CHANGED');
            });
            assert.equal(await activeMutations(), 0);
            assert.deepEqual(await page.evaluate(() => host.activeObservers()), []);
            assert.equal(await page.locator('#character-folio-root').count(), 0);
            await page.evaluate(() => {
                host.emit('APP_READY');
                host.emit('EXTENSION_SETTINGS_LOADED');
                folio.onDisable();
                folio.onEnable();
                document.querySelector('#chat').append(document.createElement('div'));
            });
            await f.tick();
            assert.equal(await activeMutations(), 0);
            assert.equal(await page.evaluate(() => host.listenerCount()), listeners);
            await page.evaluate(() => {
                host.setChatId(undefined);
                document.querySelector('#chat').replaceChildren();
                host.emit('CHAT_CHANGED');
            });
            assert.equal(await activeMutations(), 1);
            await page.evaluate(() => {
                const welcome = document.createElement('div');
                welcome.className = 'welcomePanel';
                welcome.innerHTML = '<div class="welcomeShortcuts"><button>Native shortcut</button></div>';
                document.querySelector('#chat').append(welcome);
            });
            await page.locator('#character-folio-root').waitFor();
            assert.equal(await activeMutations(), 1);
            await page.evaluate(() => {
                const welcome = document.createElement('div');
                welcome.className = 'welcomePanel';
                welcome.innerHTML = '<div class="welcomeShortcuts"><button id="refreshed-shortcut">Refreshed shortcut</button></div>';
                document.querySelector('#chat').replaceChildren(welcome);
            });
            await page.locator('#folio-welcome-shortcuts-host #refreshed-shortcut').waitFor();
            assert.equal(await page.locator('#character-folio-root').count(), 1);
            assert.equal(await activeMutations(), 1);
        }
        assert.deepEqual(await f.requests(), []);
    } finally { await f.close(); }
});

test('recent character shortcuts are compact and still use the exact resume flow on desktop and mobile', async () => {
    for (const width of [390, 1000]) {
        const f = await fixture({ width });
        const { page } = f;
        try {
            const device = width < 608 ? 'mobile' : 'desktop';
            await page.locator(`[data-folio-device="${device}"] [data-folio-appearance="showRecent"]`).check();
            const buttons = page.locator('.folio-recent-button');
            assert.equal(await buttons.count(), 3);
            const dimensions = await buttons.first().evaluate(button => {
                const css = getComputedStyle(button);
                const recent = button.closest('.folio-recent');
                const grid = recent.closest('#character-folio-root').querySelector('.folio-grid');
                return { height: button.getBoundingClientRect().height, border: css.borderTopWidth, spacing: grid.getBoundingClientRect().top - recent.getBoundingClientRect().bottom };
            });
            assert.equal(dimensions.height, 24);
            assert.equal(dimensions.border, '0px');
            assert.equal(dimensions.spacing, 8, 'gap after the separate recent-chat callout');
            assert.deepEqual(await f.requests(), []);
            await buttons.first().click();
            await page.waitForFunction(() => host.stats.active.length === 1);
            assert.equal((await f.requests()).filter(r => r.path === '/api/characters/chats').length, 1);
        } finally { await f.close(); }
    }
});

test('people shelf switches independently and reads only selected character',async()=>{
    const f=await fixture({count:30});
    try{
        const {page}=f;
        await page.locator('.folio-search').fill('Character 1');
        await page.locator('.folio-mode-button').click();
        await page.waitForFunction(()=>document.querySelector('#character-folio-root').dataset.shelfMode==='persona');
        assert.deepEqual(await f.cards(),['persona-a.png','persona-b.png']);
        assert.deepEqual(await f.requests(),[]);
        await page.locator('.folio-search').fill('Bob');
        assert.deepEqual(await f.cards(),['persona-b.png']);
        await page.locator('.folio-mode-button').click();
        assert.equal(await page.locator('.folio-search').inputValue(),'Character 1');
        await page.locator('.folio-search').fill('');
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        await page.getByRole('dialog',{name:'Character management'}).getByRole('textbox',{name:'Character description',exact:true}).waitFor();
        assert.equal(await page.getByRole('textbox',{name:'Character description',exact:true}).inputValue(),'Original description char1.png');
        assert.deepEqual((await f.requests()).filter(x=>x.path==='/api/characters/get').map(x=>x.body.avatar_url),['char1.png']);
        assert.deepEqual(await page.evaluate(()=>host.stats.selections),[]);
        await page.getByRole('textbox',{name:'Character description',exact:true}).fill('New description');
        await page.getByRole('textbox',{name:'First message',exact:true}).focus();
        await page.waitForFunction(()=>host.peopleCards['char1.png'].data.description==='New description'&&document.querySelector('.folio-people-status').textContent==='Saved');
        assert.equal(await page.evaluate(()=>host.peopleCards['char0.png'].data.description),'Original description char0.png');
        assert.deepEqual(await page.evaluate(()=>host.stats.selections),[]);
    }finally{await f.close();}
});
test('people persona edit does not activate inactive persona',async()=>{
    const f=await fixture();
    try{
        const {page}=f;
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const input=page.getByRole('textbox',{name:'Persona description',exact:true});
        await input.fill('Bob revised');
        await page.locator('.folio-people-position-heading').click();
        await page.waitForFunction(()=>host.persistedPower.persona_descriptions['persona-b.png'].description==='Bob revised');
        assert.equal(await page.evaluate(()=>host.activePersona),'persona-a.png');
        assert.equal(await page.evaluate(()=>host.persistedPower.persona_descriptions['persona-a.png'].description),'Alice original');
    }finally{await f.close();}
});
test('people translation edits preserve original on failure and persist pending translation',async()=>{
    const f=await fixture({settings:{peopleTranslation:{sync:true,auto:false}}});
    try{
        const {page}=f;
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        await page.getByRole('button',{name:'Translation',exact:true}).click();
        const input=page.getByRole('textbox',{name:'Character description',exact:true});
        const field=page.locator('.folio-people-field').filter({has:input});
        await page.waitForFunction(()=>document.querySelector('textarea[aria-label="Character description"]').value.startsWith('KO ')&&document.querySelector('textarea[aria-label="First message"]').value.startsWith('KO ')&&!document.querySelector('.folio-people-panel').hasAttribute('aria-busy'));
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,2);
        await page.evaluate(()=>host.failTranslation=true);
        await input.fill('Edited translation');
        await page.getByRole('textbox',{name:'First message',exact:true}).focus();
        await page.waitForFunction(()=>Object.values(host.translationFiles).some(x=>x.fields.description?.pending));
        await page.waitForFunction(()=>document.querySelector('.folio-people-status').classList.contains('is-error'));
        assert.equal(await page.evaluate(()=>host.peopleCards['char1.png'].data.description),'Original description char1.png');
        assert.equal(await page.evaluate(()=>Object.values(host.translationFiles)[0].fields.description.text),'Edited translation');
        await page.evaluate(()=>host.failTranslation=false);
        await field.getByRole('button',{name:'Apply to original',exact:true}).click();
        await page.waitForFunction(()=>host.peopleCards['char1.png'].data.description==='EN Edited translation'&&!Object.values(host.translationFiles)[0].fields.description.pending);
    }finally{await f.close();}
});

test('USER portraits obey device image quality and mode uses chess knight and rook',async()=>{
    const f=await fixture({width:393});
    try{
        const {page}=f;
        const mode=page.locator('.folio-mode-button');
        assert.equal(await mode.innerText(),'');
        assert.equal(await mode.locator('.fa-chess-knight').count(),1);
        assert.equal(await mode.getAttribute('aria-label'),'Switch to personas');
        await mode.click();
        await page.waitForFunction(()=>document.querySelector('#character-folio-root').dataset.shelfMode==='persona');
        assert.equal(await mode.innerText(),'');
        assert.equal(await mode.locator('.fa-chess-rook').count(),1);
        assert.equal(await mode.getAttribute('aria-label'),'Switch to characters');
        const image=page.locator('.folio-card[data-avatar="persona-a.png"] img.folio-portrait');
        assert.equal(await image.getAttribute('data-src'),'/User%20Avatars/persona-a.png');
        await page.locator('#folio-mobile-image-quality').selectOption('low');
        assert.match(await image.getAttribute('data-src'),/^\/thumbnail/);
        await page.locator('#folio-mobile-image-quality').selectOption('high');
        assert.equal(await image.getAttribute('data-src'),'/User%20Avatars/persona-a.png');
    }finally{await f.close();}
});
test('people dialog uses native modal top layer; header and close stay in visual viewport',async()=>{
    const f=await fixture({width:493});
    try{
        const {page}=f;
        // Simulate the hostile transforms, scrolled chat and high-z native nav
        // that fixed-position non-modal dialogs cannot reliably escape.
        await page.addStyleTag({content:'body { transform:translateY(-500px); } #chat{height:1800px} .host-nav{position:fixed;top:0;width:100vw;height:44px;z-index:2147483647;background:red} '});
        await page.evaluate(()=>{const n=document.createElement('div');n.className='host-nav';document.body.append(n);});
        await page.locator('.folio-mode-button').evaluate(e=>e.click());
        await page.waitForFunction(()=>document.querySelector('#character-folio-root').dataset.shelfMode==='persona');
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').evaluate(e=>e.click());
        await page.getByRole('textbox',{name:'Persona description',exact:true}).waitFor();
        for(const [width,height]of [[493,694],[320,560],[390,300],[1000,850]]){
            await page.setViewportSize({width,height});
            await page.waitForFunction(()=>{
                const d=document.querySelector('dialog.folio-people-overlay');
                const box=d?.querySelector('.folio-people-panel')?.getBoundingClientRect();
                const header=d?.querySelector('.folio-people-header')?.getBoundingClientRect();
                const close=d?.querySelector('.folio-people-close')?.getBoundingClientRect();
                return !!(d?.matches(':modal')&&box&&header&&close&&box.top>=0&&box.bottom<=innerHeight+1&&box.left>=0&&box.right<=innerWidth+1&&header.top>=0&&document.elementFromPoint(close.x+close.width/2,close.y+close.height/2)===d.querySelector('.folio-people-close'));
            });
        }
        assert.equal(await page.getByRole('combobox',{name:'Prompt position',exact:true}).count(),1);
        assert.equal(await page.getByRole('combobox',{name:'Prompt position',exact:true}).inputValue(),'0');
        assert.equal(await page.locator('.folio-people-position-heading>strong').innerText(),'Prompt position');
        await page.getByRole('button',{name:'Close',exact:true}).first().click();
        assert.equal(await page.locator('dialog.folio-people-overlay').count(),0);
    }finally{await f.close();}
});

test('people management compact portrait header, single translation toggle, icon dropdown and native subdialog',async()=>{
    const f=await fixture({width:493});
    try{
        const {page}=f;
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const dialog=page.locator('dialog.folio-people-overlay:not(.folio-people-sub-overlay)');
        await dialog.getByRole('textbox',{name:'Character description',exact:true}).waitFor();
        const geometry=await dialog.evaluate(d=>{
            const panel=d.querySelector('.folio-people-panel').getBoundingClientRect(),photo=d.querySelector('.folio-people-photo img').getBoundingClientRect(),name=d.querySelector('.folio-people-name-display').getBoundingClientRect(),mode=d.querySelector('.folio-people-mode-button').getBoundingClientRect();
            return {width:panel.width,height:panel.height,photoWidth:photo.width,photoHeight:photo.height,photoBottom:photo.bottom,nameTop:name.top,modeWidth:mode.width,viewport:innerHeight};
        });
        assert.ok(geometry.width<=448&&geometry.height<=720&&geometry.height<=geometry.viewport*.85&&geometry.photoWidth>=geometry.width*.75&&geometry.photoWidth<=370&&Math.abs(geometry.photoHeight-geometry.photoWidth*1.5)<2&&geometry.nameTop>=geometry.photoBottom&&geometry.modeWidth<110,JSON.stringify(geometry));
        assert.equal(await dialog.evaluate(d=>d.style.fontSize),'110%');
        assert.equal(await dialog.locator('.folio-people-name').isVisible(),false);
        await dialog.locator('.folio-people-name-display').click();
        assert.equal(await dialog.locator('.folio-people-name').isVisible(),true);
        await dialog.locator('.folio-people-name').press('Escape');
        assert.equal(await dialog.locator('.folio-people-mode-button').count(),1);
        assert.equal(await dialog.locator('.folio-people-field .fa-expand').count(),2);
        assert.equal(await dialog.locator('.folio-people-section').count(),0);
        assert.equal(await dialog.locator('button').filter({hasText:'Change portrait'}).count(),1);
        assert.equal(await dialog.locator('.folio-people-menu-toggle').innerText(),'');
        assert.equal(await dialog.locator('.folio-people-menu-toggle .fa-gear').count(),1);
        await dialog.locator('.folio-people-menu-toggle').click();
        const menu=dialog.locator('.folio-people-menu-list');
        await menu.waitFor({state:'visible'});
        assert.equal(await menu.getByRole('menuitem').count(),10);
        assert.equal(await menu.getByRole('menuitem',{name:'Replace / Update',exact:true}).count(),1);
        assert.equal(await menu.locator('.folio-people-menu-item>i:first-child').count(),10);
        const fits=await menu.evaluate(el=>{const r=el.getBoundingClientRect();const p=el.closest('.folio-people-panel').getBoundingClientRect();return r.left>=p.left&&r.right<=p.right;});
        assert.ok(fits);
        await menu.getByRole('menuitem',{name:'Advanced definition',exact:true}).click();
        const child=page.getByRole('dialog',{name:'Advanced definition',exact:true});
        await child.getByRole('textbox',{name:'Personality',exact:true}).waitFor();
        assert.equal(await child.evaluate(d=>d.matches(':modal')),true);
        assert.ok(await child.evaluate(d=>{const p=d.querySelector('.folio-people-panel'),b=d.querySelector('.folio-people-body');return p.getBoundingClientRect().height<=innerHeight*.84+1&&b.scrollHeight>b.clientHeight;}));
        assert.equal(await page.locator('dialog.folio-people-overlay[open]').count(),2);
        await child.getByRole('button',{name:'Close',exact:true}).click();
        assert.equal(await page.locator('.folio-people-sub-overlay').count(),0);
        await dialog.getByRole('button',{name:'Expand editor',exact:true}).first().click();
        const expanded=page.getByRole('dialog',{name:'Character description',exact:true});
        await expanded.getByRole('textbox',{name:'Character description',exact:true}).waitFor();
        await expanded.getByRole('button',{name:'Close',exact:true}).click();
        assert.equal(await dialog.getByRole('textbox',{name:'Character description',exact:true}).count(),1);
        await dialog.getByRole('button',{name:'Translation',exact:true}).click();
        await dialog.getByRole('button',{name:'Original',exact:true}).waitFor();
        assert.equal(await dialog.locator('.folio-people-mode-button').count(),1);
    }finally{await f.close();}
});
test('persona toolbar restores management actions and flat connection controls',async()=>{
    const f=await fixture({width:393});
    try{
        const {page}=f;
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const dialog=page.getByRole('dialog',{name:'Persona management',exact:true});
        await dialog.getByRole('textbox',{name:'Persona description',exact:true}).waitFor();
        assert.equal(await dialog.locator('.folio-people-position>select').count(),1);
        assert.equal(await dialog.locator('.folio-people-connection-actions>button').count(),2);
        assert.equal(await dialog.getByRole('button',{name:'Chat lock',exact:true}).count(),0);
        assert.equal(await dialog.getByRole('button',{name:'Use this persona',exact:true}).count(),0);
        await dialog.locator('.folio-people-menu-toggle').click();
        for(const name of ['Rename','Change portrait','Lorebook connection','Duplicate','Delete']){
            assert.equal(await dialog.getByRole('menuitem',{name,exact:true}).count(),1);
        }
        assert.equal(await dialog.getByRole('textbox',{name:'Title',exact:true}).count(),0);
        await dialog.getByRole('menuitem',{name:'Lorebook connection',exact:true}).click();
        const child=page.getByRole('dialog',{name:'Lorebook connection',exact:true});
        await child.getByText('Not linked',{exact:true}).waitFor();
        await child.getByRole('button',{name:'Not linked',exact:true}).click();
        await child.getByRole('searchbox',{name:'Search lorebooks'}).fill('World B');
        await child.getByRole('button',{name:'World B',exact:true}).click();
        await child.getByRole('button',{name:'Unlink: World B',exact:true}).waitFor();
        assert.equal(await page.evaluate(()=>host.persistedPower.persona_descriptions['persona-b.png'].lorebook),'World B');
        await child.getByRole('button',{name:'Unlink: World B',exact:true}).click();
        await child.getByText('Not linked',{exact:true}).waitFor();
        assert.equal(await page.evaluate(()=>host.persistedPower.persona_descriptions['persona-b.png'].lorebook),'');
        await child.getByRole('button',{name:'Close',exact:true}).click();
        await dialog.getByRole('button',{name:'Character connections',exact:true}).click();
        const links=page.getByRole('dialog',{name:'Connections',exact:true});
        await links.locator('select').waitFor();
        await links.getByRole('searchbox',{name:'Search characters'}).fill('Character 1');
        await links.locator('select').selectOption('char1.png');
        await links.getByRole('button',{name:'Connect',exact:true}).click();
        await links.getByRole('button',{name:'Unlink: Character 1',exact:true}).waitFor();
        assert.deepEqual(await page.evaluate(()=>host.persistedPower.persona_descriptions['persona-b.png'].connections),[{type:'character',id:'char1.png'}]);
        assert.equal(await page.evaluate(()=>host.activePersona),'persona-a.png');
    }finally{await f.close();}
});


test('translation toggle translates missing persona text, reuses verified disk cache, and defaults to translation-only edits',async()=>{
    const f=await fixture({settings:{peopleTranslation:{auto:false}}});
    try{
        const {page}=f;
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const dialog=page.getByRole('dialog',{name:'Persona management',exact:true});
        const text=dialog.getByRole('textbox',{name:'Persona description',exact:true});
        await dialog.getByRole('button',{name:'Translation',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('textarea[aria-label="Persona description"]').value==='KO Bob original'&&!document.querySelector('.folio-people-panel').hasAttribute('aria-busy'));
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,1);
        await dialog.getByRole('button',{name:'Original',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('textarea[aria-label="Persona description"]').value==='Bob original');
        await dialog.getByRole('button',{name:'Translation',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('textarea[aria-label="Persona description"]').value==='KO Bob original');
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,1);
        await text.fill('Edited translation');
        await dialog.locator('.folio-people-position-heading').click();
        await page.waitForFunction(()=>Object.entries(host.translationFiles).some(([k,v])=>!k.endsWith('-previous.json')&&v.fields.description?.pending));
        assert.equal(await page.evaluate(()=>host.persistedPower.persona_descriptions['persona-b.png'].description),'Bob original');
        assert.ok(await page.evaluate(()=>Object.values(host.translationFiles).some(v=>v.previous?.description?.text==='KO Bob original')));
        assert.equal(await page.evaluate(()=>Object.values(host.ctx.extensionSettings.folio.peopleTranslation??{}).includes('Edited translation')),false);
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        await page.waitForFunction(()=>document.querySelector('textarea[aria-label="Persona description"]')?.value==='Edited translation');
        assert.equal(await dialog.getByRole('button',{name:'Original',exact:true}).count(),1);
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,1);
    }finally{await f.close();}
});

test('AI translation profile receives card fidelity prompt and selected token budget',async()=>{
    const f=await fixture({settings:{peopleTranslation:{provider:'profile',profile:'test-profile',tokens:4096,auto:false,prompt:'Keep distinctive character voice.'}}});
    try{
        const {page}=f;
        await page.evaluate(()=>{
            host.profileRequests=[];
            host.ctx.ConnectionManagerRequestService={
                getSupportedProfiles:()=>[{id:'test-profile',name:'Translation model'}],
                sendRequest:async(id,prompt,tokens,options)=>{
                    host.profileRequests.push({id,prompt,tokens,options});
                    const source=prompt.split('=== SOURCE TEXT ===\n').at(-1);
                    return {content:source.replace('Bob original','KO Bob original')};
                }
            };
        });
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const dialog=page.getByRole('dialog',{name:'Persona management',exact:true});
        await dialog.getByRole('button',{name:'Translation',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('textarea[aria-label="Persona description"]').value==='KO Bob original'&&!document.querySelector('.folio-people-panel').hasAttribute('aria-busy'));
        const call=await page.evaluate(()=>host.profileRequests[0]);
        assert.equal(call.id,'test-profile');
        assert.equal(call.tokens,4096);
        assert.match(call.prompt,/Folio character\/persona card translation/);
        assert.match(call.prompt,/banmal\/jondaetmal/);
        assert.match(call.prompt,/Keep distinctive character voice/);
        assert.equal(call.options.includePreset,false);
    }finally{await f.close();}
});


test('common translation settings compact order, safe defaults, and language pair',async()=>{
    const f=await fixture({width:320});
    try{
        const {page}=f;
        const common=page.locator('[aria-labelledby="folio-settings-common-title"] > .folio-settings-callout-body');
        assert.deepEqual(await common.evaluate(n=>Array.from(n.children).map(x=>x.querySelector('#folio-enabled')?'enabled':x.hasAttribute('data-folio-people-settings')?'translation':x.querySelector('#folio-data-cleanup')?'cleanup':'other')),['enabled','translation','cleanup']);
        const section=common.locator('[data-folio-people-settings]');
        await section.locator(':scope > summary').click();
        for(const [key,checked] of Object.entries({show:true,auto:false,forward:true,sync:false})){
            assert.equal(await section.locator('[data-folio-translation="'+key+'"]').isChecked(),checked);
        }
        assert.equal(await section.locator('.folio-people-setting-help-body').first().isVisible(),false);
        assert.equal(await common.getByText('Persona settings',{exact:true}).count(),0);
        const rects=await section.locator('.folio-people-language-row select').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {top:r.top,left:r.left,right:r.right,width:r.width};}));
        assert.equal(rects.length,2);assert.ok(Math.abs(rects[0].top-rects[1].top)<1);assert.ok(rects[0].right<rects[1].left&&rects.every(r=>r.width>60));
        assert.equal(await section.locator('[data-folio-translation="prompt"]').isVisible(),false);
        await section.locator('[data-folio-translation="provider"]').selectOption('profile');
        assert.equal(await section.locator('[data-folio-translation="prompt"]').isVisible(),true);
        assert.equal(await section.getByRole('button',{name:'Clear additional instructions',exact:true}).count(),1);
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const dialog=page.getByRole('dialog',{name:'Persona management',exact:true});
        await dialog.getByRole('textbox',{name:'Persona description',exact:true}).waitFor();
        assert.equal(await dialog.getByRole('button',{name:'Translation',exact:true}).count(),1);
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,0);
    }finally{await f.close();}
});

test('persona tags persist by avatar, deduplicate and filter independently of native tags',async()=>{
    const f=await fixture();
    try{
        const {page}=f;
        const native=await page.evaluate(()=>structuredClone(host.ctx.tagMap));
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const dialog=page.getByRole('dialog',{name:'Persona management',exact:true});
        const input=dialog.locator('input[aria-label="Add tag"]');
        assert.equal(await input.count(),0);
        await dialog.locator('.folio-people-tag-toggle').click();
        await input.fill('Fantasy');
        await input.press('Enter');
        await page.waitForFunction(()=>host.ctx.extensionSettings.folio.personaTags?.['persona-b.png']?.includes('Fantasy'));
        assert.equal((await f.requests()).filter(r=>r.path==='/api/settings/get').length,0);
        await page.evaluate(()=>host.saveSettings());
        await dialog.getByRole('button',{name:'Remove: Fantasy',exact:true}).waitFor();
        assert.deepEqual(await page.evaluate(()=>host.ctx.tagMap),native);
        await dialog.locator('input[aria-label="Add tag"]').fill('fantasy');
        await dialog.locator('input[aria-label="Add tag"]').press('Enter');
        assert.deepEqual(await page.evaluate(()=>host.persisted.folio.personaTags['persona-b.png']),['Fantasy']);
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        assert.match(await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-tags').innerText(),/Fantasy/);
        await page.locator('.folio-tag-filter').click();
        await page.getByRole('menuitemcheckbox',{name:'Fantasy',exact:true}).click();
        assert.deepEqual(await f.cards(),['persona-b.png']);
        await page.locator('.folio-search').focus();
        await page.locator('.folio-mode-button').click();
        assert.ok((await f.cards()).length>1);
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"]').waitFor();
        assert.deepEqual(await f.cards(),['persona-b.png']);
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        await dialog.getByRole('button',{name:'Remove: Fantasy',exact:true}).click();
        await page.waitForFunction(()=>!host.ctx.extensionSettings.folio.personaTags);
        await page.evaluate(()=>host.saveSettings());
        assert.equal(await page.evaluate(()=>Boolean(host.persisted.folio.personaTags)),false);
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        assert.deepEqual(await f.cards(),['persona-a.png','persona-b.png']);
    }finally{await f.close();}
});

test('imperfect reading translation is retained without a paid retry and original is untouched',async()=>{
    const f=await fixture({settings:{peopleTranslation:{provider:'profile',profile:'test-profile',auto:false}}});
    try{
        const {page}=f;
        await page.evaluate(()=>{
            host.profileRequests=[];
            const original='- Name: Bob {{user}}\n- Age: 21';
            host.ctx.powerUserSettings.persona_descriptions['persona-b.png'].description=original;
            host.persistedPower=structuredClone(host.ctx.powerUserSettings);
            host.ctx.ConnectionManagerRequestService={sendRequest:async(id,prompt)=>{
                host.profileRequests.push(prompt);
                if(host.profileRequests.length!==1)throw Error('Unexpected reading translation retry');
                return {content:'Bob'};
            }};
        });
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        await page.getByRole('button',{name:'Translation',exact:true}).click();
        await page.waitForFunction(()=>!document.querySelector('.folio-people-panel').hasAttribute('aria-busy')&&Object.values(host.translationFiles).some(v=>v.fields.description?.review?.length));
        assert.equal(await page.evaluate(()=>host.profileRequests.length),1);
        const record=await page.evaluate(()=>Object.values(host.translationFiles)[0].fields.description);
        assert.equal(record.text,'Bob');
        assert.equal(record.baseline,'Bob');
        assert.equal(record.pending,false);
        assert.equal(await page.getByRole('textbox',{name:'Persona description',exact:true}).inputValue(),record.text);
        assert.ok(record.review.includes('protected-tokens'));
        assert.ok(record.review.includes('numbers'));
        assert.ok(record.review.includes('line-structure'));
        assert.ok(record.review.includes('line-alignment'));
        assert.equal(await page.evaluate(()=>host.ctx.powerUserSettings.persona_descriptions['persona-b.png'].description),'- Name: Bob {{user}}\n- Age: 21');
        assert.equal(await page.evaluate(()=>host.persistedPower.persona_descriptions['persona-b.png'].description),'- Name: Bob {{user}}\n- Age: 21');
    }finally{await f.close();}
});

test('unsafe reflection is rejected without a repair request',async()=>{
    const {translateLoreWithValidation}=await import('../people-translation.mjs');
    const source='- Name: Bob {{user}}\n- Age: 21';
    const calls=[];
    await assert.rejects(translateLoreWithValidation({source,targetLanguage:'ko',requireVerified:true,
        request:async prompt=>{calls.push(prompt);return calls.length===1?'Bob':'Bob is 99';},
    }),/error\.structure/);
    assert.equal(calls.length,1);
});

test('translation uses native toastr, identifies the sheet and returns the container to the host',async()=>{
    const f=await fixture();
    try{
        const {page}=f;
        await page.evaluate(()=>{
            host.toastCalls=[];
            function add(type,message,title,options){
                host.toastCalls.push({type,message,title,options});
                let container=document.getElementById('toast-container');
                if(!container){container=document.createElement('div');container.id='toast-container';document.body.append(container);}
                const node=document.createElement('div');node.className='toast toast-'+type;node.textContent=message;container.append(node);return node;
            }
            window.toastr={info:(...a)=>add('info',...a),success:(...a)=>add('success',...a),warning:(...a)=>add('warning',...a),error:(...a)=>add('error',...a),remove:()=>{},clear:(node,options)=>{if(options?.force)node.remove();}};
            host.ctx.ConnectionManagerRequestService={
                sendRequest:async(id,prompt)=>{
                    await new Promise(resolve=>setTimeout(resolve,250));
                    return {content:prompt.split('=== SOURCE TEXT ===\n').at(-1).replace('Bob original','KO Bob original')};
                }
            };
            host.ctx.extensionSettings.folio.peopleTranslation={provider:'profile',profile:'test-profile',auto:false};
        });
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const dialog=page.getByRole('dialog',{name:'Persona management',exact:true});
        await dialog.getByRole('button',{name:'Translation',exact:true}).click();
        await dialog.locator('#toast-container .toast-info').waitFor();
        assert.equal(await dialog.locator('.toast-info').innerText(),'Persona sheet translation in progress…');
        await dialog.locator('#toast-container .toast-success').waitFor();
        assert.equal(await dialog.locator('.toast-success').innerText(),'Persona sheet translation complete');
        assert.equal(await dialog.locator('.toast-info').count(),0);
        assert.equal(await dialog.getByRole('button',{name:'Retranslate',exact:true}).count(),1);
        await page.evaluate(()=>host.ctx.ConnectionManagerRequestService.sendRequest=async()=>{throw new Error('error.request');});
        await dialog.getByRole('button',{name:'Retranslate',exact:true}).click();
        await dialog.locator('#toast-container .toast-error').waitFor();
        assert.match(await dialog.locator('.toast-error').innerText(),/Persona sheet translation failed/);
        assert.equal(await dialog.getByRole('textbox',{name:'Persona description',exact:true}).inputValue(),'KO Bob original');
        assert.equal(await dialog.locator('.folio-people-toast').count(),0);
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        assert.equal(await page.locator('body > #toast-container').count(),1);
        assert.equal(await page.evaluate(()=>host.toastCalls.filter(x=>x.type==='info').length),2);
        await page.evaluate(()=>{host.ctx.extensionSettings.folio.peopleTranslation={provider:'google',auto:false};});
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const char=page.getByRole('dialog',{name:'Character management',exact:true});
        await char.getByRole('button',{name:'Translation',exact:true}).click();
        await page.waitForFunction(()=>host.toastCalls.some(x=>x.type==='success'&&x.message==='Character sheet translation complete'));
        assert.equal(await page.evaluate(()=>host.toastCalls.filter(x=>x.type==='info'&&x.message.startsWith('Character sheet')).length),1);
    }finally{await f.close();}
});


test('common settings align activation and translation, with compact right-aligned cleanup',async()=>{
    for(const width of [320,493,1000]){
        const f=await fixture({width});
        try{
            const {page}=f;
            const common=page.locator('[aria-labelledby="folio-settings-common-title"]');
            const geometry=await common.evaluate(root=>{
                const enabled=root.querySelector('.folio-enabled-setting'),translation=root.querySelector('.folio-common-translation-row'),cleanup=root.querySelector('.folio-data-cleanup-button');
                const icons=[enabled,translation,cleanup].map(node=>node.querySelector('i').getBoundingClientRect());
                const rows=[enabled,translation,cleanup].map(node=>node.getBoundingClientRect());
                const fonts=[enabled,translation,cleanup].map(node=>getComputedStyle(node).fontSize);
                const detail=getComputedStyle(translation.parentElement);
                const checkbox=enabled.querySelector('input').getBoundingClientRect();
                const label=enabled.querySelector('.folio-setting-label');
                const labelRect=label.getBoundingClientRect();
                const info=enabled.parentElement.querySelector('.folio-enabled-help > summary').getBoundingClientRect();
                const range=document.createRange();range.selectNodeContents(label);
                return {rows:rows.map(r=>({height:r.height,right:r.right})),lefts:icons.map(r=>r.left),fonts,border:[detail.borderLeftWidth,detail.borderRightWidth,detail.borderBottomWidth],rightInset:rows[0].right-checkbox.right,infoGap:info.left-labelRect.right,infoBeforeCheckbox:info.right<=checkbox.left,oneLine:range.getClientRects().length===1,infoAligned:Math.abs((info.top+info.bottom)-(labelRect.top+labelRect.bottom))<=2};
            });
            assert.ok(Math.abs(geometry.lefts[0]-geometry.lefts[1])<=1,JSON.stringify(geometry));
            assert.ok(geometry.rows.slice(0,2).every(r=>r.height>=34&&r.height<=38),JSON.stringify(geometry));
            assert.ok(geometry.lefts[2]>geometry.lefts[0]+40&&geometry.rows[2].height>=28,JSON.stringify(geometry));
            assert.equal(geometry.fonts[0],geometry.fonts[1],JSON.stringify(geometry));
            assert.deepEqual(geometry.border,['0px','0px','0px']);
            assert.ok(geometry.rightInset<8,JSON.stringify(geometry));
            assert.ok(geometry.infoGap>=0&&geometry.infoGap<=10&&geometry.infoBeforeCheckbox&&geometry.oneLine&&geometry.infoAligned,JSON.stringify(geometry));
            const help=common.locator('.folio-enabled-help');
            await help.locator('summary').click();
            assert.equal(await common.locator('#folio-enabled').isChecked(),true);
            const helpGeometry=await help.evaluate(el=>{const body=el.querySelector('.folio-enabled-help-text').getBoundingClientRect(),bounds=el.getBoundingClientRect(),summary=el.querySelector('summary').getBoundingClientRect();return {width:body.width,bounds:bounds.width,below:body.top>=summary.bottom-1};});
            assert.ok(helpGeometry.below&&helpGeometry.width>=helpGeometry.bounds*.9,JSON.stringify(helpGeometry));
            await help.locator('summary').click();
            await common.locator('.folio-common-translation-row').click();
            assert.equal(await common.locator('[data-folio-people-settings] > .folio-people-section-body').isVisible(),true);
            await common.locator('.folio-common-translation-row').click();
            assert.equal(await common.locator('[data-folio-people-settings] > .folio-people-section-body').isVisible(),false);
            assert.deepEqual(await f.requests(),[]);
        }finally{await f.close();}
    }
});


test('translation batches use one upload and no per-field readback; failed upload keeps readable text',async()=>{
    const f=await fixture();
    try{
        const {page}=f;
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        await page.evaluate(()=>host.failTranslationSave=true);
        await page.getByRole('button',{name:'Translation',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('textarea[aria-label="Character description"]')?.value.startsWith('KO ')&&!document.querySelector('.folio-people-panel').hasAttribute('aria-busy'));
        assert.match(await page.locator('.folio-people-status').innerText(),/could not be saved/i);
        assert.equal(await page.getByRole('textbox',{name:'First message',exact:true}).inputValue(),'KO Hello char1.png');
        assert.equal((await f.requests()).filter(r=>r.path==='/api/files/upload'&&r.body.name.endsWith('.json')).length,1);
        assert.equal((await f.requests()).filter(r=>r.path==='/api/characters/get').length,1);
        await page.evaluate(()=>host.failTranslationSave=false);
        await page.getByRole('button',{name:'Save',exact:true}).click();
        await page.waitForFunction(()=>Object.values(host.translationFiles).some(v=>v.fields.description&&v.fields.first_mes));
        assert.equal((await f.requests()).filter(r=>r.path==='/api/files/upload'&&r.body.name.endsWith('.json')).length,2);
        assert.equal((await f.requests()).filter(r=>r.path==='/api/files/list').length,3,'initial read and one preflight per save attempt; no per-field checks');
    }finally{await f.close();}
});

async function installMultiAvatar(page){
    await page.evaluate(()=>{
        const original=key=>key.startsWith('persona:')?'/User%20Avatars/'+key.slice(8):'/characters/'+key;
        const url=(key,file)=>'/user/images/'+encodeURIComponent(key)+'/'+file;
        const calls=host.avatarCalls=[];
        const states=host.avatarLibraries={
            'char1.png':{files:['a.png','b.png'],list:'a.png',random:false},
            'persona:persona-b.png':{files:['a.png'],list:'a.png',random:false}
        };
        const library=key=>states[key]??={files:[],list:null,random:false};
        const changed=key=>host.emit('multi_avatar_changed',{key});
        document.addEventListener('click',()=>{host.avatarGesture=true;setTimeout(()=>{host.avatarGesture=false;},0);},true);
        window.MultiAvatar={
            version:1,events:{CHANGED:'multi_avatar_changed'},personaKey:id=>'persona:'+id,
            async getImages(key){
                calls.push(['getImages',key]);
                const d=library(key);
                return {original:original(key),list:d.list,random:d.random,files:d.files.map(file=>({file,url:url(key,file)}))};
            },
            async getCurrentImage(key,mode){
                calls.push(['getCurrentImage',key,mode]);
                if(mode!=='list')throw Error('Unexpected chat image request');
                const d=library(key);
                return d.list?url(key,d.list):original(key);
            },
            async pickAndAdd(key){
                calls.push(['pickAndAdd',key,host.avatarGesture===true]);
                if(!host.avatarGesture)throw Error('missing click gesture');
                library(key).files.push('new.png');changed(key);return 'new.png';
            },
            async deleteImage(key,file){
                calls.push(['deleteImage',key,file]);
                if(host.avatarCancel)return false;
                const d=library(key);d.files=d.files.filter(f=>f!==file);if(d.list===file)d.list=null;changed(key);return true;
            },
            async setListImage(key,file){
                calls.push(['setListImage',key,file]);
                if(host.avatarFailure)throw Error('save failed');
                library(key).list=file;changed(key);
            },
            async setRandom(key,value){calls.push(['setRandom',key,value]);library(key).random=value;changed(key);}
        };
        host.emit('APP_READY');
    });
}
test('Multi Avatar optional representative integration and native image management',async()=>{
    const f=await fixture({width:493,count:37});
    try{
        const {page}=f;
        await installMultiAvatar(page);
        const card=page.locator('.folio-card[data-avatar="char1.png"]');
        await page.waitForFunction(()=>document.querySelector('.folio-card[data-avatar="char1.png"] img.folio-portrait')?.getAttribute('src')?.endsWith('/a.png'));
        assert.equal(await page.evaluate(()=>host.avatarCalls.filter(a=>a[0]==='getImages').length),0);
        assert.ok(await page.evaluate(()=>new Set(host.avatarCalls.filter(a=>a[0]==='getCurrentImage').map(a=>a[1])).size<37));
        await card.locator('.folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const dialog=page.getByRole('dialog',{name:'Character management',exact:true});
        await dialog.locator('.folio-avatar-open').click();
        const library=page.getByRole('dialog',{name:'Additional images',exact:true});
        await library.locator('.folio-avatar-tile').nth(2).waitFor();
        assert.equal(await library.locator('.folio-avatar-tile').count(),3);
        await library.getByRole('button',{name:'Set representative image: Additional images 2',exact:true}).click();
        await page.waitForFunction(()=>host.avatarLibraries['char1.png'].list==='b.png'&&document.querySelector('.folio-avatar-select[aria-pressed="true"]')?.getAttribute('aria-label')?.endsWith('2'));
        await library.getByRole('button',{name:'Add image',exact:true}).click();
        await library.locator('.folio-avatar-tile').nth(3).waitFor();
        assert.deepEqual(await page.evaluate(()=>host.avatarCalls.find(a=>a[0]==='pickAndAdd')),['pickAndAdd','char1.png',true]);
        await library.getByRole('checkbox',{name:'Random image for new chats'}).check();
        await page.waitForFunction(()=>host.avatarLibraries['char1.png'].random===true&&document.querySelector('.folio-avatar-random-row input')?.checked);
        await page.evaluate(()=>host.avatarCancel=true);
        await library.getByRole('button',{name:'Delete image: Additional images 2',exact:true}).click();
        await page.waitForFunction(()=>host.avatarCalls.some(a=>a[0]==='deleteImage')&&!document.querySelector('.folio-people-panel').hasAttribute('aria-busy'));
        assert.equal(await library.locator('.folio-avatar-tile').count(),4);
        await page.evaluate(()=>host.avatarCancel=false);
        await library.getByRole('button',{name:'Delete image: Additional images 2',exact:true}).click();
        await page.waitForFunction(()=>host.avatarLibraries['char1.png'].list===null&&document.querySelectorAll('.folio-avatar-tile').length===3&&!document.querySelector('.folio-people-panel').hasAttribute('aria-busy'));
        await library.getByRole('button',{name:'Close',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('.folio-people-photo img')?.getAttribute('src')==='/characters/char1.png');
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('.folio-card[data-avatar="char1.png"] img.folio-portrait')?.getAttribute('src')===document.querySelector('.folio-card[data-avatar="char1.png"] img.folio-portrait')?.dataset.src);
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"]').waitFor();
        await page.waitForFunction(()=>document.querySelector('.folio-card[data-avatar="persona-b.png"] img.folio-portrait')?.getAttribute('src')?.endsWith('/a.png'));
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const persona=page.getByRole('dialog',{name:'Persona management',exact:true});
        await persona.locator('.folio-avatar-open').click();
        const personaLib=page.getByRole('dialog',{name:'Additional images',exact:true});
        await personaLib.getByRole('button',{name:'Set representative image: Original image',exact:true}).click();
        await page.waitForFunction(()=>host.avatarLibraries['persona:persona-b.png'].list===null&&!document.querySelector('.folio-people-panel').hasAttribute('aria-busy'));
        assert.equal(await page.evaluate(()=>host.activePersona),'persona-a.png');
        assert.ok(await page.evaluate(()=>host.avatarCalls.every(a=>a[0]!=='getCurrentImage'||a[2]==='list')));
        await page.evaluate(()=>{host.avatarLibraries['persona:persona-b.png'].list='a.png';host.emit('multi_avatar_changed',{key:'persona:persona-b.png'});});
        await page.waitForFunction(()=>document.querySelector('.folio-avatar-select[aria-pressed="true"]')?.getAttribute('aria-label')?.endsWith('1'));
        await page.evaluate(()=>{host.avatarFailure=true;});
        await personaLib.getByRole('button',{name:'Set representative image: Original image',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('.folio-people-status').classList.contains('is-error'));
        assert.equal(await page.evaluate(()=>host.avatarLibraries['persona:persona-b.png'].list),'a.png');
        assert.ok((await f.requests()).every(r=>!r.path.includes('/api/images/')));
    }finally{await f.close();}
});
test('incompatible Multi Avatar is optional and never called',async()=>{
    const f=await fixture();
    try{
        const {page}=f;
        await page.evaluate(()=>window.MultiAvatar={version:99,personaKey(){throw Error('must not call');}});
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        await page.getByRole('textbox',{name:'Persona description',exact:true}).waitFor();
        assert.equal(await page.locator('.folio-avatar-open').count(),0);
    }finally{await f.close();}
});
test('settings info disclosure preserves control coordinates and prompt is readable',async()=>{
    const f=await fixture({width:320});
    try{
        const {page}=f;
        const section=page.locator('[data-folio-people-settings]');
        await section.locator(':scope > summary').click();
        const info=section.locator('.folio-people-auto-settings .folio-people-setting-info');
        const before=await info.boundingBox();
        await info.click();
        assert.deepEqual(await info.boundingBox(),before);
        await info.click();
        await section.locator('[data-folio-translation="provider"]').selectOption('profile');
        const prompt=section.locator('[data-folio-translation="prompt"]');
        assert.equal(await prompt.inputValue(),'');
        assert.ok(await prompt.getAttribute('placeholder'));
        assert.equal(await section.locator('textarea').count(),1);
        const promptInfo=section.locator('.folio-people-prompt-setting .folio-people-setting-info');
        const reset=section.getByRole('button',{name:'Clear additional instructions',exact:true});
        await promptInfo.scrollIntoViewIfNeeded();
        const b1=await promptInfo.boundingBox(),b2=await reset.boundingBox();
        await promptInfo.click();
        assert.deepEqual(await promptInfo.boundingBox(),b1);
        assert.deepEqual(await reset.boundingBox(),b2);
    }finally{await f.close();}
});


test('reading translation with cosmetic differences completes normally, without a review warning',async()=>{
    const f=await fixture({settings:{peopleTranslation:{provider:'profile',profile:'test-profile',auto:false}}});
    try{
        const {page}=f;
        await page.evaluate(()=>{
            host.toastCalls=[];
            const toast=(type,message)=>{host.toastCalls.push({type,message});const n=document.createElement('div');document.body.append(n);return n;};
            window.toastr={info:m=>toast('info',m),success:m=>toast('success',m),warning:m=>toast('warning',m),error:m=>toast('error',m),clear:n=>n.remove()};
            host.ctx.powerUserSettings.persona_descriptions['persona-b.png'].description='Bob is **kind**.';
            host.persistedPower=structuredClone(host.ctx.powerUserSettings);
            host.ctx.ConnectionManagerRequestService={sendRequest:async()=>({content:'Bob is kind.'})};
        });
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        await page.getByRole('button',{name:'Translation',exact:true}).click();
        await page.waitForFunction(()=>host.toastCalls.some(t=>t.type==='success'&&t.message==='Persona sheet translation complete'));
        assert.ok(await page.evaluate(()=>Object.values(host.translationFiles)[0].fields.description.review.includes('punctuation')));
        assert.equal(await page.locator('.folio-people-field .folio-people-hint').innerText(),'');
        assert.deepEqual(await page.evaluate(()=>host.toastCalls.filter(t=>t.type==='warning'||t.type==='error')),[]);
        assert.equal(await page.getByRole('textbox',{name:'Persona description',exact:true}).inputValue(),'Bob is kind.');
    }finally{await f.close();}
});
test('reading content differences distinguish numeric inventory and cosmetic layout',async()=>{
    const {prepareLoreTranslation,finalizeLoreTranslation,readingContentDifferences}=await import('../people-translation.mjs');
    const original='Age: 21\nName: {{user}}';
    const plan=prepareLoreTranslation(original);
    const numeric=plan.anchors.find(a=>a.type==='number');
    assert.ok(numeric);
    const changed=plan.promptSource.replace(numeric.token,numeric.token.replace(':21',':99'));
    assert.notEqual(changed,plan.promptSource);
    const repaired=finalizeLoreTranslation(original,changed,'content',plan);
    assert.equal(repaired.text,original);
    assert.deepEqual(readingContentDifferences('Age: 21\n**Bob**','Bob\nAge: 21'),[]);
    assert.deepEqual(readingContentDifferences('Age: 21','Age: 99'),['numbers']);
    assert.deepEqual(readingContentDifferences('{{user}} knows Bob','Bob knows me'),['protected-tokens']);
});

test('bulk picker separates characters and personas, persists only selected translation fields, and skips existing translations',async()=>{
    const f=await fixture({width:320,count:3,settings:{peopleTranslation:{provider:'google',auto:false,sync:true}}});
    try{
        const {page}=f;
        const section=page.locator('[data-folio-people-settings]');
        await section.locator(':scope > summary').click();
        const charButton=section.locator('[data-folio-bulk-kind="char"]'),personaButton=section.locator('[data-folio-bulk-kind="persona"]');
        const status=section.locator('[data-folio-bulk-status]');
        await charButton.click();
        let dialog=page.locator('.folio-people-bulk-dialog');
        await dialog.waitFor();
        assert.equal(await dialog.getByRole('checkbox').count(),3);
        assert.equal(await dialog.getByRole('button',{name:'Translate missing fields',exact:true}).isDisabled(),true);
        await dialog.getByRole('button',{name:'Select all',exact:true}).click();
        assert.equal(await dialog.getByRole('checkbox',{checked:true}).count(),3);
        await dialog.getByRole('button',{name:'Deselect all',exact:true}).click();
        await dialog.getByRole('checkbox',{name:'Character 0',exact:true}).check();
        await dialog.getByRole('checkbox',{name:'Character 2',exact:true}).check();
        await page.evaluate(()=>{host.peopleCards['char0.png'].data.alternate_greetings=['Hello extra'];const translate=host.transformTranslation;host.transformTranslation=(text,lang)=>translate(text,lang).replace('KO Original description','캐릭터 설명');});
        await dialog.getByRole('button',{name:'Translate missing fields',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('[data-folio-bulk-status]').textContent.includes('Bulk translation complete')); assert.match(await status.innerText(),/Success 5/);
        assert.deepEqual(await page.evaluate(()=>Object.values(host.translationFiles).map(v=>v.id).sort()),['char0.png','char2.png']);
        assert.equal(await page.evaluate(()=>Object.values(host.translationFiles).find(v=>v.id==='char0.png').fields['greeting:0'].text),'KO Hello extra');
        assert.equal(await page.evaluate(()=>host.peopleCards['char0.png'].data.first_mes),'Hello char0.png');
        assert.equal((await f.requests()).filter(r=>r.path==='/api/characters/merge-attributes').length,0);
        const before=(await f.requests()).filter(r=>r.path==='/api/translate/google').length;
        await charButton.click();
        await dialog.getByRole('checkbox',{name:'Character 0',exact:true}).check();
        await dialog.getByRole('button',{name:'Translate missing fields',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('[data-folio-bulk-status]').textContent.includes('Skipped 3'));
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,before);
        await page.evaluate(()=>{const field=Object.values(host.translationFiles).find(v=>v.id==='char0.png').fields.description;field.pending=true;field.text='User edit';});
        await charButton.click();
        await dialog.getByRole('checkbox',{name:'Character 0',exact:true}).check();
        await dialog.getByRole('button',{name:'Retranslate all fields',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('[data-folio-bulk-status]').textContent.includes('Success 2')&&document.querySelector('[data-folio-bulk-status]').textContent.includes('Skipped 1'));
        assert.equal(await page.evaluate(()=>Object.values(host.translationFiles).find(v=>v.id==='char0.png').fields.description.text),'User edit');
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,before+2);
        await personaButton.click();
        assert.equal(await dialog.getByRole('checkbox').count(),2);
        await dialog.getByRole('checkbox',{name:'Bob',exact:true}).check();
        await dialog.getByRole('button',{name:'Translate missing fields',exact:true}).click();
        await page.waitForFunction(()=>Object.values(host.translationFiles).some(v=>v.id==='persona-b.png'&&v.fields.description.text==='KO Bob original'));
        await page.waitForFunction(()=>document.querySelector('[data-folio-bulk-status]').textContent.includes('Success 1'));
        assert.equal(await page.evaluate(()=>host.ctx.powerUserSettings.persona_descriptions['persona-b.png'].description),'Bob original');
        assert.ok((await status.innerText()).includes('Failed 0'));
        assert.deepEqual(await page.evaluate(()=>Object.values(host.translationFiles).map(v=>v.id).sort()),['char0.png','char2.png','persona-b.png']);
    }finally{await f.close();}
});
test('bulk cancel aborts the current AI request, keeps completed people, and never starts later targets',async()=>{
    const f=await fixture({count:2,settings:{peopleTranslation:{provider:'profile',profile:'test-profile',auto:false}}});
    try{
        const {page}=f;
        await page.evaluate(()=>{
            host.bulkCalls=[];
            host.ctx.ConnectionManagerRequestService={getSupportedProfiles:()=>[{id:'test-profile',name:'Test'}],sendRequest:async(...args)=>{
                host.bulkCalls.push(args);
                if(host.bulkCalls.length===1)return {content:'Translated Alice'};
                return new Promise(resolve=>{host.releaseBulk=resolve;});
            }};
        });
        const section=page.locator('[data-folio-people-settings]');
        await section.locator(':scope > summary').click();
        const personaButton=section.locator('[data-folio-bulk-kind="persona"]');
        await personaButton.click();
        const dialog=page.locator('.folio-people-bulk-dialog');
        await dialog.getByRole('button',{name:'Select all',exact:true}).click();
        await dialog.getByRole('button',{name:'Translate missing fields',exact:true}).click();
        await page.waitForFunction(()=>host.bulkCalls.length===2&&Object.values(host.translationFiles).some(v=>v.id==='persona-a.png'));
        assert.equal(await section.locator('[data-folio-bulk-kind="char"]').isDisabled(),true);
        await personaButton.click();
        await page.waitForFunction(()=>document.querySelector('[data-folio-bulk-status]').textContent.includes('Bulk translation cancelled'));
        assert.equal(await page.evaluate(()=>host.bulkCalls[1][3].signal.aborted),true);
        await page.evaluate(()=>host.releaseBulk({content:'Late response'}));
        assert.deepEqual(await page.evaluate(()=>Object.values(host.translationFiles).map(v=>v.id)),['persona-a.png']);
        assert.equal(await personaButton.isEnabled(),true);
        assert.equal(await section.locator('[data-folio-bulk-kind="char"]').isEnabled(),true);
    }finally{await f.close();}
});

test('management windows stay compact, character totals are distinct, and persona tokens only appear on the field',async()=>{
    const f=await fixture({width:393,count:2});
    try{
        const {page}=f;
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const dialog=page.locator('dialog.folio-people-management');
        await dialog.getByRole('textbox',{name:'Character description',exact:true}).waitFor();
        await page.waitForFunction(()=>document.querySelectorAll('.folio-people-token-summary .folio-people-token-item').length===2);
        assert.deepEqual(await dialog.locator('.folio-people-token-item>span').allTextContents(),['Character sheet','With greeting']);
        assert.ok((await dialog.locator('.folio-people-field-tokens').first().innerText()).endsWith('t'));
        const dimensions=await dialog.evaluate(d=>{
            const panel=d.querySelector('.folio-people-panel'),body=d.querySelector('.folio-people-body'),image=d.querySelector('.folio-people-photo img');
            return {height:panel.clientHeight,viewport:innerHeight,panelWidth:panel.clientWidth,photoWidth:image.clientWidth,photo:image.clientHeight,scroll:body.scrollHeight>body.clientHeight};
        });
        assert.ok(dimensions.height<=720&&dimensions.height<=dimensions.viewport*.85&&dimensions.photoWidth>=dimensions.panelWidth*.75&&dimensions.photoWidth<=370&&Math.abs(dimensions.photo-dimensions.photoWidth*1.5)<2&&dimensions.scroll,JSON.stringify(dimensions));
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        await dialog.getByRole('textbox',{name:'Persona description',exact:true}).waitFor();
        await page.waitForFunction(()=>document.querySelector('.folio-people-field-tokens')?.textContent.endsWith('t'));
        assert.equal(await dialog.locator('.folio-people-token-summary').count(),0);
        assert.equal(await dialog.locator('.folio-people-field-tokens').count(),1);
        const persona=await dialog.evaluate(d=>({height:d.querySelector('.folio-people-panel').clientHeight,photo:d.querySelector('.folio-people-photo img').clientHeight}));
        assert.equal(persona.height,dimensions.height);assert.equal(persona.photo,dimensions.photo);
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        const section=page.locator('[data-folio-people-settings]');
        await section.locator(':scope > summary').click();
        const buttons=section.locator('[data-folio-bulk-kind]');
        assert.equal(await buttons.count(),2);
        assert.deepEqual(await buttons.evaluateAll(nodes=>nodes.map(n=>n.className)),['menu_button','menu_button']);
        await buttons.first().click();
        const picker=page.locator('.folio-people-bulk-dialog');
        assert.equal(await picker.locator('button:not(.menu_button)').count(),1);
        const close=picker.getByRole('button',{name:'Close',exact:true});
        assert.equal(await close.locator('.fa-xmark').count(),1);
        assert.equal(await close.innerText(),'');
    }finally{await f.close();}
});

test('translation file writes reject a changed disk record, retain previous fields, and verify the saved content',async()=>{
    const f=await fixture({count:2});
    try{
        const result=await f.page.evaluate(async path=>{
            const core=await import(path);
            const id='persona-b.png',kind='persona',file=core.translationPath(kind,id);
            const field=text=>({source:'Bob original',text,baseline:text,sourceLanguage:'en',targetLanguage:'ko',pending:false});
            const empty=await core.loadTranslations(kind,id);
            const saved=await core.writeTranslations({...empty,fields:{description:field('first')}},empty);
            const second=await core.writeTranslations({...saved,fields:{description:field('second')}},saved);
            const uploads=()=>host.stats.requests.filter(r=>r.path==='/api/files/upload').length;
            const before=uploads();
            let conflict='';
            try{await core.writeTranslations({...saved,fields:{description:field('stale')}},saved);}catch(e){conflict=e.message;}
            const after=uploads(),kept=host.translationFiles[file].fields.description.text;
            const originalFetch=window.fetch;
            window.fetch=async (path,options)=>{
                if(path==='/api/files/upload')return {ok:true,json:async()=>({path:file})};
                return originalFetch(path,options);
            };
            let verify='';
            try{await core.writeTranslations({...second,fields:{description:field('not actually saved')}},second);}catch(e){verify=e.message;}
            window.fetch=originalFetch;
            return {file,conflict,before,after,kept,previous:second.previous.description.text,verify};
        },modulePath.replace('index.js','people-core.mjs'));
        assert.match(result.file,/^\/user\/files\/folio-people-Bob-[0-9a-f]{16}\.json$/);
        assert.equal(result.conflict,'error.conflict');assert.equal(result.before,result.after);
        assert.equal(result.kept,'second');assert.equal(result.previous,'first');assert.equal(result.verify,'error.verify');
    }finally{await f.close();}
});

test('single optional prompt preserves custom instructions, migrates stock defaults and removes duplicate request rules',async()=>{
    const core=await import('../people-core.mjs');
    const tr=await import('../people-translation.mjs');
    const legacyBlock=peopleCore.match(/const LEGACY_DETAILED_PEOPLE_STYLE = \[([\s\S]*?)\]\.join/);
    assert.ok(legacyBlock);
    const legacy=[...legacyBlock[1].matchAll(/^\s*'(.*)',?$/gm)].map(m=>m[1]).join('\n');
    assert.match(legacy,/Greetings, narration and dialogue/);
    assert.equal(core.normalizePeopleStyle(legacy),'');
    assert.equal(core.normalizePeopleStyle(legacy.replaceAll('\n','\r\n')),'');
    const custom=legacy+'\nUse my own character terminology.';
    assert.equal(core.normalizePeopleStyle(custom),custom);
    assert.equal(core.normalizePeopleStyle(undefined),'');
    const plain=tr.buildLoreTranslationPrompt({source:'Hello',targetLanguage:'ko',additionalInstructions:core.normalizePeopleStyle(legacy)});
    assert.match(plain,/banmal\/jondaetmal/);
    assert.match(plain,/nested negation/);
    assert.match(plain,/comic timing/);
    assert.match(plain,/Preserve macros/);
    assert.match(plain,/Return only one complete translation/);
    assert.doesNotMatch(plain,/Optional style and terminology preferences/);
    const batch=tr.buildLoreTranslationPrompt({source:'{"description":"Hello"}',targetLanguage:'ko',outputMode:'json',additionalInstructions:'Keep my custom names.'});
    assert.match(batch,/Keep my custom names\./);
    assert.match(batch,/Return ONLY one valid JSON object/);
    assert.doesNotMatch(batch,/Return only one complete translation/);
    const f=await fixture({width:393,settings:{peopleTranslation:{provider:'profile',prompt:'Keep my custom names.'}}});
    try{
        const {page}=f,section=page.locator('[data-folio-people-settings]');
        await section.locator(':scope > summary').click();
        const prompt=section.locator('[data-folio-translation="prompt"]');
        assert.equal(await prompt.inputValue(),'Keep my custom names.');
        assert.equal(await section.locator('textarea').count(),1);
        await page.addStyleTag({content:'body.movingUI ::-webkit-scrollbar-thumb:vertical{border-top:20px solid transparent}'});
        await page.evaluate(()=>document.body.classList.add('movingUI'));
        await prompt.fill(Array.from({length:50},(_,i)=>'Line '+i).join('\n'));
        await prompt.evaluate(n=>n.scrollTop=0);
        const scroll=await prompt.evaluate(n=>({top:n.scrollTop,full:n.scrollHeight,visible:n.clientHeight,border:getComputedStyle(n,'::-webkit-scrollbar-thumb:vertical').borderTopWidth}));
        assert.equal(scroll.top,0);assert.ok(scroll.full>scroll.visible);
        const matchingRule=await page.evaluate(()=>Array.from(document.styleSheets).flatMap(s=>{try{return Array.from(s.cssRules)}catch{return []}}).find(r=>r.selectorText?.includes('body.movingUI .folio-settings textarea::-webkit-scrollbar-thumb:vertical'))?.style.borderTopWidth);
        assert.equal(matchingRule,'2px');
        await section.getByRole('button',{name:'Clear additional instructions',exact:true}).click();
        assert.equal(await prompt.inputValue(),'');
    }finally{await f.close();}
});
test('bulk settings buttons use native theme and keep the two icons horizontally aligned',async()=>{
    const f=await fixture({width:493});
    try{
        const {page}=f;
        await page.addStyleTag({content:'.menu_button{background-color:rgb(31, 42, 53);border:1px solid rgb(12, 23, 34);border-radius:5px;padding:3px 5px;width:min-content;margin:5px 0;display:flex;align-items:center;justify-content:center;text-align:center} .fa-solid{display:inline-block;width:1em;line-height:1}'});
        const section=page.locator('[data-folio-people-settings]');
        await section.locator(':scope > summary').click();
        const buttons=section.locator('[data-folio-bulk-kind]');
        const data=await buttons.evaluateAll(nodes=>nodes.map(n=>{
            const box=n.getBoundingClientRect(),icon=n.querySelector('i'),i=icon.getBoundingClientRect(),t=n.querySelector('span').getBoundingClientRect(),s=getComputedStyle(n);
            return {x:box.x,y:box.y,width:box.width,iconX:i.x,iconRight:i.right,iconY:i.y,iconHeight:i.height,textX:t.x,textY:t.y,textHeight:t.height,icon:icon.className,direction:s.flexDirection,background:s.backgroundColor,border:s.borderTopColor};
        }));
        assert.ok(data[0].width>142&&Math.abs(data[0].y-data[1].y)<1&&data[0].x<data[1].x,JSON.stringify(data));
        for(const b of data){
            assert.ok(b.iconRight<=b.textX+1&&Math.abs(b.iconY+b.iconHeight/2-b.textY-b.textHeight/2)<2,JSON.stringify(b));
            assert.equal(b.direction,'row');assert.equal(b.background,'rgb(31, 42, 53)');assert.equal(b.border,'rgb(12, 23, 34)');
        }
        assert.match(data[0].icon,/fa-chess-knight/);assert.match(data[1].icon,/fa-chess-rook/);
    }finally{await f.close();}
});

test('ordinary inactive rename uses only the native mutation, never reloads or refetches chats, and keeps native event',async()=>{
    const f=await fixture({files:{'char1.png':['old','other']},settings:{pinnedChatsByAvatar:{'char1.png':['old']}}});
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        await f.page.evaluate(()=>host.nextName='Renamed');
        const row=f.page.locator('.folio-chat-item').filter({has:f.page.locator('.folio-chat-title[title="old"]')});
        await row.hover();await row.locator('.folio-chat-rename').click();
        await f.page.waitForFunction(()=>document.querySelector('.folio-chat-title[title="Renamed"]'));
        assert.deepEqual(await f.page.evaluate(()=>host.stats.fastRenames),[{is_group:false,avatar_url:'char1.png',original_file:'old.jsonl',renamed_file:'Renamed.jsonl'}]);
        assert.deepEqual((await f.requests()).filter(r=>['/api/characters/chats','/api/files/sanitize-filename','/api/chats/rename'].includes(r.path)).map(r=>r.path),['/api/characters/chats','/api/chats/rename']);
        assert.equal(await f.page.evaluate(()=>host.stats.reloads),0);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.renames),[]);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.remoteRenames),[]);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.renameEvents.map(x=>[x.avatarId,x.oldFileName,x.newFileName])),[['char1.png','old.jsonl','Renamed.jsonl']]);
        assert.equal(await f.page.locator('.folio-chat-row.is-pinned .folio-chat-title').textContent(),'Renamed');
    }finally{await f.close();}
});

test('open chat rename retains native lifecycle and only rereads if success event is missing',async()=>{
    const f=await fixture({files:{'char1.png':['old','other']},settings:{pinnedChatsByAvatar:{'char1.png':['old']}}});
    try{
        await f.page.evaluate(()=>{host.ctx.characterId=1;host.ctx.characters[1].chat='old';host.setChatId('old');});
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        for(const [from,to,omit] of [['old','renamed',false],['renamed','again',true]]){
            await f.page.evaluate(({to,omit})=>{host.nextName=to;host.suppressRenameEvent=omit;},{to,omit});
            const row=f.page.locator('.folio-chat-item').filter({has:f.page.locator('.folio-chat-title[title="'+from+'"]')});
            await row.hover();await row.locator('.folio-chat-rename').click();
            await f.page.waitForFunction(to=>Array.from(document.querySelectorAll('.folio-chat-title')).some(x=>x.title===to),to);
            assert.equal(await f.page.locator('.folio-chat-row.is-pinned .folio-chat-title').textContent(),to);
            assert.equal(await f.page.evaluate(()=>host.ctx.getCurrentChatId()),to);
        }
        assert.equal(await f.page.evaluate(()=>host.stats.reloads),2);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.fastRenames),[]);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.remoteRenames),[]);
        assert.equal((await f.requests()).filter(x=>x.path==='/api/characters/chats').length,2);
    }finally{await f.close();}
});

test('cached rename list never overrides a destination that appeared on server later',async()=>{
    const f=await fixture({files:{'char1.png':['old','other']},settings:{pinnedChatsByAvatar:{'char1.png':['old']}}});
    try{
        await f.select('char1.png');
        await f.page.waitForSelector('.folio-chat-row');
        await f.page.evaluate(()=>{host.ids('char1.png').push('collision');host.nextName='collision';});
        const row=f.page.locator('.folio-chat-item').filter({has:f.page.locator('.folio-chat-title[title="old"]')});
        await row.hover();await row.locator('.folio-chat-rename').click();
        await f.page.waitForFunction(()=>host.stats.notices.length===1);
        assert.deepEqual(await f.page.evaluate(()=>host.ids('char1.png')),['old','other','collision']);
        assert.equal(await row.locator('.is-pinned').count(),1);
        assert.deepEqual(await f.page.evaluate(()=>host.stats.renameEvents),[]);
        assert.equal(await f.page.evaluate(()=>host.stats.reloads),0);
    }finally{await f.close();}
});

test('management opens portrait immediately and source does not wait for translation metadata',async()=>{
    const f=await fixture();
    try{
        const {page}=f;
        await page.evaluate(()=>{
            const fetch=window.fetch;
            host.openReads=[];
            window.fetch=(path,options)=>{
                if(path==='/api/characters/get'||path==='/api/files/list'){
                    return new Promise(resolve=>host.openReads.push({path,signal:options?.signal,release:()=>resolve(fetch(path,options))}));
                }
                return fetch(path,options);
            };
        });
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const dialog=page.getByRole('dialog',{name:'Character management'});
        await dialog.locator('.folio-people-photo img').waitFor();
        await page.waitForFunction(()=>host.openReads.length===2);
        assert.deepEqual(await page.evaluate(()=>host.openReads.map(x=>x.path).sort()),['/api/characters/get','/api/files/list']);
        assert.equal(await dialog.locator('textarea').count(),0);
        await page.evaluate(()=>host.openReads.find(x=>x.path==='/api/characters/get').release());
        const field=dialog.getByRole('textbox',{name:'Character description',exact:true});
        await field.waitFor();
        assert.equal(await field.inputValue(),'Original description char1.png');
        assert.equal(await dialog.locator('.folio-people-status').innerText(),'Loading saved translation…');
        await page.evaluate(()=>host.openReads.find(x=>x.path==='/api/files/list').release());
        await page.waitForFunction(()=>document.querySelector('.folio-people-status')?.textContent==='Saved');
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,0);
    }finally{await f.close();}
});

test('late saved translation never replaces original text after user starts editing',async()=>{
    const f=await fixture();
    try{
        const {page}=f;
        await page.evaluate(async path=>{
            const core=await import(path);
            const id='persona-b.png',source='Bob original';
            host.translationFiles[core.translationPath('persona',id)]={version:1,kind:'persona',id,fields:{description:{source,text:'KO Bob original',baseline:'KO Bob original',sourceLanguage:'en',targetLanguage:'ko',pending:false}}};
            const fetch=window.fetch;
            window.fetch=(path,options)=>{
                if(path==='/api/files/list'&&!host.releaseLateTranslation)return new Promise(resolve=>host.releaseLateTranslation=()=>resolve(fetch(path,options)));
                return fetch(path,options);
            };
        },modulePath.replace('index.js','people-core.mjs'));
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const dialog=page.getByRole('dialog',{name:'Persona management'});
        const field=dialog.getByRole('textbox',{name:'Persona description',exact:true});
        await field.waitFor();
        assert.equal(await field.inputValue(),'Bob original');
        await field.fill('My unsaved original edit');
        await page.evaluate(()=>host.releaseLateTranslation());
        await f.tick();await f.tick();
        assert.equal(await field.inputValue(),'My unsaved original edit');
        assert.equal(await dialog.getByRole('button',{name:'Translation',exact:true}).count(),1);
        assert.equal(await page.evaluate(()=>host.persistedPower.persona_descriptions['persona-b.png'].description),'Bob original');
        assert.equal((await f.requests()).filter(r=>r.path==='/api/translate/google').length,0);
    }finally{await f.close();}
});

test('full host card opens without a duplicate read and write verifies through one host refresh',async()=>{
    const f=await fixture({settings:{peopleTranslation:{show:false,forward:false}}});
    try{
        const {page}=f;
        await page.evaluate(()=>{const raw=structuredClone(host.peopleCards['char1.png']);host.ctx.characters[1]={...raw,json_data:JSON.stringify(raw.data)};});
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const field=page.getByRole('textbox',{name:'Character description',exact:true});
        await field.waitFor();
        assert.equal(await field.inputValue(),'Original description char1.png');
        assert.equal((await f.requests()).filter(r=>r.path==='/api/characters/get').length,0);
        await field.fill('Verified new description');
        await page.getByRole('textbox',{name:'First message',exact:true}).focus();
        await page.waitForFunction(()=>host.peopleCards['char1.png'].data.description==='Verified new description'&&document.querySelector('.folio-people-status')?.textContent==='Saved');
        const reads=(await f.requests()).filter(r=>r.path==='/api/characters/get');
        assert.equal(reads.length,2,'one preflight, one authoritative host refresh');
        assert.equal(await page.evaluate(()=>host.ctx.characters[1].data.description),'Verified new description');
    }finally{await f.close();}
});

test('token counting prioritizes description and greeting, supports cancellation and does not repeat identical text',async()=>{
    const core=await import('../people-core.mjs');
    const pending=[],seen=[],progress=[];
    const controller=new AbortController();
    const result=core.countPersonTokens({name:'A',description:'desc',first_mes:'hello',personality:'personality'},'char',{
        signal:controller.signal,
        counter:value=>new Promise(resolve=>{seen.push(value);pending.push(()=>resolve(value.length));}),
        onField:(key,n)=>progress.push([key,n])
    });
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(seen,['desc','hello']);
    pending[0]();
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(progress[0],['description',4]);
    controller.abort();pending.slice(1).forEach(release=>release());
    await assert.rejects(result,/error.cancelled/);
    assert.deepEqual(seen,['desc','hello','A']);
    let calls=0;const cache=new Map();
    const counter=async value=>{calls++;return value.length;};
    const person={name:'A',description:'same',first_mes:'same'};
    const first=await core.countPersonTokens(person,'char',{counter,cache});
    const second=await core.countPersonTokens(person,'char',{counter,cache});
    assert.equal(calls,2);assert.deepEqual(first,second);
});

test('resume of the exact open chat does not issue an extra list request',async()=>{
    const f=await fixture();
    try{
        const {page}=f;
        await page.evaluate(()=>{host.ctx.characterId=0;host.setChatId(host.ctx.characters[0].chat);});
        await page.locator('[data-avatar="char0.png"] .folio-resume').click();
        await f.tick();
        assert.equal((await f.requests()).filter(r=>r.path==='/api/characters/chats').length,0);
        assert.deepEqual(await page.evaluate(()=>host.stats.selections),[]);
        assert.deepEqual(await page.evaluate(()=>host.stats.opened),[]);
    }finally{await f.close();}
});

test('persona prompt placement and depth save without refetching the native avatar list',async()=>{
    const f=await fixture({settings:{peopleTranslation:{show:false}}});
    try{
        const result=await f.page.evaluate(async path=>{
            const core=await import(path);
            const id='persona-b.png';
            let initial=await core.readPerson('persona',id);
            initial=await core.savePerson('persona',id,initial,{position:2});
            initial=await core.savePerson('persona',id,initial,{depth:4});
            const afterSettings=host.stats.avatarRefreshes;
            initial=await core.savePerson('persona',id,initial,{description:'Edited description'});
            return {afterSettings,afterDescription:host.stats.avatarRefreshes,saved:host.persistedPower.persona_descriptions[id]};
        },modulePath.replace('index.js','people-core.mjs'));
        assert.equal(result.afterSettings,0);
        assert.equal(result.afterDescription,1);
        assert.equal(result.saved.position,2);
        assert.equal(result.saved.depth,4);
        assert.equal(result.saved.description,'Edited description');
    }finally{await f.close();}
});
test('opening the additional images manager reuses the pending and loaded library',async()=>{
    const f=await fixture({width:493,count:3});
    try{
        const {page}=f;
        await installMultiAvatar(page);
        await page.evaluate(()=>{
            const read=window.MultiAvatar.getImages.bind(window.MultiAvatar);
            window.MultiAvatar.getImages=async key=>{
                const result=await read(key);
                if(key==='char1.png'&&!host.releaseAvatarRead)await new Promise(resolve=>host.releaseAvatarRead=resolve);
                return result;
            };
        });
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const dialog=page.getByRole('dialog',{name:'Character management',exact:true});
        await page.waitForFunction(()=>typeof host.releaseAvatarRead==='function');
        await dialog.locator('.folio-avatar-open').click();
        const library=page.getByRole('dialog',{name:'Additional images',exact:true});
        await library.waitFor();
        assert.equal(await page.evaluate(()=>host.avatarCalls.filter(a=>a[0]==='getImages'&&a[1]==='char1.png').length),1);
        await page.evaluate(()=>host.releaseAvatarRead());
        await library.locator('.folio-avatar-tile').nth(2).waitFor();
        await library.getByRole('button',{name:'Close',exact:true}).click();
        await dialog.locator('.folio-avatar-open').click();
        await library.locator('.folio-avatar-tile').nth(2).waitFor();
        assert.equal(await page.evaluate(()=>host.avatarCalls.filter(a=>a[0]==='getImages'&&a[1]==='char1.png').length),1);
    }finally{await f.close();}
});

test('replacement avatar invalidates the original portrait immediately without revisiting the shelf',async()=>{
    const f=await fixture({width:493,count:3,settings:{imageQuality:'low',peopleTranslation:{show:false}}});
    try{
        const {page}=f;
        const card=page.locator('.folio-card[data-avatar="char1.png"]');
        await page.waitForFunction(()=>document.querySelector('.folio-card[data-avatar="char1.png"] img.folio-portrait')?.dataset.folioLoaded==='true');
        const old=await card.locator('img.folio-portrait').getAttribute('src');
        await card.locator('.folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const dialog=page.getByRole('dialog',{name:'Character management',exact:true});
        await dialog.getByRole('textbox',{name:'Character description',exact:true}).waitFor();
        await dialog.locator('input[type=file][accept="image/*"]').setInputFiles({name:'new.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aUZwAAAAASUVORK5CYII=','base64')});
        await page.waitForFunction(()=>document.querySelector('.folio-people-photo img')?.getAttribute('src')?.includes('folio='));
        await page.waitForFunction(()=>document.querySelector('.folio-card[data-avatar="char1.png"] img.folio-portrait')?.getAttribute('src')?.includes('folio='));
        const updated=await card.locator('img.folio-portrait').getAttribute('src');
        assert.notEqual(updated,old);
        const newVersion=await dialog.locator('.folio-people-photo img').evaluate(img=>new URL(img.src).searchParams.get('folio'));
        assert.equal(new URL(updated,'http://folio.test').searchParams.get('folio'),newVersion);
        await dialog.getByRole('button',{name:'Close',exact:true}).click();
        await card.locator('.folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        await dialog.getByRole('textbox',{name:'Character description',exact:true}).waitFor();
        assert.equal(await dialog.locator('.folio-people-photo img').evaluate(img=>new URL(img.src).searchParams.get('folio')),newVersion);
        assert.equal((await f.requests()).filter(r=>r.path==='/api/characters/edit-avatar').length,1);
    }finally{await f.close();}
});
test('image manager updates the shelf directly from the confirmed representative even without a change event',async()=>{
    const f=await fixture({width:493,count:3});
    try{
        const {page}=f;
        await installMultiAvatar(page);
        await page.waitForFunction(()=>document.querySelector('.folio-card[data-avatar="char1.png"] img.folio-portrait')?.getAttribute('src')?.endsWith('/a.png'));
        await page.evaluate(()=>{
            window.MultiAvatar.setListImage=async(key,file)=>{host.avatarLibraries[key].list=file;};
        });
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const dialog=page.getByRole('dialog',{name:'Character management',exact:true});
        await dialog.locator('.folio-avatar-open').click();
        const library=page.getByRole('dialog',{name:'Additional images',exact:true});
        await library.getByRole('button',{name:'Set representative image: Additional images 2',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('.folio-people-photo img')?.getAttribute('src')?.endsWith('/b.png')&&document.querySelector('.folio-card[data-avatar="char1.png"] img.folio-portrait')?.getAttribute('src')?.endsWith('/b.png'));
        assert.equal(await library.locator('.folio-avatar-select[aria-pressed="true"]').getAttribute('aria-label'),'Set representative image: Additional images 2');
    }finally{await f.close();}
});

test('ordinary AI sheet translation sends all fields once and preserves returned fields without resending missing IDs',async()=>{
    const {translatePeopleFieldBatch}=await import('../people-translation.mjs');
    const entries=[{key:'description',source:'The traveler is quiet.'},{key:'first_mes',source:'Welcome home.'},{key:'personality',source:'Cautious and loyal.'}];
    const translated={description:'여행자는 조용하다.',first_mes:'집에 온 것을 환영해.',personality:'신중하고 충실하다.'};
    const sent=[],done=[];
    const run=async omit=>{
        sent.length=0;done.length=0;
        return translatePeopleFieldBatch(entries,{
            request:async prompt=>{
                const ids=Object.keys(JSON.parse(prompt.split('=== SOURCE JSON ===\n').at(-1)));
                sent.push(ids);
                return {text:JSON.stringify(Object.fromEntries(ids.filter(id=>!omit||sent.length!==1||id==='description').map(id=>[id,translated[id]]))),truncated:false};
            },
            fallback:async(key)=>{throw Error('Unexpected individual request: '+key);},
            onResult:(key,text)=>done.push([key,text]),
        });
    };
    assert.equal((await run(false)).completed,3);
    assert.deepEqual(sent,[['description','first_mes','personality']]);
    const partial=await run(true);
    assert.equal(partial.completed,1);
    assert.deepEqual(partial.failed.map(x=>x.key),['first_mes','personality']);
    assert.deepEqual(sent,[['description','first_mes','personality']]);
    assert.deepEqual(done,[['description',translated.description]]);
});

test('raw provider length stop retains the clipped field and completed siblings without replay',async()=>{
    const f=await fixture();
    try{
        const result=await f.page.evaluate(async path=>{
            const core=await import(path);
            const en='The traveler carefully walks along the familiar road toward the village.';
            const ko='여행자는 익숙한 길을 따라 마을로 조심스럽게 걸어간다.';
            const source=Array(8).fill(en).join('\n\n');
            const calls=[],done={},failed=[];
            host.ctx.ConnectionManagerRequestService={sendRequest:async(id,prompt,tokens,options)=>{
                calls.push({prompt,tokens,extractData:options.extractData});
                if(calls.length===1)return {choices:[{finish_reason:'length',message:{content:'{"description":"조용한 여행자.","first_mes":"일부 번역'}}]};
                const part=prompt.split('=== SOURCE TEXT ===\n').at(-1);
                return {choices:[{finish_reason:'stop',message:{content:part.replaceAll(en,ko)}}]};
            }};
            const cfg={provider:'profile',profile:'test-profile',source:'en',target:'ko',tokens:8192,prompt:''};
            const result=await core.translateFields([{key:'description',source:'A quiet traveler.'},{key:'first_mes',source}], 'ko',cfg,new AbortController().signal,{
                onResult:(key,text,review)=>done[key]={text,review},
                onFailure:(key,error)=>failed.push([key,error.message])
            });
            return {calls: calls.map((call,i)=>({tokens:call.tokens,extractData:call.extractData,body:call.prompt.split(i===0?'=== SOURCE JSON ===\n':'=== SOURCE TEXT ===\n').at(-1)})),
                done,failed,completed:result.completed,source,expected:source.replaceAll(en,ko)};
        },modulePath.replace('index.js','people-core.mjs'));
        assert.equal(result.completed,2);
        assert.deepEqual(result.failed,[]);
        assert.equal(result.done.description.text,'조용한 여행자.');
        assert.equal(result.done.first_mes.text,'일부 번역');
        assert.ok(result.done.first_mes.review.includes('truncated'));
        assert.deepEqual(Object.keys(JSON.parse(result.calls[0].body)),['description','first_mes']);
        assert.equal(result.calls.length,1);
        assert.ok(result.calls.every(c=>c.tokens===8192&&c.extractData===false));
    }finally{await f.close();}
});

test('a long single field is split before sending and never repeated',async()=>{
    const f=await fixture();
    try{
        const result=await f.page.evaluate(async path=>{
            const core=await import(path);
            const en='The traveler carefully walks along the familiar road toward the village.';
            const ko='여행자는 익숙한 길을 따라 마을로 조심스럽게 걸어간다.';
            const source=Array(85).fill(en).join('\n\n'),calls=[],review=[];
            host.ctx.ConnectionManagerRequestService={sendRequest:async(id,prompt)=>{
                const part=prompt.split('=== SOURCE TEXT ===\n').at(-1);calls.push(part);

                return {choices:[{finish_reason:'stop',message:{content:part.replaceAll(en,ko)}}]};
            }};
            const cfg={provider:'profile',profile:'test-profile',source:'en',target:'ko',tokens:4096,prompt:''};
            const text=await core.translateText(source,'ko',cfg,new AbortController().signal,{fieldKey:'description',onReview:issues=>review.push(...issues)});
            return {text,source,expected:source.replaceAll(en,ko),calls,review};
        },modulePath.replace('index.js','people-core.mjs'));
        assert.equal(result.text,result.expected);
        const {splitLongLoreSource}=await import('../people-translation.mjs');
        const parts=splitLongLoreSource(result.source,Math.floor(4096*1.15));
        assert.ok(parts.length>1);
        assert.equal(parts.join(''),result.source);
        assert.deepEqual(result.calls,parts);
        assert.ok(!result.review.includes('truncated'));
    }finally{await f.close();}
});

test('malformed JSON without a length stop keeps the decodable prefix, and transport failure does not fan out',async()=>{
    const {translatePeopleFieldBatch}=await import('../people-translation.mjs');
    const entries=[{key:'description',source:'The traveler is quiet.'},{key:'first_mes',source:'Welcome home.'}];
    const recover=[],done=[];
    const result=await translatePeopleFieldBatch(entries,{
        request:async()=>({text:'{"description":"여행자는 조용하다.","first_mes":"어서',truncated:false}),
        fallback:async(key,source,options)=>{recover.push({key,source,lengthLimited:options.lengthLimited});return {text:'어서 와.',review:[]};},
        onResult:(key,text)=>done.push([key,text]),
    });
    assert.equal(result.completed,2);
    assert.deepEqual(recover,[]);
    assert.deepEqual(done,[['description','여행자는 조용하다.'],['first_mes','어서']]);
    let calls=0;
    const failed=await translatePeopleFieldBatch(entries,{
        request:async()=>{calls++;throw Error('error.request');},
        fallback:async()=>{throw Error('Unexpected fallback');},
    });
    assert.equal(calls,1);assert.equal(failed.failed.length,2);
});

test('length stop keeps readable partial output without a second generation',async()=>{
    const {translateReadingField}=await import('../people-translation.mjs');
    const source=Array(8).fill('The traveler carefully walks along the familiar road toward the village.').join('\n\n');
    const calls=[];
    const result=await translateReadingField({source,request:async prompt=>{
        calls.push(prompt);
        if(calls.length===1)return {text:'여행자는 익숙한 길을 따라',truncated:true};
        throw Error('error.request');
    }});
    assert.equal(calls.length,1);
    assert.match(result.text,/여행자는 익숙한 길을 따라/);
    assert.ok(result.review.includes('truncated'));
});

test('a saved incomplete translation is retried by the normal missing-fields action and completed or pending records stay untouched',async()=>{
    const f=await fixture({settings:{peopleTranslation:{provider:'profile',profile:'test-profile',auto:false}}});
    try{
        const result=await f.page.evaluate(async path=>{
            const core=await import(path);
            const id='char1.png',kind='char';
            const card=host.peopleCards[id].data;
            card.description='A quiet traveler.';
            card.first_mes='Welcome home.';
            card.personality='Cautious and loyal.';
            const cfg={provider:'profile',profile:'test-profile',source:'en',target:'ko',tokens:8192,prompt:''};
            const field=(source,text,review=[],pending=false)=>({source,text,baseline:text,sourceLanguage:'en',targetLanguage:'ko',pending,review});
            const file=core.translationPath(kind,id);
            host.translationFiles[file]={version:1,kind,id,fields:{
                description:field(card.description,'조용한 여행자.'),
                first_mes:field(card.first_mes,'어서',['truncated']),
                personality:field(card.personality,'신중하고 충실함.',[],true)
            }};
            const calls=[];
            host.ctx.ConnectionManagerRequestService={sendRequest:async(id,prompt)=>{
                calls.push(prompt.split('=== SOURCE TEXT ===\n').at(-1));
                return {choices:[{finish_reason:'stop',message:{content:'집에 온 것을 환영해.'}}]};
            }};
            const result=await core.translatePersonBulk(kind,id,'missing',cfg,new AbortController().signal);
            return {calls,result,record:host.translationFiles[file],original:host.peopleCards[id].data};
        },modulePath.replace('index.js','people-core.mjs'));
        assert.deepEqual(result.calls,['Welcome home.']);
        assert.deepEqual(result.result,{succeeded:1,partial:0,failed:0,skipped:2});
        assert.equal(result.record.fields.description.text,'조용한 여행자.');
        assert.equal(result.record.fields.personality.pending,true);
        assert.equal(result.record.fields.first_mes.text,'집에 온 것을 환영해.');
        assert.ok(!result.record.fields.first_mes.review.includes('truncated'));
        assert.equal(result.original.first_mes,'Welcome home.');
    }finally{await f.close();}
});

test('named English dates and Korean or ISO dates compare by calendar value',async()=>{
    const {readingNumberDifferences,readingContentDifferences,checkLoreTranslation}=await import('../people-translation.mjs');
    for(const source of ['December 20, 2001','Dec. 20th, 2001','20 December 2001','20th Dec. 2001','December 20 2001']){
        for(const target of ['2001년 12월 20일','2001-12-20','2001.12.20']){
            assert.deepEqual(readingNumberDifferences(source,target),{missing:[],extra:[]});
            assert.ok(!readingContentDifferences(source,target).includes('numbers'));
            assert.ok(!checkLoreTranslation(source,target).issues.includes('numbers'));
        }
    }
    assert.deepEqual(readingNumberDifferences('Born: December 20, 2001; age 25','출생: 2001년 12월 21일; 25세'),{missing:['date:2001:12:20'],extra:['date:2001:12:21']});
    assert.ok(readingContentDifferences('December 20, 2001','2002년 12월 20일').includes('numbers'));
    assert.ok(readingContentDifferences('February 29, 2001','2001년 2월 28일').includes('numbers'));
    assert.ok(readingContentDifferences('Age: 21','나이: 99').includes('numbers'));
    assert.ok(readingContentDifferences('December 20, 2001; December 20, 2001','2001년 12월 20일; 2001년 12월 21일').includes('numbers'));
});

test('persona tag help is removed and prompt-position help keeps its original control row',async()=>{
    const f=await fixture({width:393,count:3,settings:{peopleTranslation:{show:false}}});
    try{
        const {page}=f;
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const dialog=page.getByRole('dialog',{name:'Persona management',exact:true});
        await dialog.getByRole('textbox',{name:'Persona description',exact:true}).waitFor();
        assert.equal(await dialog.locator('.folio-people-tag-section .folio-people-setting-help').count(),0);
        assert.equal(await dialog.locator('.folio-people-tag-toggle').count(),1);
        const section=dialog.locator('.folio-people-position');
        const info=section.getByRole('button',{name:'About prompt position',exact:true});
        const help=section.locator('.folio-people-position-explanation');
        const readGeometry=()=>section.evaluate(el=>{
            const origin=el.getBoundingClientRect();
            const read=selector=>{const r=el.querySelector(selector).getBoundingClientRect();return {x:r.x-origin.x,y:r.y-origin.y,w:r.width,h:r.height};};
            return {title:read('.folio-people-position-heading>strong'),icon:read('.folio-people-position-info'),select:read(':scope>select'),help:read('.folio-people-position-explanation'),width:origin.width};
        });
        for(const width of [320,393,1000]){
            await page.setViewportSize({width,height:850});
            await info.scrollIntoViewIfNeeded();
            const before=await readGeometry();
            assert.equal(await help.isVisible(),false);
            await info.click();
            assert.equal(await info.getAttribute('aria-expanded'),'true');
            assert.equal(await help.isVisible(),true);
            const after=await readGeometry();
            for(const key of ['title','icon','select'])for(const prop of ['x','y','w','h']){
                assert.ok(Math.abs(before[key][prop]-after[key][prop])<1.1,JSON.stringify({width,key,prop,before,after}));
            }
            assert.ok(after.help.y>=after.select.y+after.select.h-1);
            assert.ok(Math.abs(after.help.w-after.width)<2);
            await info.click();
            assert.equal(await help.isVisible(),false);
            assert.equal(await info.getAttribute('aria-expanded'),'false');
        }
        assert.deepEqual((await f.requests()).filter(r=>r.path.includes('/api/translate')||r.path==='/api/settings/get'),[]);
    }finally{await f.close();}
});

test('metadata outside a character sheet and key case do not cause another request',async()=>{
    const {translatePeopleFieldBatch}=await import('../people-translation.mjs');
    let calls=0;
    const result=await translatePeopleFieldBatch([{key:'description',source:'A courier.'},{key:'first_mes',source:'Hello.'}],{
        request:async()=>{calls++;return 'Answer {note} <think>{"description":"wrong"}</think> {"Description":"배달부","FIRST_MES":"안녕."}';},
        fallback:async()=>{throw Error('unexpected');},
    });
    assert.equal(calls,1);assert.equal(result.completed,2);
});

for(const width of [390,1000])test('lorebook connections keep main and native auxiliary settings independent at '+width+'px',async()=>{
    const f=await fixture({width});
    try{
        const {page}=f;
        await page.evaluate(()=>{
            host.worldInfo.charLore=[{name:'char1',extraBooks:['Book 0','Book 1','Book 2']},{name:'char2',extraBooks:['World B']}];
            host.worldInfo.globalSelect=['World A'];
            host.persistedWorld=structuredClone(host.worldInfo);
        });
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const parent=page.getByRole('dialog',{name:'Character management',exact:true});
        await parent.locator('.folio-people-lore-count').filter({hasText:'3'}).waitFor();
        await parent.getByRole('button',{name:'Linked lorebooks',exact:true}).click();
        const child=page.getByRole('dialog',{name:'Lorebook connection',exact:true});
        await child.getByText('Total 3',{exact:true}).waitFor();
        assert.equal(await child.getByText('Not linked',{exact:true}).count(),1);
        assert.equal(await child.locator('.fa-book-open').count(),2);
        assert.equal(await child.locator('.folio-people-lore-row .fa-book-open').count(),0);
        assert.equal(await child.locator('.folio-people-lore-row .fa-xmark').count(),3);
        assert.ok(await child.locator('.folio-people-lore-row').evaluateAll(rows=>rows.every(row=>{const r=row.getBoundingClientRect(),name=row.querySelector('.folio-people-link-name').getBoundingClientRect();return name.left-r.left<12;})));
        const main=child.getByRole('button',{name:'Not linked',exact:true});
        const panelRect=()=>page.locator('dialog[aria-label="Lorebook connection"] > section.is-lore').boundingBox();
        const originalRect=await panelRect();
        assert.equal(await child.getByRole('button',{name:'Choose',exact:true}).count(),0);
        await main.click();
        const dropdown=child.locator('.folio-people-lore-dropdown');
        await dropdown.waitFor();
        assert.deepEqual(await panelRect(),originalRect);
        assert.equal(await main.getAttribute('aria-expanded'),'true');
        assert.ok(await dropdown.evaluate(root=>{const r=root.getBoundingClientRect(),a=document.querySelector('.folio-people-lore-main-row').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&Math.abs(r.width-a.width)<2&&Math.abs(r.left-a.left)<2&&(Math.abs(r.top-a.bottom)<=5||Math.abs(r.bottom-a.top)<=5);}));
        await page.keyboard.press('Escape');
        await dropdown.waitFor({state:'detached'});
        assert.equal(await main.getAttribute('aria-expanded'),'false');
        await main.click();
        await child.getByRole('heading',{name:'Lorebook connection',exact:true}).click();
        await dropdown.waitFor({state:'detached'});
        assert.deepEqual(await panelRect(),originalRect);
        await main.click();
        await child.getByRole('searchbox').fill('World A');
        await child.getByRole('button',{name:'World A',exact:true}).click();
        await child.getByText('Total 4',{exact:true}).waitFor();
        assert.deepEqual(await page.evaluate(()=>host.persistedWorld.charLore[0].extraBooks),['Book 0','Book 1','Book 2']);
        await dropdown.waitFor({state:'detached'});
        const selectedMain=child.getByRole('button',{name:'World A',exact:true});
        await selectedMain.click();
        await dropdown.waitFor();
        await page.keyboard.press('Escape');
        await dropdown.waitFor({state:'detached'});
        await child.getByRole('button',{name:'Unlink: World A',exact:true}).click();
        await child.getByText('Total 3',{exact:true}).waitFor();
        const beforeExtraRect=await panelRect();
        const add=child.getByRole('button',{name:'Add',exact:true});
        await add.click();
        const extraPicker=page.getByRole('dialog',{name:'Additional lorebooks',exact:true});
        await extraPicker.waitFor();
        assert.equal(await extraPicker.evaluate(d=>d.matches(':modal')),true);
        assert.deepEqual(await panelRect(),beforeExtraRect);
        assert.ok(await extraPicker.evaluate(d=>{const r=d.querySelector('.folio-people-panel').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height<=innerHeight*.74+1;}));
        assert.equal(await extraPicker.getByRole('button',{name:'Add',exact:true}).isEnabled(),false);
        await extraPicker.getByRole('checkbox',{name:'Book 10',exact:true}).check();
        await extraPicker.getByRole('button',{name:'Close',exact:true}).click();
        await extraPicker.waitFor({state:'detached'});
        assert.equal(await add.getAttribute('aria-expanded'),'false');
        assert.deepEqual(await page.evaluate(()=>host.persistedWorld.charLore[0].extraBooks),['Book 0','Book 1','Book 2']);
        await add.click();
        const search=extraPicker.getByRole('searchbox');
        await search.fill('Book 1');
        await extraPicker.getByRole('checkbox',{name:'Book 10',exact:true}).check();
        await search.fill('Book 4');
        await extraPicker.getByRole('checkbox',{name:'Book 4',exact:true}).check();
        await search.fill('');
        assert.ok(await extraPicker.locator('.folio-people-lore-list').evaluate(el=>el.scrollHeight>el.clientHeight));
        // A failed save keeps the chooser open and its selected values intact.
        await page.evaluate(()=>host.failSave=true);
        await extraPicker.getByRole('button',{name:'Add',exact:true}).click();
        await extraPicker.locator('.folio-people-status.is-error').waitFor();
        assert.equal(await extraPicker.getByRole('checkbox',{name:'Book 10',exact:true}).isChecked(),true);
        assert.equal(await extraPicker.getByRole('checkbox',{name:'Book 4',exact:true}).isChecked(),true);
        await page.evaluate(()=>host.failSave=false);
        await extraPicker.getByRole('button',{name:'Add',exact:true}).click();
        await extraPicker.waitFor({state:'detached'});
        await child.getByText('Total 5',{exact:true}).waitFor();
        await child.getByRole('button',{name:'Unlink: Book 1',exact:true}).click();
        await child.getByText('Total 4',{exact:true}).waitFor();
        const persisted=await page.evaluate(()=>({world:host.persistedWorld,main:host.peopleCards['char1.png'].data.extensions.world}));
        assert.deepEqual(persisted.world.charLore,[{name:'char1',extraBooks:['Book 0','Book 2','Book 10','Book 4']},{name:'char2',extraBooks:['World B']}]);
        assert.deepEqual(persisted.world.globalSelect,['World A']);
        assert.equal(persisted.main,'');
        assert.ok(await child.evaluate(d=>{const r=d.querySelector('.folio-people-panel').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height<=innerHeight*.84+1;}));
        await child.getByRole('button',{name:'Close',exact:true}).click();
        assert.equal(await parent.locator('.folio-people-lore-count').innerText(),'4');
        await parent.getByRole('button',{name:'Linked lorebooks',exact:true}).click();
        await child.getByText('Total 4',{exact:true}).waitFor();
        assert.equal(await child.locator('.fa-book-open').count(),2);
        assert.equal(await child.locator('.folio-people-lore-row .fa-xmark').count(),4);
        await child.getByRole('button',{name:'Add',exact:true}).click();
        await extraPicker.waitFor();
        await page.evaluate(async()=>{const ui=await import('/scripts/extensions/third-party/folio/people-ui.mjs');ui.closePeopleEditor(true);});
        await extraPicker.waitFor({state:'detached'});
        await child.waitFor({state:'detached'});
        await parent.waitFor({state:'detached'});
    }finally{await f.close();}
});

for(const width of [390,1000])test('quiet recovery of a saved localized edit at '+width+'px',async()=>{
    const f=await fixture({width,settings:{peopleTranslation:{show:true,auto:false,sync:true}}});
    try{
        const {page}=f;
        await page.evaluate(async path=>{
            const core=await import(path),id='char1.png',source='Owner {{user}}\r\nHair brown';
            host.peopleCards[id].data.description=source;
            const empty=await core.loadTranslations('char',id);
            const description={source,baseline:'소유자\n\n갈색 머리',text:'소유자\n\n검은 머리',pending:true,sourceLanguage:'en',targetLanguage:'ko',review:['protected-tokens','line-alignment']};
            await core.writeTranslations({...empty,fields:{description}},empty);
            host.transformTranslation=(text,lang)=>lang==='en'&&text==='검은 머리'?'Hair black':text;
        },modulePath.replace('index.js','people-core.mjs'));
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const input=page.getByRole('textbox',{name:'Character description',exact:true});
        const field=page.locator('.folio-people-field').filter({has:input});
        assert.equal(await field.locator('.folio-field-review,.folio-review-lines').count(),0);
        await field.getByRole('button',{name:'Apply to original',exact:true}).click();
        await page.waitForFunction(()=>host.peopleCards['char1.png'].data.description==='Owner {{user}}\r\nHair black'&&!Object.values(host.translationFiles)[0].fields.description.pending);
        assert.equal(await input.inputValue(),'소유자\n\n검은 머리');
        assert.deepEqual((await f.requests()).filter(r=>r.path==='/api/translate/google').map(r=>r.body.text),['검은 머리']);
        const prompts=[];
        page.once('dialog',async dialog=>{
            prompts.push([dialog.type(),dialog.message()]);
            await dialog.dismiss();
        });
        await input.fill('수정한 소유자\n\n검은 머리');
        await input.blur();
        await field.getByText('Translation not yet applied to original',{exact:true}).waitFor();
        assert.equal(prompts.length,1);
        assert.equal(prompts[0][0],'confirm');
        assert.match(prompts[0][1],/replace this entire field/);
        assert.equal(await field.getByRole('button',{name:'Apply to original',exact:true}).isVisible(),true);
        assert.equal(await page.evaluate(()=>Object.values(host.translationFiles)[0].fields.description.text),'수정한 소유자\n\n검은 머리');
        assert.deepEqual((await f.requests()).filter(r=>r.path==='/api/translate/google').map(r=>r.body.text),['검은 머리']);
        assert.equal(await field.locator('.folio-field-review,.folio-review-lines').count(),0);
        assert.equal(await page.evaluate(()=>host.peopleCards['char1.png'].data.description),'Owner {{user}}\r\nHair black');
        assert.equal(await page.evaluate(()=>Object.values(host.translationFiles)[0].fields.description.pending),true);
    }finally{await f.close();}
});

for(const width of [390,1000])test('profile edits apply a literal replacement without a formatting panel at '+width+'px',async()=>{
    const f=await fixture({width,settings:{peopleTranslation:{provider:'profile',profile:'test-profile',show:true,auto:false,sync:true}}});
    try{
        const {page}=f;
        await page.evaluate(async path=>{
            const core=await import(path),id='char1.png',source='Marvin owns a brown bag and three pencils. {{user}}';
            const text='마빈는 갈색 가방과 연필 세 자루를 가지고 있다. {{user}}';
            host.peopleCards[id].data.description=source;
            const empty=await core.loadTranslations('char',id);
            const description={source,baseline:text,text,pending:false,sourceLanguage:'en',targetLanguage:'ko',review:[]};
            await core.writeTranslations({...empty,fields:{description}},empty);
            host.profileRequests=[];
            host.ctx.ConnectionManagerRequestService={sendRequest:async(id,prompt)=>{
                host.profileRequests.push(prompt);
                return {content:'[{"find":"brown","replace":"black"}]'};
            }};
        },modulePath.replace('index.js','people-core.mjs'));
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const input=page.getByRole('textbox',{name:'Character description',exact:true});
        await input.fill('마빈는 검은색 가방과 연필 세 자루를 가지고 있다. {{user}}');
        await input.blur();
        await page.waitForFunction(()=>host.peopleCards['char1.png'].data.description==='Marvin owns a black bag and three pencils. {{user}}'&&!Object.values(host.translationFiles)[0].fields.description.pending,null,{timeout:5000});
        assert.equal(await page.evaluate(()=>host.profileRequests.length),1);
        assert.equal(await page.locator('.folio-field-review,.folio-review-lines').count(),0);
    }finally{await f.close();}
});

test('desktop memo centers in the visible host and focuses input', async () => {
    const f = await fixture({ width: 1081 });
    const { page } = f;
    try {
        await page.addStyleTag({content:'#chat {position:fixed; inset:80px 40px 0 4px; overflow:auto}'});
        await page.locator('.folio-memo-edit').first().click();
        for (const width of [1081, 800]) {
            await page.setViewportSize({ width, height: 674 });
            await page.waitForTimeout(250);
            const box = await page.locator('.folio-drawer').boundingBox();
            assert.ok(Math.abs(box.x + box.width / 2 - (width - 36) / 2) < 1, JSON.stringify(box));
            assert.ok(Math.abs(box.y + box.height / 2 - 377) < 1, JSON.stringify(box));
            assert.ok(await page.locator('.folio-memo-input').evaluate(el => el === document.activeElement));
        }
    } finally { await f.close(); }
});

for (const width of [390, 1280]) {
    test('late composer rows leave the untouched Folio header visible at ' + width, async () => {
        const f = await fixture({ width, composer: true });
        try {
            const { page, tick } = f;
            await page.evaluate(() => {
                const chat = document.getElementById('chat');
                // Simulate the host preserving the distance from the bottom.
                let height = chat.offsetHeight;
                new ResizeObserver(() => {
                    const delta = chat.offsetHeight - height;
                    if (Math.abs(delta) > 1) chat.scrollTop -= delta;
                    height = chat.offsetHeight;
                }).observe(chat);
            });
            await tick();
            const top = () => page.locator('#chat').evaluate(node => node.scrollTop);
            const header = () => page.locator('.folio-header').evaluate(node => node.getBoundingClientRect().top);
            const initial = await header();
            await page.locator('#send_form').evaluate(form => form.insertAdjacentHTML('afterbegin', '<div id="row" style="height:36px"></div>'));
            await tick();
            await tick();
            assert.equal(await top(), 0);
            assert.equal(await header(), initial);
            await page.locator('#row').evaluate(row => { row.style.height = '62px'; });
            await tick();
            await tick();
            assert.equal(await top(), 0);
            assert.equal(await page.locator('[data-folio-settling]').count(), 0);
            await page.mouse.move(100, 250);
            await page.mouse.wheel(0, 120);
            await page.waitForFunction(() => document.getElementById('chat').scrollTop > 0, null, { timeout: 2000 });
            const start = await top();
            await page.locator('#row').evaluate(row => { row.style.height = '82px'; });
            await tick();
            assert.equal(await top(), start + 20);
        } finally { await f.close(); }
    });
}

for(const unavailable of [false,true])test('source edits survive '+(unavailable?'unavailable translation storage':'an unrelated macro warning'),async()=>{
    const f=await fixture({settings:{peopleTranslation:{show:false,forward:true,auto:false}}});
    try{
        const {page}=f;
        await page.evaluate(async({path,unavailable})=>{
            const core=await import(path),id='char1.png',source='Owner {{user}}\nHair brown';
            host.peopleCards[id].data.description=source;
            const empty=await core.loadTranslations('char',id);
            const description={source,text:'소유자\n\n갈색 머리',baseline:'소유자\n\n갈색 머리',pending:false,sourceLanguage:'en',targetLanguage:'ko',review:['protected-tokens','line-alignment']};
            await core.writeTranslations({...empty,fields:{description}},empty);
            host.transformTranslation=text=>text==='Hair black'?'검은 머리':text;
            if(unavailable){
                const fetch=window.fetch;
                window.fetch=(url,options)=>url==='/api/files/list'?Promise.resolve({ok:false,status:503}):fetch(url,options);
            }
        },{path:modulePath.replace('index.js','people-core.mjs'),unavailable});
        await page.locator('.folio-card[data-avatar="char1.png"] .folio-card-open').click({button:'right'});
        await page.getByRole('menuitem',{name:'Character management',exact:true}).click();
        const input=page.getByRole('textbox',{name:'Character description',exact:true});
        await input.fill('Owner {{user}}\nHair black');
        await input.blur();
        await page.waitForFunction(()=>host.peopleCards['char1.png'].data.description==='Owner {{user}}\nHair black'&&!document.querySelector('.folio-people-panel').hasAttribute('aria-busy'),null,{timeout:4000});
        const saved=await page.evaluate(()=>Object.values(host.translationFiles)[0].fields.description);
        assert.equal(saved.text,unavailable?'소유자\n\n갈색 머리':'소유자\n\n검은 머리');
        assert.deepEqual((await f.requests()).filter(r=>r.path==='/api/translate/google').map(r=>r.body.text),unavailable?[]:['Hair black']);
        if(unavailable)assert.equal(await page.locator('.folio-people-status').innerText(),'Original saved; translation sync failed.');
    }finally{await f.close();}
});

test('first APP_READY migrates all known old translation files without opening cards; later starts perform zero scans',async()=>{
    const f=await fixture({count:12,migrationComplete:false});
    try{
        const {page}=f;
        const paths=await page.evaluate(async path=>{
            const core=await import(path);
            const pairs=[['char','char1.png'],['char','char9.png'],['persona','persona-b.png']];
            const record=(kind,id)=>({version:1,kind,id,fields:{description:{source:'Original',text:'번역',baseline:'번역',sourceLanguage:'en',targetLanguage:'ko',pending:true}},previous:{},extra:'keep'});
            for(const [kind,id] of pairs)host.translationFiles[core.legacyTranslationPath(kind,id)]=record(kind,id);
            return pairs.map(([kind,id])=>({old:core.legacyTranslationPath(kind,id),next:core.translationPath(kind,id),record:record(kind,id)}));
        },modulePath.replace('index.js','people-core.mjs'));
        assert.deepEqual(await f.requests(),[],'no scan before APP_READY');
        await page.evaluate(()=>{host.emit('APP_READY');host.emit('APP_READY');host.emit('EXTENSION_SETTINGS_LOADED');});
        await page.waitForFunction(()=>host.accountStorage.get('folioPeopleFilenameMigrationV2')==='1');
        for(const {old,next,record} of paths){
            assert.equal(await page.evaluate(p=>Object.hasOwn(host.translationFiles,p),old),false);
            assert.deepEqual(await page.evaluate(p=>host.translationFiles[p],next),record);
        }
        const requests=await f.requests();
        assert.equal(requests.filter(r=>r.path==='/api/files/delete').length,3);
        assert.equal(requests.filter(r=>r.path==='/api/files/list').length,7,'one startup catalog scan, two lists per real migration');
        assert.equal(requests.filter(r=>r.path.startsWith('/api/characters/')).length,0,'never loads cards or chats');
        assert.equal(await page.locator('.folio-people-panel').count(),0);
        await page.evaluate(()=>{host.stats.requests=[];host.emit('APP_READY');host.emit('EXTENSION_SETTINGS_LOADED');host.emit('CHAT_CHANGED');folio.onDisable();folio.onEnable();host.emit('APP_READY');});
        await f.tick();
        assert.deepEqual(await f.requests(),[],'completion makes subsequent runtime starts free of migration requests');
        // Emulate a new module instance after a reload with account storage
        // already hydrated, while retaining the same server-side files.
        await page.evaluate(async path=>{folio.onDisable();window.folio=await import(path+'?completed-migration');folio.onActivate();host.emit('APP_READY');},modulePath);
        await f.tick();
        assert.deepEqual(await f.requests(),[],'persisted marker skips scans in new instance');
    }finally{await f.close();}
});

test('failed startup conversion saves no completion flag, avoids same-session retries and resumes on next reload',async()=>{
    const f=await fixture({count:3,migrationComplete:false});
    try{
        const {page}=f;
        const paths=await page.evaluate(async path=>{
            const core=await import(path);
            const pairs=['char0.png','char1.png'].map(id=>({id,old:core.legacyTranslationPath('char',id),next:core.translationPath('char',id)}));
            for(const p of pairs)host.translationFiles[p.old]={version:1,kind:'char',id:p.id,fields:{description:{source:'Original',text:p.id,baseline:p.id,sourceLanguage:'en',targetLanguage:'ko',pending:false}}};
            const fetch=window.fetch;
            window.fetch=(url,opts)=>{
                if(url==='/api/files/delete'&&JSON.parse(opts.body).path===pairs[1].old&&host.failOneMigration)return Promise.resolve({ok:false,status:500});
                return fetch(url,opts);
            };
            host.failOneMigration=true;
            host.emit('APP_READY');
            return pairs;
        },modulePath.replace('index.js','people-core.mjs'));
        await page.waitForFunction(async path=>{
            const debug=await import(path);
            return debug.slothDebug.get().some(r=>r.type==='people.filename.migration'&&r.data.failed===1);
        },modulePath.replace('index.js','slothDebug.mjs'));
        assert.equal(await page.evaluate(()=>host.accountStorage.has('folioPeopleFilenameMigrationV2')),false);
        assert.equal(await page.evaluate(p=>Object.hasOwn(host.translationFiles,p),paths[0].old),false);
        assert.deepEqual(await page.evaluate(p=>host.translationFiles[p.old],paths[1]),await page.evaluate(p=>host.translationFiles[p.next],paths[1]));
        await page.evaluate(()=>{host.stats.requests=[];host.emit('APP_READY');host.emit('CHAT_CHANGED');host.emit('EXTENSION_SETTINGS_LOADED');});
        await f.tick();assert.deepEqual(await f.requests(),[]);
        await page.evaluate(async path=>{host.failOneMigration=false;folio.onDisable();window.folio=await import(path+'?retry-migration');folio.onActivate();host.emit('APP_READY');},modulePath);
        await page.waitForFunction(()=>host.accountStorage.get('folioPeopleFilenameMigrationV2')==='1');
        assert.equal(await page.evaluate(p=>Object.hasOwn(host.translationFiles,p),paths[1].old),false);
        assert.equal((await f.requests()).filter(r=>r.path==='/api/files/upload').length,0,'already verified files are never uploaded again');
        assert.equal((await f.requests()).filter(r=>r.path==='/api/files/delete').length,1);
    }finally{await f.close();}
});

test('ST 1.19.1 never runs startup filename migration and writes only the original hash JSON',async()=>{
    const f=await fixture({count:3,migrationComplete:false,stVersion:'1.19.1'});
    try{
        const {page}=f;
        const paths=await page.evaluate(async path=>{
            const core=await import(path);
            const id='char1.png',kind='char',old=core.legacyTranslationPath(kind,id);
            host.translationFiles[old]={version:1,kind,id,fields:{description:{source:'Original',text:'Existing',baseline:'Existing',sourceLanguage:'en',targetLanguage:'ko',pending:false}}};
            host.emit('APP_READY');host.emit('APP_READY');host.emit('EXTENSION_SETTINGS_LOADED');
            return {old,next:core.translationPath(kind,id)};
        },modulePath.replace('index.js','people-core.mjs'));
        await f.tick();assert.deepEqual(await f.requests(),[]);
        await page.evaluate(async path=>{
            const core=await import(path),id='char2.png',kind='char',empty=await core.loadTranslations(kind,id);
            await core.writeTranslations({...empty,fields:{description:{source:'Original',text:'New',baseline:'New',sourceLanguage:'en',targetLanguage:'ko',pending:false}}},empty);
        },modulePath.replace('index.js','people-core.mjs'));
        assert.deepEqual(await page.evaluate(()=>Object.keys(host.translationFiles).map(x=>/^\/user\/files\/folio-people-[0-9a-f]{16}\.json$/.test(x))),[true,true]);
        assert.equal(await page.evaluate(p=>Object.hasOwn(host.translationFiles,p),paths.old),true);
        assert.equal(await page.evaluate(p=>Object.hasOwn(host.translationFiles,p),paths.next),false);
        assert.equal((await f.requests()).filter(r=>r.path==='/api/files/list').length,0);
        assert.equal(await page.evaluate(()=>Object.keys(host.translationLinks).length),0);
    }finally{await f.close();}
});

for (const width of [390,1280]) test('ST 1.20 global chat search is explicit, separate and opens exact results: '+width+'px',async()=>{
    const f=await fixture({width,count:9,stVersion:'1.20.1',settings:width===390?{globalChatSearchEnabled:false}:{}});
    try{
        const {page}=f;
        const mode=page.locator('.folio-search-mode');
        assert.equal(await page.locator('#folio-global-chat-search-enabled').count(),0);
        assert.equal(await page.evaluate(()=>host.ctx.extensionSettings.folio?.globalChatSearchEnabled),width===390?false:undefined);
        assert.equal(await mode.count(),1);
        assert.equal(await page.locator('.folio-search-wrap > .folio-search-icon').count(),0);
        assert.equal(await mode.isVisible(),true);
        assert.equal(await mode.locator('.fa-user').count(),1);
        assert.equal(await page.locator('.folio-search-wrap').evaluate(el=>el.children.length),2);
        assert.deepEqual(await f.requests(),[]);
        assert.deepEqual(await mode.evaluate(el => {
            const style = getComputedStyle(el);
            const icon = el.firstElementChild;
            const iconStyle = getComputedStyle(icon);
            const buttonBox = el.getBoundingClientRect();
            const iconBox = icon.getBoundingClientRect();
            const input=el.parentElement.querySelector('.folio-search');
            const inputBox=input?.getBoundingClientRect();
            const inside=Boolean(inputBox && el.parentElement.classList.contains('folio-search-wrap') &&
                style.position==='absolute' && buttonBox.left>=inputBox.left-.5 &&
                buttonBox.right<=inputBox.left+parseFloat(getComputedStyle(input).paddingLeft)+.5 &&
                buttonBox.top>=inputBox.top-.5 && buttonBox.bottom<=inputBox.bottom+.5 &&
                parseFloat(style.borderTopWidth)===0);
            return [inside,style.backgroundColor, style.boxShadow, style.fontSize, iconStyle.fontSize, iconStyle.lineHeight,
                style.marginTop, style.marginBottom, Math.abs(iconBox.top + iconBox.height / 2 - buttonBox.top - buttonBox.height / 2) < 1];
        }), [true, 'rgba(0, 0, 0, 0)', 'none', '11px', '11px', '11px', '0px', '0px', true]);
        await page.locator('.folio-search').fill('Character 1');
        assert.equal((await f.cards()).length,1);
        assert.deepEqual(await f.requests(),[]);
        await page.getByRole('button',{name:'Switch to chat search',exact:true}).click();
        assert.ok(await page.locator('.folio-grid').isHidden());
        assert.equal(await mode.locator('.fa-comments').count(),1);
        assert.deepEqual(await mode.evaluate(el => {
            const style = getComputedStyle(el);
            const icon = el.firstElementChild;
            const iconStyle = getComputedStyle(icon);
            const buttonBox = el.getBoundingClientRect();
            const iconBox = icon.getBoundingClientRect();
            const input=el.parentElement.querySelector('.folio-search');
            const inputBox=input?.getBoundingClientRect();
            const inside=Boolean(inputBox && el.parentElement.classList.contains('folio-search-wrap') &&
                style.position==='absolute' && buttonBox.left>=inputBox.left-.5 &&
                buttonBox.right<=inputBox.left+parseFloat(getComputedStyle(input).paddingLeft)+.5 &&
                buttonBox.top>=inputBox.top-.5 && buttonBox.bottom<=inputBox.bottom+.5 &&
                parseFloat(style.borderTopWidth)===0);
            return [inside,style.backgroundColor, style.boxShadow, style.fontSize, iconStyle.fontSize, iconStyle.lineHeight,
                style.marginTop, style.marginBottom, Math.abs(iconBox.top + iconBox.height / 2 - buttonBox.top - buttonBox.height / 2) < 1];
        }), [true, 'rgba(0, 0, 0, 0)', 'none', '11px', '11px', '11px', '0px', '0px', true]);
        assert.equal(await page.locator('.folio-search').evaluate(el=>document.activeElement===el),false);
        assert.match(await page.locator('.folio-global-chat-prompt').textContent(),/original text of all chats/);
        assert.match(await page.locator('.folio-global-chat-prompt-detail').textContent(),/Translations are not included/);
        assert.deepEqual(await f.requests(),[]);
        await page.locator('.folio-search').fill('Christmas');
        await f.tick();
        assert.deepEqual(await f.requests(),[]);
        await page.evaluate(()=>{host.globalSearchResults=[
            {avatar:'char2.png',file_name:'exact.jsonl',match_message:'<img src=x onerror=alert(1)> Christmas'},
            {group:'group1',file_name:'group chat',match_message:'Christmas in the group'},
            {avatar:'unknown.png',file_name:'invalid'}
        ];});
        await page.locator('.folio-search').press('Enter');
        await page.locator('.folio-global-chat-row').first().waitFor();
        assert.equal(await page.locator('.folio-global-chat-row').count(),2);
        assert.ok(await page.locator('.folio-global-chat-results .folio-pager').isHidden());
        assert.equal(await page.locator('.folio-global-chat-excerpt img').count(),0);
        assert.deepEqual(await f.requests(),[{path:'/api/chats/search',method:'POST',body:{all:true,query:'Christmas',max:50}}]);
        const geometry=await page.locator('.folio-filter-controls').evaluate(el=>[el.getBoundingClientRect().right,Math.max(...[...el.querySelectorAll('button,input')].filter(x=>x.getClientRects().length).map(x=>x.getBoundingClientRect().right))]);
        assert.ok(geometry[1]<=geometry[0]+1);
        await page.getByRole('button',{name:'Switch to character search',exact:true}).click();
        assert.equal(await page.locator('.folio-search').inputValue(),'Character 1');
        assert.equal((await f.cards()).length,1);
        await page.getByRole('button',{name:'Switch to chat search',exact:true}).click();
        await page.locator('.folio-search').fill('Christmas');
        await page.locator('.folio-global-chat-submit').click();
        await page.locator('.folio-global-chat-row').first().click();
        await page.waitForFunction(()=>host.stats.opened.includes('exact.jsonl'));
        assert.deepEqual(await page.evaluate(()=>host.stats.selections),[2]);
    }finally{await f.close();}
});

for (const width of [390,1280]) test('global chat search paginates at five per page without re-querying: '+width+'px',async()=>{
    const f=await fixture({width,stVersion:'1.20.1'});
    try{
        const {page}=f;
        const search=page.locator('.folio-search');
        const results=page.locator('.folio-global-chat-results');
        const rows=results.locator('.folio-global-chat-row');
        const titles=results.locator('.folio-global-chat-title');
        const pager=results.locator('.folio-pager');
        const status=pager.locator('.folio-page-status');
        const previous=pager.getByRole('button',{name:'Chats: previous page'});
        const next=pager.getByRole('button',{name:'Chats: next page'});
        const searchRequests=async()=> (await f.requests()).filter(r=>r.path==='/api/chats/search');
        await page.locator('.folio-search-mode').click();
        await page.evaluate(()=>{host.globalSearchResults=Array.from({length:52},(_,i)=>({avatar:'char2.png',file_name:'Result '+(i+1),match_message:'first query '+(i+1)}));});
        await search.fill('first query');
        await search.press('Enter');
        await rows.first().waitFor();
        const expectPage=async (current,total,offset,count)=>{
            assert.equal(await status.textContent(),current+' / '+total);
            assert.deepEqual(await titles.allTextContents(),Array.from({length:count},(_,i)=>'Result '+(offset+i+1)));
            assert.equal(await previous.isDisabled(),current===1);
            assert.equal(await next.isDisabled(),current===total);
        };
        await expectPage(1,10,0,5);
        await next.click();
        await expectPage(2,10,5,5);
        await previous.click();
        await expectPage(1,10,0,5);
        for(let i=2;i<=10;i++) await next.click();
        await expectPage(10,10,45,5);
        assert.equal((await searchRequests()).length,1);
        // Editing a search discards the old result/page state without any request.
        await search.fill('second query');
        assert.equal(await rows.count(),0);
        assert.equal(await pager.count(),0);
        assert.equal((await searchRequests()).length,1);
        await page.evaluate(()=>{
            const valid=Array.from({length:12},(_,i)=>({avatar:'char2.png',file_name:'Result '+(i+1),match_message:'second query'}));
            host.globalSearchResults=[{avatar:'unknown.png',file_name:'invalid'},valid[0],...valid];
        });
        await search.press('Enter');
        await rows.first().waitFor();
        await expectPage(1,3,0,5);
        await next.click();
        await next.click();
        await expectPage(3,3,10,2);
        assert.equal((await searchRequests()).length,2);
        await rows.last().click();
        await page.waitForFunction(()=>host.stats.opened.includes('Result 12'));
        assert.equal((await searchRequests()).length,2);
    }finally{await f.close();}
});

test('global chat search ignores stale responses and can open a group chat through native navigation',async()=>{
    const f=await fixture({stVersion:'1.20.1'});
    try{
        const {page}=f;
        await page.getByRole('button',{name:'Switch to chat search',exact:true}).click();
        await page.evaluate(()=>{host.deferGlobalSearch=true;});
        await page.locator('.folio-search').fill('first');
        await page.locator('.folio-search').press('Enter');
        await page.waitForFunction(()=>host.pending.length===1);
        await page.locator('.folio-search').fill('second');
        await page.locator('.folio-search').press('Enter');
        assert.equal((await f.requests()).length,1);
        await page.evaluate(()=>host.resolve(0,[{avatar:'char2.png',file_name:'stale answer'}]));
        await page.waitForFunction(()=>!document.querySelector('.folio-global-chat-submit').disabled);
        assert.equal(await page.locator('.folio-global-chat-row').count(),0);
        await page.evaluate(()=>{host.deferGlobalSearch=false;host.globalSearchResults=[{group:'group1',file_name:'group chat'}];});
        await page.locator('.folio-global-chat-submit').click();
        await page.locator('.folio-global-chat-row').click();
        await page.waitForFunction(()=>host.stats.opened.includes('group chat'));
        assert.equal(await page.evaluate(()=>host.ctx.groupId),'group1');
    }finally{await f.close();}
});

test('switching back to character search aborts an outstanding request and restores the existing character view',async()=>{
    const f=await fixture({stVersion:'1.20.1'});
    try {
        const {page}=f;
        await page.locator('.folio-search').fill('Character 2');
        await page.locator('.folio-search-mode').click();
        await page.evaluate(()=>{host.deferGlobalSearch=true});
        await page.locator('.folio-search').fill('Christmas');
        await page.locator('.folio-search').press('Enter');
        await page.waitForFunction(()=>host.pending.length===1);
        await page.getByRole('button',{name:'Switch to character search',exact:true}).click();
        assert.equal(await page.locator('.folio-search-mode .fa-user').count(),1);
        assert.equal(await page.locator('.folio-search').inputValue(),'Character 2');
        assert.ok(await page.locator('.folio-grid').isVisible());
        await page.evaluate(()=>host.resolve(0,[{avatar:'char2.png',file_name:'stale'}]));
        await f.tick();
        assert.equal(await page.locator('.folio-global-chat-row').count(),0);
        await page.getByRole('button',{name:'Switch to personas',exact:true}).click();
        await page.locator('#character-folio-root[data-shelf-mode="persona"]').waitFor();
        assert.equal(await page.locator('.folio-search-mode').count(),0);
        assert.equal(await page.locator('.folio-search-wrap > .folio-search-icon').count(),1);
        await page.getByRole('button',{name:'Switch to characters',exact:true}).click();
        await page.locator('#character-folio-root[data-shelf-mode="char"]').waitFor();
        assert.equal(await page.locator('.folio-search-mode .fa-user').count(),1);
        assert.equal(await page.locator('.folio-search').inputValue(),'Character 2');
        assert.deepEqual((await f.requests()).filter(r=>r.path==='/api/chats/search').length,1);
    } finally {await f.close();}
});

test('ST 1.19 keeps the original character and persona search with no global request or control',async()=>{
    const f=await fixture({stVersion:'1.19.1',width:390});
    try{
        assert.equal(await f.page.locator('.folio-search-mode').count(),0);
        assert.ok(await f.page.locator('.folio-search-wrap > .folio-search-icon').evaluate(el=>!el.hidden&&getComputedStyle(el).display!=='none'));
        assert.equal(await f.page.locator('#folio-global-chat-search-enabled').count(),0);
        await f.page.locator('.folio-search').fill('Character 2');
        await f.page.locator('.folio-search').press('Enter');
        assert.ok((await f.cards()).length>0);
        assert.deepEqual(await f.requests(),[]);
    }finally{await f.close();}
});

test('native persona lock changes repaint only the visible connection preview without saving or dropping typed text',async()=>{
    const f=await fixture({stVersion:'1.20.1'});
    try{
        const {page}=f;
        await page.locator('.folio-mode-button').click();
        await page.locator('.folio-card[data-avatar="persona-b.png"] .folio-card-open').click();
        const input=page.getByRole('textbox',{name:'Persona description',exact:true});
        await input.fill('Unsaved draft');
        const before=await f.requests();
        const saves=await page.evaluate(()=>host.stats.saves);
        await f.tick();
        await page.evaluate(()=>{
            window.shelfRenders=0;
            window.shelfRenderObserver=new MutationObserver(records=>{window.shelfRenders+=records.length;});
            shelfRenderObserver.observe(document.querySelector('#character-folio-root'),{attributes:true,attributeFilter:['data-card-style']});
            host.ctx.powerUserSettings.persona_descriptions['persona-b.png'].connections=[{type:'character',id:'char2.png'}];
            host.emit('PERSONA_LOCK_CHANGED',{type:'character'});
        });
        await page.locator('.folio-people-linked-chip').filter({hasText:'Character 2'}).waitFor();
        assert.equal(await input.inputValue(),'Unsaved draft');
        assert.deepEqual(await f.requests(),before);
        assert.equal(await page.evaluate(()=>host.stats.saves),saves);
        await page.evaluate(()=>{
            host.ctx.powerUserSettings.persona_descriptions['persona-b.png'].connections=[];
            host.emit('PERSONA_LOCK_CHANGED',{type:'character'});
        });
        await page.waitForFunction(()=>!document.querySelector('.folio-people-linked-chip'));
        assert.equal(await input.inputValue(),'Unsaved draft');
        await page.evaluate(()=>host.emit('PERSONA_LOCK_CHANGED',{type:'chat'}));
        await f.tick();
        assert.equal(await page.evaluate(()=>window.shelfRenders),0,'connection and chat locks never recalculate the shelf');
        await page.evaluate(()=>{
            host.ctx.powerUserSettings.default_persona='persona-b.png';
            host.emit('PERSONA_LOCK_CHANGED',{type:'default'});
        });
        await page.waitForFunction(()=>document.querySelector('.folio-card[data-avatar="persona-b.png"]').textContent.includes('Default persona'));
        assert.equal(await page.evaluate(()=>window.shelfRenders),1,'the default badge refreshes exactly once');
        assert.equal(await page.locator('.folio-people-default-toggle').getAttribute('aria-pressed'),'true');
        assert.equal(await input.inputValue(),'Unsaved draft');
        assert.deepEqual(await f.requests(),before);
        assert.equal(await page.evaluate(()=>host.stats.saves),saves);
        await page.evaluate(()=>shelfRenderObserver.disconnect());
    }finally{await f.close();}
});

test('settings resync preserves unchanged profile options and action nodes', async () => {
    const f = await fixture({ width: 390 });
    try {
        const result = await f.page.evaluate(() => {
            let profiles = [{ id: 'example-profile', name: 'Example profile' }];
            host.ctx.ConnectionManagerRequestService = { getSupportedProfiles: () => profiles };
            host.emit('APP_READY');
            const profile = document.querySelector('[data-folio-translation="profile"]');
            const action = document.querySelector('[data-folio-bulk-kind]');
            const option = profile.options[1];
            const glyph = action.firstElementChild;
            host.emit('EXTENSION_SETTINGS_LOADED');
            host.emit('APP_READY');
            const unchanged = profile.options[1] === option && action.firstElementChild === glyph;
            profiles = [{ id: 'example-profile', name: 'Renamed profile' }];
            host.emit('EXTENSION_SETTINGS_LOADED');
            const revised = profile.options[1].textContent === 'Renamed profile';
            return { unchanged, revised };
        });
        assert.deepEqual(result, { unchanged: true, revised: true });
    } finally { await f.close(); }
});
