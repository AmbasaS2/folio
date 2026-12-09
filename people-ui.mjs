import * as core from './people-core.mjs';
const words={
 'searchPersona':['페르소나 검색','Search personas'],'emptyPersona':['등록된 페르소나가 없습니다.','No personas.'],'emptyPersonaSearch':['검색 결과가 없습니다.','No matching personas.'],'manage':['관리','Manage'],'char':['캐릭터 관리','Character management'],'persona':['페르소나 관리','Persona management'],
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
 'show':['번역문 보기','Show translation'],'auto':['번역문이 없으면 자동 번역','Translate missing text automatically'],
 'sync':['원문과 번역문 자동 동기화','Sync original and translation automatically'],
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
    for(const key of ['show','auto','sync'])check(body,key,settings()[key],v=>update(key,v));
    for(const key of ['source','target']){
        const s=select(core.LANGUAGE_OPTIONS,settings()[key]);body.append(label(pt(key),s));s.addEventListener('change',()=>update(key,s.value));
    }
    const provider=select([['google',pt('google')],['profile',pt('profile')]],settings().provider);
    const profile=select([['',pt('chooseProfile')]],'');
    const profileLabel=label(pt('profile'),profile);
    function profiles(){
        profile.replaceChildren();
        let list=[];try{list=c().ConnectionManagerRequestService?.getSupportedProfiles?.()??[];}catch{}
        for(const [value,name]of [['',pt('chooseProfile')],...list.map(p=>[p.id,p.name??p.id])]){const o=el('option','',name);o.value=value;profile.append(o);}
        profile.value=settings().profile;profileLabel.hidden=provider.value!=='profile';
    }
    body.append(label(pt('provider'),provider),profileLabel);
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
    const overlay=el('dialog','folio-people-overlay');overlay.dataset.cornerStyle=corner;overlay.style.fontSize=fontScale+'%';
    overlay.setAttribute('aria-label',pt(kind==='char'?'char':'persona'));
    const panel=el('section','folio-people-panel');panel.tabIndex=-1;
    const viewport=window.visualViewport;
    const syncViewport=()=>{
        overlay.style.setProperty('--folio-vtop',(viewport?.offsetTop??0)+'px');
        overlay.style.setProperty('--folio-vleft',(viewport?.offsetLeft??0)+'px');
        overlay.style.setProperty('--folio-vwidth',(viewport?.width??window.innerWidth)+'px');
        overlay.style.setProperty('--folio-vheight',(viewport?.height??window.innerHeight)+'px');
    };
    const removeViewportListeners=()=>{
        window.removeEventListener('resize',syncViewport);
        viewport?.removeEventListener('resize',syncViewport);
        viewport?.removeEventListener('scroll',syncViewport);
    };
    const header=el('header','folio-people-header'),heading=el('h2','',pt(kind==='char'?'char':'persona')),body=el('div','folio-people-body'),status=el('div','folio-people-status',pt('loading'));
    status.setAttribute('role','status');
    let closed=false,busy=false,initial=null,translationFile=null,mode=core.translationSettings().show?'translated':'original';
    let controller=new AbortController(),editors=new Map(),nameInput=null,tagSelection=[],dirtyTags=false;
    const focused=document.activeElement;
    const setStatus=(message,error=false)=>{if(closed)return;status.textContent=message;status.classList.toggle('is-error',error);};
    const markError=error=>{setStatus(safeError(error),true);debug('people.operation.failed',{kind},'warning');};
    const isDirty=()=>[...editors.values()].some(f=>f.input.value!==f.baseline)||!!(nameInput&&initial&&nameInput.value!==initial.name)||dirtyTags;
    const close=force=>{
        if(closed)return true;
        if(!force&&(busy||(isDirty()&&!window.confirm(pt('discard')))))return false;
        closed=true;controller.abort();removeViewportListeners();if(overlay.open)overlay.close();overlay.remove();if(current?.close===close)current=null;if(focused?.isConnected)focused.focus({preventScroll:true});
        return true;
    };
    const closeButton=button('×',()=>close(false),'folio-people-close');closeButton.setAttribute('aria-label',pt('close'));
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
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(false);}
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
        const controls=[...panel.querySelectorAll('button,input,textarea,select')].filter(x=>x!==closeButton);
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
        if(cfg.sync&&record&&record.source===previous&&!record.pending&&record.sourceLanguage===cfg.source&&record.targetLanguage===cfg.target){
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
        const source=await core.translateChanged(rec.source,rec.baseline,text,cfg.source,cfg,controller.signal);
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
        field.translate.textContent=pt('translate');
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
                if(core.translationSettings().sync)await records();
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
        field.translate=button(pt('translate'),async()=>{if(await run(()=>translateField(key)))paintField(field);});
        field.reflect=button(pt('reflect'),async()=>{if(await run(()=>commitTranslation(key,input.value,true)))paintField(field);});
        const expand=button('↗',()=>{section.classList.toggle('is-expanded');input.focus();});expand.setAttribute('aria-label',pt('expand'));
        bar.append(h,field.translate,field.reflect,expand);section.append(bar,hint,input);editors.set(key,field);paintField(field);
        input.addEventListener('change',()=>void saveField(field));
        return section;
    }
    async function flush(){
        for(const field of editors.values())if(field.input.value!==field.baseline&&!await saveField(field))return false;
        return true;
    }
    async function changeMode(next){
        if(next===mode||busy)return;
        if(!await flush())return;
        if(next==='translated'&&!await run(records))return;
        mode=next;originalButton.setAttribute('aria-pressed',String(mode==='original'));translatedButton.setAttribute('aria-pressed',String(mode==='translated'));
        for(const field of editors.values())paintField(field);
        if(mode==='translated'&&core.translationSettings().auto)await autoTranslate();
    }
    async function autoTranslate(){
        for(const field of editors.values()){
            if(closed||mode!=='translated')break;
            if(field.input.getClientRects().length&&currentSource(field.key).trim()&&!validRecord(field.key)&&!translationFile?.fields?.[field.key]?.pending){
                if(!await run(()=>translateField(field.key)))break;
                paintField(field);
            }
        }
    }
    let originalButton,translatedButton,portrait;
    const saveSimple=(key,value,after)=>run(async()=>{initial=await core.savePerson(kind,id,initial,{[key]:value});refresh();after?.();});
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
        simpleSelect(parent,key,pt('world'),[['',pt('none')],...values.map(x=>[x,x])]);
    }
    function renderConnections(parent){
        const list=el('div','folio-people-connections');
        const power=c().powerUserSettings,chars=c().characters??[];
        if(kind==='persona'){
            const choices=chars.map(ch=>[ch.avatar,String(ch.name??ch.avatar)]).filter(([key])=>key);
            const existing=initial.connections??[];
            for(const connection of existing){
                const name=connection.type==='character'?(chars.find(ch=>ch.avatar===connection.id)?.name??connection.id):(c().groups??[]).find(g=>g.id===connection.id)?.name??connection.id;
                const chip=button(name+' ×',async()=>{if(await saveSimple('connections',existing.filter(v=>!(v.id===connection.id&&v.type===connection.type)))){parent.replaceChildren();renderConnections(parent);}});
                list.append(chip);
            }
            const options=choices.filter(([key])=>!existing.some(v=>v.type==='character'&&v.id===key));
            const s=select([['',pt('connect')],...options],'');
            s.addEventListener('change',async()=>{
                const value=s.value;if(!value)return;
                if(!power.persona_allow_multi_connections&&Object.entries(power.persona_descriptions??{}).some(([pid,p])=>pid!==id&&p.connections?.some(x=>x.type==='character'&&x.id===value))){markError(new Error('error.connection'));s.value='';return;}
                if(await saveSimple('connections',[...existing,{type:'character',id:value}])){parent.replaceChildren();renderConnections(parent);}else s.value='';
            });
            list.append(s);
        }else{
            const people=core.personaList();
            for(const p of people){
                const descriptor=power.persona_descriptions?.[p.id],linked=descriptor?.connections?.some(x=>x.type==='character'&&x.id===id);
                if(linked)list.append(button(p.name+' ×',async()=>{
                    if(await run(async()=>{const target=await core.readPerson('persona',p.id);await core.savePerson('persona',p.id,target,{connections:target.connections.filter(x=>!(x.type==='character'&&x.id===id))});})){parent.replaceChildren();renderConnections(parent);}
                }));
            }
            const choices=people.filter(p=>!power.persona_descriptions?.[p.id]?.connections?.some(x=>x.type==='character'&&x.id===id));
            const s=select([['',pt('connect')],...choices.map(p=>[p.id,p.name])],'');
            s.addEventListener('change',async()=>{const value=s.value;if(!value)return;
                if(!power.persona_allow_multi_connections&&Object.values(power.persona_descriptions??{}).some(p=>p.connections?.some(x=>x.type==='character'&&x.id===id))){markError(new Error('error.connection'));s.value='';return;}
                if(await run(async()=>{const p=await core.readPerson('persona',value);await core.savePerson('persona',value,p,{connections:[...p.connections,{type:'character',id}]});})){parent.replaceChildren();renderConnections(parent);}else s.value='';
            });
            list.append(s);
        }
        parent.append(list);
    }
    function buildTags(){
        const [d,tagBody]=disclosure(pt('tags'));d.open=true;
        const tags=c().tags??[];tagSelection=[...(c().tagMap?.[id]??[])].map(String);
        const row=el('div','folio-people-tags');
        function paint(){
            row.replaceChildren();for(const key of tagSelection){const name=tags.find(t=>String(t.id)===key)?.name??key;row.append(button(name+' ×',()=>void changeTags(tagSelection.filter(k=>k!==key))));}
            const s=select([['',pt('add')],...tags.filter(t=>!tagSelection.includes(String(t.id))).map(t=>[String(t.id),t.name])],'');
            s.addEventListener('change',()=>{if(s.value)void changeTags([...tagSelection,s.value]);});row.append(s);
        }
        async function changeTags(next){dirtyTags=true;if(await run(()=>core.saveTags(id,tagSelection,next))){tagSelection=next;dirtyTags=false;refresh();paint();}else dirtyTags=false;}
        paint();tagBody.append(row);return d;
    }
    function buildGreetings(){
        const [d,g]=disclosure(pt('alternate_greetings'));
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
        d.addEventListener('toggle',()=>{if(d.open&&!g.childElementCount){paint();if(mode==='translated'&&core.translationSettings().auto)void autoTranslate();}});
        return d;
    }
    try{
        initial=await core.readPerson(kind,id);
        if(mode==='translated')try{await records();}catch(error){mode='original';markError(error);}
        if(closed)return false;
        const top=el('div','folio-people-top'),photoWrap=el('div','folio-people-photo'),file=el('input');
        file.type='file';file.accept='image/*';file.hidden=true;
        portrait=el('img');portrait.alt='';portrait.decoding='async';
        const img=()=>kind==='char'?c().getThumbnailUrl?.('avatar',id)??'/thumbnail?type=avatar&file='+encodeURIComponent(id):core.personaPortrait(id);
        portrait.src=img();photoWrap.append(portrait,button(pt('photo'),()=>file.click()),file);
        file.addEventListener('change',async()=>{const selected=file.files?.[0];if(selected&&await run(()=>core.replaceAvatar(kind,id,selected))){portrait.src=img()+(img().includes('?')?'&':'?')+'folio='+Date.now();refresh();}file.value='';});
        const identity=el('div','folio-people-identity');
        nameInput=el('input','text_pole');nameInput.value=initial.name;
        nameInput.addEventListener('change',async()=>{const name=nameInput.value.trim();if(!name){markError(new Error('error.name'));return;}if(await saveSimple('name',name)){nameInput.value=initial.name;heading.textContent=pt(kind==='char'?'char':'persona');}});
        identity.append(label(pt('name'),nameInput));
        const [more,actions]=disclosure(pt('additional'));
        top.append(photoWrap,identity);body.append(top,more);
        if(kind==='char'){
            body.append(buildTags());
            const [adv,advanced]=disclosure(pt('advanced'));
            const [lore,loreBody]=disclosure(pt('world'));
            const [links,linksBody]=disclosure(pt('connected'));
            actions.append(adv,lore,links);
            adv.addEventListener('toggle',()=>{if(adv.open&&!advanced.childElementCount){
                for(const k of core.CHAR_FIELDS.filter(k=>!['description','first_mes'].includes(k)))advanced.append(textField(k,pt(k),5));
                advanced.append(textField('depth_prompt',pt('depth_prompt'),4));simpleInput(advanced,'depth',pt('depth'),'number');simpleSelect(advanced,'role',pt('role'),[['system',pt('system')],['user',pt('user')],['assistant',pt('assistant')]]);
                if(mode==='translated'&&core.translationSettings().auto)void autoTranslate();
            }});
            lore.addEventListener('toggle',()=>{if(lore.open&&!loreBody.childElementCount)void loreControl(loreBody,'world').catch(markError);});
            links.addEventListener('toggle',()=>{if(links.open&&!linksBody.childElementCount)renderConnections(linksBody);});
            const [exp,expBody]=disclosure(pt('export'));expBody.append(button('PNG',()=>void run(()=>core.exportCharacter(id,'png'))),button('JSON',()=>void run(()=>core.exportCharacter(id,'json'))));
            actions.append(exp,button(pt('duplicate'),async()=>{if(await flush()&&await run(()=>core.duplicateCharacter(id)))refresh();}),button(pt('convert'),async()=>{if(await flush()&&await run(()=>core.convertCharacter(id)))refresh();}));
        }else{
            const active=await core.activePersona();
            if(closed)return false;
            identity.append(active===id?el('span','folio-people-active',pt('active')):button(pt('apply'),async()=>{if(await flush()&&await run(()=>core.applyPersona(id))){refresh();close(true);}}));
            simpleInput(actions,'title',pt('title'));
            const [lore,loreBody]=disclosure(pt('world'));actions.append(lore);
            lore.addEventListener('toggle',()=>{if(lore.open&&!loreBody.childElementCount)void loreControl(loreBody,'lorebook').catch(markError);});
        }
        const toggle=el('div','folio-people-view-toggle');
        originalButton=button(pt('original'),()=>void changeMode('original'));translatedButton=button(pt('translated'),()=>void changeMode('translated'));
        originalButton.setAttribute('aria-pressed',String(mode==='original'));translatedButton.setAttribute('aria-pressed',String(mode==='translated'));toggle.append(originalButton,translatedButton);body.append(toggle);
        body.append(textField('description',pt(kind==='char'?'description':'personaDescription'),11));
        if(kind==='char')body.append(textField('first_mes',pt('first_mes'),7),buildGreetings());
        else{
            const pos=el('section','folio-people-position');
            const posHeader=el('div','folio-people-position-heading');
            const posTitle=el('strong','',pt('position'));
            const help=el('details','folio-people-position-help'),helpToggle=el('summary','','ⓘ');
            helpToggle.setAttribute('aria-label',pt('positionHelpLabel'));
            const helpBody=el('div','folio-people-position-explanation');
            for(const key of ['positionHelp','positionHelpDefault','positionHelpNote','positionHelpDepth','positionHelpNone'])helpBody.append(el('p','',pt(key)));
            help.append(helpToggle,helpBody);posHeader.append(posTitle,help);
            const s=select(positionOptions(),initial.position===1?0:initial.position);s.setAttribute('aria-label',pt('position'));
            s.addEventListener('change',async()=>{if(!await saveSimple('position',Number(s.value)))s.value=String(initial.position===1?0:initial.position);updateDepth();});
            const depth=el('div','folio-people-depth');const depthInput=simpleInput(depth,'depth',pt('depth'),'number');depthInput.min='0';depthInput.max='9999';depthInput.step='1';simpleSelect(depth,'role',pt('role'),[[0,pt('system')],[1,pt('user')],[2,pt('assistant')]],Number);
            const updateDepth=()=>depth.hidden=Number(s.value)!==4;
            pos.append(posHeader,s,depth);updateDepth();
            const [connect,connectBody]=disclosure(pt('connections'));connect.open=true;
            const def=el('input');def.type='checkbox';def.checked=initial.default;
            connectBody.append(label(pt('default'),def));def.addEventListener('change',async()=>{if(!await saveSimple('default',def.checked))def.checked=initial.default;});
            const list=el('div');connectBody.append(list);renderConnections(list);body.append(pos,connect);
        }
        const footer=el('div','folio-people-footer');footer.append(button(pt('save'),()=>void flush()),button(pt('close'),async()=>{if(await flush())close(false);}));
        body.append(footer);body.scrollTop=0;setStatus(pt('saved'));if(mode==='translated'&&core.translationSettings().auto)await autoTranslate();
        return true;
    }catch(error){markError(error);return false;}
}

