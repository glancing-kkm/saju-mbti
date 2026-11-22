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
 const source=fs.readFileSync('assets/input-chat.css','utf8');assert(source.includes('50lvh'),'keyboard resize must not shrink the scroll space');
 console.log('Keyboard checks passed: settle resize bursts, keep composer visible, handle Safari pan, avoid repeated scrolling and dismissal jumps.');
}finally{rt.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
