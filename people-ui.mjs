import * as core from './people-core.mjs';
import { multiAvatarTarget, readAvatarLibrary, representativeImage } from './multi-avatar.mjs';
import { untranslatedPeopleOutput } from './people-translation.mjs';
const words={
 'switchToCharacters':['캐릭터 목록으로 전환','Switch to characters'],'switchToPersonas':['페르소나 목록으로 전환','Switch to personas'],
 'searchPersona':['페르소나 검색','Search personas'],'emptyPersona':['등록된 페르소나가 없습니다.','No personas.'],'emptyPersonaSearch':['검색 결과가 없습니다.','No matching personas.'],'manage':['관리','Manage'],'char':['캐릭터 관리','Character management'],'persona':['페르소나 관리','Persona management'],
 'rename':['이름 변경','Rename'],'syncName':['채팅 메시지 이름 동기화','Sync names in current chat'],
 'deleteConfirm':['선택한 인물을 삭제할까요? 이 작업은 되돌릴 수 없습니다.','Delete this person? This cannot be undone.'],
 'deleteCharacterConfirm':['캐릭터 카드를 삭제할까요? 기존 채팅 파일은 보존합니다.','Delete this character card? Existing chat files will be retained.'],
 'chatLock':['채팅 고정','Chat lock'],'characterLink':['캐릭터 연결','Character connections'],'defaultShort':['기본값','Default'],
 'noConnections':['연결된 캐릭터 없음','No connected characters'],'linkedCharacters':['연결된 캐릭터','Connected characters'],'linkedPersonas':['연결된 페르소나','Connected personas'],'findCharacter':['캐릭터 검색','Search characters'],'findPersona':['페르소나 검색','Search personas'],'chooseCharacter':['연결할 캐릭터 선택','Choose a character'],'choosePersona':['연결할 페르소나 선택','Choose a persona'],'unlink':['연결 해제','Unlink'],'noMatches':['검색 결과 없음','No matches'],'back':['돌아가기','Back'],
 'error.activeChat':['사용 중인 페르소나와 열린 채팅이 필요합니다.','Requires the active persona and an open chat.'],
 'error.closeChat':['채팅을 닫은 뒤 삭제해 주세요.','Close the active chat before deleting.'],
 'error.unavailable':['현재 실리태번 버전에서 지원하지 않는 기능입니다.','Unavailable in this SillyTavern version.'],
 'name':['이름','Name'],'title':['제목','Title'],'photo':['사진 변경','Change portrait'],'additional':['추가 설정','More settings'],
 'avatarImages':['추가 이미지','Additional images'],'avatarOriginal':['원본 이미지','Original image'],
 'avatarRepresentative':['대표 이미지','Representative image'],'avatarSetRepresentative':['대표 이미지로 지정','Set representative image'],
 'avatarAdd':['이미지 추가','Add image'],'avatarDelete':['이미지 삭제','Delete image'],'avatarRandom':['새 채팅마다 랜덤 이미지','Random image for new chats'],
 'avatarRandomHelp':['새 채팅을 만들 때 원본과 추가 이미지 중 하나를 무작위로 골라 해당 채팅에 고정합니다. 기존 채팅의 이미지는 변경하지 않습니다.','New chats randomly choose an original or additional image and keep it for that chat. Existing chats are not changed.'],
 'avatarLibraryHelp':['대표 이미지는 폴리오와 실리태번 목록에 함께 적용됩니다. 채팅방별 이미지 지정은 멀티 아바타의 채팅 화면에서 할 수 있습니다.','Representative images appear in Folio and SillyTavern lists. Per-chat images are managed in Multi Avatar within a chat.'],
 'avatarLoadFailed':['이미지 목록을 불러오지 못했습니다.','Could not load images.'],'avatarMissing':['이미지를 불러오지 못했습니다.','Image could not be loaded.'],
 'avatarRetry':['다시 불러오기','Reload images'],'avatarChanged':['이미지가 변경되었습니다.','Images updated.'],
 'error.avatarData':['멀티 아바타 이미지 정보가 올바르지 않습니다.','Invalid Multi Avatar image data.'],
 'error.avatarOperation':['멀티 아바타 이미지 관리에 실패했습니다.','Multi Avatar image operation failed.'],
 'error.avatarRenamed':['대상의 이름이 변경되었습니다. 관리창을 다시 열어 주세요.','This target was renamed. Reopen the management window.'],
 'description':['캐릭터 설명','Character description'],'personaDescription':['페르소나 설명','Persona description'],
 'first_mes':['첫 번째 메시지','First message'],'alternate_greetings':['대체 첫 번째 메시지','Alternate greetings'],
 'personality':['성격','Personality'],'scenario':['시나리오','Scenario'],'mes_example':['대화 예시','Dialogue examples'],
 'system_prompt':['시스템 프롬프트','System prompt'],'post_history_instructions':['대화 기록 이후 지침','Post-history instructions'],
 'creator_notes':['제작자 메모','Creator notes'],'depth_prompt':['캐릭터 깊이 프롬프트','Character depth prompt'],
 'advanced':['고급 정의','Advanced definition'],'linkedBooks':['연결된 로어북','Linked lorebooks'],'world':['로어북 연결','Lorebook connection'],'none':['없음','None'],
 'mainLore':['메인 로어북','Main lorebook'],'extraLore':['추가 로어북','Additional lorebooks'],'personaLore':['페르소나 로어북','Persona lorebook'],
 'findLore':['로어북 검색','Search lorebooks'],'chooseLore':['선택','Choose'],'changeLore':['변경','Change'],'unlinkedLore':['연결 안 됨','Not linked'],
 'emptyExtraLore':['추가 로어북 없음','No additional lorebooks'],
 'loreCount':['{0}개','{0}'],'loreTotal':['총 {0}개','Total {0}'],'loreAutoSave':['자동 저장','Auto-save'],
 'connected':['연결된 페르소나','Connected personas'],'connections':['연결 설정','Connections'],'connect':['연결','Connect'],
 'tags':['태그','Tags'],'addTag':['태그 추가','Add tag'],'tagPlaceholder':['태그 입력 또는 선택','Enter or choose a tag'],'original':['원문','Original'],'translated':['번역','Translation'],'translate':['번역하기','Translate'],
 'retranslate':['재번역','Retranslate'],'characterSheet':['캐릭터 시트','Character sheet'],'personaSheet':['페르소나 시트','Persona sheet'],'translationDone':['번역 완료','translation complete'],'translationFailed':['번역 실패','translation failed'],'reflecting':['원문 반영 중…','original update in progress…'],'reflectionDone':['원문 반영 완료','original updated'],'reflectionFailed':['원문 반영 실패','original update failed'],'reflect':['원문에 반영','Apply to original'],'expand':['크게 편집','Expand editor'],'save':['저장','Save'],'close':['닫기','Close'],
 'loading':['불러오는 중…','Loading…'],'translationLoading':['번역문 불러오는 중…','Loading saved translation…'],'saving':['저장 중…','Saving…'],'saved':['저장됨','Saved'],
 'translating':['번역 중…','translation in progress…'],'missing':['번역문 없음 · 원문 표시','No translation · showing original'],
 'stale':['원문이 변경되었습니다. 다시 번역해 주세요.','Original changed. Translate again.'],
 'pending':['원문에 미반영된 번역문','Translation not yet applied to original'],
 'translationTruncated':['일부만 번역됨 · 재번역 가능','Partial translation · retry available'],
 'translationFieldFailed':['번역 실패 · 원문 표시','Translation failed · showing original'],
 'translationEcho':['미번역 원문','Untranslated original'],
 'cancelClose':['번역 취소 및 닫기','Cancel translation and close'],
 'tokenOriginal':['원문 기준 토큰','Original text tokens'],
 'tokenPermanent':['상시','Permanent'],
 'tokenSheet':['캐릭터 시트','Character sheet'],
 'tokenWithGreeting':['그리팅 포함','With greeting'],
 'tokenAllGreetings':['대체 그리팅까지 포함','Including alternate greetings'],
 'tokenPersona':['페르소나 설명','Persona description'],
 'tokenCounting':['토큰 계산 중…','Counting tokens…'],
 'tokenUnavailable':['토큰 수 확인 불가','Token count unavailable'],
 'translationPartial':['일부 항목 번역 실패','some fields could not be translated'],
 'reflectWholeConfirm':['수정 부분에 대응하는 원문을 찾지 못했습니다. 이 항목 전체를 다시 번역해 원문에 반영할까요?','Could not locate the edited portion of the original. Translate and replace this entire field instead?'],
 'translationUnsaved':['번역문은 표시했지만 저장하지 못했습니다. 저장 버튼으로 다시 시도할 수 있습니다.','Translation is displayed but could not be saved. Use Save to retry.'],
 'translationSaveWarning':['번역 완료 (저장 확인 필요)','translation complete (save needed)'],
 'syncFailed':['원문은 저장됐지만 번역 동기화에 실패했습니다.','Original saved; translation sync failed.'],
 'discard':['저장되지 않은 수정 내용을 버릴까요?','Discard unsaved edits?'],
 'replaceTranslation':['편집한 번역문을 새 번역으로 교체할까요?','Replace the edited translation?'],
 'add':['추가','Add'],'remove':['삭제','Remove'],'duplicate':['복사','Duplicate'],'delete':['삭제','Delete'],
 'replaceCard':['교체 / 업데이트','Replace / Update'],
 'replaceCardConfirm':['캐릭터 카드를 교체할까요? 기존 채팅과 연결 정보는 유지되지만 카드 내용 및 이미지가 바뀝니다.','Replace this character card? Existing chats and connections are preserved, but card content and image will change.'],
 'personaBackup':['페르소나 백업','Back up personas'],'personaRestore':['페르소나 가져오기','Restore personas'],
 'personaRestoreConfirm':['백업에 있는 페르소나를 가져올까요? 기존 페르소나는 유지하며, 기본 페르소나 설정은 백업에 따라 변경될 수 있습니다.','Restore personas from this backup? Existing personas are kept; the default persona may change.'],
 'error.cardFile':['올바른 캐릭터 카드 파일을 선택해 주세요.','Select a valid character card file.'],
 'error.cardApplied':['카드는 교체했지만 갱신 결과를 확인하지 못했습니다. 화면을 새로고침해 주세요.','The card was replaced, but refresh could not be verified. Reload the page.'],
 'error.personaFile':['올바른 페르소나 백업 JSON을 선택해 주세요.','Select a valid persona backup JSON file.'],
 'error.generating':['응답 생성을 중지한 후 교체해 주세요.','Stop generation before replacing a card.'],
 'export':['내보내기','Export'],'convert':['페르소나로 변환','Convert to persona'],
 'apply':['이 페르소나 사용','Use this persona'],'active':['사용 중','In use'],'default':['기본 페르소나','Default persona'],
 'position':['삽입 위치','Prompt position'],'positionHelp':['페르소나 설명을 AI에게 전달할 프롬프트의 어느 위치에 넣을지 정합니다. 특별한 이유가 없다면 기본 프롬프트를 사용하면 됩니다.','Choose where the persona description is inserted into the AI prompt. The default prompt is recommended for normal use.'],'positionHelpDefault':['기본 프롬프트: 이야기 문자열 / 프롬프트 관리자에 포함합니다.','Default prompt: included in the story string / prompt manager.'],'positionHelpNote':['작가 노트: 작가 노트 위나 아래에 넣습니다.','Author’s note: insert above or below the author’s note.'],'positionHelpDepth':['채팅 깊이: 최근 메시지 기준으로 지정한 위치와 역할에 넣습니다.','Chat depth: insert at the chosen distance from recent messages and with the chosen role.'],'positionHelpNone':['삽입 안 함: AI에게 페르소나 설명을 전달하지 않습니다.','Do not insert: the persona description is not sent to the AI.'],'positionHelpLabel':['삽입 위치 안내','About prompt position'],'depth':['깊이','Depth'],'role':['역할','Role'],
 'inPrompt':['기본 프롬프트','Default prompt'],'topAN':['작가 노트 위','Top of author note'],
 'bottomAN':['작가 노트 아래','Bottom of author note'],'atDepth':['지정한 깊이','At depth'],'notInPrompt':['삽입 안 함','Do not insert'],
 'system':['시스템','System'],'user':['사용자','User'],'assistant':['어시스턴트','Assistant'],
 'bulkTranslation':['일괄 번역','Bulk translation'],'bulkCharacters':['캐릭터','Characters'],'bulkPersonas':['페르소나','Personas'],
 'bulkHelp':['캐릭터 또는 페르소나를 여러 개 선택해 미번역 항목만 번역하거나 전체 재번역할 수 있습니다. 원문에 미반영된 번역문은 보호합니다.','Select multiple characters or personas to translate missing fields or retranslate all. Unapplied translation edits are preserved.'],
 'bulkChooseChar':['번역할 캐릭터 선택 (복수 선택 가능)','Choose characters to translate (multiple selection)'],'bulkChoosePersona':['번역할 페르소나 선택 (복수 선택 가능)','Choose personas to translate (multiple selection)'],
 'bulkSelectAll':['모두 선택','Select all'],'bulkDeselect':['선택 해제','Deselect all'],'bulkSelected':['{0}개 선택됨','{0} selected'],'bulkNone':['선택한 항목 없음','Nothing selected'],
 'bulkMissing':['선택 항목 미번역만 번역','Translate missing fields'],'bulkAll':['선택 항목 전체 재번역','Retranslate all fields'],'bulkEmpty':['번역할 항목이 없습니다.','Nothing to translate.'],
 'bulkCancel':['번역 취소','Cancel translation'],'bulkCancelling':['번역 취소 중…','Cancelling translation…'],'bulkBusy':['일괄 번역이 진행 중입니다. 완료하거나 취소한 뒤 관리창을 열어 주세요.','Bulk translation is running. Finish or cancel it before opening this editor.'],
 'bulkSummary':['성공 {0} · 부분 성공 {1} · 실패 {2} · 건너뜀 {3}','Success {0} · Partial {1} · Failed {2} · Skipped {3}'],
 'bulkFinished':['일괄 번역 완료','Bulk translation complete'],'bulkStopped':['일괄 번역 취소됨','Bulk translation cancelled'],'bulkSearch':['이름 검색','Search by name'],
 'translationSettings':['번역 설정','Translation settings'],
 'show':['번역문 기본 표시','Show translation by default'],'auto':['관리창 열 때 자동 번역','Translate missing text on open'],
 'forward':['원문 변경 시 재번역','Retranslate when original changes'],
 'sync':['번역 수정 시 원문 자동 반영','Apply translation edits to original automatically'],
 'autoSettings':['자동 번역 및 원문 반영','Automatic translation and reflection'],
 'translationHelpLabel':['번역 설정 안내','About translation settings'],
 'translationHelpShow':['번역문 기본 표시: 저장된 번역문을 먼저 표시합니다. 번역문이 없으면 원문을 표시합니다.','Show translation by default: display saved translations first; otherwise display the original.'],
 'translationHelpAuto':['관리창 열 때 자동 번역: 번역문이 없는 항목도 자동으로 번역합니다. 꺼져 있어도 번역 버튼을 누르면 번역할 수 있습니다.','Translate missing text on open: automatically translate missing text. The Translation button always works manually.'],
 'translationHelpForward':['원문 변경 시 재번역: 기존 번역문이 있으면 원문에서 바뀐 부분만 다시 번역합니다.','Retranslate when original changes: update only the changed portions of existing translations.'],
 'translationHelpSync':['번역 수정 시 원문 자동 반영: 번역문의 변경 부분만 원문에 반영합니다. 해제하면 번역문만 저장하며 필요할 때 수동으로 반영할 수 있습니다.','Apply translation edits automatically: reflect only changed portions. When disabled, save translation edits separately until manually applied.'],
 'prompt':['AI 번역 추가 지시 (선택)','Additional AI translation instructions (optional)'],'promptHelp':['원문 의미 보존, 자연스러운 문체, 캐릭터별 말투와 매크로·형식 보호 규칙은 기본 적용됩니다. 별도로 원하는 문체, 고유명사 표기, 용어 통일 규칙이 있을 때만 입력하세요.','Built-in rules already preserve meaning, natural style, character voice, macros and formatting. Enter only your own style, name spelling or terminology preferences.'],'promptPlaceholder':['문체, 고유명사 표기, 용어 통일 규칙 등','Style, name spelling, terminology…'],'resetPrompt':['추가 지시 초기화','Clear additional instructions'],'tokens':['AI 출력 토큰','AI output tokens'],
 'provider':['번역 방식','Translation provider'],'google':['구글 번역','Google Translate'],'profile':['AI 연결 프로필','AI connection profile'],
 'source':['원문 언어','Source language'],'target':['번역 언어','Translation language'],'chooseProfile':['연결 프로필 선택','Choose connection profile'],
 'personaSettings':['페르소나 설정','Persona settings'],'persona_show_notifications':['페르소나 전환 시 알림 표시','Notify on persona change'],
 'persona_allow_multi_connections':['캐릭터에 여러 페르소나 연결 허용','Allow multiple persona connections'],
 'persona_auto_lock':['선택한 페르소나를 채팅에 자동 고정','Automatically lock selected persona to chat'],
 'error.request':['서버 요청에 실패했습니다.','Server request failed.'],'error.missing':['대상이 삭제되었거나 찾을 수 없습니다.','The selected person is missing.'],
 'error.conflict':['다른 화면에서 데이터가 변경되었습니다. 편집창을 다시 열어 주세요.','Data changed elsewhere. Reopen the editor.'],
 'error.verify':['저장 결과를 확인하지 못했습니다. 다시 열어 확인해 주세요.','Could not verify the saved data. Reopen to check.'],
 'error.nativeEditor':['현재 실리태번에서 선택된 캐릭터는 본체 편집창에서 수정해 주세요.','Edit the currently selected character in the native editor.'],
 'error.translationFile':['번역 파일을 읽지 못했습니다. 기존 파일은 유지합니다.','Could not read translation file. Existing file was preserved.'],
 'error.translation':['번역 결과가 비어 있거나 올바르지 않습니다.','Translation was empty or invalid.'],
 'error.untranslated':['AI가 원문을 그대로 반환했습니다.','AI returned untranslated source text.'],
 'error.structure':['원문을 그대로 유지했습니다.','Original preserved.'],
 'error.align':['원문과 번역문의 줄 구조가 달라 자동 반영할 수 없습니다.','Original and translation lines do not align.'],
 'error.profile':['AI 연결 프로필을 먼저 선택해 주세요.','Choose an AI connection profile first.'],
 'error.truncated':['번역 응답이 잘렸습니다.','Translation response was truncated.'],
 'error.cancelled':['번역이 취소되었습니다.','Translation cancelled.'],
 'error.longLine':['한 줄이 너무 길어 안전하게 번역하지 못했습니다.','A line is too long to translate safely.'],
 'error.image':['이미지 파일을 선택해 주세요.','Select an image file.'],'error.language':['지원하지 않는 언어입니다.','Unsupported language.'],
 'error.field':['수정할 수 없는 항목입니다.','This field cannot be edited.'],
 'error.sameLanguage':['원문 언어와 번역 언어를 다르게 선택해 주세요.','Choose different original and translation languages.'],
 'error.name':['이름을 입력해 주세요.','Enter a name.'],
 'error.connection':['다른 페르소나가 이미 연결되어 있습니다. 먼저 연결을 해제하거나 다중 연결을 허용해 주세요.','Another persona is connected. Unlink it or allow multiple connections.'],
 'error.unknown':['작업에 실패했습니다.','The operation failed.'],
};
const c=()=>SillyTavern.getContext();
let nativeToastLayer=null;
async function prepareNativeToasts(){
    if(!nativeToastLayer)try{nativeToastLayer=(await import('../../../popup.js')).fixToastrForDialogs;}catch{}
}
function syncNativeToasts(){
    // ST owns the container, its styling, position, and toast lifetime.
    // No local toast DOM, duplicate container or settings mutation.
    if(!globalThis.toastr)return;
    try{
        if(typeof nativeToastLayer==='function'){nativeToastLayer();return;}
        const container=document.getElementById('toast-container');
        const target=[...document.querySelectorAll('dialog[open]:not([closing])')].at(-1)??document.body;
        if(container&&container.parentElement!==target)target.append(container);
    }catch{}
}
export function pt(key){
    const pair=words[key];if(!pair)return key;
    const locale=String(c().getCurrentLocale?.()??document.documentElement.lang??navigator.language??'en').toLowerCase();
    if(locale.startsWith('ko'))return pair[0];
    return c().translate?.(pair[1],'folio.people.'+key)??pair[1];
}
const el=(tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e;};
const button=(label,action,cls='')=>{const b=el('button','folio-people-button '+cls,label);b.type='button';b.addEventListener('click',action);return b;};
const icon=(name)=>{const i=el('i','fa-solid fa-'+name);i.setAttribute('aria-hidden','true');return i;};
const iconButton=(name,glyph,action,cls='',showText=false)=>{
    const b=button('',action,cls);b.append(icon(glyph));if(showText)b.append(el('span','',name));
    b.setAttribute('aria-label',name);b.title=name;return b;
};
const label=(name,control)=>{const l=el('label','folio-people-label');l.append(el('span','',name),control);return l;};
const disclosure=(name)=>{const d=el('details','folio-people-section'),s=el('summary','',name),body=el('div','folio-people-section-body');d.append(s,body);return [d,body];};
const select=(options,value)=>{const s=el('select','text_pole');for(const [v,n]of options){const o=el('option','',n);o.value=String(v);s.append(o);}s.value=String(value);return s;};
const safeError=error=>pt(words[error?.message]?error.message:'error.unknown');
const own=(o,k)=>Object.hasOwn(o??{},k);
const copy=v=>structuredClone(v);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const positionOptions=()=>[[0,pt('inPrompt')],[2,pt('topAN')],[3,pt('bottomAN')],[4,pt('atDepth')],[9,pt('notInPrompt')]];
let current=null;
export function peopleAvatarChanged(payload){current?.avatarChanged?.(payload);}
const peopleSettingsSync=new WeakMap();
export function syncPeopleSettings(container){peopleSettingsSync.get(container)?.();}
function settingHelp(name,paragraphs){
    const details=el('details','folio-people-setting-help'),summary=el('summary');
    summary.append(icon('circle-info'));summary.title=name;summary.setAttribute('aria-label',name);
    const body=el('div','folio-people-setting-help-body');
    for(const paragraph of paragraphs)body.append(el('p','',paragraph));
    details.append(summary,body);
    return details;
}
// In-flow help panels keep the info icon and any reset button anchored
// on the original title row, even when the help wraps on narrow screens.
let settingsHelpSequence=0;
function settingTitle(title,helpName,paragraphs,trailing=null){
    const group=el('div','folio-people-setting-title-group');
    const heading=el('div','folio-people-setting-heading');
    const helpBody=el('div','folio-people-setting-help-body');
    helpBody.id='folio-setting-help-'+(++settingsHelpSequence);helpBody.hidden=true;
    for(const paragraph of paragraphs)helpBody.append(el('p','',paragraph));
    const info=iconButton(helpName,'circle-info',()=>{
        helpBody.hidden=!helpBody.hidden;
        info.setAttribute('aria-expanded',String(!helpBody.hidden));
    },'folio-people-setting-info');
    info.setAttribute('aria-controls',helpBody.id);
    info.setAttribute('aria-expanded','false');
    heading.append(el('strong','',title),info);
    if(trailing)heading.append(trailing);
    group.append(heading,helpBody);
    return group;
}

