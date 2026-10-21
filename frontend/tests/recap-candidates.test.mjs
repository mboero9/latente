import {test} from 'node:test';
import assert from 'node:assert/strict';
import {availableRecap} from '../src/recap-candidates.ts';
import {observeYoutubePlayback} from '../src/youtube-playback.ts';

const primary={video_id:'abcdefghijk',title:'Final highlights',channel:'Official',published_at:'2026-10-20',
  alternatives:[{video_id:'lmnopqrstuv',title:'Match recap',channel:'Broadcaster',published_at:'2026-10-20'}]};

test('the preferred recap is replaced only after YouTube rejects it',()=>{
  assert.equal(availableRecap(primary,[]),primary);
  assert.equal(availableRecap(primary,['abcdefghijk']),primary.alternatives[0]);
  assert.equal(availableRecap(primary,['abcdefghijk','lmnopqrstuv']),null);
});

test('missing recaps and unsafe IDs cannot create a player',()=>{
  assert.equal(availableRecap(null,[]),null);
  assert.equal(availableRecap({...primary,video_id:'javascript:alert(1)',alternatives:[]},[]),null);
  assert.equal(availableRecap({...primary,video_id:'invalid'},[]),primary.alternatives[0]);
});

test('a repeated rejected ID never creates an automatic playback loop',()=>{
  const repeats={...primary,alternatives:[primary,...primary.alternatives,primary]};
  assert.equal(availableRecap(repeats,['abcdefghijk']).video_id,'lmnopqrstuv');
  assert.equal(availableRecap(repeats,['abcdefghijk','lmnopqrstuv']),null);
});

test('the official player reports restrictions, cues without autoplay, and releases its listener',async t=>{
  const original=globalThis.window;
  t.after(()=>{if(original===undefined)delete globalThis.window;else globalThis.window=original;});
  let events,instance,destroyed=0;
  const cued=[],errors=[];
  class FakePlayer {
    constructor(frame,options){assert.equal(frame.isConnected,true);events=options.events;instance=this;}
    cueVideoById(id){cued.push(id);}
    destroy(){destroyed++;}
  }
  globalThis.window={YT:{Player:FakePlayer}};
  const dispose=observeYoutubePlayback({isConnected:true},'abcdefghijk',code=>errors.push(code));
  await new Promise(setImmediate);
  events.onReady({target:instance});
  assert.deepEqual(cued,['abcdefghijk']);
  events.onError({data:150});
  assert.deepEqual(errors,[150]);
  dispose();
  events.onError({data:100});
  assert.deepEqual(errors,[150]);
  assert.equal(destroyed,1);
});


test('deep links render verified embed without autoplay and keep a regional fallback',async()=>{
  const {readFileSync}=await import('node:fs');
  const ui=readFileSync(new URL('../src/match-youtube-highlights.tsx',import.meta.url),'utf8');
  assert.match(ui,/const showPlayer = completed && !!id && \(requested \|\| playing\);/);
  assert.match(ui,/\{showPlayer \? <iframe/);
  assert.match(ui,/availableRecap\(result\?\.data,\[\.\.\.rejectedVideos,id\]\)/);
  assert.match(ui,/onClick=\{tryNextRecap\}/);
  assert.match(ui,/\[2,5,100,101,150,153\]\.includes\(code\)/);
  assert.match(ui,/Buscar más resúmenes/);
});
