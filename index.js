import { accountStorage } from '../../../util/AccountStorage.js';
import { openWelcomeScreen } from '../../../welcome-screen.js';
import { slothDebug, mountSlothDebugPanel, copySlothDebugText } from './slothDebug.mjs';
import { openPeopleEditor, closePeopleEditor, installPeopleSettings, syncPeopleSettings, peopleAvatarChanged, peoplePersonaLockChanged, stopPeopleBulkTranslation, pt } from './people-ui.mjs';
import { personaList, personaPortrait, activePersona, applyPersona, getPersonaTags, getAvailablePersonaTags, personaTagKey, migrateLegacyTranslations, configureTranslationStorage } from './people-core.mjs';
import { MULTI_AVATAR_CHANGED, multiAvatarApi, multiAvatarTarget, listAvatarImage, rememberAvatarLibrary, invalidateAvatarImages, clearAvatarImages } from './multi-avatar.mjs';
import {
    default_avatar,
    displayVersion,
    deleteCharacterChatByName,
    formatCharacterAvatar,
    renameGroupOrCharacterChat,
    saveSettings,
    setActiveCharacter,
    updateRemoteChatName,
} from '../../../../script.js';

/*
 * Folio — selective layout rebuild
 * A lightweight, character-first doorway to existing SillyTavern chats.
 *
 * Performance contract:
 * - The welcome view only uses SillyTavern's already-loaded character array.
 * - Chat filenames are requested only after an explicit character click.
 * - Chat content is searched only on explicit submission on ST 1.20+; no indexing or background requests.
 */

const MODULE_NAME = 'folio';
// Settings-only cleanup. A single coordinator coalesces checks and saves across
// extensions; no request or listener is needed once the legacy key is gone.
function registerDuplicateSettingsCleanup(host, legacyKey, currentKey, upstream = null) {
    const ctx = host?.getContext?.();
    const store = ctx?.extensionSettings;
    const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    const same = (a, b) => {
        if (a === b) return true;
        if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
        if (Array.isArray(a) && a.length !== b.length) return false;
        const keys = Object.keys(a);
        return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && same(a[key], b[key]));
    };
    if (!store || !Object.hasOwn(store, legacyKey) || !record(store[legacyKey])) return;
    const existing = Object.hasOwn(store, currentKey);
    if (existing && (!record(store[currentKey]) || !same(store[legacyKey], store[currentKey]))) return;

    const event = existing ? ctx.eventTypes?.SETTINGS_LOADED : ctx.eventTypes?.SETTINGS_UPDATED;
    if (!event || !ctx.eventSource?.once || !ctx.getRequestHeaders || !ctx.saveSettingsDebounced) return;

    const symbol = Symbol.for('AmbasaS2.duplicateSettingsCleanup.v1');
    const state = globalThis[symbol] ??= { store, queues: new Map(), tail: Promise.resolve() };
    if (state.store !== store) return;
    const pair = { legacyKey, currentKey, upstream, host };
    if (state.queues.has(event)) {
        state.queues.get(event).push(pair);
        return;
    }
    const queue = [pair];
    state.queues.set(event, queue);

    const isDuplicate = (data, item) => record(data) &&
        Object.hasOwn(data, item.legacyKey) && Object.hasOwn(data, item.currentKey) &&
        record(data[item.legacyKey]) && record(data[item.currentKey]) &&
        same(data[item.legacyKey], data[item.currentKey]);

    // Include disabled and global extensions. A missing/mismatched inventory
    // or unreadable manifest cannot establish that upstream is uninstalled.
    const inventory = async host => {
        if (typeof host.getExtensionManifest !== 'function' || !Array.isArray(host.extensionNames)) return null;
        const response = await fetch('/api/extensions/discover', { cache: 'no-store' });
        if (!response.ok) return null;
        const found = await response.json();
        if (!Array.isArray(found) || !found.length ||
            found.some(entry => !entry || typeof entry.name !== 'string' || !['system', 'local', 'global'].includes(entry.type))) return null;
        const names = new Set(found.map(entry => entry.name));
        if (names.size !== found.length || names.size !== host.extensionNames.length ||
            !host.extensionNames.every(name => names.has(name))) return null;
        const entries = found.map(entry => ({ name: entry.name, manifest: host.getExtensionManifest(entry.name) }));
        return entries.every(entry => record(entry.manifest) && typeof entry.manifest.display_name === 'string' && entry.manifest.display_name.trim()) ? entries : null;
    };
    const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const repoId = homepage => {
        try {
            const url = new URL(homepage);
            if (url.hostname.toLowerCase() !== 'github.com') return '';
            return url.pathname.split('/').filter(Boolean).slice(0, 2).join('/').replace(/\.git$/i, '').toLowerCase();
        } catch { return ''; }
    };
    const upstreamAbsent = (entries, spec) => {
        if (!entries) return false;
        const aliases = spec.aliases.map(normalize);
        const matches = value => aliases.some(alias => {
            const text = normalize(value);
            return text === alias || (alias.length >= 6 && text.includes(alias));
        });
        let own = 0;
        for (const { name, manifest } of entries) {
            const repo = repoId(manifest.homePage);
            const folder = name.split('/').pop();
            if (repo === spec.ownRepo) {
                // An installation using an old upstream folder name is not
                // sufficient evidence of separation from the original.
                if (matches(folder) && normalize(folder) !== normalize(spec.ownRepo.split('/').pop())) return false;
                own++;
                continue;
            }
            if (matches(folder) || matches(manifest.display_name) || matches(repo.split('/').pop()) ||
                (spec.upstreamAuthor && normalize(manifest.author).includes(normalize(spec.upstreamAuthor)))) return false;
        }
        return own === 1;
    };

    const run = async () => {
        const candidates = queue.filter(item => isDuplicate(store, item));
        if (!candidates.length) return;
        let entries = null;
        const shared = candidates.find(item => item.upstream);
        if (shared) {
            try { entries = await inventory(shared.host); } catch { /* preserve shared keys */ }
        }
        const eligible = candidates.filter(item => !item.upstream || upstreamAbsent(entries, item.upstream));
        if (!eligible.length) return;
        const response = await fetch('/api/settings/get', {
            method: 'POST', headers: ctx.getRequestHeaders(), body: '{}', cache: 'no-store',
        });
        if (!response.ok) return;
        const saved = JSON.parse((await response.json()).settings)?.extension_settings;
        let changed = false;
        // Recheck both live and persisted values after all asynchronous work.
        for (const item of eligible) {
            if (!isDuplicate(saved, item) || !isDuplicate(store, item) ||
                !same(saved[item.legacyKey], store[item.legacyKey]) ||
                !same(saved[item.currentKey], store[item.currentKey])) continue;
            delete store[item.legacyKey];
            changed = true;
        }
        if (changed) ctx.saveSettingsDebounced();
    };
    ctx.eventSource.once(event, () => {
        // Do not delay the host's startup/save events or retry repeatedly.
        state.tail = state.tail.then(run).catch(() => { /* keep unverified settings */ });
    });
}
const cleanupExtensionHost = globalThis.SillyTavern;
if (typeof cleanupExtensionHost !== "undefined") registerDuplicateSettingsCleanup(cleanupExtensionHost, "characterFolio", "folio");

// Preserve legacy settings for rollback. The host loads extensions before it enables saves.
function migrateSettingsNamespace() {
    const ctx = globalThis.SillyTavern?.getContext?.();
    const store = ctx?.extensionSettings;
    const source = store?.['characterFolio'];
    const receipt = MODULE_NAME + '_migrated_v1';
    if (!store || Object.hasOwn(store, MODULE_NAME) || store[receipt] === true ||
        !source || typeof source !== 'object' || Array.isArray(source)) return;
    store[MODULE_NAME] = structuredClone(source);
    ctx.eventSource.once(ctx.eventTypes.SETTINGS_UPDATED, async () => {
        try {
            const expected = JSON.stringify(store[MODULE_NAME]);
            const response = await fetch('/api/settings/get', {
                method: 'POST', headers: ctx.getRequestHeaders(), body: '{}', cache: 'no-store',
            });
            if (!response.ok || !expected) throw new Error();
            const saved = JSON.parse((await response.json()).settings).extension_settings;
            if (JSON.stringify(saved?.[MODULE_NAME]) !== expected) throw new Error();
            store[receipt] = true;
            ctx.saveSettingsDebounced();
        } catch {
            console.warn('Folio settings migration could not be verified. The original was kept.');
        }
    });
    ctx.saveSettingsDebounced();
}
migrateSettingsNamespace();

const ROOT_ID = 'character-folio-root';
const OVERLAY_ID = 'character-folio-overlay';
const SETTINGS_ID = 'folio-settings';
const SHORTCUTS_HOST_ID = 'folio-welcome-shortcuts-host';
function resolveExtensionPath(moduleUrl = import.meta.url) {
    try {
        const pathname = decodeURIComponent(new URL(moduleUrl).pathname);
        const marker = '/scripts/extensions/';
        const markerIndex = pathname.lastIndexOf(marker);
        if (markerIndex >= 0) {
            const relativePath = pathname.slice(markerIndex + marker.length);
            const fileSeparator = relativePath.lastIndexOf('/');
            if (fileSeparator > 0) return relativePath.slice(0, fileSeparator);
        }
    } catch {
        // Keep a stable fallback for non-browser test harnesses and unusual hosts.
    }
    return 'third-party/folio';
}
const EXTENSION_PATH = resolveExtensionPath();
const NOTE_LIMIT = 100;
const CHAT_LIST_ENDPOINT = '/api/characters/chats';
const LONG_PRESS_DELAY = 550;
const LONG_PRESS_DISTANCE = 10;
const DESKTOP_COLUMN_COUNTS = Object.freeze([2, 3, 4, 5, 6, 7]);
const MOBILE_COLUMN_COUNTS = Object.freeze([1, 2, 3, 4, 5]);
const PORTRAIT_ROW_COUNTS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
const ACTIVE_DEVICE = detectActiveDevice();
const FONT_SCALES = Object.freeze([60, 70, 80, 90, 100, 110, 120, 130, 140, 150]);
const CHAT_PAGE_SIZES = Object.freeze([5, 10, 15, 20]);
const DEVICES = ['desktop', 'mobile'];
const CARD_STYLES = {
    basic: { desktop: 4, mobile: 2 },
    minimal: { desktop: 5, mobile: 3 },
    portrait: { desktop: 3, mobile: 2 },
};
const DISPLAY_DEFAULTS = { showMemo: true, showTags: true, showResume: true, showRecent: false };
const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    imageQuality: 'high',
    portraitRatio: 'portrait',
    portraitRows: 4,
    fontScale: 100,
    cornerStyle: 'round',
    chatPageSize: 5,
});
const SETTING_OPTIONS = Object.freeze({
    enabled: new Set([true, false]),
    imageQuality: new Set(['low', 'high']),
    portraitRatio: new Set(['portrait', 'square']),
    portraitRows: new Set(PORTRAIT_ROW_COUNTS),
    fontScale: new Set(FONT_SCALES),
    cornerStyle: new Set(['sharp', 'round']),
    chatPageSize: new Set(CHAT_PAGE_SIZES),
});
const DEVICE_COLUMNS = { desktop: new Set(DESKTOP_COLUMN_COUNTS), mobile: new Set(MOBILE_COLUMN_COUNTS) };
const DEVICE_PREFERENCE_KEYS = Object.freeze([
    'imageQuality', 'portraitRatio', 'portraitRows', 'cornerStyle', 'chatPageSize',
]);
const RANGE_SETTING_CONTROLS = Object.freeze([
    { id: 'folio-desktop-font-scale', key: 'desktopFontScale', device: 'desktop', values: FONT_SCALES, unit: '%' },
    { id: 'folio-mobile-font-scale', key: 'mobileFontScale', device: 'mobile', values: FONT_SCALES, unit: '%' },
]);
const DEFAULT_SORT_MODE = 'recent';
const SORT_OPTIONS = Object.freeze([
    { value: 'recent', label: 'Recently chatted' },
    { value: 'name-asc', label: 'Name (A–Z)' },
    { value: 'name-desc', label: 'Name (Z–A)' },
    { value: 'chat-size-desc', label: 'Most chat data' },
    { value: 'random', label: 'Random order' },
]);
const SORT_MODE_VALUES = new Set(SORT_OPTIONS.map(option => option.value));
const DEFAULT_CHAT_SORT_MODE = 'title-desc';
const CHAT_SORT_OPTIONS = Object.freeze([
    { value: 'title-desc', label: 'Title (Z–A)' },
    { value: 'title-asc', label: 'Title (A–Z)' },
]);
const CHAT_SORT_MODE_VALUES = new Set(CHAT_SORT_OPTIONS.map(option => option.value));
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

let lifecycleEnabled = true;
let initialized = false;
const PEOPLE_FILENAME_MIGRATION_KEY = 'folioPeopleFilenameMigrationV2';
let appReady = false;
let peopleMigrationAttempted = false;
let peopleMigrationController = null;
let folioRuntimeActive = false;
let runtimeRevision = 0;
let chatObserver = null;
let portraitObserver = null;
let domReadyHandler = null;
let hostEventBindings = [];
let runtimeEventBindings = [];
let rootElement = null;
let shelf = null;
let overlayElement = null;
let drawerElement = null;
let settingsElement = null;
let settingsMountPromise = null;
let shortcutsHostElement = null;
let shortcutsElement = null;
let shortcutsOriginalParent = null;
let shortcutsOriginalNextSibling = null;
let activeMenuElement = null;
let activeMenuCleanup = null;
let activeListController = null;
let activeListSequence = 0;
let drawerCloseRevision = 0;
let activeDrawerAvatar = '';
let currentSearch = '';
const hostVersion = String(displayVersion ?? '').match(/\b(\d+)\.(\d+)\.(\d+)\b/);
const supportsGlobalChatSearch = Boolean(hostVersion && (Number(hostVersion[1]) > 1 || (Number(hostVersion[1]) === 1 && Number(hostVersion[2]) >= 20)));
const GLOBAL_CHAT_LIMIT = 50;
const GLOBAL_CHAT_PAGE_SIZE = 5;
let globalChatSearch = false;
let globalSearchRequest = null;
let shelfMode = 'char';
let characterScroll = 0;
const personaShelf = {search:'',page:1,sort:'name-asc',scroll:0,active:'',random:new Map(),tags:new Set()};
const currentTagIds = new Set();
let currentCharacterPage = 1;
let currentChatPage = 1;
let currentChatSearch = '';
let currentSortMode = DEFAULT_SORT_MODE;
let currentChatSortMode = DEFAULT_CHAT_SORT_MODE;
let activeChatState = null;
let lastFocusedElement = null;
let openingChat = false;
let deletingChat = false;
let renamingChat = false;
let cleaningFolioData = false;
let lifecycleRevision = 0;
let pendingCharacterRefresh = false;
let enabledSaveQueue = null;
let ownChatMutation = null;
const nativeRenameTasks = new Map();
const pendingPressTimers = new Set();
const sessionRecentByAvatar = new Map();
const randomOrderByAvatar = new Map();
// Only base portraits actually replaced during this session need a new URL.
const portraitVersions = new Map();
function portraitVersion(kind,id){return portraitVersions.get(kind+':'+id)??'';}
function versionedPortrait(url,kind,id){
    const version=portraitVersion(kind,id);
    return version?url+(url.includes('?')?'&':'?')+'folio='+encodeURIComponent(version):url;
}

function context() {
    if (!globalThis.SillyTavern?.getContext) {
        throw new Error('SillyTavern.getContext() is unavailable.');
    }
    return globalThis.SillyTavern.getContext();
}

function safeContext() {
    try {
        return globalThis.SillyTavern?.getContext?.() || null;
    } catch {
        return null;
    }
}

const UI_ENGLISH = Object.freeze({
  "sort.recent": "Recently chatted",
  "sort.name-asc": "Name (A–Z)",
  "sort.name-desc": "Name (Z–A)",
  "sort.chat-size-desc": "Most chat data",
  "sort.random": "Random order",
  "chatSort.title-desc": "Title (Z–A)",
  "chatSort.title-asc": "Title (A–Z)",
  "character.unnamed": "Unnamed character",
  "filter.tags": "Tags",
  "filter.all": "All",
  "filter.selected": "Character tags: {0} selected",
  "filter.allSelected": "Character tags: all",
  "menu.default": "Menu",
  "page.previous": "{0}: previous page",
  "page.next": "{0}: next page",
  "page.characters": "Characters",
  "page.chats": "Chats",
  "card.openChats": "Open {0}'s chats",
  "card.pinMenu": "Pin menu for {0}",
  "card.unpin": "Unpin",
  "card.pin": "Pin to top",
  "card.tags": "Tags for {0}",
  "card.editNote": "Edit note for {0}",
  "card.hiddenTags": "{0} hidden tags: {1}",
  "card.resume": "Resume {0}'s last chat",
  "card.pinned": "Pinned",
  "shelf.recent": "Recent chats",
  "shelf.view": "Shelf view",
  "shelf.grid": "Grid view",
  "shelf.list": "List view",
  "style.basic": "Basic",
  "style.minimal": "Minimal",
  "style.portrait": "Portrait",
  "settings.deviceDesktop": "Desktop",
  "settings.deviceMobile": "Mobile",
  "settings.style": "Card style",
  "settings.showMemo": "Show notes",
  "settings.showTags": "Show tags",
  "settings.showResume": "Show resume button",
  "settings.showRecent": "Show recently chatted characters",
  "empty.searchCharacters": "No matching characters.",
  "empty.characters": "No characters to display.",
  "shortcuts.label": "SillyTavern shortcuts",
  "sort.characterLabel": "Folio character sort order",
  "sort.searchPlaceholder": "Search",
  "sort.searchLabel": "Search character names",
  "globalChat.label": "Search all chats",
  "globalChat.placeholder": "Search chat contents",
  "globalChat.submit": "Search",
  "globalChat.prompt": "Find words or phrases in the original text of all chats.",
  "globalChat.promptDetail": "Translations are not included in search.",
  "globalChat.switchToChat": "Switch to chat search",
  "globalChat.switchToCharacter": "Switch to character search",
  "globalChat.loading": "Searching chats…",
  "globalChat.empty": "No matching chats.",
  "globalChat.error": "Chat search failed. Please try again.",
  "globalChat.limit": "Up to {0} results",
  "globalChat.group": "Group chat",
  "filter.tagLabel": "Filter character tags",
  "filter.tagMenu": "Select character tags",
  "page.characterLabel": "Character pages",
  "settings.cleanupTitle": "Clear Folio's saved data?",
  "settings.cleanupHelp": "About saved data cleanup",
  "settings.cleanupMessage": "Settings, sorting preferences, pins, and notes will be deleted and reset to defaults. Characters and chats will not be deleted.",
  "drawer.sortLabel": "Sort chats for {0}",
  "drawer.close": "Close",
  "search.chats": "Search chat titles",
  "empty.chats": "No saved chats yet.",
  "empty.chatSearch": "No matching chat titles.",
  "chat.open": "Open {0}. Long-press for actions{1}",
  "chat.pinnedSuffix": ". Pinned",
  "chat.last": "Last opened",
  "chat.menu": "Chat menu for {0}",
  "chat.rename": "Rename",
  "chat.delete": "Delete",
  "chat.deleteLabel": "Delete {0}",
  "chat.deleteTitle": "Delete chat",
  "chat.newChat": "Start new chat",
  "chat.pin": "Pin chat",
  "chat.unpin": "Unpin chat",
  "chat.pageLabel": "Chat pages",
  "delete.title": "Delete this chat?",
  "delete.message": "“{0}” cannot be recovered after deletion.",
  "delete.fallback": "Delete “{0}”?\nThis cannot be undone.",
  "rename.title": "Rename chat",
  "rename.prompt": "Enter a new chat title.",
  "action.save": "Save",
  "action.cancel": "Cancel",
  "rename.unavailable": "Cannot rename this chat.",
  "rename.empty": "Enter at least one character for the chat name.",
  "rename.duplicate": "A chat with this name already exists.",
  "error.characterMissing": "Character not found.",
  "error.rename": "Could not rename the chat.",
  "error.delete": "Could not delete the chat.",
  "error.loadChats": "Could not load chats.",
  "error.cleanup": "Could not confirm that Folio data was cleared. Please check the connection and try again.",
  "action.retry": "Retry",
  "error.startChat": "Could not start a new chat.",
  "error.openChat": "Could not open the chat.",
  "loading.chats": "Loading chats…",
  "memo.title": "{0} · note",
  "memo.placeholder": "A short note about this character",
  "memo.label": "Note for {0}, up to {1} characters",
  "settings.enabled": "Enable Folio",
  "settings.enabledHelp": "About enabling Folio",
  "settings.enabledMessage": "While Folio is enabled, both Recent Chats limits are set to 1 and the native welcome panel is hidden. Disabling Folio restores the previous limits unless they were changed elsewhere.",
  "settings.common": "Shared settings",
  "settings.data": "Data management",
  "settings.quality": "Portrait quality",
  "settings.qualityLow": "Low-resolution thumbnail",
  "settings.qualityHigh": "High-resolution original",
  "settings.ratio": "Portrait ratio",
  "settings.ratioPortrait": "Portrait (2:3)",
  "settings.ratioSquare": "Square (1:1)",
  "settings.columns": "Portrait display settings",
  "settings.desktop": "Across (🖥️)",
  "settings.mobile": "Across (📱)",
  "unit.count": "{0} items",
  "settings.characterPage": "Portraits per page",
  "settings.chatPage": "Chats per page",
  "settings.font": "Font size",
  "settings.corner": "Corners",
  "settings.cornerSharp": "Sharp",
  "settings.cornerRound": "Rounded",
  "settings.clean": "Clean up saved data",
  "settings.exposureCount": "Display count",
  "settings.rows": "Vertical rows",
  "unit.rows": "{0} rows"
});
function tr(key, ...values) {
    const fallback = UI_ENGLISH[key] ?? key;
    let translated = fallback;
    try {
        translated = safeContext()?.translate?.(fallback, 'folio.' + key) || fallback;
    } catch {
        // English fallback when the host has no locale translator.
    }
    return String(translated).replace(/\{(\d+)\}/g, (token, index) => String(values[Number(index)] ?? token));
}

function uiSortLabel(mode) {
    return tr('sort.' + mode);
}

function uiChatSortLabel(mode) {
    return tr('chatSort.' + mode);
}

function translateSettingsText(container) {
    if (!(container instanceof HTMLElement)) return;
    for (const element of container.querySelectorAll('[data-folio-i18n]')) {
        element.textContent = tr(element.getAttribute('data-folio-i18n'));
    }
    for (const option of container.querySelectorAll('[data-folio-count]')) {
        option.textContent = tr('unit.count', Number(option.getAttribute('data-folio-count')));
    }
    for (const option of container.querySelectorAll('[data-folio-rows]')) {
        option.textContent = tr('unit.rows', Number(option.getAttribute('data-folio-rows')));
    }
}