let bulkJob=null,bulkPicker=null,bulkMessage='';
const bulkLabel=kind=>pt(kind==='char'?'bulkCharacters':'bulkPersonas');
const bulkIcon=kind=>kind==='char'?'chess-knight':'chess-rook';
const bulkText=(key,...values)=>pt(key).replace(/\{(\d+)\}/g,(_,i)=>String(values[Number(i)]??''));
function renderBulkTranslation(){
    for(const b of document.querySelectorAll('[data-folio-bulk-kind]')){
        const active=bulkJob?.kind===b.dataset.folioBulkKind;
        const disabled=!!bulkJob&&(!active||bulkJob.controller.signal.aborted);
        if(b.disabled!==disabled)b.disabled=disabled;
        const text=active?pt(bulkJob.controller.signal.aborted?'bulkCancelling':'bulkCancel'):bulkLabel(b.dataset.folioBulkKind);
        const glyph=active?'stop':bulkIcon(b.dataset.folioBulkKind);
        if(b.dataset.folioBulkGlyph!==glyph||b.title!==text||b.children.length!==2){
            b.replaceChildren(icon(glyph),el('span','',text));b.dataset.folioBulkGlyph=glyph;
            b.title=text;b.setAttribute('aria-label',text);
        }
    }
    for(const status of document.querySelectorAll('[data-folio-bulk-status]')){
        if(status.textContent!==bulkMessage)status.textContent=bulkMessage;
        if(status.hidden!==!bulkMessage)status.hidden=!bulkMessage;
    }
}
function bulkNotice(message,type='info'){
    syncNativeToasts();
    try{globalThis.toastr?.[type]?.(message,'Folio',{timeOut:4000,escapeHtml:true});}catch{}
}
export function stopPeopleBulkTranslation(){
    bulkPicker?.close();
    if(bulkJob){bulkJob.controller.abort();renderBulkTranslation();return bulkJob.promise;}
    return Promise.resolve();
}
function bulkTargets(kind){
    const list=kind==='char'
        ? (c().characters??[]).filter(ch=>typeof ch?.avatar==='string'&&ch.avatar).map(ch=>({id:ch.avatar,name:String(ch.name??ch.data?.name??ch.avatar)}))
        : core.personaList(c());
    return [...new Map(list.map(item=>[item.id,item])).values()].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'}));
}
function openBulkPicker(kind){
    if(bulkPicker||bulkJob||current)return;
    const targets=bulkTargets(kind);
    if(!targets.length){bulkMessage=pt('bulkEmpty');renderBulkTranslation();return;}
    const title=pt(kind==='char'?'bulkChooseChar':'bulkChoosePersona');
    const dialog=el('dialog','folio-people-overlay folio-people-bulk-dialog');dialog.setAttribute('aria-label',title);
    const panel=el('section','folio-people-panel folio-people-sub-panel'),header=el('header','folio-people-header');
    const content=el('div','folio-people-body folio-people-bulk-body'),tools=el('div','folio-people-bulk-tools'),list=el('div','folio-people-bulk-list'),actions=el('div','folio-people-bulk-actions');
    const selected=new Set(),count=el('small','folio-people-bulk-count'),search=el('input','text_pole');
    const counts=new Map();for(const t of targets)counts.set(t.name,(counts.get(t.name)??0)+1);
    search.type='search';search.placeholder=pt('bulkSearch');search.setAttribute('aria-label',pt('bulkSearch'));
    list.setAttribute('role','group');list.setAttribute('aria-label',title);count.setAttribute('role','status');
    const focused=document.activeElement;
    const close=()=>{
        if(bulkPicker?.dialog!==dialog)return;
        bulkPicker=null;if(dialog.open)dialog.close();dialog.remove();syncNativeToasts();if(focused?.isConnected)focused.focus({preventScroll:true});
    };
    const run=mode=>{
        const chosen=targets.filter(t=>selected.has(t.id));if(!chosen.length)return;
        const cfg=core.translationSettings();
        if(cfg.source.toLowerCase()===cfg.target.toLowerCase()){bulkNotice(pt('error.sameLanguage'),'warning');return;}
        if(cfg.provider!=='google'&&!cfg.profile){bulkNotice(pt('error.profile'),'warning');return;}
        close();startBulkTranslation(kind,chosen,mode,cfg);
    };
    const missing=nativeBulkButton(pt('bulkMissing'),'language',()=>run('missing'));
    const all=nativeBulkButton(pt('bulkAll'),'arrows-rotate',()=>run('all'));
    const selectAll=nativeBulkButton(pt('bulkSelectAll'),null,()=>{
        if(targets.every(t=>selected.has(t.id)))selected.clear();else targets.forEach(t=>selected.add(t.id));
        paint();
    });
    function update(){
        count.textContent=selected.size?bulkText('bulkSelected',selected.size):pt('bulkNone');
        const allLabel=selected.size===targets.length?pt('bulkDeselect'):pt('bulkSelectAll');
        selectAll.textContent=allLabel;selectAll.title=allLabel;selectAll.setAttribute('aria-label',allLabel);
        missing.disabled=all.disabled=!selected.size;
    }
    function paint(){
        const query=search.value.trim().toLocaleLowerCase();
        list.replaceChildren();
        for(const t of targets.filter(t=>t.name.toLocaleLowerCase().includes(query)||t.id.toLocaleLowerCase().includes(query))){
            const label=el('label','checkbox_label folio-people-bulk-option'),input=el('input');
            const name=counts.get(t.name)>1?t.name+' ('+t.id+')':t.name;
            input.type='checkbox';input.value=t.id;input.checked=selected.has(t.id);input.setAttribute('aria-label',name);
            input.addEventListener('change',()=>{if(input.checked)selected.add(t.id);else selected.delete(t.id);update();});
            label.append(input,el('span','',name));list.append(label);
        }
        if(!list.childElementCount)list.append(el('p','folio-people-settings-help',pt('noMatches')));
        update();
    }
    search.addEventListener('input',paint);
    header.append(el('h2','',title),iconButton(pt('close'),'xmark',close,'folio-people-close folio-people-icon'));
    tools.append(selectAll,count);actions.append(missing,all);
    content.append(search,tools,list,actions);
    panel.append(header,content);dialog.append(panel);bulkPicker={dialog,close};
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
    document.body.append(dialog);paint();
    try{dialog.showModal();syncNativeToasts();}catch{close();bulkNotice(pt('error.unknown'),'error');}
}
function clearOwnedToast(handle){
    if(!handle)return;
    try{
        if(typeof globalThis.toastr?.clear==='function')globalThis.toastr.clear(handle,{force:true});
        else if(typeof handle.hide==='function'){handle.stop?.(true,true);handle.hide();globalThis.toastr?.remove?.(handle);}
        else globalThis.toastr?.remove?.(handle);
    }catch{}
    // toastr 2.1.3 remove() ignores a still-visible toast. Remove only
    // this job's element if the host clear animation did not do so.
    const node=handle instanceof Element?handle:handle[0];
    if(node?.isConnected){try{handle.stop?.(true,true);handle.hide?.();globalThis.toastr?.remove?.(handle);}catch{}if(node.isConnected)node.remove();}

}
const progressKorean=()=>/^ko/i.test(c().getCurrentLocale?.()||document.documentElement.lang||navigator.language);
function translationFields(kind,keys){
    const ko=progressKorean();
    const labels=keys.map(key=>key.startsWith('greeting:')
        ?(ko?'대체 인사말':pt('alternate_greetings'))+(keys.length===1?' '+(Number(key.slice(9))+1):'')
        :ko&&key==='first_mes'?'첫 메시지':pt(kind==='persona'&&key==='description'?'personaDescription':key));
    return [...new Set(labels)].join(', ');
}
function translationSummary(kind,name,done,total,keys,index=1,count=1){
    const ko=progressKorean();
    const order=count>1?(ko?count+'개 중 '+index+'번째 · ':'Sheet '+index+' of '+count+' · '):'';
    const status=total&&done===total?pt('saving'):pt('translating');
    const units=total>1?(ko?total+'개 중 '+done+'개 처리':done+' of '+total+' processed'):'';
    return [order+name+' '+status,units,translationFields(kind,keys)].join('\n');
}
function translationToast(signal){
    let handle=null,message='',closed=false;
    const started=Date.now();
    function render(){
        if(closed||!message)return;
        const elapsed=Math.floor((Date.now()-started)/1000);
        const ko=progressKorean();
        const duration=ko?(elapsed>=60?Math.floor(elapsed/60)+'분 ':'')+elapsed%60+'초 경과':Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0')+' elapsed';
        const [heading,units,fields]=message.split('\n');
        const value=[heading,[units,duration].filter(Boolean).join(' · '),fields].filter(Boolean).join('\n');
        try{
            const node=handle?.[0]??handle;
            if(!handle||node.isConnected===false){
                syncNativeToasts();
                handle=globalThis.toastr?.info?.(value,'Folio',{escapeHtml:true,timeOut:0,extendedTimeOut:0,
                    tapToDismiss:false,closeButton:false,closeOnHover:false,progressBar:false,hideDuration:0,preventDuplicates:false});
                syncNativeToasts();
            }
            const body=(handle?.[0]??handle)?.querySelector?.('.toast-message');
            if(body){body.textContent=value;if(body.style)body.style.whiteSpace='pre-line';}
        }catch{}
    }
    const timer=setInterval(render,1000);
    function close(){
        if(closed)return;
        closed=true;clearInterval(timer);signal.removeEventListener('abort',close);
        clearOwnedToast(handle);handle=null;
    }
    signal.addEventListener('abort',close,{once:true});
    if(signal.aborted)close();
    return {update(text){message=text;render();},close};
}
function startBulkTranslation(kind,targets,mode,cfg){
    if(bulkJob||!targets.length)return;
    const job={kind,ids:new Set(targets.map(t=>t.id)),controller:new AbortController(),promise:null};bulkJob=job;
    const sum={succeeded:0,partial:0,failed:0,skipped:0};
    const toast=translationToast(job.controller.signal);
    const progress=(index,name,done=0,total=0,keys=[])=>{
        if(job.controller.signal.aborted)return;
        bulkMessage=translationSummary(kind,name,done,total,keys,index+1,targets.length);
        toast.update(bulkMessage);renderBulkTranslation();
    };
    job.promise=(async()=>{
        try{
            for(const [index,target] of targets.entries()){
                if(job.controller.signal.aborted)break;
                progress(index,target.name);
                try{
                    const result=await core.translatePersonBulk(kind,target.id,mode,cfg,job.controller.signal,{onProgress:(done,total,keys=[])=>progress(index,target.name,done,total,keys)});
                    for(const key of Object.keys(sum))sum[key]+=result[key];
                }catch(error){if(!job.controller.signal.aborted)sum.failed++;}
            }
        }finally{
            toast.close();
            const cancelled=job.controller.signal.aborted;
            bulkMessage=pt(cancelled?'bulkStopped':'bulkFinished')+' · '+bulkText('bulkSummary',sum.succeeded,sum.partial,sum.failed,sum.skipped);
            if(bulkJob===job)bulkJob=null;
            renderBulkTranslation();bulkNotice(bulkMessage,cancelled?'info':sum.failed||sum.partial?'warning':'success');
        }
    })();
    renderBulkTranslation();
}
function nativeBulkButton(name,glyph,action){
    const b=el('button','menu_button');b.type='button';b.title=name;b.setAttribute('aria-label',name);
    if(glyph)b.append(icon(glyph));b.append(el('span','',name));b.addEventListener('click',action);return b;
}
function bulkTranslationSettings(){
    const group=el('div','folio-people-bulk-settings'),row=el('div','folio-people-bulk-buttons'),status=el('small','folio-people-bulk-status');
    const heading=settingTitle(pt('bulkTranslation'),pt('bulkTranslation'),[pt('bulkHelp')]);
    for(const kind of ['char','persona']){
        const b=nativeBulkButton(bulkLabel(kind),bulkIcon(kind),()=>{
            if(bulkJob){if(bulkJob.kind===kind){bulkJob.controller.abort();renderBulkTranslation();}return;}
            openBulkPicker(kind);
        });b.dataset.folioBulkKind=kind;row.append(b);
    }
    status.dataset.folioBulkStatus='true';status.setAttribute('role','status');status.hidden=true;
    group.append(heading,row,status);return group;
}

