import test from 'node:test';
import assert from 'node:assert/strict';
import {reflectionPlan,translateChanged,translateWholeReflection} from '../people-core.mjs';
test('reflect around unmatched macros and blank lines while preserving original bytes',async()=>{
    const source='Owner {{user}}\r\nHair brown\r\n\r\nEnd',base='주인\n\n갈색\n끝',next='주인\n\n검정\n끝';
    const previous=globalThis.fetch,host=globalThis.SillyTavern;
    try{
        globalThis.SillyTavern={getContext:()=>({getRequestHeaders:()=>({})})};
        const sent=[];
        globalThis.fetch=async(url,options)=>{sent.push(JSON.parse(options.body).text);return {ok:true,text:async()=>'Hair black'};};
        const translate=text=>translateChanged(source,base,text,'en',{source:'en',target:'ko',provider:'google'},undefined,{reverse:true});
        assert.equal(await translate(next),'Owner {{user}}\r\nHair black\r\n\r\nEnd');
        await assert.rejects(translate('수정\n\n검정\n끝'),/error.structure/);
        assert.deepEqual(sent,['검정']);
    }finally{globalThis.fetch=previous;globalThis.SillyTavern=host;}
});
test('ambiguous runs, incomplete output, leaked anchors and token edits stay pending',()=>{
    assert.equal(reflectionPlan('A\nB','번역','수정').reason,'align');
    assert.equal(reflectionPlan('A {{user}}','가 {{user}}','가 {{char}}').reason,'tokens');
    assert.equal(reflectionPlan('A','가','나',['truncated']).reason,'incomplete');
    assert.equal(reflectionPlan('A','가','나',['protected-anchors']).reason,'anchors');
    assert.equal(reflectionPlan('A\nB\n{{user}}\nHair','가\n{{user}}\n머리','가\n{{user}}\n수정').hunks[0].oldStart,3);
    assert.equal(reflectionPlan('A\nB\n{{user}}\nHair','가\n{{user}}\n머리','나\n{{user}}\n머리').reason,'align');
});

import {translateReadingField,translatePeopleFieldBatch} from '../people-translation.mjs';

test('a profile applies exact edits, rejects ambiguous or invalid edits, and never rewrites the sheet',async()=>{
    const previous=globalThis.SillyTavern,requests=[];
    let edits=[{find:'brown',replace:'black'}];
    globalThis.SillyTavern={getContext:()=>({ConnectionManagerRequestService:{sendRequest:async(id,prompt)=>{
        requests.push(prompt);return {content:JSON.stringify(edits)};
    }}})};
    try{
        const original='Start\r\nMarvin owns a brown bag and three pencils. {{user}}\r\nEnd';
        const before='시작\n마빈는 갈색 가방과 연필 세 자루를 가지고 있다. {{user}}\n끝';
        const translate=()=>translateChanged(original,before,before.replace('갈색','검은색'),'en',
            {provider:'profile',profile:'test',target:'ko',source:'en'},undefined,{reverse:true});
        assert.equal(await translate(),original.replace('brown','black'));
        assert.equal(requests.length,1);
        assert.ok(!requests[0].includes('Start'));
        for(const find of ['e','{{user}}','missing']){
            edits=[{find,replace:'black'}];
            await assert.rejects(translate(),/error.structure/);
        }
    }finally{globalThis.SillyTavern=previous;}
});

test('profile restores altered markers, repeated macros beyond 96 and a dropped closing tag locally',async()=>{
    const source=['<{{char}}>',...Array(110).fill('Hello {{user}}.'),'</{{char}}>'].join('\n');
    let calls=0;
    const result=await translateReadingField({source,request:async prompt=>{
        calls++;
        const wire=prompt.split('=== SOURCE TEXT ===\n').at(-1);
        assert.ok(!wire.includes('{{user}}'));
        return wire.split('\n').slice(0,-1).join('\n').replaceAll('Hello','안녕').replace(/\[f(\d+):user\]/g,'【 F$1:사용자 】');
    }});
    assert.equal(calls,1);
    assert.equal(result.text,source.replaceAll('Hello','안녕'));
});