function createElement(tagName, className = '', text = '') {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function createIcon(name, className = '') {
    const icon = createElement('i', `fa-solid fa-${name} ${className}`.trim());
    icon.setAttribute('aria-hidden', 'true');
    return icon;
}

function getCharacterName(character) {
    return String(character?.name || character?.data?.name || tr('character.unnamed')).trim();
}

function getAvatarKey(character) {
    return typeof character?.avatar === 'string' ? character.avatar : '';
}

function getLastChatId(character) {
    // ST already stores the selected individual chat ID on its character card.
    // Its aggregate timestamp cannot identify which filename to open.
    return typeof character?.chat === 'string' && character.chat.trim() ? character.chat : '';
}

function getResumableChatId(character, ctx = safeContext()) {
    const currentId = getLastChatId(character);
    const replacement = ctx?.extensionSettings?.[MODULE_NAME]?.deletedLastReplacement?.[getAvatarKey(character)];
    return currentId === replacement ? '' : currentId;
}

function saveDeletedLastReplacement(avatar, value, ctx = context()) {
    const moduleSettings = ctx.extensionSettings[MODULE_NAME];
    const replacements = moduleSettings?.deletedLastReplacement;
    if (value) {
        if (replacements?.[avatar] === value) return false;
        (ensureModuleSettings(ctx).deletedLastReplacement ??= {})[avatar] = value;
    } else {
        if (!replacements || !Object.hasOwn(replacements, avatar)) return false;
        delete replacements[avatar];
        if (!Object.keys(replacements).length) delete moduleSettings.deletedLastReplacement;
        cleanEmptySettings(ctx);
    }
    return true;
}

function getCharacterInitial(character) {
    return Array.from(getCharacterName(character))[0] || '?';
}

function parseTimestamp(value) {
    if (value === null || value === undefined || value === '') return 0;
    const numeric = Number(value);
    if (Number.isFinite(numeric)) {
        return numeric > 0 && numeric < 1e12 ? numeric * 1000 : numeric;
    }
    const parsed = Date.parse(String(value));
    return Number.isFinite(parsed) ? parsed : 0;
}

function parseChatSize(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

function compareByRecent(left, right) {
    const leftAvatar = getAvatarKey(left.character);
    const rightAvatar = getAvatarKey(right.character);
    const leftSession = sessionRecentByAvatar.get(leftAvatar) || 0;
    const rightSession = sessionRecentByAvatar.get(rightAvatar) || 0;
    if (leftSession !== rightSession) return rightSession - leftSession;

    const leftLastChat = parseTimestamp(left.character?.date_last_chat);
    const rightLastChat = parseTimestamp(right.character?.date_last_chat);
    if (leftLastChat !== rightLastChat) return rightLastChat - leftLastChat;

    return collator.compare(getCharacterName(left.character), getCharacterName(right.character));
}

function shuffleCharacterOrder(contextValue = safeContext()) {
    const avatars = Array.isArray(contextValue?.characters)
        ? contextValue.characters.map(getAvatarKey).filter(Boolean)
        : [];
    for (let i = avatars.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [avatars[i], avatars[j]] = [avatars[j], avatars[i]];
    }
    if (avatars.length > 1 && avatars.every((avatar, index) => randomOrderByAvatar.get(avatar) === index)) {
        avatars.push(avatars.shift());
    }
    randomOrderByAvatar.clear();
    avatars.forEach((avatar, rank) => randomOrderByAvatar.set(avatar, rank));
}

function ensureRandomCharacterOrder(contextValue = safeContext()) {
    const characters = contextValue?.characters;
    if (!Array.isArray(characters)) return;
    if (!randomOrderByAvatar.size) {
        shuffleCharacterOrder(contextValue);
        return;
    }
    for (const character of characters) {
        const avatar = getAvatarKey(character);
        if (avatar && !randomOrderByAvatar.has(avatar)) randomOrderByAvatar.set(avatar, randomOrderByAvatar.size);
    }
}

function compareCharacterRecords(left, right, sortMode = currentSortMode) {
    const compareNames = () => collator.compare(getCharacterName(left.character), getCharacterName(right.character));
    if (sortMode === 'random') {
        return (randomOrderByAvatar.get(getAvatarKey(left.character)) ?? Number.MAX_SAFE_INTEGER)
            - (randomOrderByAvatar.get(getAvatarKey(right.character)) ?? Number.MAX_SAFE_INTEGER) || compareNames();
    }
    if (sortMode === 'name-asc') return compareNames();
    if (sortMode === 'name-desc') return -compareNames();
    if (sortMode === 'chat-size-desc') {
        const sizeComparison = parseChatSize(right.character?.chat_size) - parseChatSize(left.character?.chat_size);
        return sizeComparison || compareByRecent(left, right);
    }
    return compareByRecent(left, right);
}

function getCharactersForDisplay(contextValue = safeContext(), sortMode = currentSortMode) {
    const characters = contextValue?.characters;
    if (!Array.isArray(characters)) return [];
    if (sortMode === 'random') ensureRandomCharacterOrder(contextValue);

    const sorted = characters
        .map((character, characterId) => ({ character, characterId }))
        .filter(({ character }) => character && getAvatarKey(character))
        .sort((left, right) => compareCharacterRecords(left, right, sortMode));
    const pinned = getStoredPinnedAvatars(contextValue);
    if (!pinned.length) return sorted;

    const pinnedOrder = new Map(pinned.map((avatar, index) => [avatar, index]));
    const pinnedRecords = [];
    const unpinnedRecords = [];
    for (const record of sorted) {
        if (pinnedOrder.has(getAvatarKey(record.character))) pinnedRecords.push(record);
        else unpinnedRecords.push(record);
    }
    pinnedRecords.sort((left, right) => (
        pinnedOrder.get(getAvatarKey(left.character)) - pinnedOrder.get(getAvatarKey(right.character))
    ));
    return [...pinnedRecords, ...unpinnedRecords];
}

function getAvailableTags(contextValue = safeContext()) {
    const tags = Array.isArray(contextValue?.tags) ? contextValue.tags : [];
    return tags
        .filter(tag => tag && tag.id !== undefined && String(tag.name || '').trim())
        .map(tag => ({ id: String(tag.id), name: String(tag.name).trim() }))
        .sort((left, right) => collator.compare(left.name, right.name));
}

function getCharacterTags(character, contextValue = safeContext(), availableTags = getAvailableTags(contextValue)) {
    const tagMap = contextValue?.tagMap;
    const assigned = tagMap && typeof tagMap === 'object' ? tagMap[getAvatarKey(character)] : null;
    if (!Array.isArray(assigned) || assigned.length === 0) return [];

    const assignedIds = new Set(assigned.map(value => String(value)));
    const seen = new Set();
    return availableTags.filter(tag => {
        if (!assignedIds.has(tag.id) || seen.has(tag.id)) return false;
        seen.add(tag.id);
        return true;
    });
}

function characterMatchesSelectedTags(character, selectedTagIds = currentTagIds, contextValue = safeContext()) {
    if (!(selectedTagIds instanceof Set) || selectedTagIds.size === 0) return true;
    const tagMap = contextValue?.tagMap;
    const assigned = tagMap && typeof tagMap === 'object' ? tagMap[getAvatarKey(character)] : null;
    if (!Array.isArray(assigned)) return false;
    const assignedTagIds = new Set(assigned.map(value => String(value)));
    return Array.from(selectedTagIds).every(tagId => assignedTagIds.has(String(tagId)));
}

function updateTagFilterControl(availableTags, selectedIds = currentTagIds) {
    const { tagButton: button, tagLabel: label } = shelf;
    const selectedNames = availableTags
        .filter(tag => selectedIds.has(tag.id))
        .map(tag => tag.name);
    const selectedCount = selectedNames.length;
    const selection = selectedNames.join(', ');
    if (shelf.tagSelection === selection) return;
    shelf.tagSelection = selection;
    label.textContent = selection || tr('filter.tags');
    button.title = selection || tr('filter.all');
    button.classList.toggle('is-filtered', selectedCount > 0);
    button.setAttribute(
        'aria-label',
        selectedCount ? tr('filter.selected', selectedCount) : tr('filter.allSelected'),
    );
}

function getStoredSortMode(contextValue = safeContext()) {
    const value = contextValue?.extensionSettings?.[MODULE_NAME]?.sortMode;
    return SORT_MODE_VALUES.has(value) ? value : DEFAULT_SORT_MODE;
}

function getStoredChatSortMode(contextValue = safeContext()) {
    const value = contextValue?.extensionSettings?.[MODULE_NAME]?.chatSortMode;
    return CHAT_SORT_MODE_VALUES.has(value) ? value : DEFAULT_CHAT_SORT_MODE;
}

function getStoredNotes(contextValue = safeContext()) {
    const notes = contextValue?.extensionSettings?.[MODULE_NAME]?.notesByAvatar;
    if (!notes || typeof notes !== 'object' || Array.isArray(notes)) return null;
    return notes;
}

function getStoredNote(avatar, notes = getStoredNotes()) {
    const value = notes?.[avatar];
    return typeof value === 'string' ? value : '';
}

function trimNote(value) {
    return Array.from(String(value || '').trim()).slice(0, NOTE_LIMIT).join('');
}

function ensureModuleSettings(contextValue) {
    if (
        !contextValue.extensionSettings[MODULE_NAME] ||
        typeof contextValue.extensionSettings[MODULE_NAME] !== 'object' ||
        Array.isArray(contextValue.extensionSettings[MODULE_NAME])
    ) {
        contextValue.extensionSettings[MODULE_NAME] = {};
    }
    return contextValue.extensionSettings[MODULE_NAME];
}

function normalizeSettingValue(key, rawValue) {
    const options = SETTING_OPTIONS[key];
    if (!options) return DEFAULT_SETTINGS[key];
    if (typeof DEFAULT_SETTINGS[key] === 'number') {
        const numeric = Number(rawValue);
        return options.has(numeric) ? numeric : DEFAULT_SETTINGS[key];
    }
    return options.has(rawValue) ? rawValue : DEFAULT_SETTINGS[key];
}

function devicePreferenceKey(device, key) {
    return device + key[0].toUpperCase() + key.slice(1);
}

function getDevicePreference(device, key, stored) {
    const raw = stored?.[devicePreferenceKey(device, key)];
    const value = typeof DEFAULT_SETTINGS[key] === 'number' ? Number(raw) : raw;
    return SETTING_OPTIONS[key].has(value)
        ? value
        : normalizeSettingValue(key, stored?.[key]);
}

function saveDevicePreference(device, key, rawValue) {
    if (!DEVICES.includes(device) || !DEVICE_PREFERENCE_KEYS.includes(key)) return;
    const value = typeof DEFAULT_SETTINGS[key] === 'number' ? Number(rawValue) : rawValue;
    if (!SETTING_OPTIONS[key].has(value)) return;
    const ctx = context();
    const stored = ctx.extensionSettings?.[MODULE_NAME];
    if (getDevicePreference(device, key, stored) === value) return;
    // Retain legacy shared keys as read-only fallbacks. An explicit default
    // must remain stored when the previous shared value was not the default.
    ensureModuleSettings(ctx)[devicePreferenceKey(device, key)] = value;
    ctx.saveSettingsDebounced?.();
    if (device === getActiveDevice()) handlePreferenceChange(key);
}

function getDeviceFontScale(device, stored) {
    const value = Number(stored?.[`${device}FontScale`]);
    return SETTING_OPTIONS.fontScale.has(value)
        ? value
        : normalizeSettingValue('fontScale', stored?.fontScale);
}

function saveDeviceFontScale(device, rawValue) {
    if (!DEVICES.includes(device) || !SETTING_OPTIONS.fontScale.has(Number(rawValue))) return;
    const value = Number(rawValue);
    const ctx = context();
    const stored = ctx.extensionSettings?.[MODULE_NAME];
    if (getDeviceFontScale(device, stored) !== value) {
        // Store even an explicit 100% so a non-default legacy value cannot override it.
        ensureModuleSettings(ctx)[`${device}FontScale`] = value;
        ctx.saveSettingsDebounced?.();
    }
    if (device === getActiveDevice()) applyContentFontScale(value);
}

function getFolioSettings(contextValue = safeContext()) {
    const stored = contextValue?.extensionSettings?.[MODULE_NAME];
    return {
        enabled: normalizeSettingValue('enabled', stored?.enabled),
        imageQuality: getDevicePreference(getActiveDevice(), 'imageQuality', stored),
        portraitRatio: getDevicePreference(getActiveDevice(), 'portraitRatio', stored),
        portraitRows: getDevicePreference(getActiveDevice(), 'portraitRows', stored),
        fontScale: getDeviceFontScale(getActiveDevice(), stored),
        desktopFontScale: getDeviceFontScale('desktop', stored),
        mobileFontScale: getDeviceFontScale('mobile', stored),
        cornerStyle: getDevicePreference(getActiveDevice(), 'cornerStyle', stored),
        chatPageSize: getDevicePreference(getActiveDevice(), 'chatPageSize', stored),
    };
}

function detectActiveDevice(info = globalThis.navigator) {
    const ua = info?.userAgent || '';
    if (info?.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod|Windows Phone|IEMobile|BlackBerry|BB10|Opera Mini|Opera Mobi/i.test(ua)) return 'mobile';
    // iPadOS can present a desktop Mac user agent, even in Safari.
    if (info?.platform === 'MacIntel' && Number(info?.maxTouchPoints) > 1) return 'mobile';
    return 'desktop';
}

function getActiveDevice() {
    return ACTIVE_DEVICE;
}

function getDeviceAppearance(device, ctx = safeContext()) {
    const stored = ctx?.extensionSettings?.[MODULE_NAME];
    const layout = stored?.shelfLayout?.[device];
    const style = Object.hasOwn(CARD_STYLES, layout?.style) ? layout.style : 'basic';
    const profile = layout?.styles?.[style];
    const allowedColumns = DEVICE_COLUMNS[device];
    // Read the previous explicit count as the Basic profile's fallback. Keep
    // the original keys on disk so the pre-profile release can read them.
    const savedColumns = Number(profile?.columns);
    const legacyColumns = Number(stored?.[`${device}Columns`]);
    let columns = CARD_STYLES[style][device];
    if (allowedColumns.has(savedColumns)) columns = savedColumns;
    else if (style === 'basic' && allowedColumns.has(legacyColumns)) columns = legacyColumns;
    const display = {};
    for (const [key, value] of Object.entries(DISPLAY_DEFAULTS)) {
        display[key] = typeof profile?.[key] === 'boolean' ? profile[key] : value;
    }
    return { style, view: layout?.view === 'list' ? 'list' : 'grid', columns, ...display };
}

function saveDeviceAppearance(device, key, value) {
    const ctx = context();
    const current = getDeviceAppearance(device, ctx);
    if (current[key] === value) return;
    const stored = ensureModuleSettings(ctx);
    const layout = (stored.shelfLayout ??= {})[device] ??= {};
    if (key === 'style' || key === 'view') {
        layout[key] = value;
    } else {
        const profile = (layout.styles ??= {})[current.style] ??= {};
        profile[key] = value;
    }
    ctx.saveSettingsDebounced?.();
    if (settingsElement) syncAppearanceControls(settingsElement, ctx);
    if (device !== getActiveDevice() || !rootElement?.isConnected) return;
    if (key === 'columns' || key === 'view' || key === 'style') currentCharacterPage = 1;
    renderCharacterGrid();
}

function isRuntimeCurrent(revision = runtimeRevision) {
    return lifecycleEnabled && folioRuntimeActive && revision === runtimeRevision;
}

function saveEnabledPreferenceImmediately() {
    const execute = async () => {
        try {
            await saveSettings();
        } catch (error) {
            typeof slothDebug !== "undefined" && slothDebug.record('settings.save.failed', null, 'error');
            console.error('[Folio] Failed to save the enabled preference:', error);
        }
    };
    const queued = enabledSaveQueue ? enabledSaveQueue.then(execute, execute) : execute();
    const tracked = queued.finally(() => {
        if (enabledSaveQueue === tracked) enabledSaveQueue = null;
    });
    enabledSaveQueue = tracked;
    return tracked;
}

function savePreference(key, rawValue) {
    if (!Object.hasOwn(DEFAULT_SETTINGS, key)) return false;
    const nextValue = normalizeSettingValue(key, rawValue);
    const ctx = context();
    const currentValue = getFolioSettings(ctx)[key];
    if (nextValue === currentValue) return false;

    if (nextValue === DEFAULT_SETTINGS[key]) {
        const moduleSettings = ctx.extensionSettings?.[MODULE_NAME];
        if (moduleSettings && typeof moduleSettings === 'object' && !Array.isArray(moduleSettings)) {
            delete moduleSettings[key];
            cleanEmptySettings(ctx);
        }
    } else {
        ensureModuleSettings(ctx)[key] = nextValue;
    }

    handlePreferenceChange(key);
    if (key === 'enabled') {
        void saveEnabledPreferenceImmediately();
    } else {
        ctx.saveSettingsDebounced?.();
    }
    return true;
}

function getPinnedChatIds(avatar, contextValue = safeContext()) {
    const value = contextValue?.extensionSettings?.[MODULE_NAME]?.pinnedChatsByAvatar?.[avatar];
    if (!Array.isArray(value)) return [];
    return Array.from(new Set(value.filter(id => typeof id === 'string' && id)));
}

function savePinnedChatIds(avatar, ids) {
    if (!avatar) return;
    const ctx = context();
    const next = Array.from(new Set((Array.isArray(ids) ? ids : []).filter(id => typeof id === 'string' && id)));
    const moduleSettings = ctx.extensionSettings?.[MODULE_NAME];
    if (next.length) {
        const settings = ensureModuleSettings(ctx);
        if (!settings.pinnedChatsByAvatar || typeof settings.pinnedChatsByAvatar !== 'object' ||
            Array.isArray(settings.pinnedChatsByAvatar)) settings.pinnedChatsByAvatar = {};
        settings.pinnedChatsByAvatar[avatar] = next;
    } else if (moduleSettings?.pinnedChatsByAvatar && typeof moduleSettings.pinnedChatsByAvatar === 'object') {
        delete moduleSettings.pinnedChatsByAvatar[avatar];
        if (!Object.keys(moduleSettings.pinnedChatsByAvatar).length) delete moduleSettings.pinnedChatsByAvatar;
        cleanEmptySettings(ctx);
    } else return;
    ctx.saveSettingsDebounced?.();
}

function togglePinnedChat(avatar, fileId) {
    if (!avatar || !fileId) return;
    const pinned = getPinnedChatIds(avatar);
    const index = pinned.indexOf(fileId);
    if (index < 0) pinned.push(fileId);
    else pinned.splice(index, 1);
    savePinnedChatIds(avatar, pinned);
    const state = activeChatState;
    if (state?.body?.isConnected && getAvatarKey(state.character) === avatar) {
        currentChatPage = 1;
        renderChatRows(state.body, state.character, state.chats);
    }
}

function migratePinnedChatId(avatar, oldFileId, newFileId) {
    if (!avatar || !oldFileId || !newFileId || oldFileId === newFileId) return;
    const pinned = getPinnedChatIds(avatar);
    const index = pinned.indexOf(oldFileId);
    if (index < 0) return;
    if (pinned.includes(newFileId)) pinned.splice(index, 1);
    else pinned[index] = newFileId;
    savePinnedChatIds(avatar, pinned);
}

function removePinnedChatId(avatar, fileId) {
    const pinned = getPinnedChatIds(avatar);
    if (!pinned.includes(fileId)) return false;
    savePinnedChatIds(avatar, pinned.filter(id => id !== fileId));
    return true;
}

function migratePinnedChatsForAvatar(oldAvatar, newAvatar) {
    if (!oldAvatar || !newAvatar || oldAvatar === newAvatar) return;
    const previous = getPinnedChatIds(oldAvatar);
    if (!previous.length) return;
    savePinnedChatIds(newAvatar, [...getPinnedChatIds(newAvatar), ...previous]);
    savePinnedChatIds(oldAvatar, []);
}

function deletePinnedChatsForAvatar(avatar) {
    if (avatar) savePinnedChatIds(avatar, []);
}

function getStoredPinnedAvatars(contextValue = safeContext()) {
    const value = contextValue?.extensionSettings?.[MODULE_NAME]?.pinnedAvatars;
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    return value.filter(avatar => typeof avatar === 'string' && avatar && !seen.has(avatar) && seen.add(avatar));
}

function savePinnedAvatars(avatars) {
    const ctx = context();
    const normalized = Array.from(new Set((Array.isArray(avatars) ? avatars : []).filter(value => typeof value === 'string' && value)));
    if (normalized.length) {
        ensureModuleSettings(ctx).pinnedAvatars = normalized;
    } else {
        const moduleSettings = ctx.extensionSettings?.[MODULE_NAME];
        if (moduleSettings && typeof moduleSettings === 'object' && !Array.isArray(moduleSettings)) {
            delete moduleSettings.pinnedAvatars;
            cleanEmptySettings(ctx);
        }
    }
    ctx.saveSettingsDebounced?.();
}

function togglePinnedAvatar(avatar) {
    if (!avatar) return;
    const pinned = getStoredPinnedAvatars();
    const index = pinned.indexOf(avatar);
    if (index >= 0) pinned.splice(index, 1);
    else pinned.push(avatar);
    savePinnedAvatars(pinned);
    currentCharacterPage = 1;
    renderCharacterGrid();
}

function cleanEmptySettings(contextValue) {
    const moduleSettings = contextValue?.extensionSettings?.[MODULE_NAME];
    if (!moduleSettings || typeof moduleSettings !== 'object' || Array.isArray(moduleSettings)) return;

    const notes = moduleSettings.notesByAvatar;
    if (notes && typeof notes === 'object' && !Array.isArray(notes) && Object.keys(notes).length === 0) {
        delete moduleSettings.notesByAvatar;
    }
    if (Object.keys(moduleSettings).length === 0) {
        delete contextValue.extensionSettings[MODULE_NAME];
    }
}

async function clearStoredFolioData(contextValue = context(), shouldContinue = null) {
    const extensionSettings = contextValue?.extensionSettings;
    if (!extensionSettings || typeof extensionSettings !== 'object') return false;

    if (enabledSaveQueue) await enabledSaveQueue;
    if (typeof shouldContinue === 'function' && !shouldContinue()) return null;
    if (!Object.hasOwn(extensionSettings, MODULE_NAME)) return false;
    const previous = extensionSettings[MODULE_NAME];
    delete extensionSettings[MODULE_NAME];
    try {
        await saveSettings();
        // The native save helper returns void even on failure. Verify only
        // during an explicit cleanup, never during normal shelf rendering.
        const response = await fetch('/api/settings/get', {
            method: 'POST',
            headers: contextValue.getRequestHeaders(),
            body: JSON.stringify({}),
            cache: 'no-cache',
        });
        if (!response.ok) throw new Error('Could not verify saved settings.');
        const result = await response.json();
        const saved = typeof result?.settings === 'string' ? JSON.parse(result.settings) : null;
        if (!saved?.extension_settings || typeof saved.extension_settings !== 'object'
            || Object.hasOwn(saved.extension_settings, MODULE_NAME)
            || Object.hasOwn(extensionSettings, MODULE_NAME)) {
            throw new Error('Folio cleanup was not confirmed.');
        }
        return true;
    } catch (error) {
        // Restore only our own snapshot, and never overwrite a newer setting.
        if (contextValue.extensionSettings === extensionSettings
            && safeContext()?.extensionSettings === extensionSettings
            && !Object.hasOwn(extensionSettings, MODULE_NAME)) {
            extensionSettings[MODULE_NAME] = previous;
        }
        throw error;
    }
}

function saveNote(avatar, rawValue) {
    if (!avatar) return false;
    const ctx = context();
    const nextValue = trimNote(rawValue);
    const previousValue = getStoredNote(avatar);
    if (nextValue === previousValue) return false;

    if (nextValue) {
        const moduleSettings = ensureModuleSettings(ctx);
        if (!moduleSettings.notesByAvatar || typeof moduleSettings.notesByAvatar !== 'object' || Array.isArray(moduleSettings.notesByAvatar)) {
            moduleSettings.notesByAvatar = {};
        }
        moduleSettings.notesByAvatar[avatar] = nextValue;
    } else {
        const notes = getStoredNotes();
        if (!notes || !Object.hasOwn(notes, avatar)) return false;
        delete notes[avatar];
        cleanEmptySettings(ctx);
    }

    ctx.saveSettingsDebounced?.();
    updateVisibleNote(avatar, nextValue);
    return true;
}

function saveSortMode(sortMode) {
    if (!SORT_MODE_VALUES.has(sortMode)) return false;
    if (sortMode === 'random') {
        shuffleCharacterOrder();
        if (sortMode === currentSortMode) {
            currentCharacterPage = 1;
            renderCharacterGrid();
            return true;
        }
    }
    if (sortMode === currentSortMode) return false;
    const ctx = context();
    currentSortMode = sortMode;

    if (sortMode === DEFAULT_SORT_MODE) {
        const moduleSettings = ctx.extensionSettings?.[MODULE_NAME];
        if (moduleSettings && typeof moduleSettings === 'object' && !Array.isArray(moduleSettings)) {
            delete moduleSettings.sortMode;
            cleanEmptySettings(ctx);
        }
    } else {
        ensureModuleSettings(ctx).sortMode = sortMode;
    }

    ctx.saveSettingsDebounced?.();
    currentCharacterPage = 1;
    renderCharacterGrid();
    return true;
}

function saveChatSortMode(sortMode) {
    if (!CHAT_SORT_MODE_VALUES.has(sortMode) || sortMode === currentChatSortMode) return false;
    const ctx = context();
    currentChatSortMode = sortMode;

    if (sortMode === DEFAULT_CHAT_SORT_MODE) {
        const moduleSettings = ctx.extensionSettings?.[MODULE_NAME];
        if (moduleSettings && typeof moduleSettings === 'object' && !Array.isArray(moduleSettings)) {
            delete moduleSettings.chatSortMode;
            cleanEmptySettings(ctx);
        }
    } else {
        ensureModuleSettings(ctx).chatSortMode = sortMode;
    }

    ctx.saveSettingsDebounced?.();
    currentChatPage = 1;
    return true;
}

function migrateNote(oldAvatar, newAvatar) {
    if (!oldAvatar || !newAvatar || oldAvatar === newAvatar) return;
    const ctx = safeContext();
    const notes = getStoredNotes();
    if (!ctx || !notes || !Object.hasOwn(notes, oldAvatar)) return;

    if (!getStoredNote(newAvatar, notes)) notes[newAvatar] = notes[oldAvatar];
    delete notes[oldAvatar];
    cleanEmptySettings(ctx);
    ctx.saveSettingsDebounced?.();
}

function deleteNoteForAvatar(avatar) {
    if (!avatar) return;
    const ctx = safeContext();
    const notes = getStoredNotes();
    if (!ctx || !notes || !Object.hasOwn(notes, avatar)) return;

    delete notes[avatar];
    cleanEmptySettings(ctx);
    ctx.saveSettingsDebounced?.();
}

function migratePinnedAvatar(oldAvatar, newAvatar) {
    if (!oldAvatar || !newAvatar || oldAvatar === newAvatar) return;
    const pinned = getStoredPinnedAvatars();
    const oldIndex = pinned.indexOf(oldAvatar);
    if (oldIndex < 0) return;
    if (pinned.includes(newAvatar)) pinned.splice(oldIndex, 1);
    else pinned[oldIndex] = newAvatar;
    savePinnedAvatars(pinned);
}

function deletePinnedAvatar(avatar) {
    if (!avatar) return;
    const pinned = getStoredPinnedAvatars();
    const next = pinned.filter(value => value !== avatar);
    if (next.length !== pinned.length) savePinnedAvatars(next);
}

function getThumbnailUrl(character, contextValue = safeContext()) {
    const avatar = getAvatarKey(character);
    if (!avatar || avatar === 'none') return default_avatar;
    if (typeof contextValue?.getThumbnailUrl === 'function') {
        return contextValue.getThumbnailUrl('avatar', avatar);
    }
    return `/thumbnail?type=avatar&file=${encodeURIComponent(avatar)}`;
}

function getOriginalAvatarUrl(character) {
    const avatar = getAvatarKey(character);
    return !avatar || avatar === 'none' ? default_avatar : formatCharacterAvatar(avatar);
}

function getPortraitUrl(character, contextValue, imageQuality) {
    const url=imageQuality === 'low'
        ? getThumbnailUrl(character, contextValue)
        : getOriginalAvatarUrl(character);
    return versionedPortrait(url,'char',getAvatarKey(character));
}

function findDirectWelcomePanel(chatElement = document.getElementById('chat')) {
    if (!chatElement) return null;
    return Array.from(chatElement.children).find(
        child => child instanceof HTMLElement && child.classList.contains('welcomePanel'),
    ) || null;
}

function scrollFolioToTopInsideChat(expectedRoot = rootElement) {
    if (
        !(expectedRoot instanceof HTMLElement)
        || !expectedRoot.isConnected
        || rootElement !== expectedRoot
    ) return false;
    const chatElement = expectedRoot.parentElement;
    if (!(chatElement instanceof HTMLElement) || chatElement.id !== 'chat') return false;

    const chatRect = chatElement.getBoundingClientRect();
    const rootRect = expectedRoot.getBoundingClientRect();
    const targetScrollTop = (Number(chatElement.scrollTop) || 0)
        + rootRect.top
        - chatRect.top
        - (Number(chatElement.clientTop) || 0);
    if (!Number.isFinite(targetScrollTop)) return false;

    chatElement.scrollTop = Math.max(0, targetScrollTop);
    return true;
}

function disconnectPortraitObserver() {
    portraitObserver?.disconnect();
    portraitObserver = null;
}

function loadPortrait(portrait) {
    if (!(portrait instanceof HTMLImageElement) || portrait.dataset.folioLoaded === 'true') return;
    const source = portrait.dataset.src;
    if (!source) return;
    portrait.dataset.folioLoaded = 'true';
    portrait.src = source;
    queueMicrotask(()=>refreshAvatarPortrait(portrait));
}
// A result is allowed to change only the still-connected, exact card.
// An external rename/change or shelf switch invalidates older promises.
const portraitRevisions=new WeakMap();
function refreshAvatarPortrait(image){
    if(!folioRuntimeActive||!image?.isConnected||image.dataset.folioLoaded!=='true')return;
    const card=image.closest('.folio-card');
    const kind=card?.dataset.kind,id=card?.dataset.avatar,fallback=image.dataset.src;
    if(!id||!fallback)return;
    const revision=(portraitRevisions.get(image)??0)+1,runRevision=runtimeRevision;
    portraitRevisions.set(image,revision);
    const target=multiAvatarTarget(kind,id);
    const live=()=>isRuntimeCurrent(runRevision)&&image.isConnected&&portraitRevisions.get(image)===revision&&image.closest('.folio-card')===card;
    if(!target){
        if(image.dataset.multiAvatarUrl){delete image.dataset.multiAvatarUrl;image.src=fallback;}
        return;
    }
    void listAvatarImage(kind,id,live).then(url=>{
        if(!live())return;
        const desired=url??fallback;
        if(url)image.dataset.multiAvatarUrl=url;else delete image.dataset.multiAvatarUrl;
        if(image.getAttribute('src')!==desired){image.hidden=false;image.src=desired;}
    });
}
let knownMultiAvatarApi=null;
function syncAvatarAvailability(){
    const api=multiAvatarApi();
    if(api===knownMultiAvatarApi)return;
    knownMultiAvatarApi=api;
    for(const image of rootElement?.querySelectorAll('.folio-portrait[data-folio-loaded="true"]')??[])refreshAvatarPortrait(image);
}
function onMultiAvatarChanged(payload){
    if(typeof payload?.key!=='string')return;
    invalidateAvatarImages(payload.key,payload.previousKey);
    for(const image of rootElement?.querySelectorAll('.folio-portrait[data-folio-loaded="true"]')??[]){
        const card=image.closest('.folio-card');
        const target=multiAvatarTarget(card?.dataset.kind,card?.dataset.avatar);
        if(target&&(target.key===payload.key||target.key===payload.previousKey))refreshAvatarPortrait(image);
    }
    peopleAvatarChanged(payload);
}

function observePortrait(portrait) {
    if (!(portrait instanceof HTMLImageElement)) return;
    if (typeof IntersectionObserver !== 'function') {
        loadPortrait(portrait);
        return;
    }
    if (!portraitObserver) {
        const observerRevision = runtimeRevision;
        const observer = new IntersectionObserver(entries => {
            if (!isRuntimeCurrent(observerRevision) || portraitObserver !== observer) return;
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const image = entry.target;
                observer.unobserve(image);
                loadPortrait(image);
            }
        }, { root: null, rootMargin: '280px 0px', threshold: 0.01 });
        portraitObserver = observer;
    }
    portraitObserver.observe(portrait);
}

function createChevron(className = '') {
    const chevron = createElement('span', `folio-chevron ${className}`.trim());
    chevron.setAttribute('aria-hidden', 'true');
    return chevron;
}

function closeMenu({ restoreFocus = false } = {}) {
    const previous = activeMenuElement?.folioAnchor;
    if (previous instanceof HTMLElement) previous.setAttribute('aria-expanded', 'false');
    activeMenuCleanup?.();
    activeMenuCleanup = null;
    activeMenuElement?.remove();
    activeMenuElement = null;
    if (restoreFocus && previous instanceof HTMLElement && previous.isConnected) previous.focus();
}

function positionMenu(menu, anchor, point) {
    const viewportPadding = 12;
    const menuRect = menu.getBoundingClientRect();
    let left = Number(point?.x);
    let top = Number(point?.y);

    if (!Number.isFinite(left) || !Number.isFinite(top)) {
        const anchorRect = anchor instanceof Element ? anchor.getBoundingClientRect() : null;
        left = anchorRect
            ? (menu.classList.contains('folio-menu-filter') ? anchorRect.right - menuRect.width : anchorRect.left)
            : viewportPadding;
        top = (anchorRect?.bottom ?? viewportPadding) + 6;
        if (top + menuRect.height > window.innerHeight - viewportPadding && anchorRect) {
            top = anchorRect.top - menuRect.height - 6;
        }
    }

    left = Math.min(Math.max(viewportPadding, left), Math.max(viewportPadding, window.innerWidth - menuRect.width - viewportPadding));
    top = Math.min(Math.max(viewportPadding, top), Math.max(viewportPadding, window.innerHeight - menuRect.height - viewportPadding));
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
}

function openMenu({ anchor = null, point = null, label = tr('menu.default'), items = [], closeOnSelect = true, compact = false, filterMenu = false } = {}) {
    closeMenu();
    if (!folioRuntimeActive || cleaningFolioData || !items.length) return;

    const menu = createElement('div', compact ? 'folio-menu folio-menu-compact' : 'folio-menu');
    if (filterMenu) menu.classList.add('folio-menu-filter');
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', label);
    menu.folioAnchor = anchor;
    if (anchor instanceof HTMLElement) anchor.setAttribute('aria-expanded', 'true');
    const settings = getFolioSettings();
    menu.style.fontSize = `${settings.fontScale}%`;
    menu.dataset.cornerStyle = settings.cornerStyle;

    const menuItems = [];
    const refreshMenuSelection = () => {
        for (const { button, item } of menuItems) {
            const role = item.role || 'menuitemradio';
            if (role === 'menuitem') {
                button.removeAttribute('aria-checked');
                button.classList.remove('is-selected');
                continue;
            }
            const selected = typeof item.selected === 'function' ? Boolean(item.selected()) : Boolean(item.selected);
            button.setAttribute('aria-checked', selected ? 'true' : 'false');
            button.classList.toggle('is-selected', selected);
        }
    };

    for (const item of items) {
        const button = createElement('button', 'folio-menu-item', item.label);
        button.type = 'button';
        button.setAttribute('role', item.role || 'menuitemradio');
        menuItems.push({ button, item });
        button.addEventListener('click', () => {
            if (closeOnSelect) closeMenu();
            item.action?.();
            if (!closeOnSelect && menu.isConnected) {
                refreshMenuSelection();
                button.focus();
            }
        });
        menu.appendChild(button);
    }
    refreshMenuSelection();

    document.body.appendChild(menu);
    positionMenu(menu, anchor, point);
    activeMenuElement = menu;

    const handleOutside = event => {
        if (menu.contains(event.target)) return;
        closeMenu();
    };
    const handleKeydown = event => {
        if (activeMenuElement !== menu) return;
        if (!menu.contains(document.activeElement)) {
            closeMenu();
            return;
        }
        const buttons = Array.from(menu.querySelectorAll('.folio-menu-item'));
        const index = buttons.indexOf(document.activeElement);
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeMenu({ restoreFocus: true });
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            buttons[(index + 1 + buttons.length) % buttons.length]?.focus();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            buttons[(index - 1 + buttons.length) % buttons.length]?.focus();
        } else if (event.key === 'Home') {
            event.preventDefault();
            buttons[0]?.focus();
        } else if (event.key === 'End') {
            event.preventDefault();
            buttons.at(-1)?.focus();
        }
    };
    menu.addEventListener('focusout', event => {
        if (activeMenuElement === menu && event.relatedTarget && !menu.contains(event.relatedTarget)) closeMenu();
    });
    const handleViewportChange = () => closeMenu();
    const handleScroll = event => {
        if (menu.contains(event.target)) return;
        closeMenu();
    };
    document.addEventListener('pointerdown', handleOutside, true);
    document.addEventListener('keydown', handleKeydown, true);
    window.addEventListener('resize', handleViewportChange, { once: true });
    window.addEventListener('scroll', handleScroll, { capture: true });
    activeMenuCleanup = () => {
        document.removeEventListener('pointerdown', handleOutside, true);
        document.removeEventListener('keydown', handleKeydown, true);
        window.removeEventListener('resize', handleViewportChange);
        window.removeEventListener('scroll', handleScroll, true);
    };
    menu.querySelector('.folio-menu-item')?.focus();
}

