import test from 'node:test';
import assert from 'node:assert/strict';
import {reflectionPlan,translateChanged} from '../people-core.mjs';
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
