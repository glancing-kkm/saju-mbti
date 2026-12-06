'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const rt=require('./lib/reading-runtime')(),{w,d,run}=rt;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{try{
 const viewport=new w.EventTarget();Object.assign(viewport,{height:350,offsetTop:100});
 Object.defineProperty(w,'visualViewport',{value:viewport,configurable:true});
 run(fs.readFileSync('assets/input-chat.js','utf8'));
 run("_lastInputs=null;document.getElementById('iName').value='';goToInput('life')");
 const form=d.getElementById('formWrap'),step=d.getElementById('nameFieldset'),input=d.getElementById('iName'),box=input.closest('.chat-composer');
 [form,step,box].forEach(el=>Object.defineProperty(el,'offsetParent',{get:()=>d.body,configurable:true}));
 let scroll=0,base=610;const calls=[];
 box.getBoundingClientRect=()=>({top:base-scroll,bottom:base+60-scroll,height:60});
 // The long question is taller than the available space. It must not be centered.
 step.getBoundingClientRect=()=>({top:100-scroll,bottom:670-scroll,height:570});
 w.scrollBy=options=>{calls.push(options);scroll+=options.top;};
 input.focus();viewport.dispatchEvent(new w.Event('resize'));
 await wait(120);assert.equal(calls.length,0,'wait for keyboard animation to settle');
 viewport.height=320;viewport.dispatchEvent(new w.Event('resize'));
 await wait(290);assert.equal(calls.length,1);assert.equal(calls[0].behavior,'instant');
 assert(box.getBoundingClientRect().bottom<=viewport.offsetTop+viewport.height-20,'composer clears keyboard');
 for(let i=0;i<4;i++)viewport.dispatchEvent(new w.Event('scroll'));
 await wait(290);assert.equal(calls.length,1,'visible input never bounces back to the question');
 // Native Safari panning may alter offsetTop without a resize.
 viewport.offsetTop=0;viewport.dispatchEvent(new w.Event('scroll'));
 await wait(290);assert.equal(calls.length,2);assert(box.getBoundingClientRect().bottom<=300);
 viewport.dispatchEvent(new w.Event('resize')); // A queued keyboard correction must also cancel on blur.
 input.blur();viewport.height=800;viewport.dispatchEvent(new w.Event('resize'));
 await wait(290);assert.equal(calls.length,2,'keyboard dismissal leaves the scroll position alone');
 // Tall composer (> visible area) must never be pushed back down behind the keyboard.
 scroll=0;viewport.height=300;viewport.offsetTop=0;
 box.getBoundingClientRect=()=>({top:-40-scroll,bottom:250-scroll,height:290});
 input.getBoundingClientRect=()=>({top:-30-scroll,bottom:240-scroll,height:270});
 input.focus();await wait(340);
 assert.equal(calls.length,2,'tall composer bottom already clears keyboard without bouncing');
 const source=fs.readFileSync('assets/input-chat.css','utf8');assert(source.includes('50lvh'),'keyboard resize must not shrink the scroll space');

 // Global typing guard + chatAutoresize checks (tarot / chat / astrology / review inputs).
 const ta=d.createElement('textarea');ta.id='chatInput';ta.style.height='68px';d.body.appendChild(ta);
 Object.defineProperty(ta,'clientHeight',{get:()=>parseFloat(ta.style.height)||42,configurable:true});
 let fakeScrollH=68;
 Object.defineProperty(ta,'scrollHeight',{get:()=>fakeScrollH,configurable:true});
 const heightWrites=[];
 const origSet=ta.style.setProperty.bind(ta.style);
 const desc=Object.getOwnPropertyDescriptor(w.CSSStyleDeclaration.prototype,'height');
 Object.defineProperty(ta.style,'height',{
   get(){return desc.get.call(this);},
   set(v){heightWrites.push(v);desc.set.call(this,v);},
   configurable:true
 });
 ta.value='첫째 줄\n둘째 줄';run("chatAutoresize(document.getElementById('chatInput'))");
 heightWrites.length=0;
 ta.value='첫째 줄\n둘째 줄 계속 입력';run("chatAutoresize(document.getElementById('chatInput'))");
 assert.equal(heightWrites.length,0,'chatAutoresize does not collapse/reflow on same-height keystrokes');
 fakeScrollH=88;ta.value='첫째 줄\n둘째 줄 계속 입력\n셋째 줄';run("chatAutoresize(document.getElementById('chatInput'))");
 assert.deepEqual(heightWrites,['88px'],'chatAutoresize grows directly without collapsing to 42px');
 heightWrites.length=0;fakeScrollH=42;ta.value='첫째 줄';run("chatAutoresize(document.getElementById('chatInput'))");
 assert.deepEqual(heightWrites,['42px','42px'],'chatAutoresize shrinks cleanly when text is deleted');

 // Re-run the inline keyboard lift script with visualViewport + coarse pointer active.
 const kbScript=[...d.querySelectorAll('script')].map(s=>s.textContent).find(t=>t.includes('kb-open'));
 assert(kbScript,'global keyboard script exists');
 w.matchMedia=q=>({matches:q.includes('pointer:coarse'),addEventListener(){}});
 viewport.height=320;viewport.offsetTop=0;
 run(kbScript);
 const globalTa=d.createElement('textarea');globalTa.id='tarotQuestionInput';d.body.appendChild(globalTa);
 let gScroll=0;const gCalls=[];
 w.scrollBy=options=>{gCalls.push(options);gScroll+=options.top;};
 globalTa.getBoundingClientRect=()=>({top:220-gScroll,bottom:380-gScroll,height:160});
 globalTa.focus();
 await wait(340);
 assert.equal(gCalls.length,1);assert.equal(gCalls[0].behavior,'instant');
 assert(d.documentElement.classList.contains('kb-open'),'kb-open class applied while typing');
 assert.equal(d.documentElement.style.getPropertyValue('--vv-h'),'320px','--vv-h tracks visualViewport height');
 assert(globalTa.getBoundingClientRect().bottom<=viewport.height-40,'global textarea clears keyboard');
 // Typing additional text on a tall textarea must not bounce downward into the keyboard.
 globalTa.getBoundingClientRect=()=>({top:-20-gScroll,bottom:270-gScroll,height:290});
 globalTa.dispatchEvent(new w.Event('input',{bubbles:true}));
 viewport.dispatchEvent(new w.Event('scroll'));
 await wait(220);
 assert.equal(gCalls.length,1,'tall global textarea stays above keyboard without downward bounce');
 globalTa.blur();
 await wait(260);
 assert(!d.documentElement.classList.contains('kb-open'),'kb-open removed after blur');

 // iPhone Safari leaves extra accessory/suggestion bar space above the keyboard.
 Object.defineProperty(w.navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',configurable:true});
 const iosInput=d.createElement('input');iosInput.type='text';d.body.appendChild(iosInput);
 let iosScroll=0;const iosCalls=[];
 w.scrollBy=options=>{iosCalls.push(options);iosScroll+=options.top;};
 viewport.height=360;viewport.offsetTop=0;
 iosInput.getBoundingClientRect=()=>({top:270-iosScroll,bottom:314-iosScroll,height:44});
 iosInput.focus();
 await wait(340);
 assert.equal(iosCalls.length,1,'iOS lifts input above keyboard + Safari accessory bar');
 assert(iosInput.getBoundingClientRect().bottom<=viewport.height-100,'iOS input clears keyboard and Safari bar by >=100px');
 iosInput.blur();
 await wait(260);
 console.log('Keyboard checks passed: settle resize bursts, keep composer visible, handle Safari pan, avoid repeated scrolling and dismissal jumps.');
}finally{rt.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