function schedulePressTimer(callback, delay) {
    const id = window.setTimeout(() => {
        pendingPressTimers.delete(id);
        callback();
    }, delay);
    pendingPressTimers.add(id);
    return id;
}

function cancelPressTimer(id) {
    if (id === null) return;
    window.clearTimeout(id);
    pendingPressTimers.delete(id);
}

function clearPressTimers() {
    for (const id of pendingPressTimers) window.clearTimeout(id);
    pendingPressTimers.clear();
}

function attachLongPress(element, callback) {
    let timer = null;
    let resetTimer = null;
    let startX = 0;
    let startY = 0;
    let triggered = false;

    const clear = () => {
        cancelPressTimer(timer);
        timer = null;
    };
    const cancelReset = () => {
        cancelPressTimer(resetTimer);
        resetTimer = null;
    };
    const finish = () => {
        clear();
        if (!triggered) return;
        cancelReset();
        // A synthesized click follows pointerup in the same event turn. Keep the
        // flag alive until that click has had a chance to consume it.
        resetTimer = schedulePressTimer(() => {
            resetTimer = null;
            triggered = false;
        }, 0);
    };
    element.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' || event.button !== 0) return;
        const pressRevision = runtimeRevision;
        clear();
        cancelReset();
        triggered = false;
        startX = event.clientX;
        startY = event.clientY;
        timer = schedulePressTimer(() => {
            timer = null;
            if (!isRuntimeCurrent(pressRevision) || !element.isConnected) return;
            triggered = true;
            callback({ x: startX, y: startY, sourceEvent: event });
        }, LONG_PRESS_DELAY);
    });
    element.addEventListener('pointermove', event => {
        if (Math.hypot(event.clientX - startX, event.clientY - startY) > LONG_PRESS_DISTANCE) clear();
    });
    element.addEventListener('pointerup', finish);
    element.addEventListener('pointercancel', finish);
    element.addEventListener('lostpointercapture', finish);

    return () => {
        if (!triggered) return false;
        cancelReset();
        triggered = false;
        return true;
    };
}

function renderPager(container, currentPage, totalPages, onChange, label) {
    if (!(container instanceof HTMLElement)) return;
    container.replaceChildren();
    const normalizedTotal = Math.max(1, Number(totalPages) || 1);
    const normalizedCurrent = Math.min(Math.max(1, Number(currentPage) || 1), normalizedTotal);
    container.hidden = normalizedTotal <= 1;
    container.setAttribute('aria-hidden', container.hidden ? 'true' : 'false');
    if (container.hidden) return;

    const previous = createElement('button', 'folio-page-button', '‹');
    previous.type = 'button';
    previous.disabled = normalizedCurrent <= 1;
    previous.setAttribute('aria-label', tr('page.previous', label));
    previous.addEventListener('click', () => onChange(normalizedCurrent - 1));
    const status = createElement('span', 'folio-page-status', `${normalizedCurrent} / ${normalizedTotal}`);
    status.setAttribute('aria-live', 'polite');
    const next = createElement('button', 'folio-page-button', '›');
    next.type = 'button';
    next.disabled = normalizedCurrent >= normalizedTotal;
    next.setAttribute('aria-label', tr('page.next', label));
    next.addEventListener('click', () => onChange(normalizedCurrent + 1));
    container.append(previous, status, next);
}

function buildCard({ avatar, name, note, pinned, characterTags, portraitUrl, canResume, showMemo, kind = 'char' }) {
    const card = createElement('article', 'folio-card');
    card.dataset.avatar = avatar;
    card.dataset.kind = kind;
    card.dataset.pinned = pinned ? 'true' : 'false';
    card.dataset.hasTags = characterTags.length ? 'true' : 'false';
    card.setAttribute('role', 'listitem');

    const portraitButton = createElement('button', 'folio-card-open');
    portraitButton.type = 'button';

    const portraitWrap = createElement('span', 'folio-portrait-wrap');
    const portrait = createElement('img', 'folio-portrait');
    portrait.alt = '';
    portrait.decoding = 'async';
    portrait.fetchPriority = 'low';
    portrait.draggable = false;
    portrait.dataset.src = portraitUrl;
    const portraitPlaceholder = createElement('span', 'folio-portrait-placeholder', Array.from(name)[0] || '?');
    portraitPlaceholder.hidden = false;
    portraitPlaceholder.setAttribute('aria-hidden', 'true');
    portrait.addEventListener('load', () => {
        portrait.hidden=false;
        portrait.classList.add('is-loaded');
        portraitPlaceholder.hidden = true;
    });
    portrait.addEventListener('error', () => {
        if(portrait.dataset.multiAvatarUrl){
            delete portrait.dataset.multiAvatarUrl;
            portrait.src=portrait.dataset.src;
            return;
        }
        portrait.hidden = true;
        portraitPlaceholder.hidden = false;
    });
    portraitWrap.append(portrait, portraitPlaceholder);
    const openLabel = kind === 'persona' ? pt('persona') + ': ' + name : pinned ? `${tr('card.openChats', name)} · ${tr('card.pinned')}` : tr('card.openChats', name);
    portraitButton.setAttribute('aria-label', openLabel);
    portraitWrap.appendChild(createElement('span', 'folio-portrait-name', name));
    portraitButton.appendChild(portraitWrap);

    const showPinMenu = point => {
        openMenu({
            anchor: portraitButton,
            point,
            label: tr('card.pinMenu', name),
            compact: true,
            items: [{
                label: pinned ? tr('card.unpin') : tr('card.pin'),
                selected: pinned,
                action: () => kind === 'persona' ? togglePersonaPin(avatar) : togglePinnedAvatar(avatar),
            },{
                label: pt(kind === 'persona' ? 'persona' : 'char'),
                role: 'menuitem',
                action: () => void managePerson(kind, avatar),
            },...(kind === 'persona' ? [{
                label: pt('apply'), role: 'menuitem',
                action: () => void applyPersonaFromShelf(avatar),
            }] : [])],
        });
    };
    const consumeLongPress = attachLongPress(portraitButton, showPinMenu);
    portraitButton.addEventListener('contextmenu', event => {
        event.preventDefault();
        showPinMenu({ x: event.clientX, y: event.clientY });
    });
    portraitButton.addEventListener('click', event => {
        if (consumeLongPress()) {
            event.preventDefault();
            return;
        }
        if (kind === 'persona') { void managePerson(kind, avatar); return; }
        const character = findCharacterByAvatar(avatar);
        if (character) void openCharacterDrawer(character);
    });
    portraitButton.addEventListener('keydown', event => {
        if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
        event.preventDefault();
        showPinMenu();
    });

    const body = createElement('div', 'folio-card-body');
    const meta = createElement('div', 'folio-card-meta');
    const nameButton = createElement('button', 'folio-character-name', name);
    nameButton.type = 'button';
    nameButton.title = name;
    nameButton.setAttribute('aria-label', openLabel);

    const tagList = characterTags.length ? createElement('ul', 'folio-card-tags') : null;
    if (tagList) {
        tagList.setAttribute('aria-label', tr('card.tags', name));
        tagList.title = characterTags.map(tag => tag.name).join(', ');
        const visibleTags = characterTags.slice(0, 2);
        for (const tag of visibleTags) {
            const badge = createElement('li', 'folio-card-tag', tag.name);
            badge.title = tag.name;
            tagList.appendChild(badge);
        }
        const omitted = characterTags.slice(visibleTags.length);
        card.dataset.hiddenTagCount = String(omitted.length);
        if (omitted.length) {
            const overflowBadge = createElement('li', 'folio-card-tag folio-card-tag-overflow', `+${omitted.length}`);
            overflowBadge.title = omitted.map(tag => tag.name).join(', ');
            overflowBadge.setAttribute('aria-label', tr('card.hiddenTags', omitted.length, overflowBadge.title));
            tagList.appendChild(overflowBadge);
        }
    }

    const nameLine = createElement('div', 'folio-name-line');
    nameLine.appendChild(nameButton);
    if (pinned) {
        const pin = createIcon('thumbtack', 'folio-pin-badge');
        pin.title = tr('card.pinned');
        nameLine.appendChild(pin);
    }
    if (canResume) {
        const resume = createElement('button', 'folio-resume');
        resume.type = 'button';
        resume.title = tr('card.resume', name);
        resume.setAttribute('aria-label', resume.title);
        resume.appendChild(createIcon('arrow-right', 'folio-resume-icon'));
        nameLine.appendChild(resume);
    }
    meta.appendChild(nameLine);
    if (tagList) meta.appendChild(tagList);
    body.appendChild(meta);
    let memoText = null;
    if (showMemo) {
        const memoButton = createElement('button', 'folio-memo-edit');
        memoButton.type = 'button';
        memoButton.setAttribute('aria-label', tr('card.editNote', name));
        memoText = createElement('span', note ? 'folio-memo' : 'folio-memo folio-memo-placeholder', note || '…');
        memoButton.appendChild(memoText);
        body.appendChild(memoButton);
    }
    card.append(portraitButton, body);
    return { card, portrait, memoText };
}

function handleShelfCardAction(event) {
    const button = event.target.closest?.('.folio-character-name, .folio-memo-edit, .folio-resume');
    if (!button) return;
    const card = button.closest('.folio-card');
    if (card?.dataset.kind === 'persona') {
        if (button.classList.contains('folio-memo-edit')) openPersonaMemo(card.dataset.avatar);
        else void managePerson('persona', card.dataset.avatar);
        return;
    }
    const character = findCharacterByAvatar(card?.dataset.avatar);
    if (!character) return;
    if (button.classList.contains('folio-memo-edit')) openMemoEditor(character);
    else if (button.classList.contains('folio-resume')) void resumeCharacterChat(character, button);
    else void openCharacterDrawer(character);
}