// Native persona lock changes are memory-only notifications, not a reason
// to reload the editor, discard drafts, or fetch settings from disk.
export function peoplePersonaLockChanged(){
    current?.personaLockChanged?.();
}
export function closePeopleEditor(force=false){
    if(!current)return true;
    return current.close(force);
}
export function installPeopleSettings(container){
    const common=container.querySelector('.folio-settings-callout-body');
    if(!common)return;
    if(common.querySelector('[data-folio-people-settings]')){syncPeopleSettings(container);return;}
    const [translation,body]=disclosure(pt('translationSettings'));
    translation.dataset.folioPeopleSettings='true';
    translation.classList.add('folio-people-translation-settings');
    const heading=translation.querySelector('summary');
    heading.className='folio-common-translation-row';
    heading.replaceChildren(icon('language'),el('strong','',pt('translationSettings')),el('span','folio-settings-chevron'));
    const settings=()=>core.translationSettings();
    const update=(key,value)=>{
        const root=c().extensionSettings.folio??={};
        (root.peopleTranslation??={})[key]=value;c().saveSettingsDebounced?.();
    };
    const fields=new Map();
    function check(key){
        const input=el('input');input.type='checkbox';input.checked=!!settings()[key];input.dataset.folioTranslation=key;
        const l=el('label','checkbox_label folio-people-setting-check');l.append(input,el('span','',pt(key)));fields.set(key,input);
        input.addEventListener('change',()=>update(key,input.checked));return l;
    }
    const group=el('div','folio-people-auto-settings');
    const autoHeader=settingTitle(pt('autoSettings'),pt('translationHelpLabel'),['translationHelpShow','translationHelpAuto','translationHelpForward','translationHelpSync'].map(pt));
    group.append(autoHeader,...['show','auto','forward','sync'].map(check));body.append(group);
    function dropdown(key,options){
        const s=select(options,settings()[key]);s.dataset.folioTranslation=key;fields.set(key,s);
        const l=el('label','folio-column-option');l.append(el('span','',pt(key)),s);
        s.addEventListener('change',()=>update(key,s.value));
        return [s,l];
    }
    const languageRow=el('div','folio-column-options folio-people-language-row');
    for(const key of ['source','target'])languageRow.append(dropdown(key,core.LANGUAGE_OPTIONS)[1]);
    body.append(languageRow);
    const [provider,providerLabel]=dropdown('provider',[['google',pt('google')],['profile',pt('profile')]]);
    const [profile,profileLabel]=dropdown('profile',[['',pt('chooseProfile')]]);
    const providerRow=el('div','folio-column-options folio-people-provider-row');providerRow.append(providerLabel,profileLabel);body.append(providerRow);
    const tokenInput=el('input','text_pole');tokenInput.type='number';tokenInput.min='512';tokenInput.max='32000';tokenInput.step='512';tokenInput.value=String(settings().tokens);tokenInput.dataset.folioTranslation='tokens';fields.set('tokens',tokenInput);
    const tokenLabel=el('label','folio-column-option folio-people-token-setting');tokenLabel.append(el('span','',pt('tokens')),tokenInput);
    tokenInput.addEventListener('change',()=>{const n=Math.max(512,Math.min(32000,Math.trunc(Number(tokenInput.value)||8192)));tokenInput.value=String(n);update('tokens',n);});
    const promptInput=el('textarea','text_pole folio-people-prompt-input');promptInput.rows=3;promptInput.value=settings().prompt;promptInput.placeholder=pt('promptPlaceholder');promptInput.dataset.folioTranslation='prompt';fields.set('prompt',promptInput);promptInput.setAttribute('aria-label',pt('prompt'));
    promptInput.addEventListener('input',()=>update('prompt',promptInput.value));
    const promptArea=el('div','folio-people-prompt-setting');
    const reset=iconButton(pt('resetPrompt'),'rotate-left',()=>{promptInput.value=core.DEFAULT_PEOPLE_STYLE;update('prompt',promptInput.value);},'folio-people-icon');
    const promptHeader=settingTitle(pt('prompt'),pt('prompt'),[pt('promptHelp')],reset);
    promptArea.append(promptHeader,promptInput);
    body.append(tokenLabel,promptArea,bulkTranslationSettings());
    function profiles(){
        let list=[];try{list=c().ConnectionManagerRequestService?.getSupportedProfiles?.()??[];}catch{}
        const selected=settings().profile;
        const options=[['',pt('chooseProfile')],...list.map(p=>[p.id,p.name??p.id])];
        if(selected&&!list.some(p=>p.id===selected))options.push([selected,selected]);
        const unchanged=profile.options.length===options.length&&options.every(([value,name],i)=>
            profile.options[i].value===String(value)&&profile.options[i].textContent===String(name));
        if(!unchanged){
            const fragment=document.createDocumentFragment();
            for(const [value,name]of options){const o=el('option','',name);o.value=value;fragment.append(o);}
            profile.replaceChildren(fragment);
        }
        if(profile.value!==selected)profile.value=selected;
        const hidden=provider.value!=='profile';
        for(const node of [profileLabel,tokenLabel,promptArea])node.hidden=hidden;
        providerRow.classList.toggle('is-single',hidden);
    }
    function sync(){
        const cfg=settings();
        for(const [key,control]of fields){
            if(control.type==='checkbox')control.checked=!!cfg[key];
            else if(key!=='profile'&&document.activeElement!==control&&control.value!==String(cfg[key]??''))control.value=String(cfg[key]??'');
        }
        profiles();renderBulkTranslation();
    }
    provider.addEventListener('change',profiles);
    profile.addEventListener('focus',profiles);
    translation.addEventListener('toggle',()=>{if(translation.open)sync();});
    peopleSettingsSync.set(container,sync);
    common.insertBefore(translation,common.querySelector('.folio-settings-actions'));
    sync();
}
export async function openPeopleEditor({kind,id,refresh=()=>{},portraitVersion='',fontScale=100,corner='round',debug=()=>{}}){
    if(bulkJob?.kind===kind&&bulkJob.ids.has(id)){bulkNotice(pt('bulkBusy'),'warning');return false;}
    if(current&&!current.close(false))return false;
    const overlay=el('dialog','folio-people-overlay folio-people-management');overlay.dataset.cornerStyle=corner;overlay.style.fontSize=Math.round(fontScale*1.1)+'%';
    overlay.setAttribute('aria-label',pt(kind==='char'?'char':'persona'));
    const panel=el('section','folio-people-panel');panel.tabIndex=-1;
    const viewport=window.visualViewport;
    const syncViewport=()=>{
        overlay.style.setProperty('--folio-vtop',(viewport?.offsetTop??0)+'px');
        overlay.style.setProperty('--folio-vleft',(viewport?.offsetLeft??0)+'px');
        overlay.style.setProperty('--folio-vwidth',(viewport?.width??window.innerWidth)+'px');
        overlay.style.setProperty('--folio-vheight',(viewport?.height??window.innerHeight)+'px');
        for(const target of [sub?.dialog,sub?.loreLayer?.kind==='extra'?sub.loreLayer.root:null].filter(Boolean))
            for(const name of ['--folio-vtop','--folio-vleft','--folio-vwidth','--folio-vheight'])target.style.setProperty(name,overlay.style.getPropertyValue(name));
        sub?.loreLayer?.layout?.();
    };
    const removeViewportListeners=()=>{
        window.removeEventListener('resize',syncViewport);
        viewport?.removeEventListener('resize',syncViewport);
        viewport?.removeEventListener('scroll',syncViewport);
    };
    const header=el('header','folio-people-header'),heading=el('h2','',pt(kind==='char'?'char':'persona')),body=el('div','folio-people-body'),status=el('div','folio-people-status',pt('loading'));
    status.setAttribute('role','status');
    let closed=false,busy=false,initial=null,translationFile=null,mode='original';
    let connectionParent=null,connectionSignature='',paintNativeConnections=null,connectionRefreshPending=false;
    function liveConnectionSignature(){
        const power=c().powerUserSettings??{};
        const links=kind==='persona'?power.persona_descriptions?.[id]?.connections??[]:
            core.personaList().filter(p=>power.persona_descriptions?.[p.id]?.connections?.some(x=>x.type==='character'&&x.id===id)).map(p=>p.id);
        return JSON.stringify([links,power.persona_allow_multi_connections]);
    }
    function syncNativePersonaConnections(){
        if(closed||!initial)return;
        if(busy){connectionRefreshPending=true;return;}
        connectionRefreshPending=false;
        if(kind==='persona'){
            const power=c().powerUserSettings??{};
            const connections=power.persona_descriptions?.[id]?.connections??[];
            const isDefault=power.default_persona===id;
            if(JSON.stringify(initial.connections)!==JSON.stringify(connections)||initial.default!==isDefault){
                initial.connections=structuredClone(connections);
                initial.default=isDefault;
                paintNativeConnections?.();
            }
        }
        if(connectionParent?.isConnected&&connectionSignature!==liveConnectionSignature()){
            const previousSearch=connectionParent.querySelector('.folio-people-connection-search')?.value??'';
            connectionParent.replaceChildren();
            renderConnections(connectionParent);
            const search=connectionParent.querySelector('.folio-people-connection-search');
            if(search&&previousSearch){search.value=previousSearch;search.dispatchEvent(new Event('input'));}
        }
    }
    let autoViewPending=!!core.translationSettings().show,recordTask=null,tokenTaskController=null;
    const startupController=new AbortController();
    let controller=new AbortController(),editors=new Map(),nameInput=null,nameDisplay=null,nameEditor=null,tagSelection=[],dirtyTags=false,sub=null,menu=null;
    let explicitTranslationMode=false,translationJob=null,progressToast=null,resultToast=null,translationPartial=false,translationUnsaved=false,persistedTranslationFile=null,cancellableRun=false;
    const translationFailures=new Map(),tokenCache=new Map();let tokenStats=null,tokenRevision=0,tokenPartial={},tokenSignature='';
    const tokenSummary=kind==='char'?el('div','folio-people-token-summary'):null;
    let avatarTarget=null,avatarState=null,avatarButton=null,avatarContent=null,avatarRevision=0,avatarInvalidated=false,avatarPending=false,avatarLoadError=false,originalBust=portraitVersion,avatarReadTask=null;
    const nativeOriginal=()=>kind==='char'?'/characters/'+encodeURIComponent(id):core.personaPortrait(id);
    const bustOriginal=url=>originalBust?url+(url.includes('?')?'&':'?')+'folio='+encodeURIComponent(originalBust):url;
    function displayAvatarLibrary(){
        if(closed||!avatarButton)return;
        avatarButton.disabled=avatarInvalidated||busy;
        const count=avatarState?.files.length;
        avatarButton.querySelector('.folio-avatar-count').textContent=count===undefined?'':String(count);
        if(portrait&&avatarState){
            const url=avatarState.list?representativeImage(avatarState):bustOriginal(avatarState.original);
            if(portrait.getAttribute('src')!==url)portrait.src=url;
        }
        if(avatarContent?.isConnected)paintAvatarLibrary(avatarContent);
    }
    async function syncAvatarLibrary(){
        if(closed||avatarInvalidated||!avatarTarget)return false;
        // A user can open the image manager while the header count is loading.
        // Both surfaces use the same in-flight read.
        if(avatarReadTask?.revision===avatarRevision)return avatarReadTask.promise;
        const target=multiAvatarTarget(kind,id),revision=++avatarRevision;
        avatarPending=false;
        if(!target||target.api!==avatarTarget.api||target.key!==avatarTarget.key){
            avatarLoadError=true;avatarState=null;displayAvatarLibrary();return false;
        }
        const task=(async()=>{
            try{
                const state=await readAvatarLibrary(target);
                if(closed||avatarInvalidated||revision!==avatarRevision)return false;
                avatarState=state;avatarLoadError=false;displayAvatarLibrary();refresh({avatarLibrary:state});return true;
            }catch(error){
                if(closed||revision!==avatarRevision)return false;
                avatarLoadError=true;
                debug('people.avatar.load.failed',{kind},'warning');
                displayAvatarLibrary();return false;
            }
        })();
        avatarReadTask={revision,promise:task};
        try{return await task;}
        finally{if(avatarReadTask?.promise===task)avatarReadTask=null;}
    }
    function handleAvatarChanged(payload){
        if(!avatarTarget||closed)return;
        if(payload.previousKey===avatarTarget.key&&payload.key!==avatarTarget.key){
            avatarRevision++;avatarInvalidated=true;avatarState=null;avatarLoadError=true;
            displayAvatarLibrary();markError(new Error('error.avatarRenamed'));return;
        }
        if(payload.key!==avatarTarget.key||avatarInvalidated)return;
        avatarRevision++;
        if(busy){avatarPending=true;return;}
        void syncAvatarLibrary();
    }
    async function avatarAction(action){
        if(closed||busy||avatarInvalidated||!avatarState||avatarLoadError)return;
        const target=multiAvatarTarget(kind,id);
        if(!target||target.api!==avatarTarget?.api||target.key!==avatarTarget.key){
            markError(new Error('error.avatarOperation'));return;
        }
        // pickAndAdd must be invoked inside the actual click gesture. Multi
        // Avatar serializes its own mutations; do not wait on Folio's lock.
        const ok=await run(async()=>{
            try{await action(target.api,target.key);}
            catch{throw new Error('error.avatarOperation');}
            if(closed||avatarInvalidated)return;
            // Never reuse a read started before an actual mutation.
            avatarRevision++;
            if(!await syncAvatarLibrary())throw new Error('avatarLoadFailed');
        },{direct:true});
        if(!ok&&!closed&&!avatarInvalidated)void syncAvatarLibrary();
    }
    function paintAvatarLibrary(content){
        if(!content?.isConnected||closed)return;
        content.replaceChildren();
        if(avatarInvalidated){
            content.append(el('p','folio-people-hint',pt('error.avatarRenamed')));return;
        }
        if(avatarLoadError||!avatarState){
            content.append(el('p','folio-people-hint',pt(avatarLoadError?'avatarLoadFailed':'loading')));
            if(avatarLoadError)content.append(iconButton(pt('avatarRetry'),'arrows-rotate',()=>void syncAvatarLibrary(),'folio-people-secondary',true));
            return;
        }
        const state=avatarState;
        const head=el('div','folio-avatar-library-heading');
        head.append(el('strong','',pt('avatarRepresentative')),settingHelp(pt('avatarImages'),[pt('avatarLibraryHelp')]));
        head.append(iconButton(pt('avatarAdd'),'plus',()=>void avatarAction((api,key)=>api.pickAndAdd(key)),'folio-people-secondary folio-avatar-add',true));
        const grid=el('div','folio-avatar-grid');
        const entries=[{file:null,url:bustOriginal(state.original)},...state.files];
        for(const [i,item]of entries.entries()){
            const selected=state.list===item.file;
            const title=i===0?pt('avatarOriginal'):pt('avatarImages')+' '+i;
            const tile=el('div','folio-avatar-tile');
            tile.classList.toggle('is-selected',selected);
            const choose=button('',()=>{if(!selected)void avatarAction((api,key)=>api.setListImage(key,item.file));},'folio-avatar-select');
            choose.setAttribute('aria-label',pt('avatarSetRepresentative')+': '+title);
            choose.setAttribute('aria-pressed',String(selected));
            choose.title=title;
            const image=el('img');image.alt=title;image.loading='lazy';image.decoding='async';image.src=item.url;
            const missing=el('span','folio-avatar-missing',pt('avatarMissing'));missing.hidden=true;
            image.addEventListener('error',()=>{image.hidden=true;missing.hidden=false;},{once:true});
            const badge=el('span','folio-avatar-star');badge.append(icon('star'));badge.setAttribute('aria-hidden','true');
            choose.append(image,missing,badge);
            const foot=el('div','folio-avatar-tile-foot');foot.append(el('span','',title));
            if(item.file!==null){
                // Keep Multi Avatar's native confirmation and ownership cleanup.
                foot.append(iconButton(pt('avatarDelete')+': '+title,'trash-can',()=>void avatarAction((api,key)=>api.deleteImage(key,item.file)),'folio-people-icon folio-avatar-delete'));
            }
            tile.append(choose,foot);grid.append(tile);
        }
        const randomRow=el('div','folio-avatar-random-row');
        const random=el('input');random.type='checkbox';random.checked=state.random;random.disabled=state.files.length===0;
        const randomLabel=el('label','checkbox_label');randomLabel.append(random,el('span','',pt('avatarRandom')));
        random.addEventListener('change',()=>{
            const checked=random.checked;random.checked=state.random;
            void avatarAction((api,key)=>api.setRandom(key,checked));
        });
        randomRow.append(randomLabel,settingHelp(pt('avatarRandom'),[pt('avatarRandomHelp')]));
        content.append(head,grid,randomRow);
    }
    function openAvatarLibrary(){
        void openSub(pt('avatarImages'),async content=>{
            avatarContent=content;paintAvatarLibrary(content);
            // The same management window already owns the image snapshot.
            // Change events invalidate it; errors retain an explicit retry.
            if(!avatarState||avatarLoadError||avatarPending)await syncAvatarLibrary();
        },{restore:()=>{avatarContent=null;}});
    }
    const sheet=()=>pt(kind==='char'?'characterSheet':'personaSheet');
    function clearProgressToast(){progressToast?.close();progressToast=null;}
    function clearResultToast(){const handle=resultToast;resultToast=null;clearOwnedToast(handle);}
    const canCancel=()=>cancellableRun||!!translationJob;
    function cancelTranslation(){controller.abort();clearProgressToast();clearResultToast();}
    function beginTranslation(type='translate',key=null){
        if(translationJob)return;
        clearResultToast();translationJob=type;translationPartial=false;
        const message=sheet()+' '+pt(type==='reflect'?'reflecting':'translating');
        setStatus(message);
        progressToast=translationToast(controller.signal);
        progressToast.update([(initial?.name||id)+' '+pt(type==='reflect'?'reflecting':'translating'),'',translationFields(kind,key?[key]:[])].join('\n'));
    }
    function finishTranslation(ok,error){
        if(!translationJob)return;
        const type=translationJob;translationJob=null;clearProgressToast();
        if(closed||controller.signal.aborted)return;
        // A usable, saved reading translation is a completed job. Formatting
        // diagnostics are not a failed job. Only actual failures to translate
        // a field or save the result warrant a warning toast.
        const warning=ok&&(translationPartial||translationUnsaved);
        const key=type==='reflect'?(ok?'reflectionDone':'reflectionFailed'):(ok?(translationUnsaved?'translationSaveWarning':translationPartial?'translationPartial':'translationDone'):'translationFailed');
        const message=sheet()+' '+pt(key)+(ok||!error?'':': '+safeError(error));
        syncNativeToasts();
        try{resultToast=globalThis.toastr?.[ok?(warning?'warning':'success'):'error']?.(message,'Folio',{timeOut:ok&&!warning?2200:5000,escapeHtml:true});syncNativeToasts();}catch{}
        if(translationUnsaved)setStatus(pt('translationUnsaved'),true);
        else if(translationPartial)setStatus(pt('translationPartial'),true);
    }
    const focused=document.activeElement;
    const setStatus=(message,error=false)=>{if(closed)return;for(const node of [status,sub?.status,sub?.loreLayer?.status].filter(Boolean)){node.textContent=message;node.classList.toggle('is-error',error);}sub?.loreLayer?.layout?.();};
    const markError=error=>{setStatus(safeError(error),true);debug('people.operation.failed',{kind},'warning');};
    const isDirty=()=>[...editors.values()].some(f=>f.input.value!==f.baseline)||!!(nameInput&&initial&&nameInput.value!==initial.name)||dirtyTags||translationUnsaved;
    const close=force=>{
        if(closed)return true;
        if(!force&&((busy&&!canCancel())||(!busy&&isDirty()&&!window.confirm(pt('discard')))))return false;
        closed=true;avatarRevision++;tokenRevision++;startupController.abort();tokenTaskController?.abort();cancelTranslation();closeSub(true);removeViewportListeners();if(overlay.open)overlay.close();syncNativeToasts();overlay.remove();if(current?.close===close)current=null;if(focused?.isConnected)focused.focus({preventScroll:true});
        return true;
    };
    const closeButton=iconButton(pt('close'),'xmark',()=>close(false),'folio-people-close folio-people-icon');
    header.append(heading,closeButton);panel.append(header,body,status);overlay.append(panel);document.body.append(overlay);
    current={close,avatarChanged:handleAvatarChanged,personaLockChanged:syncNativePersonaConnections};
    // Native modal top layer, like ST's own Popup. Independent of transformed
    // chat/body containers and their z-index; keyboard and resize safe.
    syncViewport();
    window.addEventListener('resize',syncViewport);
    viewport?.addEventListener('resize',syncViewport);
    viewport?.addEventListener('scroll',syncViewport);
    overlay.addEventListener('cancel',event=>{event.preventDefault();close(false);});
    try{overlay.showModal();syncNativeToasts();void prepareNativeToasts().then(()=>{if(!closed)syncNativeToasts();});}catch(error){close(true);debug('people.modal.failed',{kind},'warning');return false;}
    overlay.addEventListener('click',e=>{if(e.target===overlay)close(false);});
    overlay.addEventListener('keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(menu?.open){menu.open=false;return;}close(false);}
        if(e.key==='Tab'){
            const items=[...panel.querySelectorAll('button,input,textarea,select,summary,[tabindex="0"]')].filter(x=>!x.disabled&&x.getClientRects().length);
            if(!items.length)return;
            if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}
            else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}
        }
    });
    panel.focus({preventScroll:true});
    const currentSource=key=>core.peopleTranslationSource(initial,key);
    const patchFor=(key,text)=>key.startsWith('greeting:')?{alternate_greetings:initial.alternate_greetings.map((x,i)=>i===Number(key.slice(9))?text:x)}:{[key]:text};
    function stopInitialView(){
        if(!autoViewPending)return;
        autoViewPending=false;
        if(!busy&&status.textContent===pt('translationLoading'))setStatus(pt('saved'));
    }
    body.addEventListener('focusin',event=>{
        if(event.target.matches?.('textarea,input,select'))stopInitialView();
    });
    body.addEventListener('input',stopInitialView,true);
    async function records(){
        if(translationFile)return translationFile;
        if(!recordTask){
            const task=core.loadTranslations(kind,id,{signal:startupController.signal}).then(record=>{
                if(closed)throw new Error('error.cancelled');
                translationFile=record;persistedTranslationFile=record;return record;
            });
            recordTask=task;
            void task.finally(()=>{if(recordTask===task)recordTask=null;}).catch(()=>{});
        }
        return recordTask;
    }
    async function persistTranslation(){
        if(!translationUnsaved)return true;
        try{
            translationFile=await core.writeTranslations(translationFile,persistedTranslationFile);
            persistedTranslationFile=translationFile;translationUnsaved=false;return true;
        }catch{
            setStatus(pt('translationUnsaved'),true);
            debug('people.translation.save.failed',{kind},'warning');return false;
        }
    }
    async function recordField(key,record,{defer=false}={}){
        const before=await records(),next=copy(before);next.fields[key]=record;
        translationFile=next;translationUnsaved=true;translationFailures.delete(key);
        return defer?true:persistTranslation();
    }
    function validRecord(key){
        const rec=translationFile?.fields?.[key],cfg=core.translationSettings();
        return core.validPeopleTranslation(rec,currentSource(key),cfg)?rec:null;
    }
    async function run(work,{direct=false,cancellable=false}={}){
        if(closed||busy)return false;
        stopInitialView();
        controller=new AbortController();cancellableRun=cancellable;busy=true;panel.setAttribute('aria-busy','true');setStatus(pt('saving'));
        // Lock user inputs during a transaction. Do not let an in-flight result
        // overwrite text typed after the transaction started.
        const controls=[...panel.querySelectorAll('button,input,textarea,select'),...(sub?[...sub.panel.querySelectorAll('button,input,textarea,select')]:[]),...(sub?.loreLayer?[...sub.loreLayer.root.querySelectorAll('button,input,textarea,select')]:[])].filter(x=>x!==closeButton&&x!==sub?.dismiss);
        const states=controls.map(x=>x.disabled);controls.forEach(x=>x.disabled=true);
        try{if(direct)await work();else await core.withPersonLock(kind,id,async()=>{if(closed||controller.signal.aborted)throw new Error('error.cancelled');await work();});if(controller.signal.aborted)throw new Error('error.cancelled');if(!closed)setStatus(pt(translationUnsaved?'translationUnsaved':'saved'),translationUnsaved);finishTranslation(true);return true;}
        catch(error){if(controller.signal.aborted||error?.message==='error.cancelled'){if(!closed)setStatus(pt('error.cancelled'));}else{markError(error);finishTranslation(false,error);}return false;}
        finally{clearProgressToast();translationJob=null;cancellableRun=false;busy=false;if(!closed){panel.removeAttribute('aria-busy');controls.forEach((x,i)=>{if(x.isConnected)x.disabled=states[i];});if(avatarPending&&!avatarInvalidated)void syncAvatarLibrary();if(avatarButton)avatarButton.disabled=avatarInvalidated;if(connectionRefreshPending)syncNativePersonaConnections();}}
    }
    async function commitSource(key,text){
        const previous=currentSource(key);
        if(previous===text)return;
        initial=await core.savePerson(kind,id,initial,patchFor(key,text));
        refresh();void refreshTokenCounts();
        const cfg=core.translationSettings();
        if(!cfg.forward||closed||controller.signal.aborted)return;
        // Translation storage is optional. A failed read must not veto the source edit.
        let record;
        try{record=(await records()).fields[key];}
        catch(error){throw new Error('syncFailed',{cause:error});}
        if(record&&record.source===previous&&!record.pending&&record.sourceLanguage===cfg.source&&record.targetLanguage===cfg.target){
            try{
                if(closed)throw new Error('error.cancelled');
                beginTranslation('translate',key);
                const review=[];
                const translated=await core.translateChanged(record.text,previous,text,cfg.target,cfg,controller.signal,{
                    fieldKey:key,onReview:issues=>review.push(...issues),
                });
                if(closed||controller.signal.aborted)throw new Error('error.cancelled');
                const issues=[...new Set([...review,...core.reviewTranslation(text,translated)])];
                await recordField(key,{...record,source:text,text:translated,baseline:translated,pending:false,review:issues});
            }catch(error){
                if(controller.signal.aborted||error?.message==='error.cancelled')throw error;
                throw new Error('syncFailed',{cause:error});
            }
        }
    }
    async function translateField(key,{defer=false}={}){
        const source=currentSource(key),cfg=core.translationSettings();
        const before=await records(),existing=before.fields[key];
        if(existing?.pending&&!window.confirm(pt('replaceTranslation')))return;
        if(source.trim())beginTranslation('translate',key);
        const review=[];
        const text=source.trim()?await core.translateText(source,cfg.target,cfg,controller.signal,{fieldKey:key,onReview:issues=>review.push(...issues)}):source;
        if(closed||controller.signal.aborted)throw new Error('error.cancelled');
        const issues=[...new Set([...review,...core.reviewTranslation(source,text)])];
        // Read-only translations do not write the character or persona.
        // The source snapshot is retained; no full-card server read per field.
        await recordField(key,{source,text,baseline:text,sourceLanguage:cfg.source,targetLanguage:cfg.target,pending:false,review:issues},{defer});
        if(issues.includes('truncated'))translationPartial=true;
    }
    async function commitTranslation(key,text,force=false){
        const rec=validRecord(key),cfg=core.translationSettings();
        if(!rec)throw new Error('error.conflict');
        const pending={...rec,text,pending:text!==rec.baseline};
        // Persist the user's edit before an API request. A failed reflection
        // never destroys either the original or the edited translation.
        if(!await recordField(key,pending))return;
        if(!pending.pending||(!force&&!cfg.sync))return;
        beginTranslation('reflect',key);
        let source;
        try{
            source=await core.translateChanged(rec.source,rec.baseline,text,cfg.source,cfg,controller.signal,{reverse:true,fieldKey:key,review:rec.review});
        }catch(error){
            if(closed||controller.signal.aborted||!['error.align','error.structure'].includes(error?.message))throw error;
            // Do not silently replace an entire original field when a local edit is ambiguous.
            if(!window.confirm(pt('reflectWholeConfirm')))throw new Error('error.cancelled');
            source=await core.translateWholeReflection(rec.source,text,cfg.source,cfg,controller.signal,{fieldKey:key});
        }
        if(closed||controller.signal.aborted)throw new Error('error.cancelled');
        initial=await core.savePerson(kind,id,initial,patchFor(key,source));
        await recordField(key,{...pending,source,baseline:text,pending:false,review:core.reviewTranslation(source,text)});
        refresh();void refreshTokenCounts();
    }
    function paintField(field){
        // Original view does not need to scan translation diagnostics.
        const record=mode==='translated'?validRecord(field.key):null,stale=mode==='translated'?translationFile?.fields?.[field.key]:null;
        field.translated=mode==='translated'&&!!record;
        field.input.value=field.translated?record.text:currentSource(field.key);
        field.baseline=field.input.value;
        const labels=[];
        if(record?.review?.includes('truncated'))labels.push(pt('translationTruncated'));
        if(record?.pending)labels.push(pt('pending'));
        const failed=translationFailures.has(field.key);
        const echo=stale&&stale.source===currentSource(field.key)&&untranslatedPeopleOutput(stale.source,stale.text,core.translationSettings().target);
        field.hint.textContent=mode==='translated'?(record?labels.join(' / '):failed?pt('translationFieldFailed'):echo?pt('translationEcho'):stale?pt('stale'):currentSource(field.key).trim()?pt('missing'):''):'';
        field.hint.classList.toggle('is-review',mode==='translated'&&(labels.length>0||failed||!!echo));
        updateTokenField(field);
        field.translate.hidden=mode!=='translated';
        field.translate.title=pt(record?'retranslate':'translate');
        field.translate.setAttribute('aria-label',field.translate.title);
        field.reflect.hidden=!(field.translated&&record?.pending);
        field.input.readOnly=mode==='translated'&&!record;
    }
    async function saveField(field){
        if(field.input.value===field.baseline)return true;
        const value=field.input.value;
        const result=await run(async()=>{
            if(field.translated)await commitTranslation(field.key,value);
            else await commitSource(field.key,value);
        });
        if(result)paintField(field);
        else if(field.translated&&validRecord(field.key)?.text===value)paintField(field);
        else if(!field.translated&&currentSource(field.key)===value)field.baseline=value;
        return result;
    }
    const formatTokenCount=n=>Number(n).toLocaleString();
    function updateTokenField(field){
        const count=tokenPartial[field.key]??tokenStats?.byField?.[field.key];
        if(!field.tokenLabel)return;
        field.tokenLabel.textContent=Number.isFinite(count)?formatTokenCount(count)+'t':'';
        field.tokenLabel.title=pt('tokenOriginal');
    }
    async function refreshTokenCounts(){
        if(!initial||closed)return;
        const signature=JSON.stringify([initial.name,initial.creator_notes,...core.peopleTranslationKeys(kind,initial).map(currentSource)]);
        if(tokenSignature===signature&&(tokenStats||tokenTaskController&&!tokenTaskController.signal.aborted))return;
        tokenSignature=signature;
        tokenTaskController?.abort();const countController=new AbortController();tokenTaskController=countController;
        const revision=++tokenRevision;
        tokenPartial={};tokenStats=null;
        if(tokenSummary)tokenSummary.textContent=pt('tokenCounting');
        try{
            const stats=await core.countPersonTokens(initial,kind,{cache:tokenCache,signal:countController.signal,onField:(key,value)=>{
                if(closed||revision!==tokenRevision)return;
                tokenPartial[key]=value;const field=editors.get(key);if(field)updateTokenField(field);
            }});
            if(closed||revision!==tokenRevision)return;
            tokenStats=stats;
            if(tokenSummary){
                const items=[[pt('tokenSheet'),stats.sheet],[pt('tokenWithGreeting'),stats.total],...(stats.alternates>0?[[pt('tokenAllGreetings'),stats.withAlternates]]:[])];
                tokenSummary.replaceChildren(...items.map(([name,value])=>{
                    const item=el('span','folio-people-token-item');
                    item.append(el('span','',name),el('strong','',formatTokenCount(value)+'t'));return item;
                }));
                tokenSummary.title=pt('tokenOriginal');
            }
            for(const field of editors.values())updateTokenField(field);
        }catch{
            if(!closed&&revision===tokenRevision&&tokenSummary)tokenSummary.textContent=pt('tokenUnavailable');
        }finally{if(tokenTaskController===countController)tokenTaskController=null;}
    }
    function textField(key,title,rows=7){
        const section=el('section','folio-people-field'),bar=el('div','folio-people-field-bar'),h=el('strong','folio-people-field-title'),hint=el('span','folio-people-hint');
        h.append(icon(key==='first_mes'||key.startsWith('greeting:')?'comment-dots':'align-left'),el('span','',title));
        const input=el('textarea','text_pole');input.rows=rows;input.setAttribute('aria-label',title);input.spellcheck=false;
        const tokenLabel=el('span','folio-people-field-tokens');h.append(tokenLabel);
        const field={key,input,hint,tokenLabel,baseline:'',translated:false};
        field.translate=iconButton(pt('translate'),'arrows-rotate',async()=>{if(await run(()=>translateField(key),{cancellable:true}))paintField(field);},'folio-people-icon');
        field.reflect=iconButton(pt('reflect'),'check',async()=>{if(await run(()=>commitTranslation(key,input.value,true)))paintField(field);},'folio-people-icon');
        const expand=iconButton(pt('expand'),'expand',()=>void expandField(field,section,title),'folio-people-icon');
        field.bar=bar;field.expand=expand;field.section=section;
        bar.append(h,field.translate,field.reflect,expand);section.append(bar,hint,input);editors.set(key,field);paintField(field);
        input.addEventListener('change',()=>void saveField(field));
        return section;
    }
    async function flush(){
        if(nameEditor&&!nameEditor.hidden&&!await saveName())return false;
        for(const field of editors.values())if(field.input.value!==field.baseline&&!await saveField(field))return false;
        if(translationUnsaved)return run(async()=>{if(!await persistTranslation())throw new Error('translationUnsaved');});
        return true;
    }
    async function changeMode(next){
        stopInitialView();
        if(next===mode||busy)return;
        if(!await flush())return;
        if(next==='translated'&&!await run(records))return;
        mode=next;explicitTranslationMode=next==='translated';updateModeButton();
        for(const field of editors.values())paintField(field);
        // An explicit Translation click is a request to translate, regardless
        // of the separate automatic-on-open preference.
        if(mode==='translated')await autoTranslate();
    }
    function requestedTranslationKeys(){
        // A main-sheet translation covers all editable text, including the
        // advanced fields and alternate greetings. A subview remains scoped.
        if(sub)return [...editors.values()].filter(field=>sub.dialog.contains(field.input)&&field.input.getClientRects().length).map(field=>field.key);
        return core.peopleTranslationKeys(kind,initial);
    }
    async function autoTranslate(){
        const keys=[...new Set(requestedTranslationKeys())].filter(key=>{
            const record=validRecord(key);
            return currentSource(key).trim()&&!record&&!translationFile?.fields?.[key]?.pending;
        });
        if(!keys.length||closed||mode!=='translated')return;
        await run(async()=>{
            let failure=null,completed=0,processed=0;
            const cfg=core.translationSettings();
            const active=new Set();
            const progress=key=>{
                if(key)active.delete(key);
                const message=sheet()+' '+pt('translating')+' ('+processed+'/'+keys.length+')';
                setStatus(message);
                progressToast?.update(translationSummary(kind,initial?.name||id,processed,keys.length,[...active]));
            };
            const onStart=items=>{items.forEach(key=>active.add(key));progress();};
            const markFailed=(key,error)=>{
                translationFailures.set(key,error);const field=editors.get(key);if(field)paintField(field);
                processed++;progress(key);
            };
            beginTranslation();progress();
            try{
                if(cfg.provider==='google'){
                    for(const key of keys){
                        if(closed||controller.signal.aborted)throw new Error('error.cancelled');
                        onStart([key]);
                        try{await translateField(key,{defer:true});const field=editors.get(key);if(field)paintField(field);completed++;processed++;progress(key);}
                        catch(error){if(closed||controller.signal.aborted)throw error;failure??=error;markFailed(key,error);}
                    }
                }else{
                    const sources=keys.map(key=>({key,source:currentSource(key)}));
                    const result=await core.translateFields(sources,cfg.target,cfg,controller.signal,{
                        onStart,
                        onResult:async(key,text,review)=>{
                            if(closed||controller.signal.aborted)throw new Error('error.cancelled');
                            const source=sources.find(item=>item.key===key).source;
                            const issues=[...new Set([...review,...core.reviewTranslation(source,text)])];
                            await recordField(key,{source,text,baseline:text,sourceLanguage:cfg.source,targetLanguage:cfg.target,pending:false,review:issues},{defer:true});
                            if(issues.includes('truncated'))translationPartial=true;
                            const field=editors.get(key);if(field)paintField(field);
                            processed++;progress(key);
                        },
                        onFailure:markFailed,
                    });
                    completed=result.completed;failure=result.failed[0]?.error??null;
                }
            }finally{
                // Completed fields survive cancellation and window closure.
                if(translationUnsaved)await persistTranslation();
            }
            if(failure){if(!completed)throw failure;translationPartial=true;}
        },{cancellable:true});
    }
    let modeButton,portrait,loreCountNode,extraLore=[];
    const loreCount=()=>new Set([initial?.[kind==='char'?'world':'lorebook'],...extraLore].filter(Boolean)).size;
    const paintLoreCount=()=>{if(loreCountNode)loreCountNode.textContent=pt('loreCount').replace('{0}',loreCount());};
    function updateModeButton(){
        const next=mode==='original'?'translated':'original';
        for(const b of [modeButton,sub?.modeButton].filter(Boolean)){
            b.replaceChildren(icon('language'),el('span','',pt(next)));
            b.setAttribute('aria-label',pt(next));b.title=pt(next);b.dataset.mode=mode;
        }
    }
    function closeSub(force=false){
        if(!sub)return true;
        if(!force&&busy)return false;
        const state=sub;state.loreLayer?.close(false);sub=null;
        if(state.dialog.open)state.dialog.close();
        syncNativeToasts();
        state.restore?.();
        state.dialog.remove();
        for(const [key,field] of editors)if(!field.input.isConnected)editors.delete(key);
        if(!closed){const focus=state.focus?.isConnected&&state.focus.getClientRects().length?state.focus:menu?.querySelector('summary');focus?.focus({preventScroll:true});}
        return true;
    }
    async function requestCloseSub(){
        if(sub?.loreLayer?.kind==='main'&&!busy){sub.loreLayer.close();return;}
        if(busy){if(canCancel()){cancelTranslation();closeSub(true);}return;}
        if(await flush())closeSub();
    }
    async function openSub(title,build,{wide=false,restore=null,translationView=false,variant=''}={}){
        if(closed||busy||sub)return false;
        stopInitialView();
        if(!await flush())return false;
        const dialog=el('dialog','folio-people-overlay folio-people-sub-overlay');
        dialog.setAttribute('aria-label',title);dialog.dataset.cornerStyle=corner;dialog.style.fontSize=Math.round(fontScale*1.1)+'%';
        const popup=el('section','folio-people-panel folio-people-sub-panel'+(wide?' is-wide':'')+(variant?' is-'+variant:''));
        const top=el('header','folio-people-header'),h=el('h2','',title),dismiss=iconButton(pt('close'),'xmark',()=>void requestCloseSub(),'folio-people-close folio-people-icon');
        const content=el('div','folio-people-body'),message=el('div','folio-people-status',status.textContent);
        message.setAttribute('role','status');
        top.append(h,dismiss);popup.append(top,content,message);dialog.append(popup);
        const focus=document.activeElement;
        sub={dialog,panel:popup,status:message,restore,focus,dismiss};
        if(translationView){
            sub.modeButton=iconButton(pt('translated'),'language',()=>void changeMode(mode==='original'?'translated':'original'),'folio-people-mode-button folio-people-secondary',true);
            top.insertBefore(sub.modeButton,dismiss);updateModeButton();
        }
        syncViewport();
        dialog.addEventListener('cancel',e=>{e.preventDefault();void requestCloseSub();});
        dialog.addEventListener('click',e=>{if(e.target===dialog)void requestCloseSub();});
        document.body.append(dialog);
        try{dialog.showModal();syncNativeToasts();await build(content);if(sub?.dialog!==dialog)return false;dismiss.focus({preventScroll:true});content.scrollTop=0;if(mode==='translated'&&(explicitTranslationMode||core.translationSettings().auto))void autoTranslate();return true;}
        catch(error){markError(error);closeSub(true);return false;}
    }
    async function expandField(field,section,title){
        if(sub){ // The dedicated popup already provides a large editor.
            section.classList.toggle('is-expanded');field.input.focus({preventScroll:true});return;
        }
        const placeholder=el('div','folio-people-editor-placeholder');
        await openSub(title,async content=>{
            section.before(placeholder);content.append(section);section.classList.add('is-expanded');field.expand.hidden=true;
        },{wide:true,restore:()=>{section.classList.remove('is-expanded');field.expand.hidden=false;if(placeholder.isConnected)placeholder.replaceWith(section);}});
    }
    function menuItem(key,glyph,action,{opens=false,danger=false}={}){
        const b=iconButton(pt(key),glyph,()=>{
            if(menu)menu.open=false;
            void action();
        },'folio-people-menu-item'+(danger?' is-danger':''),true);
        b.setAttribute('role','menuitem');
        if(opens)b.append(icon('chevron-right'));
        return b;
    }
    function sectionHeader(title,glyph){
        const head=el('div','folio-people-section-heading');head.append(icon(glyph),el('strong','',title));return head;
    }
    const saveSimple=(key,value,after)=>run(async()=>{initial=await core.savePerson(kind,id,initial,{[key]:value});refresh();void refreshTokenCounts();after?.();});
    function stopNameEdit(){
        if(!nameEditor)return;nameInput.value=initial.name;nameDisplay.textContent=initial.name;
        nameEditor.hidden=true;nameDisplay.hidden=false;nameDisplay.setAttribute('aria-label',pt('rename')+': '+initial.name);
    }
    function beginNameEdit(){
        nameDisplay.hidden=true;nameEditor.hidden=false;nameInput.value=initial.name;
        nameInput.focus({preventScroll:true});nameInput.select();
    }
    async function saveName(){
        if(!nameEditor||nameEditor.hidden)return true;
        const name=nameInput.value.trim();
        if(!name){markError(new Error('error.name'));return false;}
        if(name!==initial.name&&!await saveSimple('name',name))return false;
        stopNameEdit();return true;
    }
    function simpleSelect(parent,key,title,options,coerce=String){
        const s=select(options,initial[key]);parent.append(label(title,s));
        s.addEventListener('change',async()=>{if(!await saveSimple(key,coerce(s.value)))s.value=String(initial[key]);});
        return s;
    }
    function simpleInput(parent,key,title,type='text'){
        const i=el('input','text_pole');i.type=type;i.value=String(initial[key]??'');parent.append(label(title,i));
        i.addEventListener('change',async()=>{const value=type==='number'?Number(i.value):i.value;if(!await saveSimple(key,value))i.value=String(initial[key]);});
        return i;
    }
    async function loreControl(parent,key){
        const books=await core.getLorebooks();
        if(kind==='char')extraLore=await core.readAdditionalLorebooks(id);
        // Refresh the card's binding, without replacing pending editor fields.
        const current=await core.readPerson(kind,id);
        if(closed||!parent.isConnected)return;
        initial[key]=current[key];paintLoreCount();
        const total=el('span','folio-people-lore-total');
        const footer=el('footer','folio-people-lore-footer');
        sub.status.before(footer);footer.append(sub.status,total);
        if(!sub.status.classList.contains('is-error'))sub.status.textContent=pt('loreAutoSave');
        const owner=sub;
        const updateTotal=()=>{paintLoreCount();total.textContent=pt('loreTotal').replace('{0}',loreCount());};
        const closePicker=(focus=false)=>owner.loreLayer?.close(focus);
        const focusControl=selector=>parent.querySelector(selector)?.focus({preventScroll:true});
        const saveMain=async value=>{
            if(await saveSimple(key,value)){closePicker();render();focusControl('.folio-people-lore-select');return true;}
            return false;
        };
        const saveExtras=async values=>{
            const ok=await run(async()=>{extraLore=await core.saveAdditionalLorebooks(id,extraLore,values);refresh();});
            if(ok){const fromPicker=owner.loreLayer?.kind==='extra';closePicker();render();if(fromPicker)focusControl('.folio-people-lore-add');}
            return ok;
        };
        const row=(name,onRemove)=>{
            const line=el('div','folio-people-link-row folio-people-lore-row');
            line.append(el('span','folio-people-link-name',name));
            line.append(iconButton(pt('unlink')+': '+name,'xmark',onRemove,'folio-people-icon'));
            return line;
        };
        function picker(multi,onLayout=()=>{}){
            const box=el('div','folio-people-lore-picker'),search=el('input','text_pole folio-people-lore-search');
            search.type='search';search.placeholder=pt('findLore');search.setAttribute('aria-label',pt('findLore'));
            const list=el('div','folio-people-lore-list'),selected=new Set();
            const apply=multi?iconButton(pt('add'),'plus',()=>void saveExtras([...extraLore,...selected]),'folio-people-secondary',true):null;
            const updateApply=()=>{if(apply){apply.disabled=!selected.size;apply.querySelector('span').textContent=pt('add')+(selected.size?' ('+selected.size+')':'');}};
            const populate=()=>{
                list.replaceChildren();
                const options=books.filter(name=>name!==initial[key]&&!extraLore.includes(name)&&name.toLocaleLowerCase().includes(search.value.toLocaleLowerCase()));
                for(const name of options){
                    if(multi){
                        const item=el('label','folio-people-lore-choice'),check=el('input');check.type='checkbox';check.checked=selected.has(name);
                        check.addEventListener('change',()=>{if(check.checked)selected.add(name);else selected.delete(name);updateApply();});
                        item.append(check,el('span','',name));list.append(item);
                    }else list.append(button(name,()=>void saveMain(name),'folio-people-lore-option'));
                }
                if(!options.length)list.append(el('p','folio-people-hint',pt('noMatches')));
                onLayout();
            };
            search.addEventListener('input',populate);
            box.append(search,list);updateApply();populate();
            return {box,search,apply};
        }
        function openMain(anchor,trigger){
            if(closed||busy||sub!==owner)return;
            if(owner.loreLayer?.kind==='main'){closePicker(true);return;}
            const root=el('div','folio-people-panel folio-people-lore-dropdown');
            root.id='folio-people-lore-main-picker';root.setAttribute('role','dialog');root.setAttribute('aria-label',pt(kind==='char'?'mainLore':'personaLore'));root.tabIndex=-1;
            const message=el('div','folio-people-status');message.setAttribute('role','status');
            const layout=()=>{
                if(!root.isConnected||!anchor.isConnected)return;
                const a=anchor.getBoundingClientRect(),d=owner.dialog.getBoundingClientRect(),clip=parent.getBoundingClientRect(),margin=8,gap=4;
                const below=d.bottom-margin-a.bottom-gap,above=a.top-d.top-margin-gap;
                const upward=below<230&&above>below;
                const available=Math.max(0,upward?above:below);
                // The menu is outside the scrolling panel, but inside its modal.
                // Keep it on screen even when a mobile keyboard reduces the viewport.
                const maxHeight=Math.min(260,Math.max(Math.min(110,d.height-2*margin),available));
                const width=Math.min(a.width,Math.max(0,d.width-2*margin));
                root.style.width=width+'px';root.style.maxHeight=Math.max(0,maxHeight)+'px';
                root.style.left=Math.max(margin,Math.min(a.left-d.left,d.width-margin-width))+'px';
                const h=root.getBoundingClientRect().height;
                const y=upward?a.top-d.top-gap-h:a.bottom-d.top+gap;
                root.style.top=Math.max(margin,Math.min(y,d.height-margin-h))+'px';
                if((a.bottom<=clip.top||a.top>=clip.bottom)&&!busy)closePicker(false);
            };
            const {box,search}=picker(false,layout);root.append(box,message);
            const outside=event=>{if(event.target!==owner.dialog&&!root.contains(event.target)&&!trigger.contains(event.target)&&!busy)closePicker(false);};
            const focusOutside=event=>{if(event.target!==owner.dialog&&!root.contains(event.target)&&!trigger.contains(event.target)&&!busy)closePicker(false);};
            const close=(focus=true)=>{
                if(owner.loreLayer?.root!==root)return;
                owner.loreLayer=null;
                owner.dialog.removeEventListener('pointerdown',outside,true);owner.dialog.removeEventListener('focusin',focusOutside);
                parent.removeEventListener('scroll',layout);root.remove();trigger.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-controls');
                if(focus&&trigger.isConnected&&!closed)trigger.focus({preventScroll:true});
            };
            owner.loreLayer={kind:'main',root,status:message,close,layout};
            trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',root.id);
            owner.dialog.append(root);layout();
            owner.dialog.addEventListener('pointerdown',outside,true);owner.dialog.addEventListener('focusin',focusOutside);parent.addEventListener('scroll',layout,{passive:true});
            if(window.matchMedia('(pointer:coarse)').matches)root.focus({preventScroll:true});else search.focus({preventScroll:true});
            layout();
        }
        function openExtras(trigger){
            if(closed||busy||sub!==owner)return;
            closePicker();
            const root=el('dialog','folio-people-overlay folio-people-sub-overlay folio-people-lore-add-overlay');
            root.setAttribute('aria-label',pt('extraLore'));root.dataset.cornerStyle=corner;root.style.fontSize=Math.round(fontScale*1.1)+'%';
            const popup=el('section','folio-people-panel folio-people-sub-panel is-lore-picker');
            const header=el('header','folio-people-header'),content=el('div','folio-people-body'),bottom=el('footer','folio-people-lore-footer');
            const message=el('div','folio-people-status');message.setAttribute('role','status');
            const close=(focus=true)=>{
                if(owner.loreLayer?.root!==root)return;
                owner.loreLayer=null;
                if(root.open)root.close();syncNativeToasts();root.remove();trigger.setAttribute('aria-expanded','false');
                if(focus&&trigger.isConnected&&!closed)trigger.focus({preventScroll:true});
            };
            const dismiss=iconButton(pt('close'),'xmark',()=>{if(!busy)close();},'folio-people-close folio-people-icon');
            const {box,search,apply}=picker(true);
            header.append(el('h2','',pt('extraLore')),dismiss);content.append(box);bottom.append(message,apply);
            popup.append(header,content,bottom);root.append(popup);
            owner.loreLayer={kind:'extra',root,status:message,close};
            trigger.setAttribute('aria-expanded','true');
            root.addEventListener('cancel',event=>{event.preventDefault();if(!busy)close();});
            root.addEventListener('click',event=>{if(event.target===root&&!busy)close();});
            document.body.append(root);syncViewport();
            try{root.showModal();syncNativeToasts();if(window.matchMedia('(pointer:coarse)').matches)dismiss.focus({preventScroll:true});else search.focus({preventScroll:true});}
            catch(error){close();markError(error);}
        }
        function render(){
            if(closed||!parent.isConnected)return;
            parent.replaceChildren();
            const main=el('section','folio-people-link-section'),head=sectionHeader(pt(kind==='char'?'mainLore':'personaLore'),'book-open');
            const mainRow=el('div','folio-people-link-row folio-people-lore-main-row');
            const selectBook=button('',()=>openMain(mainRow,selectBook),'folio-people-lore-select');
            selectBook.append(el('span','folio-people-link-name',initial[key]||pt('unlinkedLore')),icon('chevron-down'));
            selectBook.setAttribute('aria-haspopup','dialog');selectBook.setAttribute('aria-expanded','false');mainRow.append(selectBook);
            if(initial[key])mainRow.append(iconButton(pt('unlink')+': '+initial[key],'xmark',()=>void saveMain(''),'folio-people-icon'));
            main.append(head,mainRow);parent.append(main);
            if(kind==='char'){
                const extra=el('section','folio-people-link-section'),extraHead=sectionHeader(pt('extraLore')+' ('+extraLore.length+')','book-open');
                const addBook=iconButton(pt('add'),'plus',()=>openExtras(addBook),'folio-people-secondary folio-people-lore-add',true);
                addBook.setAttribute('aria-haspopup','dialog');addBook.setAttribute('aria-expanded','false');extraHead.append(addBook);
                const rows=el('div','folio-people-link-rows folio-people-lore-list');
                for(const name of extraLore)rows.append(row(name,()=>void saveExtras(extraLore.filter(x=>x!==name))));
                if(!extraLore.length)rows.append(el('p','folio-people-hint',pt('emptyExtraLore')));
                extra.append(extraHead,rows);parent.append(extra);
            }
            updateTotal();
        }
        render();
    }
    function renderConnections(parent){
        connectionParent=parent;connectionSignature=liveConnectionSignature();
        const power=c().powerUserSettings,chars=c().characters??[],people=core.personaList();
        const isPersona=kind==='persona';
        const existing=isPersona?(initial.connections??[]):people.filter(p=>power.persona_descriptions?.[p.id]?.connections?.some(x=>x.type==='character'&&x.id===id)).map(p=>({type:'persona',id:p.id}));
        const linkedSection=el('section','folio-people-link-section');
        linkedSection.append(sectionHeader(pt(isPersona?'linkedCharacters':'linkedPersonas'),'link'));
        const linkedRows=el('div','folio-people-link-rows');
        for(const connection of existing){
            const person=connection.type==='character'?chars.find(ch=>ch.avatar===connection.id):connection.type==='persona'?people.find(p=>p.id===connection.id):(c().groups??[]).find(g=>g.id===connection.id);
            const name=person?.name??connection.id;
            const row=el('div','folio-people-link-row');
            if(connection.type==='character'||connection.type==='persona'){
                const img=el('img');img.loading='lazy';img.alt='';
                img.src=connection.type==='character'?(c().getThumbnailUrl?.('avatar',connection.id)??'/thumbnail?type=avatar&file='+encodeURIComponent(connection.id)):core.personaPortrait(connection.id,c(),'low');
                row.append(img);
            }else row.append(icon('user-group'));
            const title=el('span','folio-people-link-name',name);
            const unlink=iconButton(pt('unlink')+': '+name,'link-slash',async()=>{
                let ok;
                if(isPersona)ok=await saveSimple('connections',existing.filter(v=>!(v.id===connection.id&&v.type===connection.type)));
                else ok=await run(()=>core.withPersonLock('persona',connection.id,async()=>{
                    const target=await core.readPerson('persona',connection.id);
                    await core.savePerson('persona',connection.id,target,{connections:target.connections.filter(x=>!(x.type==='character'&&x.id===id))});
                }));
                if(ok){parent.replaceChildren();renderConnections(parent);}
            },'folio-people-icon');
            row.append(title,unlink);linkedRows.append(row);
        }
        if(!existing.length)linkedRows.append(el('p','folio-people-hint',pt(isPersona?'noConnections':'none')));
        linkedSection.append(linkedRows);parent.append(linkedSection);
        const addSection=el('section','folio-people-link-section');
        if(typeof power?.persona_allow_multi_connections==='boolean'){
            const multi=el('input');multi.type='checkbox';multi.checked=power.persona_allow_multi_connections;
            const line=el('label','checkbox_label folio-people-multi-connection');line.append(multi,el('span','',pt('persona_allow_multi_connections')));
            multi.addEventListener('change',async()=>{
                const next=multi.checked;
                if(!await run(()=>core.saveMultiPersonaConnection(next)))multi.checked=!!c().powerUserSettings?.persona_allow_multi_connections;
            });
            parent.append(line);
        }
        addSection.append(sectionHeader(pt(isPersona?'chooseCharacter':'choosePersona'),'user-plus'));
        const candidates=(isPersona?chars.map(ch=>({id:ch.avatar,name:String(ch.name??ch.avatar),type:'character'})):people.map(p=>({...p,type:'persona'})))
            .filter(p=>p.id&&!existing.some(x=>x.type===p.type&&x.id===p.id)).sort((a,b)=>a.name.localeCompare(b.name));
        const search=el('input','text_pole folio-people-connection-search');search.type='search';search.placeholder=pt(isPersona?'findCharacter':'findPersona');search.setAttribute('aria-label',search.placeholder);
        const picker=select([['',pt(isPersona?'chooseCharacter':'choosePersona')]],'');picker.setAttribute('aria-label',pt(isPersona?'chooseCharacter':'choosePersona'));
        const add=iconButton(pt('connect'),'link',async()=>{
            const value=picker.value;if(!value||!candidates.some(p=>p.id===value))return;
            const livePower=c().powerUserSettings;
            if(isPersona){
                if(!livePower.persona_allow_multi_connections&&Object.entries(livePower.persona_descriptions??{}).some(([pid,p])=>pid!==id&&p.connections?.some(x=>x.type==='character'&&x.id===value))){markError(new Error('error.connection'));return;}
                if(await saveSimple('connections',[...existing,{type:'character',id:value}])){parent.replaceChildren();renderConnections(parent);}
            }else{
                if(!livePower.persona_allow_multi_connections&&Object.entries(livePower.persona_descriptions??{}).some(([pid,p])=>pid!==value&&p.connections?.some(x=>x.type==='character'&&x.id===id))){markError(new Error('error.connection'));return;}
                if(await run(()=>core.withPersonLock('persona',value,async()=>{
                    const target=await core.readPerson('persona',value);
                    if(!target.connections.some(x=>x.type==='character'&&x.id===id))await core.savePerson('persona',value,target,{connections:[...target.connections,{type:'character',id}]});
                }))){parent.replaceChildren();renderConnections(parent);}
            }
        },'folio-people-secondary',true);
        function filter(){
            const value=picker.value,q=search.value.trim().toLocaleLowerCase(),found=candidates.filter(p=>!q||p.name.toLocaleLowerCase().includes(q));
            picker.replaceChildren();
            for(const [key,name]of [['',pt(found.length?(isPersona?'chooseCharacter':'choosePersona'):'noMatches')],...found.map(p=>[p.id,p.name])]){
                const o=el('option','',name);o.value=key;picker.append(o);
            }
            picker.value=found.some(p=>p.id===value)?value:'';add.disabled=!picker.value;
        }
        picker.addEventListener('change',()=>add.disabled=!picker.value);search.addEventListener('input',filter);filter();
        const line=el('div','folio-people-link-picker');line.append(picker,add);addSection.append(search,line);parent.append(addSection);
    }
    function buildTags(){
        const d=el('section','folio-people-inline-section folio-people-tag-section'),tagBody=el('div','folio-people-inline-body');
        const head=sectionHeader(pt('tags'),'tags');
        const toggle=iconButton(pt('addTag'),'plus',()=>{pickerOpen=!pickerOpen;paint();if(pickerOpen)row.querySelector('input,select')?.focus({preventScroll:true});},'folio-people-icon folio-people-tag-toggle');
        head.append(toggle);d.append(head,tagBody);
        let pickerOpen=false;
        const tags=c().tags??[];tagSelection=kind==='persona'?core.getPersonaTags(id):[...(c().tagMap?.[id]??[])].map(String);
        const row=el('div','folio-people-tags');
        function paint(){
            row.replaceChildren();toggle.setAttribute('aria-expanded',String(pickerOpen));toggle.firstChild.className='fa-solid fa-'+(pickerOpen?'minus':'plus');
            const chips=el('div','folio-people-tag-chips');
            for(const key of tagSelection){
                const name=kind==='persona'?key:tags.find(t=>String(t.id)===key)?.name??key;
                const chip=el('span','folio-people-tag-chip');
                chip.append(el('span','',name),iconButton(pt('remove')+': '+name,'xmark',()=>void changeTags(tagSelection.filter(k=>k!==key)),'folio-people-icon'));
                chips.append(chip);
            }
            if(chips.childElementCount)row.append(chips);
            tagBody.hidden=!chips.childElementCount&&!pickerOpen;
            if(!pickerOpen)return;
            if(kind==='persona'){
                const picker=el('div','folio-people-tag-picker');
                const input=el('input','text_pole');input.type='text';input.maxLength=80;input.placeholder=pt('tagPlaceholder');input.setAttribute('aria-label',pt('addTag'));input.autocomplete='off';
                const options=el('datalist');options.id='folio-persona-tag-options';
                for(const tag of core.getAvailablePersonaTags(c(),true).filter(t=>!tagSelection.some(x=>core.personaTagKey(x)===t.id))){
                    const option=el('option');option.value=tag.name;options.append(option);
                }
                input.setAttribute('list',options.id);
                const add=async()=>{
                    const name=input.value.trim();
                    if(!name||tagSelection.some(x=>core.personaTagKey(x)===core.personaTagKey(name)))return;
                    await changeTags([...tagSelection,name]);
                };
                input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();void add();}});
                picker.append(input,options,iconButton(pt('addTag'),'check',()=>void add(),'folio-people-icon'));
                row.append(picker);
            }else{
                const s=select([['',pt('add')],...tags.filter(t=>!tagSelection.includes(String(t.id))).map(t=>[String(t.id),t.name])],'');
                s.addEventListener('change',()=>{if(s.value)void changeTags([...tagSelection,s.value]);});row.append(s);
            }
        }
        function changeTags(next){
            if(closed||busy||avatarInvalidated)return;
            const clean=kind==='persona'?core.normalizePersonaTags(next):next;
            try{
                if(kind==='persona')core.savePersonaTags(id,tagSelection,clean);
                else core.saveTags(id,tagSelection,clean);
                tagSelection=clean;refresh();paint();
                setStatus(pt('saved'));
            }catch(error){markError(error);}
        }
        paint();tagBody.append(row);return d;
    }
    function buildGreetings(){
        const d=el('div','folio-people-greeting-line'),g=el('div');
        function paint(){
            for(const key of [...editors.keys()])if(key.startsWith('greeting:'))editors.delete(key);
            g.replaceChildren();
            initial.alternate_greetings.forEach((_,i)=>{
                const field=textField('greeting:'+i,pt('first_mes')+' '+(i+2),5);
                field.append(button(pt('remove'),async()=>{if(!await flush())return;
                    if(!window.confirm(pt('remove')+'?'))return;
                    if(await saveSimple('alternate_greetings',initial.alternate_greetings.filter((_,j)=>j!==i)))paint();
                }));g.append(field);
            });
            g.append(button('+ '+pt('add'),async()=>{if(await flush()&&await saveSimple('alternate_greetings',[...initial.alternate_greetings,'']))paint();}));
        }
        d.append(iconButton(pt('alternate_greetings')+' ('+initial.alternate_greetings.length+')','comments',()=>void openSub(pt('alternate_greetings'),content=>{content.append(g);paint();},{translationView:true,restore:()=>{g.replaceChildren();d.querySelector('span').textContent=pt('alternate_greetings')+' ('+initial.alternate_greetings.length+')';}}),'folio-people-secondary',true));
        return d;
    }
    try{
        // The portrait and shelf name are available immediately. Source and
        // saved translation reads run independently, without hiding the editor.
        const top=el('div','folio-people-top'),photoWrap=el('div','folio-people-photo'),file=el('input');
        file.type='file';file.accept='image/*';file.hidden=true;
        const importFile=el('input');importFile.type='file';importFile.accept=kind==='char'?core.CHARACTER_IMPORT_ACCEPT:'.json';importFile.hidden=true;
        photoWrap.append(importFile);
        importFile.addEventListener('change',async()=>{
            const selected=importFile.files?.[0];importFile.value='';
            if(!selected||closed||busy)return;
            if(!window.confirm(pt(kind==='char'?'replaceCardConfirm':'personaRestoreConfirm')))return;
            if(!await flush()||closed)return;
            let applied=false;
            const ok=await run(async()=>{
                try{if(kind==='char')await core.replaceCharacter(id,selected);else await core.restorePersonas(selected);}
                catch(error){applied=!!error?.applied;throw error;}
            });
            if(ok||applied){
                const version=kind==='char'?String(Date.now()):portraitVersion;
                refresh(kind==='char'?{portraitVersion:version}:{});
                close(true);
                if(ok)await openPeopleEditor({kind,id,refresh,portraitVersion:version,fontScale,corner,debug});
                else bulkNotice(pt('error.cardApplied'),'warning');
            }
        });
        portrait=el('img');portrait.alt='';portrait.decoding='async';
        portrait.src=bustOriginal(nativeOriginal());photoWrap.append(portrait,file);
        const previewName=kind==='char'?c().characters?.find(ch=>ch.avatar===id)?.name:c().powerUserSettings?.personas?.[id];
        const previewIdentity=el('div','folio-people-identity');previewIdentity.append(el('strong','',String(previewName??'')));
        top.append(photoWrap,previewIdentity);body.append(top);
        let outcome=null;
        const startupRecords=autoViewPending?records().then(()=>outcome={ok:true},error=>outcome={ok:false,error}):null;
        const personaActive=kind==='persona'?core.activePersona().catch(()=>''):Promise.resolve('');
        initial=await core.readPersonForEditor(kind,id,{signal:startupController.signal});
        if(closed)return false;
        function chooseInitialMode(){
            return core.translationSettings().auto||['description',...(kind==='char'?['first_mes']:[])].some(key=>validRecord(key))?'translated':'original';
        }
        if(outcome?.ok&&autoViewPending)mode=chooseInitialMode();
        portrait.addEventListener('error',()=>{
            const original=bustOriginal(nativeOriginal());
            if(portrait.getAttribute('src')!==original)portrait.src=original;
        });
        file.addEventListener('change',async()=>{
            const selected=file.files?.[0];
            if(selected&&await run(()=>core.replaceAvatar(kind,id,selected))){
                originalBust=String(Date.now());
                // Replacing the base image does not change a separately
                // chosen representative. Both surfaces use the new base URL.
                portrait.src=avatarState?.list?representativeImage(avatarState):bustOriginal(nativeOriginal());
                refresh({portraitVersion:originalBust});
                if(avatarContent?.isConnected)paintAvatarLibrary(avatarContent);
            }
            file.value='';
        });
        const identity=el('div','folio-people-identity');
        nameDisplay=button(initial.name,beginNameEdit,'folio-people-name-display');nameDisplay.title=pt('rename');nameDisplay.setAttribute('aria-label',pt('rename')+': '+initial.name);
        nameEditor=el('div','folio-people-name-editor');nameEditor.hidden=true;
        nameInput=el('input','text_pole folio-people-name');nameInput.value=initial.name;nameInput.setAttribute('aria-label',pt('name'));
        const nameSave=iconButton(pt('save'),'check',()=>void saveName(),'folio-people-icon');
        nameInput.addEventListener('keydown',event=>{
            if(event.key==='Enter'){event.preventDefault();void saveName();}
            else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();stopNameEdit();nameDisplay.focus({preventScroll:true});}
        });
        nameEditor.append(nameInput,nameSave);identity.append(nameDisplay,nameEditor);
        const toolbar=el('div','folio-people-person-toolbar');
        menu=el('details','folio-people-menu');
        const menuToggle=el('summary','folio-people-menu-toggle');menuToggle.append(icon('gear'));menuToggle.title=pt('additional');menuToggle.setAttribute('aria-label',pt('additional'));menuToggle.setAttribute('aria-haspopup','menu');menuToggle.setAttribute('aria-expanded','false');
        const actions=el('div','folio-people-menu-list');actions.setAttribute('role','menu');menu.append(menuToggle,actions);menu.addEventListener('toggle',()=>menuToggle.setAttribute('aria-expanded',String(menu.open)));
        overlay.addEventListener('pointerdown',event=>{if(menu.open&&!menu.contains(event.target))menu.open=false;});
        overlay.addEventListener('keydown',event=>{if(!menu.open||!menu.contains(event.target))return;const items=[...actions.querySelectorAll('button:not(:disabled)')];if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)&&items.length){event.preventDefault();let i=items.indexOf(document.activeElement);if(event.key==='Home')i=0;else if(event.key==='End')i=items.length-1;else if(event.key==='ArrowDown')i=(i+1)%items.length;else i=i<=0?items.length-1:i-1;items[i].focus();}});
        const commonItems=[
            menuItem('rename','pen',beginNameEdit),
            menuItem('photo','image',()=>file.click())
        ];
        const active=await personaActive;
        if(closed)return false;
        if(kind==='persona'&&active===id){
            const inUse=el('span','folio-people-active');inUse.append(icon('circle-check'),el('span','',pt('active')));identity.append(inUse);inUse.classList.add('folio-people-active-label');
        }
        // The welcome shelf is not a chat editor. Explicit persona activation
        // stays in the shelf card's context menu, not in the profile header.
        avatarTarget=multiAvatarTarget(kind,id);
        if(avatarTarget){
            avatarButton=iconButton(pt('avatarImages'),'images',openAvatarLibrary,'folio-people-secondary folio-avatar-open',true);
            avatarButton.append(el('span','folio-avatar-count'));
            toolbar.append(avatarButton);
        }
        toolbar.append(menu);identity.append(toolbar);previewIdentity.replaceWith(identity);if(tokenSummary)body.append(tokenSummary);
        if(avatarTarget)void syncAvatarLibrary();
        actions.append(...commonItems);
        const openLore=()=>openSub(pt('world'),content=>loreControl(content,kind==='char'?'world':'lorebook'),{variant:'lore'});
        const loreButton=iconButton(pt('linkedBooks'),'book-open',openLore,'folio-people-secondary folio-people-lore-open',true);
        loreCountNode=el('span','folio-people-lore-count');loreButton.append(loreCountNode,icon('chevron-right'));
        body.append(loreButton);
        if(kind==='char'){loreCountNode.textContent='–';void core.readAdditionalLorebooks(id).then(books=>{if(!closed&&!sub?.panel.classList.contains('is-lore')){extraLore=books;paintLoreCount();}}).catch(()=>{});}
        else paintLoreCount();
        body.append(buildTags());
        if(kind==='char'){
            actions.append(
                menuItem('advanced','sliders',()=>openSub(pt('advanced'),content=>{
                    for(const k of core.CHAR_FIELDS.filter(k=>!['description','first_mes','creator_notes'].includes(k)))content.append(textField(k,pt(k),3));
                    content.append(textField('depth_prompt',pt('depth_prompt'),3));simpleInput(content,'depth',pt('depth'),'number');simpleSelect(content,'role',pt('role'),[['system',pt('system')],['user',pt('user')],['assistant',pt('assistant')]]);
                },{translationView:true,variant:'advanced'}),{opens:true}),
                menuItem('world','book-open',openLore,{opens:true}),
                menuItem('connected','user-group',()=>openSub(pt('connected'),renderConnections),{opens:true}),
                menuItem('export','file-export',()=>openSub(pt('export'),content=>{
                    const choices=el('div','folio-people-export-options');for(const format of ['png','json'])choices.append(iconButton(format.toUpperCase(),format==='png'?'file-image':'file-code',()=>void run(()=>core.exportCharacter(id,format)),'folio-people-secondary',true));content.append(choices);
                }),{opens:true}),
                menuItem('replaceCard','file-import',()=>importFile.click()),
                menuItem('duplicate','clone',async()=>{if(await flush()&&await run(()=>core.duplicateCharacter(id)))refresh();}),
                menuItem('convert','user',async()=>{if(await flush()&&await run(()=>core.convertCharacter(id)))refresh();}),
                menuItem('delete','trash-can',async()=>{if(!await flush()||!window.confirm(pt('deleteCharacterConfirm')))return;if(await run(async()=>{if(!await core.deleteCharacter(id))throw new Error('error.request');})){refresh();close(true);}},{danger:true})
            );
        }else{
            if(active===id&&c().getCurrentChatId?.()&&c().chat?.length)actions.append(menuItem('syncName','arrows-rotate',async()=>{if(await flush())await run(()=>core.syncPersonaName(id));}));
            actions.append(menuItem('world','book-open',openLore,{opens:true}),
                menuItem('personaBackup','file-export',async()=>{if(await flush())await run(()=>core.exportPersonas());}),
                menuItem('personaRestore','file-import',()=>importFile.click()),
                menuItem('duplicate','clone',async()=>{if(await flush()&&await run(async()=>{if(!await core.duplicatePersona(id))throw new Error('error.request');}))refresh();}),
                menuItem('delete','trash-can',async()=>{if(!await flush()||!window.confirm(pt('deleteConfirm')))return;if(await run(async()=>{if(String(await core.deletePersona(id))!=='true')throw new Error('error.request');})){refresh();close(true);}},{danger:true})
            );
        }
        const mainField=textField('description',pt(kind==='char'?'description':'personaDescription'),10);
        modeButton=iconButton(pt('translated'),'language',()=>void changeMode(mode==='original'?'translated':'original'),'folio-people-mode-button',true);
        updateModeButton();editors.get('description').bar.insertBefore(modeButton,editors.get('description').translate);
        body.append(mainField);
        if(kind==='char')body.append(textField('first_mes',pt('first_mes'),7),buildGreetings());
        else{
            const pos=el('section','folio-people-position');
            const posHeader=el('div','folio-people-position-heading');
            const posTitle=el('strong','',pt('position'));
            const helpBody=el('div','folio-people-position-explanation');
            helpBody.id='folio-position-help-'+(++settingsHelpSequence);helpBody.hidden=true;
            for(const key of ['positionHelp','positionHelpDefault','positionHelpNote','positionHelpDepth','positionHelpNone'])helpBody.append(el('p','',pt(key)));
            const helpToggle=iconButton(pt('positionHelpLabel'),'circle-info',()=>{
                helpBody.hidden=!helpBody.hidden;
                helpToggle.setAttribute('aria-expanded',String(!helpBody.hidden));
            },'folio-people-icon folio-people-position-info');
            helpToggle.setAttribute('aria-controls',helpBody.id);
            helpToggle.setAttribute('aria-expanded','false');
            posHeader.append(posTitle,helpToggle);
            const s=select(positionOptions(),initial.position===1?0:initial.position);s.setAttribute('aria-label',pt('position'));
            s.addEventListener('change',async()=>{if(!await saveSimple('position',Number(s.value)))s.value=String(initial.position===1?0:initial.position);updateDepth();});
            const depth=el('div','folio-people-depth');const depthInput=simpleInput(depth,'depth',pt('depth'),'number');depthInput.min='0';depthInput.max='9999';depthInput.step='1';simpleSelect(depth,'role',pt('role'),[[0,pt('system')],[1,pt('user')],[2,pt('assistant')]],Number);
            const updateDepth=()=>depth.hidden=Number(s.value)!==4;
            posHeader.prepend(icon('sliders'));pos.append(posHeader,s,helpBody,depth);updateDepth();
            const connect=el('section','folio-people-inline-section folio-people-connection-section');
            const connectHead=sectionHeader(pt('connections'),'link');connect.append(connectHead);
            const line=el('div','folio-people-connection-actions'),linked=el('div','folio-people-connected-preview');
            const def=iconButton(pt('default'),'crown',async()=>{if(await saveSimple('default',!initial.default))paintConnections();},'folio-people-icon');
            const character=iconButton(pt('characterLink'),'user-group',()=>void openSub(pt('connections'),renderConnections,{restore:paintConnections}),'folio-people-secondary',true);
            const count=el('span','folio-people-link-count');character.append(count,icon('chevron-right'));
            character.classList.add('folio-people-link-open');def.classList.add('folio-people-default-toggle');
            function paintConnections(){
                def.setAttribute('aria-pressed',String(initial.default));def.title=pt('default')+(initial.default?' ✓':'');
                count.textContent=String(initial.connections.length);
                linked.replaceChildren();
                for(const item of initial.connections){
                    const person=item.type==='character'?(c().characters??[]).find(x=>x.avatar===item.id):null;
                    const group=item.type==='group'?(c().groups??[]).find(x=>x.id===item.id):null;
                    const chip=el('button','folio-people-linked-chip');chip.type='button';chip.addEventListener('click',()=>void openSub(pt('connections'),renderConnections,{restore:paintConnections}));
                    if(person){const image=el('img');image.src=c().getThumbnailUrl?.('avatar',person.avatar)??'/thumbnail?type=avatar&file='+encodeURIComponent(person.avatar);image.alt='';chip.append(image);}
                    else chip.append(icon('user-group'));
                    chip.append(el('span','',person?.name??group?.name??item.id));linked.append(chip);
                }
                linked.hidden=initial.connections.length===0;
            }
            paintNativeConnections=paintConnections;
            line.append(def,character);connectHead.append(line);connect.append(linked);paintConnections();body.append(pos,connect);
        }
        const bottom=el('footer','folio-people-bottom');bottom.append(status,iconButton(pt('save'),'check',()=>void flush(),'folio-people-secondary',true));panel.append(bottom);
        body.scrollTop=0;void refreshTokenCounts();
        function applyInitialView(result){
            if(closed||!autoViewPending)return;
            autoViewPending=false;
            if(busy||isDirty()||sub)return;
            if(!result.ok){markError(result.error);return;}
            const next=chooseInitialMode();
            if(next!==mode){
                mode=next;updateModeButton();
                for(const field of editors.values())paintField(field);
            }
            setStatus(pt('saved'));
            if(mode==='translated'&&core.translationSettings().auto)void autoTranslate();
        }
        if(outcome&&autoViewPending)applyInitialView(outcome);
        else if(startupRecords&&autoViewPending){
            setStatus(pt('translationLoading'));
            void startupRecords.then(applyInitialView);
        }else setStatus(pt('saved'));
        return true;
    }catch(error){startupController.abort();if(!closed)markError(error);return false;}
}

