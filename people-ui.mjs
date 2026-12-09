import * as core from './people-core.mjs';
const words={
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
 'description':['캐릭터 설명','Character description'],'personaDescription':['페르소나 설명','Persona description'],
 'first_mes':['첫 번째 메시지','First message'],'alternate_greetings':['대체 첫 번째 메시지','Alternate greetings'],
 'personality':['성격','Personality'],'scenario':['시나리오','Scenario'],'mes_example':['대화 예시','Dialogue examples'],
 'system_prompt':['시스템 프롬프트','System prompt'],'post_history_instructions':['대화 기록 이후 지침','Post-history instructions'],
 'creator_notes':['제작자 메모','Creator notes'],'depth_prompt':['캐릭터 깊이 프롬프트','Character depth prompt'],
 'advanced':['고급 정의','Advanced definition'],'world':['로어북 연결','Lorebook connection'],'none':['없음','None'],
 'connected':['연결된 페르소나','Connected personas'],'connections':['연결 설정','Connections'],'connect':['연결','Connect'],
 'tags':['태그','Tags'],'original':['원문','Original'],'translated':['번역','Translation'],'translate':['번역하기','Translate'],
 'reflect':['원문에 반영','Apply to original'],'expand':['크게 편집','Expand editor'],'save':['저장','Save'],'close':['닫기','Close'],
 'loading':['불러오는 중…','Loading…'],'saving':['저장 중…','Saving…'],'saved':['저장됨','Saved'],
 'translating':['번역 중…','Translating…'],'missing':['번역문 없음 · 원문 표시','No translation · showing original'],
 'stale':['원문이 변경됐어. 다시 번역해 주세요.','Original changed. Translate again.'],
 'pending':['원문에 미반영된 번역문','Translation not yet applied to original'],
 'syncFailed':['원문은 저장됐지만 번역 동기화에 실패했습니다.','Original saved; translation sync failed.'],
 'discard':['저장되지 않은 수정 내용을 버릴까요?','Discard unsaved edits?'],
 'replaceTranslation':['편집한 번역문을 새 번역으로 교체할까요?','Replace the edited translation?'],
 'add':['추가','Add'],'remove':['삭제','Remove'],'duplicate':['복사','Duplicate'],'delete':['삭제','Delete'],
 'export':['내보내기','Export'],'convert':['페르소나로 변환','Convert to persona'],
 'apply':['이 페르소나 사용','Use this persona'],'active':['사용 중','In use'],'default':['기본 페르소나','Default persona'],
 'position':['삽입 위치','Prompt position'],'positionHelp':['페르소나 설명을 AI에게 전달할 프롬프트의 어느 위치에 넣을지 정합니다. 특별한 이유가 없다면 기본 프롬프트를 사용하면 됩니다.','Choose where the persona description is inserted into the AI prompt. The default prompt is recommended for normal use.'],'positionHelpDefault':['기본 프롬프트: 이야기 문자열 / 프롬프트 관리자에 포함합니다.','Default prompt: included in the story string / prompt manager.'],'positionHelpNote':['작가 노트: 작가 노트 위나 아래에 넣습니다.','Author’s note: insert above or below the author’s note.'],'positionHelpDepth':['채팅 깊이: 최근 메시지 기준으로 지정한 위치와 역할에 넣습니다.','Chat depth: insert at the chosen distance from recent messages and with the chosen role.'],'positionHelpNone':['삽입 안 함: AI에게 페르소나 설명을 전달하지 않습니다.','Do not insert: the persona description is not sent to the AI.'],'positionHelpLabel':['삽입 위치 안내','About prompt position'],'depth':['깊이','Depth'],'role':['역할','Role'],
 'inPrompt':['기본 프롬프트','Default prompt'],'topAN':['작가 노트 위','Top of author note'],
 'bottomAN':['작가 노트 아래','Bottom of author note'],'atDepth':['지정한 깊이','At depth'],'notInPrompt':['삽입 안 함','Do not insert'],
 'system':['시스템','System'],'user':['사용자','User'],'assistant':['어시스턴트','Assistant'],
 'translationSettings':['캐릭터 및 페르소나 번역','Character and persona translation'],
 'show':['번역문 기본 표시','Show translation by default'],'auto':['번역문이 없으면 관리창에서 자동 번역','Translate missing text when opening translated view'],
 'forward':['원문 수정 시 번역문 자동 갱신','Original edits update translation automatically'],
 'sync':['번역문 수정 시 원문 자동 반영','Translation edits update original automatically'],
 'translationHelp':['번역 버튼은 저장된 번역문을 표시하고, 없으면 즉시 번역합니다. 원문 자동 반영을 끄면 번역문만 저장되며, 원문에 반영 버튼으로 적용할 수 있습니다.','Translation shows cached text or translates immediately. With automatic original updates off, edits are saved as translations and can be applied manually.'],
 'prompt':['번역 프롬프트 (문체·용어 지침)','Translation prompt (style and terminology)'],'resetPrompt':['기본 프롬프트 복원','Restore default prompt'],'tokens':['AI 출력 토큰','AI output tokens'],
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
 'error.structure':['번역 중 매크로 또는 문서 구조가 변경되어 원문을 유지했습니다.','Macros or document structure changed. Original preserved.'],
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
export function closePeopleEditor(force=false){
    if(!current)return true;
    return current.close(force);
}
export function installPeopleSettings(container){
    const common=container.querySelector('.folio-settings-callout-body');
    if(!common||common.querySelector('[data-folio-people-settings]'))return;
    const [translation,body]=disclosure(pt('translationSettings'));translation.dataset.folioPeopleSettings='true';
    const [persona,pbody]=disclosure(pt('personaSettings'));
    const settings=()=>core.translationSettings();
    const update=(key,value)=>{
        const root=c().extensionSettings.characterFolio??={};
        (root.peopleTranslation??={})[key]=value;c().saveSettingsDebounced?.();
    };
    function check(parent,key,value,handler){
        const input=el('input');input.type='checkbox';input.checked=!!value;
        const l=el('label','checkbox_label');l.append(input,el('span','',pt(key)));parent.append(l);
        input.addEventListener('change',()=>handler(input.checked));return input;
    }
    body.append(el('p','folio-people-settings-help',pt('translationHelp')));
    for(const key of ['show','auto','forward','sync']){
        const input=check(body,key,settings()[key],v=>update(key,v));input.dataset.folioTranslation=key;
    }
    for(const key of ['source','target']){
        const s=select(core.LANGUAGE_OPTIONS,settings()[key]);s.dataset.folioTranslation=key;body.append(label(pt(key),s));s.addEventListener('change',()=>update(key,s.value));
    }
    const provider=select([['google',pt('google')],['profile',pt('profile')]],settings().provider);
    const profile=select([['',pt('chooseProfile')]],'');
    provider.dataset.folioTranslation='provider';profile.dataset.folioTranslation='profile';
    const profileLabel=label(pt('profile'),profile);
    const tokenInput=el('input','text_pole');tokenInput.type='number';tokenInput.min='512';tokenInput.max='32000';tokenInput.step='512';tokenInput.value=String(settings().tokens);tokenInput.dataset.folioTranslation='tokens';
    const tokenLabel=label(pt('tokens'),tokenInput);
    tokenInput.addEventListener('change',()=>{const n=Math.max(512,Math.min(32000,Math.trunc(Number(tokenInput.value)||8192)));tokenInput.value=String(n);update('tokens',n);});
    const promptInput=el('textarea','text_pole folio-people-prompt-input');promptInput.rows=5;promptInput.value=settings().prompt;promptInput.dataset.folioTranslation='prompt';
    promptInput.addEventListener('change',()=>update('prompt',promptInput.value));
    const promptLabel=label(pt('prompt'),promptInput);
    const reset=button(pt('resetPrompt'),()=>{promptInput.value=core.DEFAULT_PEOPLE_STYLE;update('prompt',promptInput.value);},'folio-people-secondary');
    function profiles(){
        profile.replaceChildren();
        let list=[];try{list=c().ConnectionManagerRequestService?.getSupportedProfiles?.()??[];}catch{}
        for(const [value,name]of [['',pt('chooseProfile')],...list.map(p=>[p.id,p.name??p.id])]){const o=el('option','',name);o.value=value;profile.append(o);}
        profile.value=settings().profile;
        const hidden=provider.value!=='profile';for(const node of [profileLabel,tokenLabel,promptLabel,reset])node.hidden=hidden;
    }
    body.append(label(pt('provider'),provider),profileLabel,tokenLabel,promptLabel,reset);
    provider.addEventListener('change',()=>{update('provider',provider.value);profiles();});
    profile.addEventListener('focus',profiles);profile.addEventListener('change',()=>update('profile',profile.value));
    translation.addEventListener('toggle',()=>{if(translation.open)profiles();});profiles();
    for(const key of ['persona_show_notifications','persona_allow_multi_connections','persona_auto_lock']){
        const power=c().powerUserSettings;
        if(!power||!own(power,key))continue;
        check(pbody,key,power[key],v=>{
            const native=document.getElementById(key);
            if(native instanceof HTMLInputElement){native.checked=v;native.dispatchEvent(new Event('change',{bubbles:true}));}
            else{power[key]=v;c().saveSettingsDebounced?.();}
        });
    }
    common.append(translation,persona);
}
export async function openPeopleEditor({kind,id,refresh=()=>{},fontScale=100,corner='round',debug=()=>{}}){
    if(current&&!current.close(false))return false;
    const overlay=el('dialog','folio-people-overlay');overlay.dataset.cornerStyle=corner;overlay.style.fontSize=Math.round(fontScale*1.1)+'%';
    overlay.setAttribute('aria-label',pt(kind==='char'?'char':'persona'));
    const panel=el('section','folio-people-panel');panel.tabIndex=-1;
    const viewport=window.visualViewport;
    const syncViewport=()=>{
        overlay.style.setProperty('--folio-vtop',(viewport?.offsetTop??0)+'px');
        overlay.style.setProperty('--folio-vleft',(viewport?.offsetLeft??0)+'px');
        overlay.style.setProperty('--folio-vwidth',(viewport?.width??window.innerWidth)+'px');
        overlay.style.setProperty('--folio-vheight',(viewport?.height??window.innerHeight)+'px');
        if(sub?.dialog)for(const name of ['--folio-vtop','--folio-vleft','--folio-vwidth','--folio-vheight'])sub.dialog.style.setProperty(name,overlay.style.getPropertyValue(name));
    };
    const removeViewportListeners=()=>{
        window.removeEventListener('resize',syncViewport);
        viewport?.removeEventListener('resize',syncViewport);
        viewport?.removeEventListener('scroll',syncViewport);
    };
    const header=el('header','folio-people-header'),heading=el('h2','',pt(kind==='char'?'char':'persona')),body=el('div','folio-people-body'),status=el('div','folio-people-status',pt('loading'));
    status.setAttribute('role','status');
    let closed=false,busy=false,initial=null,translationFile=null,mode=core.translationSettings().show?'translated':'original';
    let controller=new AbortController(),editors=new Map(),nameInput=null,nameDisplay=null,nameEditor=null,tagSelection=[],dirtyTags=false,sub=null,menu=null;
    let explicitTranslationMode=false;
    const focused=document.activeElement;
    const setStatus=(message,error=false)=>{if(closed)return;for(const node of [status,sub?.status].filter(Boolean)){node.textContent=message;node.classList.toggle('is-error',error);}};
    const markError=error=>{setStatus(safeError(error),true);debug('people.operation.failed',{kind},'warning');};
    const isDirty=()=>[...editors.values()].some(f=>f.input.value!==f.baseline)||!!(nameInput&&initial&&nameInput.value!==initial.name)||dirtyTags;
    const close=force=>{
        if(closed)return true;
        if(!force&&(busy||(isDirty()&&!window.confirm(pt('discard')))))return false;
        closed=true;controller.abort();closeSub(true);removeViewportListeners();if(overlay.open)overlay.close();overlay.remove();if(current?.close===close)current=null;if(focused?.isConnected)focused.focus({preventScroll:true});
        return true;
    };
    const closeButton=iconButton(pt('close'),'xmark',()=>close(false),'folio-people-close folio-people-icon');
    header.append(heading,closeButton);panel.append(header,body,status);overlay.append(panel);document.body.append(overlay);
    current={close};
    // Native modal top layer, like ST's own Popup. Independent of transformed
    // chat/body containers and their z-index; keyboard and resize safe.
    syncViewport();
    window.addEventListener('resize',syncViewport);
    viewport?.addEventListener('resize',syncViewport);
    viewport?.addEventListener('scroll',syncViewport);
    overlay.addEventListener('cancel',event=>{event.preventDefault();close(false);});
    try{overlay.showModal();}catch(error){close(true);debug('people.modal.failed',{kind},'warning');return false;}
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
    const currentSource=key=>key.startsWith('greeting:')?String(initial.alternate_greetings[Number(key.slice(9))]??''):String(initial[key]??'');
    const patchFor=(key,text)=>key.startsWith('greeting:')?{alternate_greetings:initial.alternate_greetings.map((x,i)=>i===Number(key.slice(9))?text:x)}:{[key]:text};
    async function records(){return translationFile??=await core.loadTranslations(kind,id);}
    async function recordField(key,record){
        const before=await records(),next=copy(before);next.fields[key]=record;
        translationFile=await core.writeTranslations(next,before);
    }
    function validRecord(key){
        const rec=translationFile?.fields?.[key],cfg=core.translationSettings();
        return rec&&rec.source===currentSource(key)&&rec.sourceLanguage===cfg.source&&rec.targetLanguage===cfg.target?rec:null;
    }
    async function run(work){
        if(closed||busy)return false;
        busy=true;panel.setAttribute('aria-busy','true');setStatus(pt('saving'));
        // Lock user inputs during a transaction. Do not let an in-flight result
        // overwrite text typed after the transaction started.
        const controls=[...panel.querySelectorAll('button,input,textarea,select'),...(sub?[...sub.panel.querySelectorAll('button,input,textarea,select')]:[])].filter(x=>x!==closeButton);
        const states=controls.map(x=>x.disabled);controls.forEach(x=>x.disabled=true);
        try{await core.withPersonLock(kind,id,async()=>{if(closed)throw new Error('error.cancelled');await work();});if(!closed)setStatus(pt('saved'));return true;}
        catch(error){markError(error);return false;}
        finally{busy=false;if(!closed){panel.removeAttribute('aria-busy');controls.forEach((x,i)=>{if(x.isConnected)x.disabled=states[i];});}}
    }
    async function commitSource(key,text){
        const previous=currentSource(key),record=translationFile?.fields?.[key];
        if(previous===text)return;
        initial=await core.savePerson(kind,id,initial,patchFor(key,text));
        refresh();
        const cfg=core.translationSettings();
        if(cfg.forward&&record&&record.source===previous&&!record.pending&&record.sourceLanguage===cfg.source&&record.targetLanguage===cfg.target){
            try{
                if(closed)throw new Error('error.cancelled');
                const translated=await core.translateChanged(record.text,previous,text,cfg.target,cfg,controller.signal);
                await recordField(key,{...record,source:text,text:translated,baseline:translated,pending:false});
            }catch(error){setStatus(pt('syncFailed'),true);debug('people.translation.sync.failed',{kind},'warning');throw error;}
        }
    }
    async function translateField(key){
        const source=currentSource(key),cfg=core.translationSettings();
        const before=await records(),existing=before.fields[key];
        if(existing?.pending&&!window.confirm(pt('replaceTranslation')))return;
        setStatus(pt('translating'));
        const text=source.trim()?await core.translateText(source,cfg.target,cfg,controller.signal):source;
        if(closed)throw new Error('error.cancelled');
        if(!same(await core.readPerson(kind,id),initial))throw new Error('error.conflict');
        await recordField(key,{source,text,baseline:text,sourceLanguage:cfg.source,targetLanguage:cfg.target,pending:false});
    }
    async function commitTranslation(key,text,force=false){
        const rec=validRecord(key),cfg=core.translationSettings();
        if(!rec)throw new Error('error.conflict');
        const pending={...rec,text,pending:text!==rec.baseline};
        // Persist the user's edit before an API request. A failed reflection
        // never destroys either the original or the edited translation.
        await recordField(key,pending);
        if(!pending.pending||(!force&&!cfg.sync))return;
        setStatus(pt('translating'));
        const source=await core.translateChanged(rec.source,rec.baseline,text,cfg.source,cfg,controller.signal,{reverse:true});
        if(closed)throw new Error('error.cancelled');
        initial=await core.savePerson(kind,id,initial,patchFor(key,source));
        await recordField(key,{...pending,source,baseline:text,pending:false});
        refresh();
    }
    function paintField(field){
        const record=validRecord(field.key),stale=translationFile?.fields?.[field.key];
        field.translated=mode==='translated'&&!!record;
        field.input.value=field.translated?record.text:currentSource(field.key);
        field.baseline=field.input.value;
        field.hint.textContent=mode==='translated'?(record?(record.pending?pt('pending'):''):stale?pt('stale'):pt('missing')):'';
        field.translate.hidden=mode!=='translated';
        field.translate.title=pt('translate');
        field.reflect.hidden=!(field.translated&&record?.pending);
        field.input.readOnly=mode==='translated'&&!record;
    }
    async function saveField(field){
        if(field.input.value===field.baseline)return true;
        const value=field.input.value;
        const result=await run(async()=>{
            if(field.translated)await commitTranslation(field.key,value);
            else{
                // Read translation metadata only on first actual edit or translation view.
                if(core.translationSettings().forward)await records();
                await commitSource(field.key,value);
            }
        });
        if(result)paintField(field);
        else if(field.translated&&validRecord(field.key)?.text===value){field.baseline=value;field.hint.textContent=pt('pending');field.reflect.hidden=false;}
        else if(!field.translated&&currentSource(field.key)===value)field.baseline=value;
        return result;
    }
    function textField(key,title,rows=7){
        const section=el('section','folio-people-field'),bar=el('div','folio-people-field-bar'),h=el('strong','',title),hint=el('span','folio-people-hint');
        const input=el('textarea','text_pole');input.rows=rows;input.setAttribute('aria-label',title);input.spellcheck=false;
        const field={key,input,hint,baseline:'',translated:false};
        field.translate=iconButton(pt('translate'),'arrows-rotate',async()=>{if(await run(()=>translateField(key)))paintField(field);},'folio-people-icon');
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
        return true;
    }
    async function changeMode(next){
        if(next===mode||busy)return;
        if(!await flush())return;
        if(next==='translated'&&!await run(records))return;
        mode=next;explicitTranslationMode=next==='translated';updateModeButton();
        for(const field of editors.values())paintField(field);
        // An explicit Translation click is a request to translate, regardless
        // of the separate automatic-on-open preference.
        if(mode==='translated')await autoTranslate();
    }
    async function autoTranslate(){
        for(const field of editors.values()){
            if(closed||mode!=='translated')break;
            if((sub?sub.dialog:overlay).contains(field.input)&&field.input.getClientRects().length&&currentSource(field.key).trim()&&!validRecord(field.key)&&!translationFile?.fields?.[field.key]?.pending){
                if(!await run(()=>translateField(field.key)))break;
                paintField(field);
            }
        }
    }
    let modeButton,portrait;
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
        const state=sub;sub=null;
        if(state.dialog.open)state.dialog.close();
        state.restore?.();
        state.dialog.remove();
        for(const [key,field] of editors)if(!field.input.isConnected)editors.delete(key);
        if(!closed){const focus=state.focus?.isConnected&&state.focus.getClientRects().length?state.focus:menu?.querySelector('summary');focus?.focus({preventScroll:true});}
        return true;
    }
    async function requestCloseSub(){
        if(busy)return;
        if(await flush())closeSub();
    }
    async function openSub(title,build,{wide=false,restore=null,translationView=false}={}){
        if(closed||busy||sub)return false;
        if(!await flush())return false;
        const dialog=el('dialog','folio-people-overlay folio-people-sub-overlay');
        dialog.setAttribute('aria-label',title);dialog.dataset.cornerStyle=corner;dialog.style.fontSize=Math.round(fontScale*1.1)+'%';
        const popup=el('section','folio-people-panel folio-people-sub-panel'+(wide?' is-wide':''));
        const top=el('header','folio-people-header'),h=el('h2','',title),dismiss=iconButton(pt('close'),'xmark',()=>void requestCloseSub(),'folio-people-close folio-people-icon');
        const content=el('div','folio-people-body'),message=el('div','folio-people-status',status.textContent);
        message.setAttribute('role','status');
        top.append(h,dismiss);popup.append(top,content,message);dialog.append(popup);
        const focus=document.activeElement;
        sub={dialog,panel:popup,status:message,restore,focus};
        if(translationView){
            sub.modeButton=iconButton(pt('translated'),'language',()=>void changeMode(mode==='original'?'translated':'original'),'folio-people-mode-button folio-people-secondary',true);
            top.insertBefore(sub.modeButton,dismiss);updateModeButton();
        }
        syncViewport();
        dialog.addEventListener('cancel',e=>{e.preventDefault();void requestCloseSub();});
        dialog.addEventListener('click',e=>{if(e.target===dialog)void requestCloseSub();});
        document.body.append(dialog);
        try{dialog.showModal();await build(content);if(sub?.dialog!==dialog)return false;dismiss.focus({preventScroll:true});content.scrollTop=0;if(mode==='translated'&&(explicitTranslationMode||core.translationSettings().auto))void autoTranslate();return true;}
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
    const saveSimple=(key,value,after)=>run(async()=>{initial=await core.savePerson(kind,id,initial,{[key]:value});refresh();after?.();});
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
        if(closed)return;
        const values=[...new Set([...(initial[key]?[initial[key]]:[]),...books])];
        const s=simpleSelect(parent,key,pt('world'),[['',pt('none')],...values.map(x=>[x,x])]);s.parentElement.querySelector('span').hidden=true;
    }
    function renderConnections(parent){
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
        const d=el('section','folio-people-inline-section'),tagBody=el('div','folio-people-inline-body');
        d.append(sectionHeader(pt('tags'),'tags'),tagBody);
        const tags=c().tags??[];tagSelection=[...(c().tagMap?.[id]??[])].map(String);
        const row=el('div','folio-people-tags');
        function paint(){
            row.replaceChildren();for(const key of tagSelection){const name=tags.find(t=>String(t.id)===key)?.name??key;row.append(button(name+' ×',()=>void changeTags(tagSelection.filter(k=>k!==key)),'folio-people-chip'));}
            const s=select([['',pt('add')],...tags.filter(t=>!tagSelection.includes(String(t.id))).map(t=>[String(t.id),t.name])],'');
            s.addEventListener('change',()=>{if(s.value)void changeTags([...tagSelection,s.value]);});row.append(s);
        }
        async function changeTags(next){dirtyTags=true;if(await run(()=>core.saveTags(id,tagSelection,next))){tagSelection=next;dirtyTags=false;refresh();paint();}else dirtyTags=false;}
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
        initial=await core.readPerson(kind,id);
        if(mode==='translated')try{await records();}catch(error){mode='original';markError(error);}
        if(closed)return false;
        const top=el('div','folio-people-top'),photoWrap=el('div','folio-people-photo'),file=el('input');
        file.type='file';file.accept='image/*';file.hidden=true;
        portrait=el('img');portrait.alt='';portrait.decoding='async';
        const img=()=>kind==='char'?'/characters/'+encodeURIComponent(id):core.personaPortrait(id);
        portrait.src=img();photoWrap.append(portrait,file);
        file.addEventListener('change',async()=>{const selected=file.files?.[0];if(selected&&await run(()=>core.replaceAvatar(kind,id,selected))){portrait.src=img()+'?folio='+Date.now();refresh();}file.value='';});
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
        const menuToggle=el('summary','folio-people-menu-toggle');menuToggle.append(icon('gear'),el('span','',pt('additional')),icon('chevron-down'));menuToggle.setAttribute('aria-haspopup','menu');menuToggle.setAttribute('aria-expanded','false');
        const actions=el('div','folio-people-menu-list');actions.setAttribute('role','menu');menu.append(menuToggle,actions);menu.addEventListener('toggle',()=>menuToggle.setAttribute('aria-expanded',String(menu.open)));
        overlay.addEventListener('pointerdown',event=>{if(menu.open&&!menu.contains(event.target))menu.open=false;});
        overlay.addEventListener('keydown',event=>{if(!menu.open||!menu.contains(event.target))return;const items=[...actions.querySelectorAll('button:not(:disabled)')];if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)&&items.length){event.preventDefault();let i=items.indexOf(document.activeElement);if(event.key==='Home')i=0;else if(event.key==='End')i=items.length-1;else if(event.key==='ArrowDown')i=(i+1)%items.length;else i=i<=0?items.length-1:i-1;items[i].focus();}});
        const commonItems=[
            menuItem('rename','pen',beginNameEdit),
            menuItem('photo','image',()=>file.click())
        ];
        const active=kind==='persona'?await core.activePersona():'';
        if(closed)return false;
        if(kind==='persona'&&active===id){
            const inUse=el('span','folio-people-active');inUse.append(icon('circle-check'),el('span','',pt('active')));identity.append(inUse);
        }
        // The welcome shelf is not a chat editor. Explicit persona activation
        // stays in the shelf card's context menu, not in the profile header.
        toolbar.append(menu);identity.append(toolbar);top.append(photoWrap,identity);body.append(top);
        actions.append(...commonItems);
        const openLore=()=>openSub(pt('world'),content=>loreControl(content,kind==='char'?'world':'lorebook'));
        if(kind==='char'){
            body.append(buildTags());
            actions.append(
                menuItem('advanced','sliders',()=>openSub(pt('advanced'),content=>{
                    for(const k of core.CHAR_FIELDS.filter(k=>!['description','first_mes','creator_notes'].includes(k)))content.append(textField(k,pt(k),5));
                    content.append(textField('depth_prompt',pt('depth_prompt'),4));simpleInput(content,'depth',pt('depth'),'number');simpleSelect(content,'role',pt('role'),[['system',pt('system')],['user',pt('user')],['assistant',pt('assistant')]]);
                },{translationView:true}),{opens:true}),
                menuItem('world','book-open',openLore,{opens:true}),
                menuItem('connected','user-group',()=>openSub(pt('connected'),renderConnections),{opens:true}),
                menuItem('export','file-export',()=>openSub(pt('export'),content=>{
                    const choices=el('div','folio-people-export-options');for(const format of ['png','json'])choices.append(iconButton(format.toUpperCase(),format==='png'?'file-image':'file-code',()=>void run(()=>core.exportCharacter(id,format)),'folio-people-secondary',true));content.append(choices);
                }),{opens:true}),
                menuItem('duplicate','clone',async()=>{if(await flush()&&await run(()=>core.duplicateCharacter(id)))refresh();}),
                menuItem('convert','user',async()=>{if(await flush()&&await run(()=>core.convertCharacter(id)))refresh();}),
                menuItem('delete','trash-can',async()=>{if(!await flush()||!window.confirm(pt('deleteCharacterConfirm')))return;if(await run(async()=>{if(!await core.deleteCharacter(id))throw new Error('error.request');})){refresh();close(true);}},{danger:true})
            );
        }else{
            if(active===id&&c().getCurrentChatId?.()&&c().chat?.length)actions.append(menuItem('syncName','arrows-rotate',async()=>{if(await flush())await run(()=>core.syncPersonaName(id));}));
            actions.append(menuItem('world','book-open',openLore,{opens:true}),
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
            const help=el('details','folio-people-position-help'),helpToggle=el('summary');helpToggle.append(icon('circle-info'));
            helpToggle.setAttribute('aria-label',pt('positionHelpLabel'));
            const helpBody=el('div','folio-people-position-explanation');
            for(const key of ['positionHelp','positionHelpDefault','positionHelpNote','positionHelpDepth','positionHelpNone'])helpBody.append(el('p','',pt(key)));
            help.append(helpToggle,helpBody);posHeader.append(posTitle,help);
            const s=select(positionOptions(),initial.position===1?0:initial.position);s.setAttribute('aria-label',pt('position'));
            s.addEventListener('change',async()=>{if(!await saveSimple('position',Number(s.value)))s.value=String(initial.position===1?0:initial.position);updateDepth();});
            const depth=el('div','folio-people-depth');const depthInput=simpleInput(depth,'depth',pt('depth'),'number');depthInput.min='0';depthInput.max='9999';depthInput.step='1';simpleSelect(depth,'role',pt('role'),[[0,pt('system')],[1,pt('user')],[2,pt('assistant')]],Number);
            const updateDepth=()=>depth.hidden=Number(s.value)!==4;
            pos.append(posHeader,s,depth);updateDepth();
            const connect=el('section','folio-people-inline-section folio-people-connection-section');
            connect.append(sectionHeader(pt('connections'),'link'));
            const line=el('div','folio-people-connection-actions'),linked=el('div','folio-people-connected-preview');
            const def=iconButton(pt('default'),'crown',async()=>{if(await saveSimple('default',!initial.default))paintConnections();},'folio-people-secondary',true);
            const character=iconButton(pt('characterLink'),'user-group',()=>void openSub(pt('connections'),renderConnections,{restore:paintConnections}),'folio-people-secondary',true);
            function paintConnections(){
                def.setAttribute('aria-pressed',String(initial.default));
                character.setAttribute('aria-pressed',String(initial.connections.length>0));
                linked.replaceChildren();
                for(const item of initial.connections){
                    const person=item.type==='character'?(c().characters??[]).find(x=>x.avatar===item.id):null;
                    const group=item.type==='group'?(c().groups??[]).find(x=>x.id===item.id):null;
                    const chip=el('span','folio-people-linked-chip');
                    if(person){const image=el('img');image.src=c().getThumbnailUrl?.('avatar',person.avatar)??'/thumbnail?type=avatar&file='+encodeURIComponent(person.avatar);image.alt='';chip.append(image);}
                    else chip.append(icon('user-group'));
                    chip.append(el('span','',person?.name??group?.name??item.id));linked.append(chip);
                }
                if(!initial.connections.length)linked.append(el('span','folio-people-hint',pt('noConnections')));
            }
            line.append(def,character);connect.append(line,linked);paintConnections();body.append(pos,connect);
        }
        const bottom=el('footer','folio-people-bottom');bottom.append(status,iconButton(pt('save'),'check',()=>void flush(),'folio-people-secondary',true));panel.append(bottom);
        body.scrollTop=0;setStatus(pt('saved'));if(mode==='translated'&&core.translationSettings().auto)await autoTranslate();
        return true;
    }catch(error){markError(error);return false;}
}