test('batch groups are planned before generation with each field sent exactly once',async()=>{
    const entries=Array.from({length:4},(_,i)=>({key:'greeting:'+i,source:'Hello {{user}}. '.repeat(13)}));
    const sent=[],done=[];
    await translatePeopleFieldBatch(entries,{tokens:512,request:async prompt=>{
        const body=prompt.split('=== SOURCE JSON ===\n').at(-1);
        sent.push(Object.keys(JSON.parse(body)));
        return body.replaceAll('Hello','안녕');
    },onResult:(key,text)=>done.push(text)});
    assert.deepEqual(sent,[['greeting:0','greeting:1'],['greeting:2','greeting:3']]);
    assert.deepEqual(done,entries.map(e=>e.source.replaceAll('Hello','안녕')));
});

test('a late stop preserves the completed prefix and the partial next passage with no replay',async()=>{
    const source='A quiet traveler walks home.\n'.repeat(90);
    const sent=[];
    const result=await translateReadingField({source,tokens:512,request:async prompt=>{
        sent.push(prompt.split('=== SOURCE TEXT ===\n').at(-1));
        if(sent.length===1)return sent[0].replaceAll('A quiet traveler walks home.','조용한 여행자가 집으로 걸어간다.');
        return {text:'조용한 여행자가',truncated:true};
    }});
    assert.equal(sent.length,2);
    assert.ok(result.text.startsWith('조용한 여행자가 집으로 걸어간다.'));
    assert.ok(result.text.trim().endsWith('조용한 여행자가'));
    assert.ok(result.review.includes('truncated'));
});

test('reflection retries accept plain text but never save edit commands as original prose',async()=>{
    const previous=globalThis.SillyTavern;
    const settings={provider:'profile',profile:'test',target:'ko',source:'en'};
    const commands='[{"find":"missing","replace":"black"}]';
    const replies=[commands,'Hair black',commands,commands,commands];
    globalThis.SillyTavern={getContext:()=>({ConnectionManagerRequestService:{
        sendRequest:async()=>({content:replies.shift()}),
    }})};
    try{
        const apply=()=>translateChanged('Start\r\nHair brown\r\nEnd','시작\n갈색 머리\n끝','시작\n검은 머리\n끝','en',settings,undefined,{reverse:true});
        assert.equal(await apply(),'Start\r\nHair black\r\nEnd');
        await assert.rejects(apply(),/error.structure/);
        await assert.rejects(translateWholeReflection('Hair brown','검은 머리','en',settings),/error.structure/);
        assert.equal(replies.length,0);
    }finally{globalThis.SillyTavern=previous;}
});

test('forward edits tolerate reflow and preserve unrelated translated lines',async()=>{
    const previous=globalThis.fetch,host=globalThis.SillyTavern,sent=[];
    try{
        globalThis.SillyTavern={getContext:()=>({getRequestHeaders:()=>({})})};
        globalThis.fetch=async(url,options)=>{
            sent.push(JSON.parse(options.body).text);
            return {ok:true,text:async()=>'검은색\n머리'};
        };
        const settings={source:'en',target:'ko',provider:'google'};
        const result=await translateChanged('소유자\r\n\r\n갈색 머리\r\n끝','Owner {{user}}\nHair brown\nEnd','Owner {{user}}\nHair black\nEnd','ko',settings);
        assert.equal(result,'소유자\r\n\r\n검은색\r\n머리\r\n끝');
        assert.deepEqual(sent,['Hair black']);
    }finally{globalThis.fetch=previous;globalThis.SillyTavern=host;}
});

test('a fenced profile response updates only the requested original phrase',async()=>{
    const previous=globalThis.SillyTavern;
    let calls=0;
    globalThis.SillyTavern={getContext:()=>({ConnectionManagerRequestService:{
        sendRequest:async()=>{calls++;return {content:'```json\n[{"find":"brown","replace":"black"}]\n```'};},
    }})};
    try{
        const settings={provider:'profile',profile:'test',target:'ko',source:'en'};
        assert.equal(await translateChanged('Hair brown {{user}}','갈색 {{user}}','검정 {{user}}','en',settings,undefined,{reverse:true}),'Hair black {{user}}');
        assert.equal(calls,1);
    }finally{globalThis.SillyTavern=previous;}
});