function personaSettings(ctx=safeContext()) {
    return ctx?.extensionSettings?.[MODULE_NAME] || {};
}
function personaPins(ctx=safeContext()) {
    return Array.isArray(personaSettings(ctx).personaPins) ? personaSettings(ctx).personaPins : [];
}
function togglePersonaPin(id) {
    const pins=personaPins(), next=pins.includes(id)?pins.filter(x=>x!==id):[...pins,id];
    ensureModuleSettings(context()).personaPins=next;
    context().saveSettingsDebounced?.();
    personaShelf.page=1;
    renderCharacterGrid();
}
function getPersonaMemo(id) {
    const notes=personaSettings().personaNotes;
    return Object.hasOwn(notes || {},id)?String(notes[id]||''):'';
}
function openPersonaMemo(id) {
    const person=personaList().find(x=>x.id===id);
    if (!person || !drawerElement) return;
    closeDrawer({restoreFocus:false});
    const fake={avatar:id,name:person.name};
    const header=buildDrawerHeader(fake,tr('memo.title',person.name));
    const img=header.querySelector('img'); if(img)img.src=personaPortrait(id);
    const body=createElement('div','folio-drawer-body folio-memo-body'),form=createElement('form','folio-memo-editor');
    const input=createElement('textarea','folio-memo-input');input.maxLength=NOTE_LIMIT;input.rows=3;input.value=getPersonaMemo(id);input.setAttribute('aria-label',tr('memo.label',person.name,NOTE_LIMIT));
    const actions=createElement('div','folio-memo-actions'),cancel=createElement('button','folio-button',tr('action.cancel')),save=createElement('button','folio-button primary',tr('action.save'));
    cancel.type='button';save.type='submit';cancel.addEventListener('click',()=>closeDrawer());actions.append(cancel,save);form.append(input,actions);
    form.addEventListener('submit',e=>{e.preventDefault();const notes=ensureModuleSettings(context()).personaNotes??={};const next=trimNote(input.value);if(next)notes[id]=next;else delete notes[id];context().saveSettingsDebounced?.();closeDrawer();renderCharacterGrid();});
    body.append(form);drawerElement.replaceChildren(header,body);showDrawer();input.focus();
}
async function managePerson(kind,id) {
    if (!folioRuntimeActive || cleaningFolioData || !id) return;
    closeMenu();closeDrawer({restoreFocus:false});
    const settings=getFolioSettings();
    await openPeopleEditor({kind,id,fontScale:settings.fontScale,corner:settings.cornerStyle,
        portraitVersion:portraitVersion(kind,id),
        refresh:(change={})=>{
            if(change.portraitVersion)portraitVersions.set(kind+':'+id,change.portraitVersion);
            if(change.avatarLibrary){
                rememberAvatarLibrary(kind,id,change.avatarLibrary);
                const card=shelfMode===kind?shelf?.cards.get(id):null;
                if(card?.portrait?.isConnected)refreshAvatarPortrait(card.portrait);
                return;
            }
            if(rootElement?.isConnected)renderCharacterGrid();
        },debug:(...args)=>slothDebug.record(...args)});
}
async function applyPersonaFromShelf(id) {
    if (!folioRuntimeActive || cleaningFolioData || !id) return;
    try { await applyPersona(id); await refreshPersonaShelf(); }
    catch(error){slothDebug.record('people.apply.failed',null,'warning');globalThis.toastr?.error?.(pt('error.unknown'));}
}
async function refreshPersonaShelf() {
    if(shelfMode!=='persona'||!rootElement?.isConnected)return;
    try { personaShelf.active=await activePersona(); } catch {personaShelf.active='';}
    if(shelfMode==='persona'&&rootElement?.isConnected)renderCharacterGrid();
}
function resetGlobalChatSearch() {
    globalSearchRequest?.controller.abort();
    globalSearchRequest = null;
    globalChatSearch = false;
}
function syncGlobalSearchModeIcon() {
    const { searchModeButton, searchIcon, search } = shelf;
    const showMode = shelfMode === 'char';
    const [previous, next] = showMode ? [searchIcon, searchModeButton] : [searchModeButton, searchIcon];
    if (previous.parentElement === search.parentElement) previous.replaceWith(next);
}
function updateGlobalChatSearchControls() {
    if (!shelf || !supportsGlobalChatSearch) return;
    const enabled = shelfMode === 'char' && globalChatSearch;
    const { searchModeButton, searchSubmit, search, tagButton, sortControl, viewToggle, grid, pager, globalResults } = shelf;
    syncGlobalSearchModeIcon();
    const icon = enabled ? 'comments' : 'user';
    if (!searchModeButton.firstElementChild?.classList.contains('fa-' + icon)) searchModeButton.replaceChildren(createIcon(icon));
    const label = tr(enabled ? 'globalChat.switchToCharacter' : 'globalChat.switchToChat');
    searchModeButton.title = label;
    searchModeButton.setAttribute('aria-label', label);
    searchModeButton.setAttribute('aria-pressed', String(enabled));
    searchSubmit.hidden = !enabled;
    searchSubmit.disabled = !search.value.trim() || Boolean(globalSearchRequest);
    tagButton.hidden = enabled;
    sortControl.hidden = enabled;
    viewToggle.hidden = enabled;
    grid.hidden = enabled;
    // renderCharacterGrid will re-establish native pagination on exit.
    if (enabled) pager.hidden = true;
    globalResults.hidden = !enabled;
    rootElement.dataset.searchMode = enabled ? 'chat' : 'character';
}
function renderGlobalSearchPrompt() {
    if (shelf.globalResults.querySelector('.folio-global-chat-prompt')) return;
    renderDrawerState(shelf.globalResults, 'empty', tr('globalChat.prompt'));
    const state = shelf.globalResults.firstElementChild;
    state.classList.add('folio-global-chat-prompt');
    state.append(createElement('span', 'folio-global-chat-prompt-detail', tr('globalChat.promptDetail')));
}
function setGlobalChatSearch(enabled) {
    if (!shelf || !supportsGlobalChatSearch || shelfMode !== 'char' || globalChatSearch === enabled || (enabled && openingChat)) return;
    closeMenu();
    closeDrawer({ restoreFocus: false });
    shelf.search.blur();
    resetGlobalChatSearch();
    globalChatSearch = enabled;
    shelf.globalResults.replaceChildren();
    if (enabled) {
        shelf.search.value = '';
        shelf.search.placeholder = tr('globalChat.placeholder');
        shelf.search.setAttribute('aria-label', tr('globalChat.label'));
        shelf.recent.hidden = true;
        renderGlobalSearchPrompt();
    } else {
        shelf.search.value = currentSearch;
        shelf.search.placeholder = tr('sort.searchPlaceholder');
        shelf.search.setAttribute('aria-label', tr('sort.searchLabel'));
        // The old pager key may not change, but its visibility must be restored.
        shelf.pageKey = '';
    }
    updateGlobalChatSearchControls();
    if (!enabled) renderCharacterGrid();
}
async function openGlobalSearchResult(result, button) {
    if (openingChat || deletingChat || renamingChat || cleaningFolioData || !globalChatSearch || !rootElement?.isConnected) return;
    const root = rootElement;
    const revision = runtimeRevision;
    const current = () => isRuntimeCurrent(revision) && globalChatSearch && rootElement === root && root.isConnected && button.isConnected;
    if (result.kind === 'character') {
        const character = findCharacterByAvatar(result.id);
        if (!character) return;
        const ok = await openExistingChat(character, result.fileId, button, { isCurrent: current });
        if (!ok && current()) globalThis.toastr?.error?.(tr('error.openChat'));
        return;
    }
    // Native group navigation first selects the group, then opens its exact chat.
    // Never write group metadata directly or assume a declined switch succeeded.
    const ctx = context();
    const group = ctx.groups?.find(g => g.id === result.id);
    if (!group?.chats?.includes(result.fileId) || typeof ctx.openGroupChat !== 'function') return;
    openingChat = true;
    setChatButtonBusy(button, true);
    try {
        await validateExactChatFilename(result.fileId, ctx);
        if (!current()) return;
        if (context().groupId !== result.id) {
            const { openGroupById } = await import('../../../group-chats.js');
            if (!current()) return;
            await openGroupById(result.id);
        }
        if (!isRuntimeCurrent(revision) || context().groupId !== result.id) throw new Error('Group selection did not complete.');
        if (context().getCurrentChatId?.() !== result.fileId) await context().openGroupChat(result.id, result.fileId);
    } catch {
        if (isRuntimeCurrent(revision)) globalThis.toastr?.error?.(tr('error.openChat'));
    } finally {
        openingChat = false;
        if (button.isConnected) setChatButtonBusy(button, false);
    }
}
function renderGlobalChatResults(container, payload) {
    if (!Array.isArray(payload)) throw new Error('Invalid chat search response.');
    const ctx = context();
    const rows = [];
    const seen = new Set();
    for (const item of payload.slice(0, GLOBAL_CHAT_LIMIT)) {
        // /api/chats/search returns the exact extension-free file_id.
        const fileId = item?.file_name;
        if (typeof fileId !== 'string' || !fileId) continue;
        const character = typeof item.avatar === 'string' && findCharacterByAvatar(item.avatar, ctx);
        const group = !character && typeof item.group === 'string' && ctx.groups?.find(g => g.id === item.group && g.chats?.includes(fileId));
        if (!character && !group) continue;
        const result = { kind: character ? 'character' : 'group', id: character ? getAvatarKey(character) : group.id, fileId };
        const key = JSON.stringify([result.kind, result.id, fileId]);
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({
            result,
            name: character ? getCharacterName(character) : (group.name || tr('globalChat.group')),
            excerpt: typeof item.match_message === 'string' ? item.match_message : '',
        });
    }
    if (!rows.length) return renderDrawerState(container, 'empty', tr('globalChat.empty'));
    const limit = createElement('p', 'folio-global-chat-limit', tr('globalChat.limit', GLOBAL_CHAT_LIMIT));
    const list = createElement('div', 'folio-global-chat-list');
    const pager = createElement('nav', 'folio-pager folio-character-pager');
    pager.setAttribute('aria-label', tr('globalChat.label'));
    const totalPages = Math.ceil(rows.length / GLOBAL_CHAT_PAGE_SIZE);
    // Keep only this search's validated results in memory, and build visible rows on demand.
    // Replacing the results on a new query or leaving search releases the entire page state.
    const renderPage = page => {
        const start = (page - 1) * GLOBAL_CHAT_PAGE_SIZE;
        list.replaceChildren(...rows.slice(start, start + GLOBAL_CHAT_PAGE_SIZE).map(({ result, name, excerpt }) => {
            const button = createElement('button', 'folio-global-chat-row');
            button.type = 'button';
            const caption = createElement('span', 'folio-global-chat-owner', name);
            caption.prepend(createIcon(result.kind === 'character' ? 'user' : 'users'));
            button.append(caption, createElement('strong', 'folio-global-chat-title', result.fileId));
            if (excerpt) button.append(createElement('span', 'folio-global-chat-excerpt', excerpt));
            button.addEventListener('click', () => void openGlobalSearchResult(result, button));
            return button;
        }));
        renderPager(pager, page, totalPages, nextPage => {
            if (openingChat || !globalChatSearch || !list.isConnected || shelf?.globalResults !== container) return;
            renderPage(nextPage);
            scrollFolioToTopInsideChat();
        }, tr('page.chats'));
    };
    renderPage(1);
    container.replaceChildren(limit, list, pager);
}
async function submitGlobalChatSearch() {
    if (!supportsGlobalChatSearch || !globalChatSearch || shelfMode !== 'char' || !rootElement?.isConnected || globalSearchRequest) return;
    const query = shelf.search.value.trim();
    if (!query) return;
    const owner = shelf;
    const root = rootElement;
    const controller = new AbortController();
    const request = { controller };
    globalSearchRequest = request;
    const isCurrent = () => globalSearchRequest === request && rootElement === root && root.isConnected && shelf === owner && globalChatSearch && shelfMode === 'char' && !controller.signal.aborted;
    owner.searchSubmit.disabled = true;
    renderDrawerState(owner.globalResults, 'loading', tr('globalChat.loading'));
    try {
        const response = await fetch('/api/chats/search', {
            method: 'POST',
            headers: context().getRequestHeaders(),
            body: JSON.stringify({ all: true, query, max: GLOBAL_CHAT_LIMIT }),
            signal: controller.signal,
            cache: 'no-store',
        });
        if (!response.ok) throw new Error('Chat search failed.');
        const payload = await response.json();
        if (isCurrent() && owner.search.value.trim() === query) renderGlobalChatResults(owner.globalResults, payload);
    } catch {
        if (isCurrent() && owner.search.value.trim() === query) renderDrawerState(owner.globalResults, 'error', tr('globalChat.error'));
    } finally {
        if (globalSearchRequest === request) {
            globalSearchRequest = null;
            if (rootElement === root && shelf === owner) owner.searchSubmit.disabled = !owner.search.value.trim();
        }
    }
}
function updateModeControls() {
    if(!shelf)return;
    const isPersona=shelfMode==='persona';
    rootElement.dataset.shelfMode=shelfMode;
    const b=shelf.modeButton;
    b.replaceChildren(createIcon(isPersona?'chess-rook':'chess-knight'));
    b.setAttribute('aria-label',pt(isPersona?'switchToCharacters':'switchToPersonas'));
    b.title=b.getAttribute('aria-label');
    shelf.search.value=isPersona?personaShelf.search:currentSearch;
    shelf.search.placeholder=isPersona?pt('searchPersona'):tr('sort.searchPlaceholder');
    shelf.search.setAttribute('aria-label',isPersona?pt('searchPersona'):tr('sort.searchLabel'));
    shelf.tagButton.hidden=false;shelf.recent.hidden=isPersona;shelf.tagSelection=null;
    const sort=isPersona?personaShelf.sort:currentSortMode;
    shelf.sortControl.title=uiSortLabel(sort);shelf.sortLabel.textContent=shelf.sortControl.title;
    updateGlobalChatSearchControls();
}
async function switchShelfMode() {
    if(!shelf||!closePeopleEditor(false))return;
    closeMenu();closeDrawer();
    resetGlobalChatSearch();
    if (shelf.globalResults) shelf.globalResults.replaceChildren();
    const chat=rootElement.parentElement;
    if(shelfMode==='char'){
        characterScroll=chat.scrollTop;
        const stored=personaSettings().personaSort;
        if(['name-asc','name-desc','random'].includes(stored))personaShelf.sort=stored;
        shelfMode='persona';
        try { personaShelf.active=await activePersona(); }catch {personaShelf.active='';}
    }else{personaShelf.scroll=chat.scrollTop;shelfMode='char';}
    if(!rootElement?.isConnected||!shelf)return;
    for(const entry of shelf.cards.values())portraitObserver?.unobserve(entry.portrait);
    shelf.cards.clear();shelf.grid.replaceChildren();shelf.pageKey='';shelf.recentSignature='';
    updateModeControls();renderCharacterGrid();
    chat.scrollTop=shelfMode==='persona'?personaShelf.scroll:characterScroll;
}
function renderPersonaGrid(expectedRoot) {
    const ctx=safeContext(),settings=getFolioSettings(ctx),appearance=getDeviceAppearance(getActiveDevice(),ctx);
    const {style,view,columns,showMemo,showTags}=appearance;
    const {grid,pager,cards,gridView,listView}=shelf;
    expectedRoot.dataset.cardStyle=style;expectedRoot.dataset.view=view;expectedRoot.style.setProperty('--folio-columns',String(columns));
    gridView.setAttribute('aria-pressed',String(view==='grid'));listView.setAttribute('aria-pressed',String(view==='list'));
    shelf.layoutKey=style+'/'+view+'/'+columns;shelf.recent.hidden=true;
    const search=personaShelf.search.trim().toLocaleLowerCase(),pins=personaPins(ctx),pinRanks=new Map(pins.map((id,i)=>[id,i]));
    let all=personaList(ctx);
    const availableTags=getAvailablePersonaTags(ctx);
    const availableIds=new Set(availableTags.map(tag=>tag.id));
    for(const id of personaShelf.tags)if(!availableIds.has(id))personaShelf.tags.delete(id);
    updateTagFilterControl(availableTags,personaShelf.tags);
    const assigned=new Map(all.map(person=>[person.id,new Set(getPersonaTags(person.id,ctx).map(personaTagKey))]));
    if(personaShelf.sort==='random'){
        for(const x of all)if(!personaShelf.random.has(x.id))personaShelf.random.set(x.id,Math.random());
    }
    all=all.filter(x=>(!search||x.name.toLocaleLowerCase().includes(search))&&[...personaShelf.tags].every(tag=>assigned.get(x.id).has(tag))).sort((a,b)=>{
        const rank=(pinRanks.get(a.id)??Infinity)-(pinRanks.get(b.id)??Infinity);
        if(rank)return rank;
        if(personaShelf.sort==='random')return personaShelf.random.get(a.id)-personaShelf.random.get(b.id);
        return collator.compare(a.name,b.name)*(personaShelf.sort==='name-desc'?-1:1);
    });
    const size=columns*settings.portraitRows,total=Math.max(1,Math.ceil(all.length/size));personaShelf.page=Math.min(Math.max(1,personaShelf.page),total);
    const visible=all.slice((personaShelf.page-1)*size,personaShelf.page*size),seen=new Set(),ordered=[];
    for(const person of visible){
        const {id,name}=person;seen.add(id);
        const tags=[...(id===personaShelf.active?[{id:'state:active',name:pt('active')}]:[]),...(person.default?[{id:'state:default',name:pt('default')}]:[]),
            ...(showTags?availableTags.filter(tag=>assigned.get(id).has(tag.id)).map(tag=>({...tag,id:'tag:'+tag.id})):[])];
        const url=versionedPortrait(personaPortrait(id,ctx,settings.imageQuality),'persona',id),pinned=pins.includes(id),note=getPersonaMemo(id),sig=JSON.stringify([name,tags,url,pinned,note,showMemo]);
        let entry=cards.get(id);
        if(!entry||entry.signature!==sig){if(entry){portraitObserver?.unobserve(entry.portrait);entry.card.remove();}
            entry={...buildCard({avatar:id,name,note,pinned,characterTags:tags,portraitUrl:url,canResume:false,showMemo,kind:'persona'}),signature:sig,note};
            cards.set(id,entry);observePortrait(entry.portrait);
        }ordered.push(entry.card);
    }
    for(const [id,entry] of cards)if(!seen.has(id)){portraitObserver?.unobserve(entry.portrait);entry.card.remove();cards.delete(id);}
    if(ordered.length){shelf.empty.remove();let cursor=grid.firstElementChild;for(const card of ordered){if(card===cursor)cursor=cursor.nextElementSibling;else grid.insertBefore(card,cursor);}}
    else{shelf.empty.textContent=pt(search||personaShelf.tags.size?'emptyPersonaSearch':'emptyPersona');if(!shelf.empty.parentNode)grid.append(shelf.empty);}
    const key='persona/'+personaShelf.page+'/'+total;
    if(shelf.pageKey!==key){shelf.pageKey=key;renderPager(pager,personaShelf.page,total,page=>{personaShelf.page=page;renderCharacterGrid();scrollFolioToTopInsideChat(expectedRoot);},'USER');}
}

function renderRecentCharacters(ctx, characters, showRecent) {
    if (!showRecent) {
        shelf.recent.hidden = true;
        return;
    }
    // Only three shortcuts are rendered. Do not sort the entire library
    // a second time on every search, tag change or page turn.
    const recent = [];
    for (const record of characters) {
        const { character } = record;
        if (!getResumableChatId(character, ctx) || !(parseTimestamp(character.date_last_chat)
            || sessionRecentByAvatar.has(getAvatarKey(character)))) continue;
        const index = recent.findIndex(item => compareByRecent(record, item) < 0);
        if (index < 0) {
            if (recent.length < 3) recent.push(record);
        } else {
            recent.splice(index, 0, record);
            if (recent.length > 3) recent.pop();
        }
    }
    const signature = JSON.stringify(recent.map(({ character }) => [getAvatarKey(character), getCharacterName(character)]));
    shelf.recent.hidden = recent.length === 0;
    if (shelf.recentSignature === signature) return;
    shelf.recentSignature = signature;
    shelf.recentTrack.replaceChildren(...recent.map(({ character }) => {
        const avatar = getAvatarKey(character);
        const name = getCharacterName(character);
        const button = createElement('button', 'folio-recent-button', name);
        button.type = 'button';
        button.title = tr('card.resume', name);
        button.prepend(createIcon('play'));
        button.addEventListener('click', () => {
            const latest = findCharacterByAvatar(avatar);
            if (latest) void resumeCharacterChat(latest, button);
        });
        return button;
    }));
}

function renderCharacterGrid(expectedRoot = rootElement) {
    if (!expectedRoot || rootElement !== expectedRoot || !shelf) return;
    if (globalChatSearch && shelfMode === 'char') return;
    syncAvatarAvailability();
    if (shelfMode === 'persona') { renderPersonaGrid(expectedRoot); return; }
    const { grid, pager, cards, gridView, listView } = shelf;
    const ctx = safeContext();
    const settings = getFolioSettings(ctx);
    const appearance = getDeviceAppearance(getActiveDevice(), ctx);
    const { style, view, columns, showTags, showMemo, showResume, showRecent } = appearance;
    const layoutKey = `${style}/${view}/${columns}`;
    if (shelf.layoutKey !== layoutKey) {
        shelf.layoutKey = layoutKey;
        expectedRoot.dataset.cardStyle = style;
        expectedRoot.dataset.view = view;
        expectedRoot.style.setProperty('--folio-columns', String(columns));
        gridView.setAttribute('aria-pressed', String(view === 'grid'));
        listView.setAttribute('aria-pressed', String(view === 'list'));
    }

    const normalizedSearch = currentSearch.trim().toLocaleLowerCase();
    const allCharacters = getCharactersForDisplay(ctx);
    const availableTags = getAvailableTags(ctx);
    const availableTagIds = new Set(availableTags.map(tag => tag.id));
    for (const tagId of currentTagIds) {
        if (!availableTagIds.has(tagId)) currentTagIds.delete(tagId);
    }
    updateTagFilterControl(availableTags);
    const filtered = allCharacters.filter(({ character }) => (
        (!normalizedSearch || getCharacterName(character).toLocaleLowerCase().includes(normalizedSearch))
        && characterMatchesSelectedTags(character, currentTagIds, ctx)
    ));
    const pageSize = columns * settings.portraitRows;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentCharacterPage = Math.min(Math.max(1, currentCharacterPage), totalPages);
    const startIndex = (currentCharacterPage - 1) * pageSize;
    const visible = filtered.slice(startIndex, startIndex + pageSize);
    const notes = getStoredNotes(ctx);
    const pinnedAvatars = new Set(getStoredPinnedAvatars(ctx));
    const ordered = [];
    const visibleAvatars = new Set();
    for (const { character } of visible) {
        const avatar = getAvatarKey(character);
        if (visibleAvatars.has(avatar)) continue;
        visibleAvatars.add(avatar);
        const name = getCharacterName(character);
        const pinned = pinnedAvatars.has(avatar);
        const note = getStoredNote(avatar, notes);
        const characterTags = showTags ? getCharacterTags(character, ctx, availableTags) : [];
        const portraitUrl = getPortraitUrl(character, ctx, settings.imageQuality);
        const canResume = showResume && Boolean(getLastChatId(character));
        const signature = JSON.stringify([name, pinned, characterTags, portraitUrl, canResume, showMemo]);
        let cached = cards.get(avatar);
        if (cached?.signature !== signature) {
            if (cached) {
                portraitObserver?.unobserve(cached.portrait);
                cached.card.remove();
            }
            cached = { ...buildCard({ avatar, name, pinned, note, characterTags, portraitUrl, canResume, showMemo }), signature, note };
            cards.set(avatar, cached);
            observePortrait(cached.portrait);
        } else if (cached.note !== note) {
            updateVisibleNote(avatar, note);
        }
        ordered.push(cached.card);
    }
    for (const [avatar, cached] of cards) {
        if (visibleAvatars.has(avatar)) continue;
        portraitObserver?.unobserve(cached.portrait);
        cached.card.remove();
        cards.delete(avatar);
    }
    if (ordered.length) {
        shelf.empty.remove();
        let cursor = grid.firstElementChild;
        for (const card of ordered) {
            if (card === cursor) cursor = cursor.nextElementSibling;
            else grid.insertBefore(card, cursor);
        }
    } else {
        shelf.empty.textContent = tr(normalizedSearch || currentTagIds.size ? 'empty.searchCharacters' : 'empty.characters');
        if (!shelf.empty.parentNode) grid.appendChild(shelf.empty);
    }
    const pageKey = `${currentCharacterPage}/${totalPages}`;
    if (shelf.pageKey !== pageKey) {
        shelf.pageKey = pageKey;
        renderPager(pager, currentCharacterPage, totalPages, page => {
            if (rootElement !== expectedRoot || !expectedRoot.isConnected) return;
            currentCharacterPage = page;
            renderCharacterGrid(expectedRoot);
            scrollFolioToTopInsideChat(expectedRoot);
        }, tr('page.characters'));
    }
    renderRecentCharacters(ctx, allCharacters, showRecent);
}

function updateVisibleNote(avatar, note) {
    const cached = shelf?.cards.get(avatar);
    if (!cached) return;
    cached.note = note;
    if (!cached.memoText) return;
    cached.memoText.textContent = note || '…';
    cached.memoText.classList.toggle('folio-memo-placeholder', !note);
}

function createOverlay() {
    const overlay = createElement('div', 'folio-overlay');
    overlay.id = OVERLAY_ID;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    overlay.addEventListener('click', event => {
        if (event.target === overlay) closeDrawer();
    });
    overlay.addEventListener('keydown', handleOverlayKeydown);

    const drawer = createElement('section', 'folio-drawer');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.tabIndex = -1;
    drawer.setAttribute('aria-labelledby', 'folio-drawer-title');
    overlay.appendChild(drawer);

    overlayElement = overlay;
    drawerElement = drawer;
    return overlay;
}

function restoreWelcomeShortcuts() {
    if (shortcutsElement instanceof HTMLElement && shortcutsOriginalParent instanceof HTMLElement) {
        if (shortcutsOriginalParent.isConnected) {
            if (
                shortcutsOriginalNextSibling instanceof Node &&
                shortcutsOriginalNextSibling.parentNode === shortcutsOriginalParent
            ) {
                shortcutsOriginalParent.insertBefore(shortcutsElement, shortcutsOriginalNextSibling);
            } else {
                shortcutsOriginalParent.appendChild(shortcutsElement);
            }
        }
    }
    shortcutsHostElement?.remove();
    document.getElementById(SHORTCUTS_HOST_ID)?.remove();
    shortcutsHostElement = null;
    shortcutsElement = null;
    shortcutsOriginalParent = null;
    shortcutsOriginalNextSibling = null;
}

function mountWelcomeShortcuts(welcomePanel, chatElement) {
    restoreWelcomeShortcuts();
    const shortcuts = welcomePanel.querySelector('.welcomeShortcuts');
    const originalParent = shortcuts?.parentElement;
    if (!(shortcuts instanceof HTMLElement) || !(originalParent instanceof HTMLElement)) return;

    const host = createElement('div', 'folio-shortcuts-host');
    host.id = SHORTCUTS_HOST_ID;
    host.setAttribute('aria-label', tr('shortcuts.label'));
    shortcutsElement = shortcuts;
    shortcutsOriginalParent = originalParent;
    shortcutsOriginalNextSibling = shortcuts.nextSibling;
    shortcutsHostElement = host;
    host.appendChild(shortcuts);
    chatElement.appendChild(host);
}

function keepWelcomeShortcutsLast(chatElement) {
    if (
        shortcutsHostElement?.parentElement === chatElement &&
        chatElement.lastElementChild !== shortcutsHostElement
    ) {
        chatElement.appendChild(shortcutsHostElement);
    }
}

function buildRoot() {
    const root = createElement('section', 'folio-shell');
    root.id = ROOT_ID;
    root.setAttribute('aria-label', 'Folio');
    currentSortMode = getStoredSortMode();

    const header = createElement('header', 'folio-header');
    const title = createElement('h2', 'folio-title');
    const modeButton = createElement('button', 'folio-mode-button');
    modeButton.type = 'button';
    modeButton.addEventListener('click', () => void switchShelfMode());
    title.append(modeButton);
    const sortControl = createElement('button', 'folio-sort-control');
    sortControl.type = 'button';
    sortControl.setAttribute('aria-haspopup', 'menu');
    sortControl.setAttribute('aria-label', tr('sort.characterLabel'));
    const sortLabel = createElement('span', 'folio-sort-label', uiSortLabel(currentSortMode));
    sortControl.title = uiSortLabel(currentSortMode);
    sortControl.addEventListener('click', () => {
        openMenu({
            anchor: sortControl,
            filterMenu: true,
            label: tr('sort.characterLabel'),
            items: (shelfMode === 'persona' ? SORT_OPTIONS.filter(o=>['name-asc','name-desc','random'].includes(o.value)) : SORT_OPTIONS).map(option => ({
                label: uiSortLabel(option.value),
                selected: option.value === (shelfMode === 'persona' ? personaShelf.sort : currentSortMode),
                action: () => {
                    if (shelfMode === 'persona') {
                        personaShelf.sort = option.value;
                        ensureModuleSettings(context()).personaSort = option.value;
                        if (option.value === 'random') personaShelf.random.clear();
                        context().saveSettingsDebounced?.();
                        personaShelf.page = 1;
                        renderCharacterGrid();
                    } else saveSortMode(option.value);
                    sortControl.title = uiSortLabel(shelfMode === 'persona' ? personaShelf.sort : currentSortMode);
                    sortLabel.textContent = sortControl.title;
                },
            })),
        });
    });
    sortControl.append(createIcon('sort'), sortLabel, createChevron('folio-sort-caret'));

    const filterControls = createElement('div', 'folio-filter-controls');
    const searchWrap = createElement('div', 'folio-search-wrap');
    const search = createElement('input', 'folio-search');
    search.type = 'search';
    search.placeholder = tr('sort.searchPlaceholder');
    search.autocomplete = 'off';
    search.setAttribute('aria-label', tr('sort.searchLabel'));
    search.value = currentSearch;
    search.addEventListener('input', () => {
        if (globalChatSearch && shelfMode === 'char') {
            shelf.searchSubmit.disabled = !search.value.trim() || Boolean(globalSearchRequest);
            renderGlobalSearchPrompt();
            return;
        }
        if (shelfMode === 'persona') {
            personaShelf.search = search.value; personaShelf.page = 1; renderCharacterGrid(); return;
        }
        const previous = currentSearch.trim().toLocaleLowerCase();
        currentSearch = search.value;
        if (previous === currentSearch.trim().toLocaleLowerCase()) return;
        currentCharacterPage = 1;
        renderCharacterGrid();
    });
    const searchIcon = createIcon('magnifying-glass', 'folio-search-icon');
    searchWrap.append(searchIcon, search);
    let searchModeButton, searchSubmit, globalResults;
    if (supportsGlobalChatSearch) {
        searchModeButton = createElement('button', 'folio-search-mode');
        searchModeButton.type = 'button';
        searchModeButton.append(createIcon('user'));
        searchModeButton.addEventListener('click', () => setGlobalChatSearch(!globalChatSearch));
        searchSubmit = createElement('button', 'folio-global-chat-submit');
        searchSubmit.type = 'button';
        searchSubmit.title = tr('globalChat.submit');
        searchSubmit.setAttribute('aria-label', searchSubmit.title);
        searchSubmit.append(createIcon('magnifying-glass'));
        searchSubmit.addEventListener('click', () => void submitGlobalChatSearch());
        search.addEventListener('keydown', event => {
            if (!globalChatSearch || event.key !== 'Enter' || event.isComposing) return;
            event.preventDefault();
            void submitGlobalChatSearch();
        });
        globalResults = createElement('section', 'folio-global-chat-results');
        globalResults.hidden = true;
        globalResults.setAttribute('aria-live', 'polite');
    }

    const tagButton = createElement('button', 'folio-tag-filter');
    tagButton.type = 'button';
    tagButton.setAttribute('aria-haspopup', 'menu');
    tagButton.setAttribute('aria-label', tr('filter.tagLabel'));
    const tagLabel = createElement('span', 'folio-tag-filter-label', tr('filter.tags'));
    tagButton.append(createIcon('tag'), tagLabel, createChevron('folio-tag-filter-caret'));
    tagButton.addEventListener('click', () => {
        const isPersona=shelfMode==='persona';
        const tags = isPersona ? getAvailablePersonaTags(context()) : getAvailableTags();
        const selectedIds=isPersona?personaShelf.tags:currentTagIds;
        const resetPage=()=>{if(isPersona)personaShelf.page=1;else currentCharacterPage=1;};
        const availableTagIds = new Set(tags.map(tag => tag.id));
        for (const tagId of selectedIds) {
            if (!availableTagIds.has(tagId)) selectedIds.delete(tagId);
        }
        openMenu({
            anchor: tagButton,
            filterMenu: true,
            label: tr('filter.tagMenu'),
            closeOnSelect: false,
            items: [
                {
                    label: tr('filter.all'),
                    role: 'menuitemcheckbox',
                    selected: () => selectedIds.size === 0,
                    action: () => {
                        selectedIds.clear();
                        resetPage();
                        renderCharacterGrid();
                    },
                },
                ...tags.map(tag => ({
                    label: tag.name,
                    role: 'menuitemcheckbox',
                    selected: () => selectedIds.has(tag.id),
                    action: () => {
                        if (selectedIds.has(tag.id)) selectedIds.delete(tag.id);
                        else selectedIds.add(tag.id);
                        resetPage();
                        renderCharacterGrid();
                    },
                })),
            ],
        });
    });
    const viewToggle = createElement('div', 'folio-view-toggle');
    viewToggle.setAttribute('role', 'group');
    viewToggle.setAttribute('aria-label', tr('shelf.view'));
    const createViewButton = (view, icon) => {
        const control = createElement('button', 'folio-view-button');
        control.type = 'button';
        control.title = tr(`shelf.${view}`);
        control.setAttribute('aria-label', control.title);
        control.appendChild(createIcon(icon));
        control.addEventListener('click', () => saveDeviceAppearance(getActiveDevice(), 'view', view));
        return control;
    };
    const gridView = createViewButton('grid', 'table-cells-large');
    const listView = createViewButton('list', 'list');
    viewToggle.append(gridView, listView);
    filterControls.append(searchWrap);
    if (searchSubmit) filterControls.append(searchSubmit);
    filterControls.append(tagButton, sortControl, viewToggle);
    header.append(title, filterControls);

    const recent = createElement('section', 'folio-recent');
    recent.setAttribute('aria-label', tr('shelf.recent'));
    const recentTitle = createElement('div', 'folio-recent-title', tr('shelf.recent'));
    recentTitle.prepend(createIcon('clock'));
    const recentTrack = createElement('div', 'folio-recent-track');
    recent.append(recentTitle, recentTrack);

    const grid = createElement('div', 'folio-grid');
    grid.setAttribute('role', 'list');
    grid.addEventListener('click', handleShelfCardAction);

    const pager = createElement('nav', 'folio-pager folio-character-pager');
    pager.setAttribute('aria-label', tr('page.characterLabel'));

    const controlsPanel = createElement('div', 'folio-shelf-controls');
    controlsPanel.append(header, recent);
    root.append(controlsPanel, grid, pager);
    if (globalResults) root.append(globalResults);
    rootElement = root;
    shelf = {
        grid, pager, recent, recentTrack, tagLabel, tagButton, sortLabel, gridView, listView,
        modeButton, search, sortControl, viewToggle, searchModeButton, searchSubmit, searchIcon, globalResults,
        cards: new Map(), empty: createElement('p', 'folio-state is-empty'),
    };
    createOverlay();
    applyVisualSettings();
    updateModeControls();
    renderCharacterGrid(root);
    return root;
}

function applyVisualSettings() {
    const settings = getFolioSettings();
    for (const element of [rootElement, overlayElement, settingsElement, activeMenuElement]) {
        if (!(element instanceof HTMLElement)) continue;
        element.dataset.cornerStyle = settings.cornerStyle;
    }
    if (rootElement instanceof HTMLElement) {
        rootElement.dataset.portraitRatio = settings.portraitRatio;
    }
    applyContentFontScale(settings.fontScale);
}

function applyContentFontScale(scale) {
    const contentFontSize = `${scale}%`;
    rootElement?.style.setProperty('--folio-content-font-size', contentFontSize);
    overlayElement?.style.setProperty('--folio-memo-font-size', `${15 * scale / 100}px`);
    for (const element of [overlayElement, activeMenuElement]) {
        if (element instanceof HTMLElement) element.style.fontSize = contentFontSize;
    }
}

function handlePreferenceChange(key) {
    if (key === 'enabled') {
        reconcileFolioRuntime();
        return;
    }
    applyVisualSettings();
    if (key === 'imageQuality') {
        renderCharacterGrid();
    } else if (key === 'portraitRows') {
        currentCharacterPage = 1;
        renderCharacterGrid();
    } else if (key === 'chatPageSize') {
        currentChatPage = 1;
        if (activeChatState?.body?.isConnected) {
            renderChatRows(activeChatState.body, activeChatState.character, activeChatState.chats);
        }
    }
}

function syncSettingsControls(container, settings = getFolioSettings()) {
    if (!(container instanceof HTMLElement)) return;
    translateSettingsText(container);
    syncAppearanceControls(container);
    syncPeopleSettings(container);

    const enabledControl = container.querySelector('#folio-enabled');
    if (enabledControl instanceof HTMLInputElement && enabledControl.type === 'checkbox') {
        enabledControl.checked = settings.enabled;
    }

    const stored = safeContext()?.extensionSettings?.[MODULE_NAME];
    for (const control of container.querySelectorAll('select[data-folio-preference]')) {
        const device = control.closest('[data-folio-device]')?.dataset.folioDevice;
        const key = control.dataset.folioPreference;
        if (DEVICES.includes(device) && DEVICE_PREFERENCE_KEYS.includes(key)) {
            control.value = String(getDevicePreference(device, key, stored));
        }
    }

    for (const { id, key, values, unit, indexed = false } of RANGE_SETTING_CONTROLS) {
        const control = container.querySelector(`#${id}`);
        const output = container.querySelector(`#${id}-value`);
        if (!(control instanceof HTMLInputElement) || !(output instanceof HTMLOutputElement)) continue;

        const value = settings[key];
        control.value = String(indexed ? values.indexOf(value) : value);
        const label = unit === 'count' ? tr('unit.count', value) : `${value}${unit}`;
        output.value = label;
        control.setAttribute('aria-valuetext', label);
    }
}

function syncAppearanceControls(container, ctx = safeContext()) {
    for (const device of DEVICES) {
        const appearance = getDeviceAppearance(device, ctx);
        const group = container.querySelector(`[data-folio-device="${device}"]`);
        if (!group) continue;
        for (const control of group.querySelectorAll('[data-folio-appearance]')) {
            const value = appearance[control.dataset.folioAppearance];
            if (control.type === 'checkbox') control.checked = value;
            else control.value = String(value);
        }
    }
}

async function confirmFolioDataCleanup() {
    const ctx = context();
    const title = tr('settings.cleanupTitle');
    const message = tr('settings.cleanupMessage');

    if (typeof ctx.Popup === 'function' && ctx.POPUP_TYPE?.CONFIRM !== undefined) {
        const content = createElement('div', 'folio-data-cleanup-confirm');
        content.append(
            createElement('h3', '', title),
            createElement('p', '', message),
        );
        const popup = new ctx.Popup(content, ctx.POPUP_TYPE.CONFIRM, null);
        const result = await popup.show();
        return result === true || result === ctx.POPUP_RESULT?.AFFIRMATIVE;
    }
    if (ctx.Popup?.show?.confirm) {
        const result = await ctx.Popup.show.confirm(title, message);
        return result === true || result === ctx.POPUP_RESULT?.AFFIRMATIVE;
    }
    return window.confirm(`${title}\n${message}`);
}

async function requestFolioDataCleanup(button, container = settingsElement) {
    if (cleaningFolioData || !lifecycleEnabled || openingChat || deletingChat || renamingChat) return;
    const operationRevision = lifecycleRevision;
    cleaningFolioData = true;
    const controlsToLock = [];
    if (container instanceof HTMLElement) {
        if (typeof container.querySelectorAll === 'function') {
            controlsToLock.push(...container.querySelectorAll('input, select, button'));
        } else {
            const enabledControl = container.querySelector('#folio-enabled');
            if (enabledControl) controlsToLock.push(enabledControl);
        }
    }
    if (button && !controlsToLock.includes(button)) controlsToLock.push(button);
    const previousDisabledStates = new Map(
        controlsToLock.map(control => [control, Boolean(control.disabled)]),
    );
    for (const control of controlsToLock) control.disabled = true;
    if (button instanceof HTMLButtonElement) {
        button.setAttribute('aria-busy', 'true');
    }

    try {
        const confirmed = await confirmFolioDataCleanup();
        if (!confirmed || !lifecycleEnabled || operationRevision !== lifecycleRevision || !container?.isConnected) return;

        if (!closePeopleEditor(false)) return;
        await stopPeopleBulkTranslation();
        if (!lifecycleEnabled || operationRevision !== lifecycleRevision || !container?.isConnected) return;
        closeMenu();
        closeDrawer({ restoreFocus: false });
        const cleared = await clearStoredFolioData(context(), () => (
            lifecycleEnabled &&
            operationRevision === lifecycleRevision &&
            Boolean(container?.isConnected)
        ));
        if (cleared === null) return;
        if (!lifecycleEnabled || operationRevision !== lifecycleRevision || !container?.isConnected) return;

        currentSortMode = DEFAULT_SORT_MODE;
        currentChatSortMode = DEFAULT_CHAT_SORT_MODE;
        personaShelf.sort = 'name-asc'; personaShelf.page = 1; personaShelf.search = ''; personaShelf.random.clear(); personaShelf.tags.clear();
        currentCharacterPage = 1;
        currentChatPage = 1;
        sessionRecentByAvatar.clear();
        randomOrderByAvatar.clear();
        syncSettingsControls(container);
        const previousRoot = rootElement;
        reconcileFolioRuntime();
        if (previousRoot?.isConnected && rootElement === previousRoot) {
            applyVisualSettings();
            const sortControl = rootElement.querySelector('.folio-sort-control');
            if (sortControl instanceof HTMLButtonElement) {
                sortControl.title = uiSortLabel(currentSortMode);
                shelf.sortLabel.textContent = sortControl.title;
            }
            renderCharacterGrid();
        }
    } catch (error) {
        typeof slothDebug !== "undefined" && slothDebug.record('data.clear.failed', null, 'error');
        console.error('[Folio] Failed to clear stored data:', error);
        if (lifecycleEnabled && operationRevision === lifecycleRevision && container?.isConnected) {
            syncSettingsControls(container);
            await showChatFailure(tr('error.cleanup'));
        }
    } finally {
        if (operationRevision === lifecycleRevision) {
            cleaningFolioData = false;
            for (const [control, wasDisabled] of previousDisabledStates) {
                if (control?.isConnected) control.disabled = wasDisabled;
            }
            if (button instanceof HTMLButtonElement && button.isConnected) {
                button.removeAttribute('aria-busy');
            }
        }
    }
}

function bindSettingsControls(container) {
    const settings = getFolioSettings();
    syncSettingsControls(container, settings);
    if (!container.querySelector('[data-folio-people-settings]')) installPeopleSettings(container);
    if (container.dataset.folioBound === 'true') return;
    container.dataset.folioBound = 'true';
    const guideButton = container.querySelector('#folio-quick-guide');
    if (guideButton) {
        guideButton.setAttribute('aria-label', guideButton.title = /^ko/i.test(safeContext()?.getCurrentLocale?.()) ? '사용 안내' : 'User guide');
        guideButton.style.cssText = 'flex:0 0 auto;margin-inline-start:auto;margin-block:0;padding:0;min-width:1.8em;width:1.8em;height:1.8em;border:0;background:transparent;box-shadow:none;';
        guideButton.onclick = () => openQuickGuide();
    }
    typeof mountSlothDebugPanel !== "undefined" && mountSlothDebugPanel(container.querySelector('.folio-settings-grid') || container, slothDebug, {getPopup:()=>safeContext()});
    // Native disclosures keep their state while mounted, without a listener
    // or persisted UI-only settings. On a new mount, open this device only.
    for (const group of container.querySelectorAll('details[data-folio-device]')) {
        group.open = group.dataset.folioDevice === getActiveDevice();
    }
    container.addEventListener('change', event => {
        const control = event.target;
        const device = control.closest?.('[data-folio-device]')?.dataset.folioDevice;
        if (!DEVICES.includes(device)) return;
        const preference = control.dataset?.folioPreference;
        if (control instanceof HTMLSelectElement && DEVICE_PREFERENCE_KEYS.includes(preference)) {
            saveDevicePreference(device, preference, control.value);
            return;
        }
        const key = control.dataset?.folioAppearance;
        if (!key) return;
        if (key === 'style' && Object.hasOwn(CARD_STYLES, control.value)) {
            saveDeviceAppearance(device, key, control.value);
        } else if (key === 'columns' && DEVICE_COLUMNS[device].has(Number(control.value))) {
            saveDeviceAppearance(device, key, Number(control.value));
        } else if (Object.hasOwn(DISPLAY_DEFAULTS, key)) {
            saveDeviceAppearance(device, key, control.checked);
        }
    });

    const enabledControl = container.querySelector('#folio-enabled');
    if (enabledControl instanceof HTMLInputElement && enabledControl.type === 'checkbox') {
        enabledControl.addEventListener('change', () => savePreference('enabled', enabledControl.checked));
    }

    for (const definition of RANGE_SETTING_CONTROLS) {
        const { id, key, device, values, unit, indexed = false } = definition;
        const control = container.querySelector(`#${id}`);
        const output = container.querySelector(`#${id}-value`);
        if (!(control instanceof HTMLInputElement) || control.type !== 'range' || !(output instanceof HTMLOutputElement)) continue;

        const readValue = () => {
            const rawValue = Number(control.value);
            return indexed ? values[rawValue] ?? settings[key] : rawValue;
        };
        const syncValue = () => {
            const value = readValue();
            const label = unit === 'count' ? tr('unit.count', value) : `${value}${unit}`;
            output.value = label;
            control.setAttribute('aria-valuetext', label);
            return value;
        };

        control.addEventListener('input', () => {
            const value = syncValue();
            if (device === getActiveDevice()) applyContentFontScale(value);
        });
        control.addEventListener('change', () => {
            const value = syncValue();
            if (device) saveDeviceFontScale(device, value);
            else savePreference(key, value);
        });
    }

    const dataCleanupButton = container.querySelector('#folio-data-cleanup');
    if (dataCleanupButton instanceof HTMLButtonElement) {
        dataCleanupButton.addEventListener('click', () => void requestFolioDataCleanup(dataCleanupButton, container));
    }
}

async function mountSettings() {
    if (!lifecycleEnabled) return null;
    const existing = document.getElementById(SETTINGS_ID);
    if (existing instanceof HTMLElement) {
        settingsElement = existing;
        bindSettingsControls(existing);
        applyVisualSettings();
        return existing;
    }
    if (settingsMountPromise) return settingsMountPromise;

    const mountRevision = lifecycleRevision;
    const mountPromise = (async () => {
        try {
            const ctx = context();
            const host = document.getElementById('extensions_settings') || document.getElementById('extensions_settings2');
            if (!host || typeof ctx.renderExtensionTemplateAsync !== 'function') return null;
            const html = await ctx.renderExtensionTemplateAsync(EXTENSION_PATH, 'settings');
            if (!lifecycleEnabled || mountRevision !== lifecycleRevision || document.getElementById(SETTINGS_ID)) {
                return document.getElementById(SETTINGS_ID);
            }
            host.insertAdjacentHTML('beforeend', html);
            const mounted = document.getElementById(SETTINGS_ID);
            if (!(mounted instanceof HTMLElement)) return null;
            settingsElement = mounted;
            bindSettingsControls(mounted);
            applyVisualSettings();
            return mounted;
        } catch (error) {
            typeof slothDebug !== "undefined" && slothDebug.record('settings.mount.failed', null, 'error');
            console.error('[Folio] Failed to mount settings:', error);
            return null;
        }
    })();
    settingsMountPromise = mountPromise;
    void mountPromise.finally(() => {
        if (settingsMountPromise === mountPromise) settingsMountPromise = null;
    });
    return mountPromise;
}

// SillyTavern preserves distance from the bottom when a composer row appears.
// The welcome shelf has no message to follow. During its initial layout only,
// keep that resize from consuming the beginning of a tall, untouched shelf.
let stopShelfLayout = null;
function watchInitialShelfLayout(root, chat) {
    stopShelfLayout?.();
    const shell = chat.parentElement;
    const form = document.getElementById('send_form');
    if (!shell || !form || !shell.contains(form) || !CSS.supports('overflow', 'clip')) return;

    const controller = new AbortController();
    const options = { capture: true, passive: true, signal: controller.signal };
    let frame = 0;
    let lastHeight = chat.clientHeight;
    const observer = new MutationObserver(check);
    function stop() {
        observer.disconnect();
        controller.abort();
        cancelAnimationFrame(frame);
        root.removeAttribute('data-folio-settling');
        if (stopShelfLayout === stop) stopShelfLayout = null;
    }
    function check() {
        if (!root.isConnected || root.parentElement !== chat || chat.scrollTop !== 0) return stop();
        const height = chat.clientHeight;
        if (height < lastHeight - 1 && chat.scrollHeight > height + 1) {
            root.setAttribute('data-folio-settling', '');
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                frame = requestAnimationFrame(() => root.removeAttribute('data-folio-settling'));
            });
        }
        lastHeight = height;
    }
    stopShelfLayout = stop;
    for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
        document.addEventListener(event, stop, options);
    }
    chat.addEventListener('scroll', stop, options);
    observer.observe(shell, { childList: true });
    observer.observe(form, { childList: true, subtree: true, attributeFilter: ['style', 'class', 'hidden'] });
    for (const id of ['extensionTopBar', 'custom-style']) {
        const element = document.getElementById(id);
        if (element) observer.observe(element, { childList: true, attributeFilter: ['style', 'class', 'hidden', 'media'] });
    }
}

function mountFolio(welcomePanel) {
    if (!folioRuntimeActive || !(welcomePanel instanceof HTMLElement)) return;
    const chatElement = welcomePanel.parentElement;
    if (!chatElement || chatElement.id !== 'chat') return;

    const existing = document.getElementById(ROOT_ID);
    const existingOverlay = document.getElementById(OVERLAY_ID);
    if (
        existing &&
        existing.parentElement === chatElement &&
        existing.previousElementSibling === welcomePanel &&
        existingOverlay
    ) {
        rootElement = existing;
        overlayElement = existingOverlay;
        drawerElement = existingOverlay.querySelector('.folio-drawer');
        if (!document.getElementById(SHORTCUTS_HOST_ID)) mountWelcomeShortcuts(welcomePanel, chatElement);
        keepWelcomeShortcutsLast(chatElement);
        welcomePanel.classList.add('folio-welcome-replaced');
        return;
    }

    resetGlobalChatSearch();
    // A native welcome refresh can replace the welcome panel without emitting
    // CHAT_CHANGED. Retire any drawer request tied to the detached root first.
    activeListSequence += 1;
    activeListController?.abort();
    activeListController = null;
    activeDrawerAvatar = '';
    activeChatState = null;
    lastFocusedElement = null;
    clearPressTimers();
    closeMenu();
    disconnectPortraitObserver();
    restoreWelcomeShortcuts();
    existing?.remove();
    window.removeEventListener('resize', syncDrawerInset);
    overlayElement?.remove();
    existingOverlay?.remove();
    overlayElement = null;
    drawerElement = null;

    const completedRoot = buildRoot();
    welcomePanel.insertAdjacentElement('afterend', completedRoot);
    if (overlayElement) document.body.appendChild(overlayElement);
    mountWelcomeShortcuts(welcomePanel, chatElement);
    keepWelcomeShortcutsLast(chatElement);
    welcomePanel.classList.add('folio-welcome-replaced');
    watchInitialShelfLayout(completedRoot, chatElement);
}

function mountCurrentWelcome() {
    const welcomePanel = findDirectWelcomePanel();
    if (welcomePanel) mountFolio(welcomePanel);
}

function disconnectChatObserver() {
    chatObserver?.disconnect();
    chatObserver = null;
}

function syncWelcomeObserver() {
    // The native welcome screen can refresh without CHAT_CHANGED, so keep
    // observing only while there is a welcome panel or no active chat yet.
    // CHAT_CHANGED / APP_READY re-arm it when returning to the welcome screen.
    if (findDirectWelcomePanel() || !safeContext()?.getCurrentChatId?.()) {
        ensureChatObserver();
    } else {
        disconnectChatObserver();
    }
}

function ensureChatObserver() {
    if (chatObserver || !folioRuntimeActive) return;
    const chatElement = document.getElementById('chat');
    if (!chatElement) return;

    const observerRevision = runtimeRevision;
    const observer = new MutationObserver(records => {
        if (!isRuntimeCurrent(observerRevision) || chatObserver !== observer) return;
        for (const record of records) {
            for (const node of record.addedNodes) {
                if (
                    node instanceof HTMLElement &&
                    node.parentElement === chatElement &&
                    node.classList.contains('welcomePanel')
                ) {
                    // MutationObserver callbacks run before the next paint. Build the
                    // complete Folio tree first and insert it once, without a skeleton flash.
                    mountFolio(node);
                    return;
                }
            }
        }
        keepWelcomeShortcutsLast(chatElement);
    });
    chatObserver = observer;
    observer.observe(chatElement, { childList: true, subtree: false });
}

function getFocusableElements(container) {
    return Array.from(container.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    )).filter(element => element instanceof HTMLElement && !element.hidden && element.getClientRects().length > 0);
}

function handleOverlayKeydown(event) {
    if (!overlayElement || overlayElement.hidden) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer();
        return;
    }
    if (event.key !== 'Tab' || !drawerElement) return;

    const focusable = getFocusableElements(drawerElement);
    if (!focusable.length) {
        event.preventDefault();
        drawerElement.focus();
        return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (document.activeElement === drawerElement) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}

// One host geometry read when opening or resizing the visible drawer. The
// overlay remains viewport-wide for dismissal; no observer or render loop.
function syncDrawerInset() {
    if (!overlayElement || overlayElement.hidden) return;
    const host = rootElement?.parentElement;
    if (!host?.isConnected) return;
    const rect = host.getBoundingClientRect();
    overlayElement.style.setProperty('--folio-host-end', `${Math.max(8, innerWidth - rect.right + 8)}px`);
    overlayElement.style.setProperty('--folio-host-top', `${Math.max(8, Math.min(rect.top + 8, innerHeight / 3))}px`);
    overlayElement.style.setProperty('--folio-host-width', `${Math.max(0, rect.width - 16)}px`);
    const left = Math.max(0, Math.min(innerWidth, rect.left));
    const right = Math.max(left, Math.min(innerWidth, rect.right));
    const top = Math.max(0, Math.min(innerHeight, rect.top));
    const bottom = Math.max(top, Math.min(innerHeight, rect.bottom));
    overlayElement.style.setProperty('--folio-dock-top', `${top}px`);
    overlayElement.style.setProperty('--folio-dock-end', `${innerWidth - right}px`);
    overlayElement.style.setProperty('--folio-dock-bottom', `${innerHeight - bottom}px`);
    overlayElement.style.setProperty('--folio-dock-width', `${right - left}px`);
}

function showDrawer() {
    if (!overlayElement || !drawerElement) return;
    if (overlayElement.hidden) {
        lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    overlayElement.hidden = false;
    overlayElement.setAttribute('aria-hidden', 'false');
    overlayElement.classList.add('is-open');
    syncDrawerInset();
    window.addEventListener('resize', syncDrawerInset);
}

function closeDrawer({ restoreFocus = true } = {}) {
    window.removeEventListener('resize', syncDrawerInset);
    drawerCloseRevision += 1;
    activeListSequence += 1;
    activeListController?.abort();
    activeListController = null;
    activeDrawerAvatar = '';
    activeChatState = null;
    currentChatPage = 1;
    closeMenu();

    if (overlayElement) {
        overlayElement.classList.remove('is-open');
        overlayElement.hidden = true;
        overlayElement.setAttribute('aria-hidden', 'true');
    }
    if (drawerElement) drawerElement.replaceChildren();
    clearPressTimers();
    if (restoreFocus && lastFocusedElement?.isConnected) lastFocusedElement.focus();
    lastFocusedElement = null;
}

function buildDrawerHeader(character, titleText, { chatSort = false, onChatSortChange = null } = {}) {
    const header = createElement('header', 'folio-drawer-header');
    const characterBlock = createElement('div', 'folio-drawer-character');
    const avatar = createElement('img', 'folio-drawer-avatar');
    avatar.src = getThumbnailUrl(character);
    avatar.alt = '';
    avatar.decoding = 'async';
    avatar.draggable = false;
    const avatarPlaceholder = createElement('span', 'folio-drawer-avatar folio-drawer-avatar-placeholder', getCharacterInitial(character));
    avatarPlaceholder.hidden = true;
    avatarPlaceholder.setAttribute('aria-hidden', 'true');
    avatar.addEventListener('error', () => {
        avatar.hidden = true;
        avatarPlaceholder.hidden = false;
    }, { once: true });
    characterBlock.append(avatar, avatarPlaceholder);
    const title = createElement('h3', 'folio-drawer-title', titleText);
    title.id = 'folio-drawer-title';
    title.title = titleText;
    characterBlock.appendChild(title);

    const close = createElement('button', 'folio-close', chatSort ? '' : '×');
    if (chatSort) close.appendChild(createIcon('xmark'));
    close.type = 'button';
    close.setAttribute('aria-label', tr('drawer.close'));
    close.addEventListener('click', () => closeDrawer());
    header.append(characterBlock, close);

    if (chatSort) {
        const sortControl = createElement('button', 'folio-drawer-sort-control');
        sortControl.type = 'button';
        sortControl.setAttribute('aria-haspopup', 'menu');
        sortControl.setAttribute('aria-label', tr('drawer.sortLabel', titleText));
        sortControl.title = uiChatSortLabel(currentChatSortMode);
        sortControl.addEventListener('click', () => {
            openMenu({
                anchor: sortControl,
                filterMenu: true,
                label: tr('drawer.sortLabel', titleText),
                items: CHAT_SORT_OPTIONS.map(option => ({
                    label: uiChatSortLabel(option.value),
                    selected: option.value === currentChatSortMode,
                    action: () => {
                        saveChatSortMode(option.value);
                        sortControl.title = uiChatSortLabel(option.value);
                        onChatSortChange?.(currentChatSortMode);
                    },
                })),
            });
        });
        sortControl.appendChild(createIcon('sort'));
        header.insertBefore(sortControl, close);
        header.classList.add('folio-drawer-header-with-search');

        // Keep the search in the stable header so filtering never replaces the focused input.
        const searchWrap = createElement('div', 'folio-chat-search-wrap');
        const searchIcon = createElement('i', 'folio-chat-search-icon fa-solid fa-magnifying-glass');
        searchIcon.setAttribute('aria-hidden', 'true');
        const search = createElement('input', 'folio-chat-search');
        search.type = 'search';
        search.placeholder = tr('search.chats');
        search.setAttribute('aria-label', tr('search.chats'));
        search.autocomplete = 'off';
        search.value = currentChatSearch;
        search.addEventListener('input', () => {
            currentChatSearch = search.value;
            currentChatPage = 1;
            const state = activeChatState;
            if (state?.body?.isConnected && getAvatarKey(state.character) === getAvatarKey(character)) {
                renderChatRows(state.body, state.character, state.chats);
            }
        });
        searchWrap.append(searchIcon, search);
        header.insertBefore(searchWrap, sortControl);
    }

    return header;
}

function renderDrawerState(parent, kind, message) {
    if (!(parent instanceof Element)) return;
    const state = createElement('div', `folio-state ${kind ? `is-${kind}` : ''}`.trim());
    state.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    if (kind === 'loading') {
        const spinner = createElement('span', 'folio-spinner');
        spinner.setAttribute('aria-hidden', 'true');
        state.appendChild(spinner);
    }
    state.appendChild(document.createTextNode(message));
    parent.replaceChildren(state);
}

function chatIdFromFilename(value) {
    return typeof value === 'string' ? value.replace(/\.jsonl$/i, '') : '';
}

function normalizeChatList(payload) {
    // SillyTavern simple lists supply an exact extension-free file_id.
    // Never trim or remove a second suffix from that identifier.
    if (!Array.isArray(payload)) throw new Error('Invalid character chat list response.');
    const seen = new Set();
    const chats = [];
    for (const item of payload) {
        const fileId = typeof item?.file_id === 'string' ? item.file_id
            : chatIdFromFilename(typeof item === 'string' ? item : item?.file_name);
        if (!fileId || seen.has(fileId)) continue;
        seen.add(fileId);
        chats.push({ fileId, title: fileId });
    }
    return chats;
}

function sortChatList(chats, sortMode = currentChatSortMode, avatar = '') {
    const sorted = Array.isArray(chats) ? [...chats] : [];
    if (sortMode === 'title-asc') {
        sorted.sort((left, right) => collator.compare(left.title, right.title));
    } else {
        sorted.sort((left, right) => collator.compare(right.title, left.title));
    }
    const pinned = getPinnedChatIds(avatar);
    if (!pinned.length) return sorted;
    const order = new Map(pinned.map((id, index) => [id, index]));
    const featured = [];
    const rest = [];
    for (const chat of sorted) {
        if (order.has(chat.fileId)) featured.push(chat);
        else rest.push(chat);
    }
    featured.sort((left, right) => order.get(left.fileId) - order.get(right.fileId));
    return [...featured, ...rest];
}

function renderChatRows(container, character, chats) {
    if (!(container instanceof HTMLElement)) return;
    const safeChats = Array.isArray(chats) ? chats : [];
    const settings = getFolioSettings();
    const avatar = getAvatarKey(character);
    const lastId = getResumableChatId(findCharacterByAvatar(avatar) ?? character);
    const pinnedChats = new Set(getPinnedChatIds(avatar));
    const sortedChats = sortChatList(safeChats, currentChatSortMode, avatar);
    const query = currentChatSearch.trim().toLocaleLowerCase();
    const matchingChats = query ? sortedChats.filter(chat => chat.title.toLocaleLowerCase().includes(query)) : sortedChats;
    const totalPages = Math.max(1, Math.ceil(matchingChats.length / settings.chatPageSize));
    currentChatPage = Math.min(Math.max(1, currentChatPage), totalPages);
    const startIndex = (currentChatPage - 1) * settings.chatPageSize;
    const visibleChats = matchingChats.slice(startIndex, startIndex + settings.chatPageSize);
    activeChatState = { character, chats: safeChats, body: container };

    const content = createElement('div', 'folio-chat-content');
    if (!matchingChats.length) {
        const state = createElement('div', 'folio-state is-empty');
        state.setAttribute('role', 'status');
        state.appendChild(createElement('p', 'folio-state-message',
            tr(!safeChats.length ? 'empty.chats' : 'empty.chatSearch')));
        content.appendChild(state);
    } else {
        const list = createElement('div', 'folio-chat-list');
        list.setAttribute('role', 'list');
        for (const chat of visibleChats) {
            const item = createElement('div', 'folio-chat-item');
            item.setAttribute('role', 'listitem');
            const isLast = chat.fileId === lastId;
            item.classList.toggle('is-last', isLast);
            const pinned = pinnedChats.has(chat.fileId);
            const row = createElement('button', pinned ? 'folio-chat-row is-pinned' : 'folio-chat-row');
            row.type = 'button';
            const rowLabel = tr('chat.open', chat.title, pinned ? tr('chat.pinnedSuffix') : '');
            row.setAttribute('aria-label', isLast ? `${rowLabel} · ${tr('chat.last')}` : rowLabel);
            const title = createElement('span', 'folio-chat-title', chat.title);
            title.title = chat.title;
            if (pinned) {
                const icon = createElement('i', 'folio-chat-pinned-icon fa-solid fa-thumbtack');
                icon.setAttribute('aria-hidden', 'true');
                row.appendChild(icon);
            }
            row.appendChild(title);
            if (isLast) {
                const last = createIcon('clock', 'folio-chat-last');
                last.title = tr('chat.last');
                row.appendChild(last);
            }
            const showChatActionMenu = (point, anchor = row) => {
                openMenu({
                    anchor,
                    point,
                    label: tr('chat.menu', chat.title),
                    compact: true,
                    items: [
                        {
                            label: pinned ? tr('chat.unpin') : tr('chat.pin'),
                            role: 'menuitem',
                            action: () => togglePinnedChat(avatar, chat.fileId),
                        },
                        {
                            label: tr('chat.rename'),
                            role: 'menuitem',
                            action: () => void requestRenameChat(character, chat, row),
                        },
                        {
                            label: tr('chat.delete'),
                            role: 'menuitem',
                            action: () => void requestDeleteChat(character, chat, row),
                        },
                    ],
                });
            };
            const consumeLongPress = attachLongPress(row, showChatActionMenu);
            row.addEventListener('contextmenu', event => {
                event.preventDefault();
                showChatActionMenu({ x: event.clientX, y: event.clientY });
            });
            row.addEventListener('click', event => {
                if (consumeLongPress()) {
                    event.preventDefault();
                    return;
                }
                void openExistingChat(character, chat.fileId, row);
            });
            const actions = createElement('button', 'folio-chat-action folio-chat-more');
            actions.type = 'button';
            actions.setAttribute('aria-label', tr('chat.menu', chat.title));
            actions.setAttribute('aria-haspopup', 'menu');
            actions.appendChild(createIcon('ellipsis'));
            actions.addEventListener('click', () => showChatActionMenu(undefined, actions));

            const rename = createElement('button', 'folio-chat-action folio-chat-rename');
            rename.type = 'button';
            rename.setAttribute('aria-label', `${tr('rename.title')}: ${chat.title}`);
            rename.title = tr('rename.title');
            const renameIcon = createElement('i', 'fa-solid fa-pencil');
            renameIcon.setAttribute('aria-hidden', 'true');
            rename.appendChild(renameIcon);
            rename.addEventListener('click', event => {
                event.stopPropagation();
                void requestRenameChat(character, chat, rename);
            });

            const remove = createElement('button', 'folio-chat-action folio-chat-delete');
            remove.type = 'button';
            remove.setAttribute('aria-label', tr('chat.deleteLabel', chat.title));
            remove.title = tr('chat.deleteTitle');
            const removeIcon = createElement('i', 'fa-solid fa-trash-can');
            removeIcon.setAttribute('aria-hidden', 'true');
            remove.appendChild(removeIcon);
            remove.addEventListener('click', event => {
                event.stopPropagation();
                void requestDeleteChat(character, chat, remove);
            });
            item.append(row, rename, remove, actions);
            list.appendChild(item);
        }
        content.appendChild(list);
    }

    const footer = createElement('footer', 'folio-chat-footer');
    const pager = createElement('nav', 'folio-pager folio-chat-pager');
    pager.setAttribute('aria-label', tr('chat.pageLabel'));
    renderPager(pager, currentChatPage, totalPages, page => {
        currentChatPage = page;
        renderChatRows(container, character, safeChats);
    }, tr('page.chats'));
    const start = createElement('button', 'folio-button primary folio-start-chat', tr('chat.newChat'));
    start.type = 'button';
    start.prepend(createIcon('plus'));
    start.addEventListener('click', () => void startNewCharacterChat(character, start));
    footer.append(pager, start);
    let results = container.querySelector('.folio-chat-results');
    if (!results) {
        results = createElement('div', 'folio-chat-results');
        container.replaceChildren(results);
    }
    results.replaceChildren(content, footer);
}

async function fetchCharacterChats(character, signal) {
    const ctx = context();
    const response = await fetch(CHAT_LIST_ENDPOINT, {
        method: 'POST',
        headers: ctx.getRequestHeaders(),
        body: JSON.stringify({ avatar_url: getAvatarKey(character), simple: true }),
        signal,
    });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`.trim());
    return normalizeChatList(await response.json());
}

function findCharacterByAvatar(avatar, ctx = safeContext()) {
    return Array.isArray(ctx?.characters) ? ctx.characters.find(item => getAvatarKey(item) === avatar) : undefined;
}

function refreshVisibleChatRows(state, chats) {
    if (!folioRuntimeActive || !state?.body?.isConnected || activeChatState?.body !== state.body
        || activeChatState.chats !== state.chats
        || activeDrawerAvatar !== getAvatarKey(state.character)) return;
    const previous = activeChatState.chats;
    const oldIds = new Set(previous.map(chat => chat.fileId));
    if (previous.length === chats.length && chats.every(chat => oldIds.has(chat.fileId))) return;
    renderChatRows(state.body, state.character, chats);
}

async function sanitizeChatFilename(filename, ctx = context()) {
    const response = await fetch('/api/files/sanitize-filename', {
        method: 'POST',
        headers: ctx.getRequestHeaders(),
        body: JSON.stringify({ fileName: filename }),
    });
    if (!response.ok) throw new Error('Could not sanitize chat filename.');
    const result = await response.json();
    if (typeof result?.fileName !== 'string' || !result.fileName.endsWith('.jsonl')) {
        throw new Error('Invalid sanitized chat filename.');
    }
    const fileId = chatIdFromFilename(result.fileName);
    if (!fileId || !fileId.trim()) throw new Error('Empty sanitized chat filename.');
    return fileId;
}

function chatFilenameMayChange(filename) {
    return /[\/\\?<>:*|"\u0000-\u001f\u0080-\u009f]/.test(filename)
        || /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(filename)
        || new TextEncoder().encode(filename).length > 255;
}

async function validateExactChatFilename(fileId, ctx = context()) {
    const filename = fileId + '.jsonl';
    // Imported names may resolve to another file through ST's sanitizer.
    if (chatFilenameMayChange(filename) && await sanitizeChatFilename(filename, ctx) !== fileId) {
        throw new Error('Chat filename cannot be addressed exactly by SillyTavern.');
    }
}

function reconcileMissingChatPins(avatar, chats) {
    const pins = getPinnedChatIds(avatar);
    if (!pins.length) return;
    const present = new Set(chats.map(chat => chat.fileId));
    const valid = pins.filter(id => present.has(id));
    if (valid.length !== pins.length) savePinnedChatIds(avatar, valid);
}

function canUpdateChatMetadata(ctx, previousSettings, revision) {
    return lifecycleEnabled && lifecycleRevision === revision && !cleaningFolioData
        && safeContext()?.extensionSettings === ctx.extensionSettings
        && ctx.extensionSettings?.[MODULE_NAME] === previousSettings;
}

async function showChatFailure(message) {
    const ctx = context();
    if (typeof ctx.Popup === 'function' && ctx.POPUP_TYPE?.TEXT !== undefined) {
        const content = createElement('p', '', message);
        await new ctx.Popup(content, ctx.POPUP_TYPE.TEXT, null).show();
    } else if (ctx.Popup?.show?.text) {
        await ctx.Popup.show.text('Folio', message);
    } else {
        window.alert(message);
    }
}

async function confirmChatDeletion(chatTitle) {
    const ctx = context();
    if (typeof ctx.Popup === 'function' && ctx.POPUP_TYPE?.CONFIRM !== undefined) {
        const content = createElement('div', 'folio-delete-confirm');
        content.append(
            createElement('h3', '', tr('delete.title')),
            createElement('p', '', tr('delete.message', chatTitle)),
        );
        const popup = new ctx.Popup(content, ctx.POPUP_TYPE.CONFIRM, null);
        const result = await popup.show();
        return result === true || result === ctx.POPUP_RESULT?.AFFIRMATIVE;
    }
    if (ctx.Popup?.show?.confirm) {
        const safeTitle = String(chatTitle)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#39;');
        const result = await ctx.Popup.show.confirm(
            tr('delete.title'),
            tr('delete.message', safeTitle),
        );
        return result === true || result === ctx.POPUP_RESULT?.AFFIRMATIVE;
    }
    return window.confirm(tr('delete.fallback', chatTitle));
}

function normalizeChatRenameValue(value) {
    if (typeof value !== 'string') return '';
    return value.trim().replace(/\.jsonl$/i, '').trim();
}

async function promptChatRename(chatTitle) {
    const ctx = context();
    if (ctx.Popup?.show?.input) {
        return await ctx.Popup.show.input(
            tr('rename.title'),
            tr('rename.prompt'),
            chatTitle,
            { okButton: tr('action.save'), cancelButton: tr('action.cancel') },
        );
    }
    return window.prompt(tr('rename.prompt'), chatTitle);
}

async function showChatRenameNotice(message) {
    const ctx = context();
    if (typeof ctx.Popup === 'function' && ctx.POPUP_TYPE?.TEXT !== undefined) {
        const content = createElement('div', 'folio-rename-notice');
        content.append(
            createElement('h3', '', tr('rename.unavailable')),
            createElement('p', '', message),
        );
        const popup = new ctx.Popup(content, ctx.POPUP_TYPE.TEXT, null);
        await popup.show();
        return;
    }
    window.alert(message);
}

function getChatOperationBody(avatar) {
    const state = activeChatState;
    return state && getAvatarKey(state.character) === avatar && state.body instanceof HTMLElement
        ? state.body
        : null;
}

function isChatOperationBodyCurrent(body, avatar, operationRevision) {
    return (
        isRuntimeCurrent(operationRevision) &&
        body instanceof HTMLElement &&
        body.isConnected &&
        activeDrawerAvatar === avatar &&
        activeChatState?.body === body &&
        getAvatarKey(activeChatState?.character) === avatar
    );
}

function isActiveChatTarget(avatar, fileId, ctx = context()) {
    return !ctx.groupId && getAvatarKey(ctx.characters?.[ctx.characterId]) === avatar
        && ctx.getCurrentChatId?.() === fileId;
}

// Use the same ST endpoint for an inactive target. The native helper would
// otherwise reload the unrelated current chat before emitting CHAT_RENAMED.
async function renameInactiveChat(character, oldId, newId, ctx) {
    let response;
    try {
        response = await fetch('/api/chats/rename', {
            method: 'POST',
            headers: ctx.getRequestHeaders(),
            body: JSON.stringify({ is_group: false, avatar_url: getAvatarKey(character),
                original_file: oldId + '.jsonl', renamed_file: newId + '.jsonl' }),
        });
    } catch (error) {
        // A lost reply may follow a committed write. Check once, never retry.
        const chats = await fetchCharacterChats(character);
        if (chats.some(item => item.fileId === oldId) || !chats.some(item => item.fileId === newId)) throw error;
        return { newId, chats };
    }
    if (!response.ok) throw new Error('Native rename request failed.');
    let data;
    try { data = await response.json(); } catch { /* Verify ambiguous success once. */ }
    if (data?.error || data?.ok === false) throw new Error('Native rename request failed.');
    const serverId = typeof data?.sanitizedFileName === 'string' && data.sanitizedFileName.trim()
        ? data.sanitizedFileName : null;
    if ((serverId && serverId !== oldId) || (data?.ok === true && !serverId)) {
        return { newId: serverId ?? newId, chats: null };
    }
    const chats = await fetchCharacterChats(character);
    if (chats.some(item => item.fileId === oldId) || !chats.some(item => item.fileId === newId)) {
        throw new Error('Native rename was not confirmed.');
    }
    return { newId, chats };
}

async function requestRenameChat(character, chat, trigger) {
    if (renamingChat || deletingChat || openingChat || cleaningFolioData || !folioRuntimeActive) return;
    const operationRevision = runtimeRevision;
    const metadataRevision = lifecycleRevision;
    const avatar = getAvatarKey(character);
    const operationBody = getChatOperationBody(avatar);
    renamingChat = true;
    if (trigger instanceof HTMLButtonElement) {
        trigger.disabled = true;
        trigger.setAttribute('aria-busy', 'true');
    }
    try {
        const requestedName = await promptChatRename(chat.title);
        if (!isChatOperationBodyCurrent(operationBody, avatar, operationRevision) || requestedName === false || requestedName === null) return;
        if (requestedName === chat.fileId) return;
        const newName = normalizeChatRenameValue(requestedName);
        if (!newName) {
            await showChatRenameNotice(tr('rename.empty'));
            return;
        }
        let ctx = context();
        await validateExactChatFilename(chat.fileId, ctx);
        let actualName = chatFilenameMayChange(newName + '.jsonl')
            ? await sanitizeChatFilename(newName + '.jsonl', ctx) : newName;
        // The native helper trims its argument before appending the suffix.
        if (actualName !== actualName.trim()) actualName = await sanitizeChatFilename(actualName.trim() + '.jsonl', ctx);
        ctx = context();
        if (!isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) return;
        if (collator.compare(actualName, chat.fileId) === 0) return;

        // Use the visible exact IDs. The ST mutation endpoint also rejects
        // a missing source or an existing destination on disk.
        const before = activeChatState.chats;
        if (!before.some(item => item.fileId === chat.fileId)) throw new Error('Original chat is no longer available.');
        if (before.some(item => item.fileId !== chat.fileId && collator.compare(item.fileId, actualName) === 0)) {
            await showChatRenameNotice(tr('rename.duplicate'));
            return;
        }
        const characterId = ctx.characters.findIndex(item => getAvatarKey(item) === avatar);
        if (characterId < 0) throw new Error('Character not found.');
        const previousSettings = ctx.extensionSettings?.[MODULE_NAME];
        const eventType = (ctx.eventTypes || ctx.event_types || {}).CHAT_RENAMED;
        const fast = !isActiveChatTarget(avatar, chat.fileId, ctx) && !!eventType
            && typeof ctx.eventSource?.emit === 'function' && typeof ctx.reloadCurrentChat === 'function';
        const mutation = { kind: 'rename', avatar, fileId: chat.fileId, newId: actualName, confirmed: false };
        ownChatMutation = mutation;
        let refreshed = null;
        if (fast) {
            const result = await renameInactiveChat(character, chat.fileId, actualName, ctx);
            actualName = result.newId;
            mutation.newId = actualName;
            mutation.confirmed = true;
            refreshed = result.chats;
        } else {
            // Keep the native save/reload lifecycle for the actual open chat.
            await renameGroupOrCharacterChat({
                characterId: String(characterId),
                oldFileName: chat.fileId,
                newFileName: actualName,
                loader: true,
            });
            // Native success is already confirmed by CHAT_RENAMED.
            if (!mutation.confirmed) {
                refreshed = await fetchCharacterChats(character);
                if (refreshed.some(item => item.fileId === chat.fileId) || !refreshed.some(item => item.fileId === actualName)) {
                    throw new Error('Native rename was not confirmed.');
                }
            }
        }
        if (canUpdateChatMetadata(ctx, previousSettings, metadataRevision)) {
            migratePinnedChatId(avatar, chat.fileId, actualName);
        }
        // Only save a last-chat pointer if it still refers to the old ID.
        const latestCtx = context();
        const latestId = latestCtx.characters.findIndex(item => getAvatarKey(item) === avatar);
        const becameActive = fast && isActiveChatTarget(avatar, chat.fileId, latestCtx);
        try {
            if (latestId >= 0 && latestCtx.characters[latestId]?.chat === chat.fileId) {
                await updateRemoteChatName(String(latestId), actualName);
            }
            // Native selection may change while the request is in flight.
            if (becameActive && isActiveChatTarget(avatar, actualName, context())) {
                const selectedChat = document.getElementById('selected_chat_pole');
                if (selectedChat) selectedChat.value = actualName;
                await context().reloadCurrentChat();
            }
        } catch (error) {
            slothDebug.record('chat.rename.pointer.failed', null, 'warning');
            console.warn('[Folio] Renamed chat; could not synchronize last-chat pointer:', error);
        }
        if (isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) {
            const state = activeChatState;
            const next = refreshed ?? state.chats.map(item => item.fileId === chat.fileId
                ? { ...item, fileId: actualName, title: actualName } : item);
            refreshVisibleChatRows(state, next);
        }
        if (fast) {
            // Other extensions receive the native event, after confirmed data.
            try {
                await ctx.eventSource.emit(eventType, {
                    avatarId: avatar, groupId: undefined,
                    oldFileName: chat.fileId + '.jsonl', newFileName: actualName + '.jsonl',
                });
            } catch (error) {
                slothDebug.record('chat.rename.event.failed', null, 'warning');
                console.warn('[Folio] Native rename event listener failed:', error);
            }
        }
    } catch (error) {
        typeof slothDebug !== "undefined" && slothDebug.record('chat.rename.failed', null, 'error');
        console.error('[Folio] Failed to rename chat:', error);
        if (isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) {
            await showChatFailure(tr('error.rename'));
        }
    } finally {
        ownChatMutation = null;
        renamingChat = false;
        if (trigger instanceof HTMLButtonElement && trigger.isConnected) {
            trigger.disabled = false;
            trigger.removeAttribute('aria-busy');
        }
    }
}

async function requestDeleteChat(character, chat, trigger) {
    if (deletingChat || renamingChat || openingChat || cleaningFolioData || !folioRuntimeActive) return;
    const operationRevision = runtimeRevision;
    const metadataRevision = lifecycleRevision;
    const avatar = getAvatarKey(character);
    const operationBody = getChatOperationBody(avatar);
    deletingChat = true;
    if (trigger instanceof HTMLButtonElement) {
        trigger.disabled = true;
        trigger.setAttribute('aria-busy', 'true');
    }
    try {
        const confirmed = await confirmChatDeletion(chat.title);
        if (!confirmed || !isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) return;
        const ctx = context();
        await validateExactChatFilename(chat.fileId, ctx);
        if (!isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) return;
        const characterId = ctx.characters.findIndex(item => getAvatarKey(item) === avatar);
        if (characterId < 0) throw new Error('Character not found.');
        const previousSettings = ctx.extensionSettings?.[MODULE_NAME];
        const wasLastChat = getLastChatId(ctx.characters[characterId]) === chat.fileId;
        const mutation = { kind: 'delete', avatar, fileId: chat.fileId, confirmed: false };
        ownChatMutation = mutation;
        await deleteCharacterChatByName(String(characterId), chat.fileId);
        // CHAT_DELETED is emitted by the native helper after successful
        // deletion. Only a missing event needs an authoritative fallback.
        let refreshed = null;
        if (!mutation.confirmed) {
            refreshed = await fetchCharacterChats(character);
            if (refreshed.some(item => item.fileId === chat.fileId)) throw new Error('Native deletion was not confirmed.');
        }
        if (canUpdateChatMetadata(ctx, previousSettings, metadataRevision)) {
            // ST can select a substitute filename on disk without opening it.
            // Keep that filename out of Resume until a chat is actually opened.
            const replacement = getLastChatId(findCharacterByAvatar(avatar, ctx));
            const changed = wasLastChat && replacement !== chat.fileId && saveDeletedLastReplacement(avatar, replacement, ctx);
            if (!removePinnedChatId(avatar, chat.fileId) && changed) ctx.saveSettingsDebounced?.();
        }
        if (isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) {
            const state = activeChatState;
            refreshVisibleChatRows(state, refreshed ?? state.chats.filter(item => item.fileId !== chat.fileId));
        }
    } catch (error) {
        typeof slothDebug !== "undefined" && slothDebug.record('chat.delete.failed', null, 'error');
        console.error('[Folio] Failed to delete chat:', error);
        if (isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) {
            await showChatFailure(tr('error.delete'));
        }
    } finally {
        ownChatMutation = null;
        deletingChat = false;
        if (trigger instanceof HTMLButtonElement && trigger.isConnected) {
            trigger.disabled = false;
            trigger.removeAttribute('aria-busy');
        }
    }
}

async function openCharacterDrawer(character, { chats, loadError } = {}) {
    if (!folioRuntimeActive || cleaningFolioData || openingChat || !drawerElement || !overlayElement) return;
    const operationRevision = runtimeRevision;
    const avatar = getAvatarKey(character);
    if (!avatar) return;
    activeListSequence += 1;
    const requestSequence = activeListSequence;
    activeListController?.abort();
    const controller = new AbortController();
    activeListController = controller;
    activeDrawerAvatar = avatar;

    currentChatSortMode = getStoredChatSortMode();
    currentChatPage = 1;
    currentChatSearch = '';
    activeChatState = null;
    const body = createElement('div', 'folio-drawer-body');
    const header = buildDrawerHeader(character, getCharacterName(character), {
        chatSort: true,
        onChatSortChange: () => {
            const state = activeChatState;
            if (
                state &&
                state.body === body &&
                getAvatarKey(state.character) === avatar &&
                body.isConnected
            ) renderChatRows(body, character, state.chats);
        },
    });
    drawerElement.replaceChildren(header, body);
    renderDrawerState(body, 'loading', tr('loading.chats'));
    showDrawer();
    drawerElement.focus({ preventScroll: true });

    try {
        if (loadError) throw loadError;
        const loadedChats = chats ?? await fetchCharacterChats(character, controller.signal);
        if (
            !isRuntimeCurrent(operationRevision) ||
            controller.signal.aborted ||
            requestSequence !== activeListSequence ||
            activeDrawerAvatar !== avatar ||
            !body.isConnected
        ) return;

        // An authoritative complete list also retires stale pins from native
        // operations performed while the extension was fully disabled.
        if (!chats && !renamingChat && !deletingChat && !cleaningFolioData && !nativeRenameTasks.has(avatar)) {
            reconcileMissingChatPins(avatar, loadedChats);
        }
        renderChatRows(body, character, loadedChats);
    } catch (error) {
        if (controller.signal.aborted || requestSequence !== activeListSequence) return;
        typeof slothDebug !== "undefined" && slothDebug.record('chat.list.failed', null, 'error');
        console.error('[Folio] Failed to load character chat filenames:', error);
        if (body.isConnected && isRuntimeCurrent(operationRevision)) {
            renderDrawerState(body, 'error', tr('error.loadChats'));
            const actions = createElement('footer', 'folio-chat-footer');
            const retry = createElement('button', 'folio-button', tr('action.retry'));
            retry.type = 'button';
            retry.addEventListener('click', () => void openCharacterDrawer(character));
            const start = createElement('button', 'folio-button primary folio-start-chat', tr('chat.newChat'));
            start.type = 'button';
            start.addEventListener('click', () => void startNewCharacterChat(character, start));
            actions.append(retry, start);
            body.appendChild(actions);
        }
    } finally {
        if (activeListController === controller) activeListController = null;
    }
}

function setChatButtonBusy(button, busy) {
    if (!(button instanceof HTMLButtonElement)) return;
    button.disabled = busy;
    if (busy) button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');
}

async function resumeCharacterChat(character, button) {
    if (!folioRuntimeActive || cleaningFolioData || openingChat || !rootElement?.isConnected) return;
    const resumeId = getResumableChatId(character);
    if (!resumeId) return openCharacterDrawer(character);

    const avatar = getAvatarKey(character);
    const root = rootElement;
    const revision = runtimeRevision;
    const requestSequence = ++activeListSequence;
    activeListController?.abort();
    // The exact target is already open in the native UI. No list validation
    // is needed just to resume it; retain all checks for other chat IDs.
    if (isActiveChatTarget(avatar, resumeId, context())) {
        activeListController = null;
        return true;
    }
    const controller = new AbortController();
    activeListController = controller;
    const isCurrent = () => isRuntimeCurrent(revision) && root.isConnected &&
        rootElement === root && !controller.signal.aborted && requestSequence === activeListSequence;
    setChatButtonBusy(button, true);
    try {
        const chats = await fetchCharacterChats(character, controller.signal);
        if (!isCurrent()) return;
        if (!renamingChat && !deletingChat && !cleaningFolioData && !nativeRenameTasks.has(avatar)) {
            reconcileMissingChatPins(avatar, chats);
        }
        if (chats.some(chat => chat.fileId === resumeId)) {
            if (await openExistingChat(character, resumeId, null, { resume: true, isCurrent })) return;
        }
        if (isCurrent()) await openCharacterDrawer(character, { chats });
    } catch (loadError) {
        if (isCurrent()) await openCharacterDrawer(character, { loadError });
    } finally {
        if (activeListController === controller) activeListController = null;
        setChatButtonBusy(button, false);
    }
}

async function startNewCharacterChat(character, button) {
    if (openingChat || deletingChat || renamingChat || cleaningFolioData || !folioRuntimeActive) return;
    const operationRevision = runtimeRevision;
    const closeRevision = drawerCloseRevision;
    const avatar = getAvatarKey(character);
    const operationBody = getChatOperationBody(avatar);
    const hadSavedChats = activeChatState && getAvatarKey(activeChatState.character) === avatar
        ? activeChatState.chats.length > 0
        : true;
    const ctx = context();
    const characters = Array.isArray(ctx.characters) ? ctx.characters : [];
    const characterId = characters.findIndex(item => getAvatarKey(item) === avatar);
    if (characterId < 0) {
        if (isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) {
            renderDrawerState(operationBody, 'error', tr('error.characterMissing'));
        }
        return;
    }

    openingChat = true;
    setChatButtonBusy(button, true);
    try {
        await ctx.selectCharacterById(characterId, { switchMenu: false });
        if (!isRuntimeCurrent(operationRevision) || closeRevision !== drawerCloseRevision) return;
        const selectedContext = context();
        const selectedCharacters = Array.isArray(selectedContext.characters) ? selectedContext.characters : [];
        const selectedCharacter = selectedCharacters[Number(selectedContext.characterId)];
        if (getAvatarKey(selectedCharacter) !== avatar) {
            throw new Error('Character selection did not complete.');
        }

        setActiveCharacter(avatar);
        selectedContext.saveSettingsDebounced?.();
        if (hadSavedChats) {
            if (typeof selectedContext.executeSlashCommandsWithOptions !== 'function') {
                throw new Error('SillyTavern slash command API is unavailable.');
            }
            await selectedContext.executeSlashCommandsWithOptions('/newchat');
            if (!isRuntimeCurrent(operationRevision)) return;
        }
        sessionRecentByAvatar.set(avatar, Date.now());
        if (isRuntimeCurrent(operationRevision)) closeDrawer({ restoreFocus: false });
    } catch (error) {
        typeof slothDebug !== "undefined" && slothDebug.record('chat.start.failed', null, 'error');
        console.error('[Folio] Failed to start chat:', error);
        if (isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) {
            renderDrawerState(operationBody, 'error', tr('error.startChat'));
        } else if (isRuntimeCurrent(operationRevision) && activeDrawerAvatar === avatar) {
            await showChatFailure(tr('error.startChat'));
        }
    } finally {
        openingChat = false;
        if (button?.isConnected) setChatButtonBusy(button, false);
    }
}

async function openExistingChat(character, fileId, row, { resume = false, isCurrent } = {}) {
    if (openingChat || deletingChat || renamingChat || cleaningFolioData || !folioRuntimeActive) return;
    const operationRevision = runtimeRevision;
    const closeRevision = drawerCloseRevision;
    const avatar = getAvatarKey(character);
    const operationBody = getChatOperationBody(avatar);
    const canSelect = isCurrent ?? (() => isChatOperationBodyCurrent(operationBody, avatar, operationRevision));
    const ctx = context();
    const characters = Array.isArray(ctx.characters) ? ctx.characters : [];
    const characterId = characters.findIndex(item => getAvatarKey(item) === avatar);
    if (characterId < 0) {
        if (isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) {
            renderDrawerState(operationBody, 'error', tr('error.characterMissing'));
        }
        return;
    }

    const currentCharacter = characters[Number(ctx.characterId)];
    if (
        !ctx.groupId && getAvatarKey(currentCharacter) === avatar &&
        ctx.getCurrentChatId?.() === fileId
    ) {
        if (!resume) closeDrawer();
        return true;
    }

    openingChat = true;
    setChatButtonBusy(row, true);
    try {
        await validateExactChatFilename(fileId, ctx);
        if (!canSelect()) return;
        const latestCharacterId = context().characters.findIndex(item => getAvatarKey(item) === avatar);
        if (latestCharacterId < 0) throw new Error('Character not found.');
        // Do not mutate character.chat or save a character just to open a chat.
        // Recheck the exact last ID before invoking the normal native flow.
        if (resume && getResumableChatId(context().characters[latestCharacterId]) !== fileId) return;
        await ctx.selectCharacterById(latestCharacterId);
        if (!isRuntimeCurrent(operationRevision) || closeRevision !== drawerCloseRevision) return;

        // SillyTavern can decline a character switch while a chat is saving or
        // a group is generating, without returning a success value. Never pass
        // the selected filename to whatever character happened to stay active.
        const selectedContext = context();
        const selectedCharacters = Array.isArray(selectedContext.characters) ? selectedContext.characters : [];
        const selectedCharacter = selectedCharacters[Number(selectedContext.characterId)];
        if (getAvatarKey(selectedCharacter) !== avatar || selectedContext.groupId) {
            throw new Error('Character selection did not complete.');
        }

        setActiveCharacter(avatar);
        selectedContext.saveSettingsDebounced?.();
        if (selectedContext.getCurrentChatId?.() !== fileId) {
            await selectedContext.openCharacterChat(fileId);
            if (!isRuntimeCurrent(operationRevision) || closeRevision !== drawerCloseRevision) return;
        }
        sessionRecentByAvatar.set(avatar, Date.now());
        if (saveDeletedLastReplacement(avatar, '')) selectedContext.saveSettingsDebounced?.();
        if (isRuntimeCurrent(operationRevision)) closeDrawer({ restoreFocus: false });
        return true;
    } catch (error) {
        typeof slothDebug !== "undefined" && slothDebug.record('chat.open.failed', null, 'error');
        console.error('[Folio] Failed to open chat:', error);
        if (isChatOperationBodyCurrent(operationBody, avatar, operationRevision)) {
            renderDrawerState(operationBody, 'error', tr('error.openChat'));
        }
    } finally {
        openingChat = false;
        if (row?.isConnected) setChatButtonBusy(row, false);
    }
}

function openMemoEditor(character) {
    if (!folioRuntimeActive || cleaningFolioData || !drawerElement || !overlayElement) return;
    const avatar = getAvatarKey(character);
    if (!avatar) return;

    activeListSequence += 1;
    activeListController?.abort();
    activeListController = null;
    activeDrawerAvatar = avatar;
    activeChatState = null;

    drawerElement.replaceChildren();
    drawerElement.appendChild(buildDrawerHeader(character, tr('memo.title', getCharacterName(character))));
    const body = createElement('div', 'folio-drawer-body folio-memo-body');
    const editor = createElement('form', 'folio-memo-editor');
    const input = createElement('textarea', 'folio-memo-input');
    input.maxLength = NOTE_LIMIT;
    input.rows = 3;
    input.value = getStoredNote(avatar);
    input.placeholder = tr('memo.placeholder');
    input.setAttribute('aria-label', tr('memo.label', getCharacterName(character), NOTE_LIMIT));

    const actions = createElement('div', 'folio-memo-actions');
    const cancel = createElement('button', 'folio-button', tr('action.cancel'));
    cancel.type = 'button';
    cancel.addEventListener('click', () => closeDrawer());
    const save = createElement('button', 'folio-button primary', tr('action.save'));
    save.type = 'submit';
    actions.append(cancel, save);
    editor.append(input, actions);
    editor.addEventListener('submit', event => {
        event.preventDefault();
        saveNote(avatar, input.value);
        closeDrawer();
    });
    body.appendChild(editor);
    drawerElement.appendChild(body);
    showDrawer();
    input.focus();
}

function recordCurrentCharacterAsRecent() {
    const ctx = safeContext();
    if (!ctx || ctx.groupId || !Array.isArray(ctx.characters)) return;
    const character = ctx.characters[Number(ctx.characterId)];
    const avatar = getAvatarKey(character);
    if (avatar && ctx.getCurrentChatId?.()) {
        sessionRecentByAvatar.set(avatar, Date.now());
        if (saveDeletedLastReplacement(avatar, '', ctx)) ctx.saveSettingsDebounced?.();
    }
}

function clearDetachedRootReferences() {
    if (!rootElement || rootElement.isConnected) return;
    resetGlobalChatSearch();
    stopShelfLayout?.();
    closePeopleEditor(true);
    activeListSequence += 1;
    activeListController?.abort();
    activeListController = null;
    lastFocusedElement = null;
    clearPressTimers();
    disconnectPortraitObserver();
    closeMenu();
    restoreWelcomeShortcuts();
    window.removeEventListener('resize', syncDrawerInset);
    overlayElement?.remove();
    document.getElementById(OVERLAY_ID)?.remove();
    rootElement = null;
    shelf = null;
    overlayElement = null;
    drawerElement = null;
    activeDrawerAvatar = '';
    activeChatState = null;
}

function syncRecentChatsSettings(active, storage) {
    const key = 'recentChatsSettings';
    const backupKey = 'folioRecentChatsPrevious';
    const current = storage.getItem(key);
    const previous = storage.getItem(backupKey);
    const limited = raw => {
        let settings = {};
        try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) settings = parsed;
        } catch { /* Use native defaults for an invalid stored value. */ }
        return JSON.stringify({ ...settings, maxDisplayed: 1, collapsedDisplayed: 1 });
    };
    if (active) {
        const next = limited(current);
        if (current === next) return false;
        // Keep one account-scoped snapshot, including a missing native key.
        storage.setItem(backupKey, JSON.stringify(current));
        storage.setItem(key, next);
        return true;
    }
    if (previous === null) return false;
    let original;
    try { original = JSON.parse(previous); } catch { return false; }
    if (original !== null && typeof original !== 'string') return false;
    // Do not overwrite a later change made by another extension or device.
    const restore = current === limited(original);
    if (restore) {
        if (original === null) storage.removeItem(key);
        else storage.setItem(key, original);
    }
    storage.removeItem(backupKey);
    return restore;
}

function stopFolioRuntime() {
    resetGlobalChatSearch();
    peopleMigrationController?.abort();
    stopShelfLayout?.();
    void stopPeopleBulkTranslation();
    closePeopleEditor(true);
    clearAvatarImages();knownMultiAvatarApi=null;
    shelfMode = 'char';
    personaShelf.search = ''; personaShelf.page = 1; personaShelf.scroll = 0; personaShelf.random.clear(); personaShelf.tags.clear(); characterScroll = 0;
    folioRuntimeActive = false;
    runtimeRevision += 1;
    activeListSequence += 1;
    activeListController?.abort();
    activeListController = null;
    disconnectChatObserver();
    clearPressTimers();
    disconnectPortraitObserver();
    closeMenu();
    unbindRuntimeEvents();
    restoreWelcomeShortcuts();
    const nativeWelcome = findDirectWelcomePanel();
    nativeWelcome?.classList.remove('folio-welcome-replaced');
    const restoredRecentChats = syncRecentChatsSettings(false, accountStorage);

    document.getElementById(ROOT_ID)?.remove();
    window.removeEventListener('resize', syncDrawerInset);
    overlayElement?.remove();
    document.getElementById(OVERLAY_ID)?.remove();
    rootElement = null;
    shelf = null;
    overlayElement = null;
    drawerElement = null;
    activeDrawerAvatar = '';
    activeChatState = null;
    lastFocusedElement = null;
    currentCharacterPage = 1;
    currentChatPage = 1;
    currentChatSearch = '';
    currentSearch = '';
    currentTagIds.clear();
    currentSortMode = DEFAULT_SORT_MODE;
    currentChatSortMode = DEFAULT_CHAT_SORT_MODE;
    pendingCharacterRefresh = false;
    sessionRecentByAvatar.clear();
    randomOrderByAvatar.clear();
    // Refresh only a currently visible native welcome screen after restoring its limits.
    if (restoredRecentChats && nativeWelcome && !safeContext()?.getCurrentChatId?.()) {
        void openWelcomeScreen({ force: true }).catch(error => console.warn('[Folio] Could not refresh the native welcome screen:', error));
    }
}

function startPeopleFilenameMigration() {
    // APP_READY is emitted after ST finishes loading its complete catalogs
    // and hides its loading screen. AccountStorage is already hydrated.
    if (!appReady || !folioRuntimeActive) return;
    const complete = accountStorage.getItem(PEOPLE_FILENAME_MIGRATION_KEY) === '1';
    if (!configureTranslationStorage(displayVersion, complete) || complete || peopleMigrationAttempted) return;
    peopleMigrationAttempted = true;
    const controller = new AbortController();
    peopleMigrationController = controller;
    // Do not await this from APP_READY or from welcome rendering. No polling,
    // observers, repeated retries, chat requests or per-card startup reads.
    void migrateLegacyTranslations({signal:controller.signal}).then(result => {
        if (controller.signal.aborted) return;
        if (result.complete) accountStorage.setItem(PEOPLE_FILENAME_MIGRATION_KEY, '1');
        slothDebug.record('people.filename.migration', result, result.complete ? 'info' : 'warning');
    }).catch(() => {
        if (!controller.signal.aborted) slothDebug.record('people.filename.migration.failed', null, 'warning');
    }).finally(() => {
        if (peopleMigrationController === controller) peopleMigrationController = null;
    });
}

function startFolioRuntime() {
    if (!lifecycleEnabled || !getFolioSettings().enabled) return;
    configureTranslationStorage(displayVersion, accountStorage.getItem(PEOPLE_FILENAME_MIGRATION_KEY) === '1');
    if (!folioRuntimeActive) {
        syncRecentChatsSettings(true, accountStorage);
        folioRuntimeActive = true;
        runtimeRevision += 1;
    }
    bindRuntimeEvents();
    syncWelcomeObserver();
    mountCurrentWelcome();
    startPeopleFilenameMigration();
}

function reconcileFolioRuntime() {
    if (!lifecycleEnabled) return;
    if (getFolioSettings().enabled) startFolioRuntime();
    else stopFolioRuntime();
}

function handleAppReady() {
    if (!lifecycleEnabled) return;
    appReady = true;
    void mountSettings();
    reconcileFolioRuntime();
    syncAvatarAvailability();
}

function handleChatChanged() {
    if (!folioRuntimeActive) return;
    recordCurrentCharacterAsRecent();
    clearDetachedRootReferences();
    syncWelcomeObserver();
    mountCurrentWelcome();
    if (pendingCharacterRefresh && rootElement?.isConnected) {
        renderCharacterGrid();
    }
    pendingCharacterRefresh = false;
}

function handleExtensionSettingsLoaded() {
    if (!lifecycleEnabled) return;
    void mountSettings();
    reconcileFolioRuntime();
    syncAvatarAvailability();
}

function handleCharacterRenamed(oldAvatar, newAvatar) {
    if (!lifecycleEnabled) return;
    invalidateAvatarImages(oldAvatar,newAvatar);
    portraitVersions.delete('char:'+oldAvatar);
    portraitVersions.delete('char:'+newAvatar);
    migrateNote(oldAvatar, newAvatar);
    migratePinnedAvatar(oldAvatar, newAvatar);
    migratePinnedChatsForAvatar(oldAvatar, newAvatar);
    const ctx = safeContext();
    const replacement = ctx?.extensionSettings?.[MODULE_NAME]?.deletedLastReplacement?.[oldAvatar];
    if (replacement && oldAvatar !== newAvatar) {
        saveDeletedLastReplacement(newAvatar, replacement, ctx);
        saveDeletedLastReplacement(oldAvatar, '', ctx);
        ctx.saveSettingsDebounced?.();
    }
    if (sessionRecentByAvatar.has(oldAvatar)) {
        sessionRecentByAvatar.set(newAvatar, sessionRecentByAvatar.get(oldAvatar));
        sessionRecentByAvatar.delete(oldAvatar);
    }
    if (randomOrderByAvatar.has(oldAvatar)) {
        randomOrderByAvatar.set(newAvatar, randomOrderByAvatar.get(oldAvatar));
        randomOrderByAvatar.delete(oldAvatar);
    }
    if (!folioRuntimeActive) return;
    pendingCharacterRefresh = true;
    if (activeDrawerAvatar === oldAvatar) closeDrawer({ restoreFocus: false });
}

function handleCharacterDeleted(payload) {
    if (!lifecycleEnabled) return;
    const avatar = getAvatarKey(payload?.character);
    invalidateAvatarImages(avatar);
    portraitVersions.delete('char:'+avatar);
    deleteNoteForAvatar(avatar);
    deletePinnedAvatar(avatar);
    deletePinnedChatsForAvatar(avatar);
    const ctx = safeContext();
    if (ctx && saveDeletedLastReplacement(avatar, '', ctx)) ctx.saveSettingsDebounced?.();
    sessionRecentByAvatar.delete(avatar);
    randomOrderByAvatar.delete(avatar);
    if (!folioRuntimeActive) return;
    pendingCharacterRefresh = true;
    if (activeDrawerAvatar === avatar) closeDrawer({ restoreFocus: false });
}

// Native chat deletion carries only a filename, not an avatar. Check
// only characters that actually have a matching pin or visible chat row;
// never guess the active character and never scan unrelated chat lists.
function handleNativeChatDeleted(fileId) {
    if (!lifecycleEnabled || cleaningFolioData || typeof fileId !== 'string' || !fileId) return;
    if (ownChatMutation?.kind === 'delete' && ownChatMutation.fileId === fileId) {
        ownChatMutation.confirmed = true;
        return;
    }
    const pending = [...nativeRenameTasks.values()];
    if (pending.length) {
        const revision = lifecycleRevision;
        void Promise.allSettled(pending).then(() => {
            if (lifecycleEnabled && revision === lifecycleRevision && !cleaningFolioData) syncNativeChatDeletion(fileId);
        });
    } else syncNativeChatDeletion(fileId);
}

function syncNativeChatDeletion(fileId) {
    const ctx = safeContext();
    const stored = ctx?.extensionSettings?.[MODULE_NAME];
    if (!ctx) return;
    const state = activeChatState;
    const avatars = new Set(Object.keys(stored?.pinnedChatsByAvatar || {}).filter(avatar => getPinnedChatIds(avatar, ctx).includes(fileId)));
    if (state?.body?.isConnected && state.chats.some(chat => chat.fileId === fileId)) avatars.add(getAvatarKey(state.character));
    const revision = lifecycleRevision;
    for (const avatar of avatars) {
        const character = findCharacterByAvatar(avatar, ctx);
        if (!character) continue;
        void (async () => {
            try {
                const chats = await fetchCharacterChats(character);
                if (!canUpdateChatMetadata(ctx, stored, revision) || chats.some(chat => chat.fileId === fileId)) return;
                removePinnedChatId(avatar, fileId);
                if (getAvatarKey(state?.character) === avatar) refreshVisibleChatRows(state, chats);
            } catch (error) {
                typeof slothDebug !== "undefined" && slothDebug.record('chat.external.delete.failed', null, 'warning');
                console.warn('[Folio] Could not verify external chat deletion:', error);
            }
        })();
    }
}

function handleNativeChatRenamed(event) {
    if (!lifecycleEnabled || cleaningFolioData || event?.groupId || !event?.avatarId) return;
    const avatar = event.avatarId;
    const oldId = chatIdFromFilename(event.oldFileName);
    if (!oldId || typeof event.newFileName !== 'string') return;
    if (ownChatMutation?.kind === 'rename' && ownChatMutation.avatar === avatar && ownChatMutation.fileId === oldId) {
        if (chatIdFromFilename(event.newFileName) === ownChatMutation.newId) ownChatMutation.confirmed = true;
        return;
    }
    const ctx = safeContext();
    if (!ctx) return;
    const stored = ctx.extensionSettings?.[MODULE_NAME];
    const state = activeChatState;
    const visible = state?.body?.isConnected && getAvatarKey(state.character) === avatar;
    const previous = nativeRenameTasks.get(avatar);
    if (!previous && !visible && !getPinnedChatIds(avatar, ctx).includes(oldId)) return;
    const revision = lifecycleRevision;
    const run = async () => {
        if (!canUpdateChatMetadata(ctx, stored, revision)) return;
        const current = activeChatState;
        const shown = current?.body?.isConnected && getAvatarKey(current.character) === avatar;
        const pinned = getPinnedChatIds(avatar, ctx).includes(oldId);
        if (!pinned && !shown) return;
        // The native event is a successful operation, but its new filename
        // may not have been sanitized. Ask ST for the exact server name.
        const newId = chatFilenameMayChange(event.newFileName)
            ? await sanitizeChatFilename(event.newFileName, ctx)
            : chatIdFromFilename(event.newFileName);
        if (!canUpdateChatMetadata(ctx, stored, revision)) return;
        if (pinned) migratePinnedChatId(avatar, oldId, newId);
        // Only an already visible drawer needs a list refresh; pin-only
        // migration must not issue unnecessary chat-list requests.
        const character = shown ? findCharacterByAvatar(avatar, ctx) : null;
        if (character && nativeRenameTasks.get(avatar) === task) {
            const chats = await fetchCharacterChats(character);
            if (canUpdateChatMetadata(ctx, stored, revision) && nativeRenameTasks.get(avatar) === task) {
                refreshVisibleChatRows(current, chats);
            }
        }
    };
    // Serialize renames for this avatar so A→B→C keeps the same pin even
    // when the second event arrives before the first sanitizer response.
    const task = (previous || Promise.resolve()).then(run).catch(error => {
        typeof slothDebug !== "undefined" && slothDebug.record('chat.external.rename.failed', null, 'warning');
        console.warn('[Folio] Could not synchronize external chat rename:', error);
    }).finally(() => {
        if (nativeRenameTasks.get(avatar) === task) nativeRenameTasks.delete(avatar);
    });
    nativeRenameTasks.set(avatar, task);
}

function bindEvent(eventName, handler, bindings) {
    const eventSource = safeContext()?.eventSource;
    if (!eventName || !eventSource?.on) return;
    eventSource.on(eventName, handler);
    bindings.push({ eventSource, eventName, handler });
}

function bindHostEvents() {
    if (hostEventBindings.length) return;
    const ctx = safeContext();
    const types = ctx?.eventTypes || ctx?.event_types || {};
    bindEvent(types.APP_READY, handleAppReady, hostEventBindings);
    bindEvent(types.EXTENSION_SETTINGS_LOADED, handleExtensionSettingsLoaded, hostEventBindings);
    bindEvent(types.CHARACTER_RENAMED, handleCharacterRenamed, hostEventBindings);
    bindEvent(types.CHARACTER_DELETED, handleCharacterDeleted, hostEventBindings);
    bindEvent(types.PERSONA_DELETED, ({avatarId}={})=>{
        invalidateAvatarImages(multiAvatarTarget('persona',avatarId)?.key);
        portraitVersions.delete('persona:'+avatarId);
        const ctx=safeContext(),stored=ctx?.extensionSettings?.[MODULE_NAME];
        if(!avatarId||Object.hasOwn(ctx?.powerUserSettings?.personas??{},avatarId)||!Object.hasOwn(stored?.personaTags??{},avatarId))return;
        delete stored.personaTags[avatarId];
        if(!Object.keys(stored.personaTags).length)delete stored.personaTags;
        cleanEmptySettings(ctx);
        ctx.saveSettingsDebounced?.();
    },hostEventBindings);
    bindEvent(types.CHAT_RENAMED, handleNativeChatRenamed, hostEventBindings);
    bindEvent(types.CHAT_DELETED, handleNativeChatDeleted, hostEventBindings);
}

function bindRuntimeEvents() {
    if (runtimeEventBindings.length) return;
    const ctx = safeContext();
    const types = ctx?.eventTypes || ctx?.event_types || {};
    bindEvent(types.CHAT_CHANGED, handleChatChanged, runtimeEventBindings);
    bindEvent(MULTI_AVATAR_CHANGED,onMultiAvatarChanged,runtimeEventBindings);
    for (const name of ['PERSONA_CHANGED','PERSONA_UPDATED','PERSONA_CREATED','PERSONA_DELETED','PERSONA_RENAMED']) {
        bindEvent(types[name], refreshPersonaShelf, runtimeEventBindings);
    }
    bindEvent(types.PERSONA_LOCK_CHANGED, ({ type } = {}) => {
        // Chat locks change chat metadata, not any Folio connection or card.
        if (type === 'chat') return;
        peoplePersonaLockChanged();
        // Only the default persona lock changes the badges on the shelf.
        // Native PERSONA_CHANGED already handles active persona changes.
        if (type === 'default') void refreshPersonaShelf();
    }, runtimeEventBindings);
    bindEvent(types.CHARACTER_EDITED, () => { if (shelfMode === 'char' && rootElement?.isConnected) renderCharacterGrid(); }, runtimeEventBindings);
}

function unbindEventGroup(bindings) {
    for (const { eventSource, eventName, handler } of bindings) {
        try {
            if (typeof eventSource?.off === 'function') eventSource.off(eventName, handler);
            else if (typeof eventSource?.removeListener === 'function') eventSource.removeListener(eventName, handler);
        } catch {
            // Best-effort cleanup during extension disable.
        }
    }
    bindings.length = 0;
}

function unbindHostEvents() {
    unbindEventGroup(hostEventBindings);
}

function unbindRuntimeEvents() {
    unbindEventGroup(runtimeEventBindings);
}

function initialize() {
    if (!lifecycleEnabled || initialized) return;
    initialized = true;
    bindHostEvents();
    void mountSettings();
    reconcileFolioRuntime();

    if (!document.getElementById('chat') && document.readyState === 'loading' && !domReadyHandler) {
        domReadyHandler = () => {
            domReadyHandler = null;
            if (!lifecycleEnabled) return;
            void mountSettings();
            reconcileFolioRuntime();
        };
        document.addEventListener('DOMContentLoaded', domReadyHandler, { once: true });
    }
}

function cleanup() {
    lifecycleRevision += 1;
    nativeRenameTasks.clear();
    stopFolioRuntime();
    unbindHostEvents();

    if (domReadyHandler) {
        document.removeEventListener('DOMContentLoaded', domReadyHandler);
        domReadyHandler = null;
    }

    settingsElement?.remove();
    document.getElementById(SETTINGS_ID)?.remove();
    settingsElement = null;
    settingsMountPromise = null;
    activeDrawerAvatar = '';
    activeChatState = null;
    currentChatSearch = '';
    lastFocusedElement = null;
    cleaningFolioData = false;
    sessionRecentByAvatar.clear();
    randomOrderByAvatar.clear();
    initialized = false;
}

export function onActivate() {
    lifecycleEnabled = true;
    initialize();
}

export function onEnable() {
    lifecycleEnabled = true;
    initialize();
}

export function onDisable() {
    lifecycleEnabled = false;
    cleanup();
}

function openQuickGuide() {
    const { Popup, POPUP_TYPE } = safeContext();
    const ko = /^ko/i.test(safeContext()?.getCurrentLocale?.());
    const panel = buildAmbasaGuide(document, {
  "title": [
    "Folio 사용 안내",
    "Folio guide"
  ],
  "starts": {
    "fo": "find",
    "settings": "layout"
  },
  "pages": [
    {
      "key": "find",
      "nav": [
        "캐릭터 찾기",
        "Find"
      ],
      "heading": [
        "메인 화면에서 원하는 캐릭터 찾기",
        "Find a character on the home screen"
      ],
      "lead": [
        "Folio를 활성화하고 현재 채팅을 닫으면 캐릭터 중심의 메인 화면을 사용할 수 있습니다.",
        "Enable Folio and close the current chat to use the character-focused home screen."
      ],
      "steps": [
        {
          "icon": "magnifying-glass",
          "label": [
            "검색",
            "Search"
          ],
          "body": [
            "캐릭터 이름을 검색합니다. 채팅에서 메인으로 돌아오면 캐릭터 검색어가 유지됩니다. 실리태번 1.20 이상에서는 채팅 아이콘으로 전환한 뒤 검색어를 입력하고 검색 버튼 또는 Enter를 눌러 전체 채팅 내용을 검색할 수 있습니다.",
            "Search character names. Your character query is kept when returning home from a chat. On ST 1.20+, switch to the chat icon and press Search or Enter to search all chat contents."
          ]
        },
        {
          "icon": "tag",
          "label": [
            "태그",
            "Tags"
          ],
          "body": [
            "여러 태그를 선택하면 선택한 태그를 모두 가진 캐릭터만 표시합니다. 전체를 눌러 해제합니다.",
            "Multiple tags match characters that have all selected tags. Choose All to reset."
          ]
        },
        {
          "icon": "sort",
          "label": [
            "정렬",
            "Sorting"
          ],
          "body": [
            "최근 대화순, 이름, 대화량이나 랜덤으로 정렬합니다. 대화량은 채팅방 개수와 다릅니다.",
            "Sort by recent chat, name, chat size or random. Chat size is not the number of rooms."
          ]
        },
        {
          "icon": "thumbtack",
          "label": [
            "고정",
            "Pin"
          ],
          "body": [
            "자주 쓰는 캐릭터를 고정해 빠르게 찾으세요.",
            "Pin frequently used characters for easy access."
          ]
        }
      ],
      "demo": {
        "type": "choices",
        "title": [
          "태그 필터 체험",
          "Try tag filtering"
        ],
        "options": [
          {
            "label": [
              "전체",
              "All"
            ],
            "body": [
              "앨리스 / 벤 / 클라라",
              "Alice / Ben / Clara"
            ],
            "icon": "tag"
          },
          {
            "label": [
              "마법",
              "Magic"
            ],
            "body": [
              "앨리스 / 벤",
              "Alice / Ben"
            ],
            "icon": "tag"
          },
          {
            "label": [
              "마법 + 모험",
              "Magic + Adventure"
            ],
            "body": [
              "벤\n두 태그를 모두 가진 캐릭터만 표시됩니다.",
              "Ben\nOnly characters with both tags remain."
            ],
            "icon": "tag"
          }
        ]
      }
    },
    {
      "key": "chats",
      "nav": [
        "채팅 서랍",
        "Chats"
      ],
      "heading": [
        "초상화를 눌러 기존 채팅 열기",
        "Open chats from the portrait"
      ],
      "lead": [
        "캐릭터 초상화나 이름을 누르면 채팅 영역 하단에 서랍이 열립니다.",
        "Select a portrait or name to open the chat drawer at the bottom."
      ],
      "steps": [
        {
          "icon": "clock",
          "label": [
            "이어하기",
            "Continue"
          ],
          "body": [
            "마지막으로 연 채팅은 시계 표시로 구분됩니다. 이어하기 버튼으로 바로 들어갈 수 있습니다.",
            "A clock marks the last opened room. Continue opens that room directly."
          ]
        },
        {
          "icon": "magnifying-glass",
          "label": [
            "채팅방 검색과 정렬",
            "Find and sort rooms"
          ],
          "body": [
            "선택한 캐릭터의 채팅 제목을 검색합니다. 본문 검색은 하지 않습니다.",
            "Search saved chat titles for this character, not message bodies."
          ]
        },
        {
          "icon": "thumbtack",
          "label": [
            "방 관리",
            "Manage rooms"
          ],
          "body": [
            "우클릭 또는 길게 누르기 메뉴에서 고정, 이름 변경, 삭제를 선택할 수 있습니다.",
            "Right-click or hold a room for pinning, renaming or deletion."
          ]
        },
        {
          "icon": "comment",
          "label": [
            "새 대화",
            "New chat"
          ],
          "body": [
            "서랍 아래 새 대화 시작으로 채팅을 만듭니다.",
            "Start a new chat from the bottom of the drawer."
          ]
        }
      ]
    },
    {
      "key": "layout",
      "nav": [
        "메모와 화면",
        "Display"
      ],
      "heading": [
        "PC와 모바일을 각각 편하게 설정하기",
        "Customize desktop and mobile separately"
      ],
      "lead": [
        "확장 관리의 공통 설정과 PC, 모바일 옵션에서 표시 방식을 정하세요.",
        "Use common, desktop and mobile settings in Extensions."
      ],
      "steps": [
        {
          "icon": "pen",
          "label": [
            "캐릭터 메모",
            "Character notes"
          ],
          "body": [
            "캐릭터 정보의 메모를 눌러 버전이나 AU를 구분할 짧은 기록을 남길 수 있습니다.",
            "Select the note to record a version or AU distinction."
          ]
        },
        {
          "icon": "display",
          "label": [
            "카드와 표시 개수",
            "Cards and counts"
          ],
          "body": [
            "PC와 모바일에서 카드 형태, 열과 표시 개수를 따로 조절할 수 있습니다.",
            "Adjust card style, columns and visible counts separately per device."
          ]
        },
        {
          "icon": "gear",
          "label": [
            "자동 적용 설정",
            "Automatic settings"
          ],
          "body": [
            "Folio를 켜면 기본 Recent Chats의 두 표시 개수를 1로 줄이고 기본 웰컴 패널을 숨깁니다.",
            "Enabling Folio reduces both native Recent Chats counts to 1 and hides the native welcome panel."
          ]
        },
        {
          "icon": "circle-info",
          "label": [
            "성능과 복원",
            "Performance and restore"
          ],
          "body": [
            "Folio는 실리태번 전체를 가속하는 기능이 아닙니다. 비활성화하면 다른 곳에서 변경하지 않은 기존 설정을 복원합니다.",
            "Folio does not accelerate all of SillyTavern. Disabling restores prior settings if they were not changed elsewhere."
          ]
        }
      ]
    }
  ]
}, ko, 'layout', 'folio');
    return new Popup(panel, POPUP_TYPE.TEXT, '', {
        leftAlign:true, allowVerticalScrolling:true, okButton:ko?'닫기':'Close',
    }).show();
}

function buildAmbasaGuide(doc, guide, ko, topic, slug, options = {}) {
    const lang = ko ? 0 : 1, tr = pair => pair[lang], pages = guide.pages;
    const start = guide.starts?.[topic] || topic;
    let active = Math.max(0, pages.findIndex(p => p.key === start));
    const panel = doc.createElement("section");
    panel.dataset.quickGuide = slug;
    panel.className = "ambasa-guide";
    const add = (parent, tag, cls, text) => {
        const el = doc.createElement(tag);
        if (cls) el.className = cls;
        if (text != null) el.textContent = text;
        if (parent) parent.append(el);
        return el;
    };
    const btn = (parent, label, cls, action) => {
        const b = add(parent, "button", cls, label); b.type = "button"; b.addEventListener("click", action); return b;
    };
    const icons = {"wand-magic-sparkles":"\ue2ca","book-open":"\uf518","book":"\uf02d","brain":"\uf5dc","sliders":"\uf1de","circle-info":"\uf05a","magnifying-glass":"\uf002","link":"\uf0c1","circle":"\uf111","ban":"\uf05e","code-merge":"\uf387","scissors":"\uf0c4","compress":"\uf066","pen":"\uf304","floppy-disk":"\uf0c7","arrow-rotate-left":"\uf2ea","clock":"\uf017","file-lines":"\uf15c","users":"\uf0c0","user":"\uf007","user-plus":"\uf234","globe":"\uf0ac","language":"\uf1ab","calendar-days":"\uf073","comment":"\uf075","comments":"\uf086","shuffle":"\uf074","map-location-dot":"\uf5a0","location-dot":"\uf3c5","rotate":"\uf2f1","list":"\uf03a","tag":"\uf02b","thumbtack":"\uf08d","gear":"\uf013","display":"\ue163","shield-halved":"\uf3ed","bars":"\uf0c9","calculator":"\uf1ec","chart-simple":"\ue473","scale-balanced":"\uf24e","plug":"\uf1e6","code-branch":"\uf126","gift":"\uf06b","eye":"\uf06e","font":"\uf031","sort":"\uf0dc","external-link":"\uf35d","chevron-left":"\uf053","chevron-right":"\uf054"};
    const icon = (parent, name, color) => {
        if (!name) return;
        const i = add(parent, options.web ? "span" : "i", options.web ? "ag-glyph" : "fa-solid fa-" + name);
        if (options.web) i.textContent = icons[name] || "\uf05a";
        i.setAttribute("aria-hidden", "true"); if (color) i.style.color = color;
        return i;
    };
    const style = add(panel, "style");
    style.textContent = (options.web ? "@font-face{font-family:AmbasaGuideGlyphs;src:url('../assets/iriver-native/webfonts/fa-solid-900.woff2') format('woff2');font-weight:900}.ambasa-guide .ag-glyph{font-family:AmbasaGuideGlyphs;font-weight:900;font-style:normal}" : "") +
        `.ambasa-guide{width:100%;max-width:36rem;box-sizing:border-box;margin:0 auto;text-align:start;line-height:1.5;overflow-wrap:anywhere;--ag-line:color-mix(in srgb,currentColor 20%,transparent);--ag-soft:color-mix(in srgb,currentColor 6%,transparent)}
        .ambasa-guide *{box-sizing:border-box}
        .ambasa-guide :is(h3,h4,p){margin:0}
        .ambasa-guide .ag-title{font-size:1.13em;font-weight:650;text-align:start;margin:0 0 .6em}
        .ambasa-guide .ag-nav{display:flex;flex-wrap:wrap;gap:3px 5px;border-bottom:1px solid var(--ag-line);padding-bottom:7px;margin-bottom:12px}
        .ambasa-guide .ag-button{appearance:none;font:inherit;color:inherit;background:transparent;border:1px solid transparent;box-shadow:none;border-radius:5px;padding:4px 8px;min-height:30px;min-width:30px;max-width:100%;cursor:pointer;text-align:center}
        .ambasa-guide .ag-nav .ag-button,.ambasa-guide .ag-demo-choices .ag-button{font-size:.88em;line-height:1.3;white-space:normal}
        .ambasa-guide .ag-button:is(:hover,:focus-visible){background:var(--ag-soft);border-color:var(--ag-line)}
        .ambasa-guide .ag-button[aria-pressed=true]{background:var(--ag-soft);border-color:var(--ag-line);font-weight:650}
        .ambasa-guide .ag-button:disabled{opacity:.35;cursor:default}
        .ambasa-guide .ag-body{display:grid;gap:10px;min-width:0}
        .ambasa-guide .ag-body h4{font-size:1.06em;line-height:1.35;font-weight:650}
        .ambasa-guide .ag-lead{opacity:.87;font-size:.94em}
        .ambasa-guide .ag-steps{display:grid;gap:0;min-width:0}
        .ambasa-guide .ag-step{display:grid;grid-template-columns:27px minmax(0,1fr);align-items:start;gap:8px;padding:9px 0;border-top:1px solid var(--ag-line)}
        .ambasa-guide .ag-step:first-child{border-top:0}
        .ambasa-guide .ag-step-icon{display:grid;place-items:center;border-radius:5px;background:var(--ag-soft);height:27px}
        .ambasa-guide .ag-step strong{display:block;font-weight:650;font-size:.95em;margin:0 0 2px}
        .ambasa-guide .ag-step p{font-size:.92em;line-height:1.48}
        .ambasa-guide .ag-demo{border:1px solid var(--ag-line);padding:10px;border-radius:7px;display:grid;gap:8px;min-width:0}
        .ambasa-guide .ag-demo strong{font-size:.93em}
        .ambasa-guide .ag-demo-choices{display:flex;flex-wrap:wrap;gap:4px}
        .ambasa-guide .ag-demo-choices i,.ambasa-guide .ag-demo-choices .ag-glyph{margin-inline-end:5px}
        .ambasa-guide .ag-example{white-space:pre-line;background:var(--ag-soft);padding:8px;border-radius:5px;font-size:.92em;line-height:1.5;min-width:0}
        .ambasa-guide .ag-demo-note{font-size:.79em;opacity:.68}
        .ambasa-guide .ag-footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-top:12px;border-top:1px solid var(--ag-line);padding-top:9px}
        .ambasa-guide .ag-manual{display:inline-flex;align-items:center;gap:5px;color:inherit;font-size:.87em;text-decoration:underline;text-underline-offset:2px}
        .ambasa-guide .ag-controls{display:flex;align-items:center;gap:4px;margin-inline-start:auto;flex-shrink:0}
        .ambasa-guide .ag-count{font-size:.82em;font-variant-numeric:tabular-nums;min-width:3.2em;text-align:center;opacity:.8}
        .ambasa-guide .ag-budget-bar{height:12px;border-radius:4px;display:flex;overflow:hidden;background:var(--ag-soft)}
        .ambasa-guide .ag-budget-bar>span:first-child{background:#5995ed}
        .ambasa-guide .ag-budget-bar>span:last-child{flex:1;background:#36a269}
        .ambasa-guide input[type=range]{width:100%;max-width:100%;margin:0}
        .ambasa-guide .ag-budget-caption{font-variant-numeric:tabular-nums;font-size:.88em;white-space:pre-line}
        @media(max-width:360px){.ambasa-guide .ag-button{padding:4px 6px}.ambasa-guide .ag-step{grid-template-columns:24px minmax(0,1fr);gap:6px}.ambasa-guide .ag-step-icon{height:24px}}`;
    add(panel,"h3","ag-title",tr(guide.title));
    const nav = add(panel,"nav","ag-nav"); nav.setAttribute("aria-label",ko?"사용 안내 목차":"Guide contents");
    const body = add(panel,"div","ag-body");
    const footer = add(panel,"div","ag-footer");
    const manual = add(footer,"a","ag-manual");
    manual.href = "https://ambasas2.github.io/"+(ko?"ko":"en")+"/"+slug+".html";
    manual.target="_blank"; manual.rel="noopener noreferrer"; icon(manual,"external-link");
    manual.append(doc.createTextNode(ko?"사용설명서 바로가기":"Open user guide"));
    const controls = add(footer,"div","ag-controls");
    const previous = btn(controls,"","ag-button",()=>show(active-1)); icon(previous,"chevron-left"); previous.setAttribute("aria-label",ko?"이전 페이지":"Previous page");
    const count = add(controls,"span","ag-count"); count.setAttribute("role","status");
    const next = btn(controls,"","ag-button",()=>show(active+1)); icon(next,"chevron-right"); next.setAttribute("aria-label",ko?"다음 페이지":"Next page");
    const tabs = pages.map((p,i)=>{const b=btn(nav,tr(p.nav),"ag-button",()=>show(i)); b.dataset.guidePage=p.key; return b;});
    function renderDemo(parent,demo) {
        const sample=add(parent,"section","ag-demo"); add(sample,"strong","",tr(demo.title));
        if(demo.type==="choices"){
            const group=add(sample,"div","ag-demo-choices"); group.setAttribute("role","group"); group.setAttribute("aria-label",tr(demo.title));
            const example=add(sample,"div","ag-example"); example.setAttribute("aria-live","polite");
            const buttons=demo.options.map((o,i)=>{const b=btn(group,"","ag-button",()=>select(i)); b.dataset.guideDemoChoice=String(i); icon(b,o.icon,o.color); b.append(doc.createTextNode(tr(o.label))); return b;});
            function select(i){buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));example.textContent=tr(demo.options[i].body);}
            select(0);
        } else if(demo.type==="budget"){
            add(sample,"p","ag-lead",tr(demo.lead));
            const range=add(sample,"input"); range.type="range";range.min="2000";range.max="6000";range.step="500";range.value="3000";range.setAttribute("aria-label",ko?"책별 예산 예시":"Example book cap");
            const bar=add(sample,"div","ag-budget-bar"); bar.setAttribute("aria-hidden","true"); const used=add(bar,"span"); add(bar,"span");
            const caption=add(sample,"p","ag-budget-caption"); caption.setAttribute("aria-live","polite");
            const render=()=>{const n=Number(range.value);used.style.width=(2000/n*100)+"%";caption.textContent=ko?`최대 ${n.toLocaleString("ko-KR")}토큰\n상시 2,000 / 추가 가능 ${(n-2000).toLocaleString("ko-KR")}`:`Cap ${n.toLocaleString("en-US")} tokens\nAlways on 2,000 / Remaining ${(n-2000).toLocaleString("en-US")}`;};
            range.addEventListener("input",render);render();
        }
        add(sample,"small","ag-demo-note",ko?"연습용 예시입니다. 실제 설정이나 데이터는 바뀌지 않습니다.":"Practice example. No actual settings or data are changed.");
    }
    function show(index){
        if(index<0||index>=pages.length)return;
        active=index;const p=pages[index];panel.dataset.guideActive=p.key;
        tabs.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
        body.replaceChildren();add(body,"h4","",tr(p.heading));add(body,"p","ag-lead",tr(p.lead));
        const steps=add(body,"div","ag-steps");
        for(const step of p.steps){
            const item=add(steps,"div","ag-step");icon(add(item,"span","ag-step-icon"),step.icon,step.color);
            const text=add(item,"div");add(text,"strong","",tr(step.label));add(text,"p","",tr(step.body));
        }
        if(p.demo)renderDemo(body,p.demo);
        previous.disabled=index===0;next.disabled=index===pages.length-1;count.textContent=(index+1)+" / "+pages.length;
        const scroller = panel.closest(".popup-content, .lm-popup-body, dialog");
        if (scroller) scroller.scrollTop = 0;
    }
    show(active);
    return panel;
}

