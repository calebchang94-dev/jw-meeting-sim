import { chromium, devices } from 'playwright-core';
const out='/workspace/jw-meeting-sim/screenshots-review/';
const url=process.argv[2]||'http://localhost:8123/';
const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome', args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'] });
const errs=[];
function hook(p,t){p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/Service Worker registration blocked/.test(m.text()))errs.push(t+' '+m.type()+': '+m.text().slice(0,300))});p.on('pageerror',e=>errs.push(t+' PE '+e.message));p.on('response',r=>{if(r.status()>=400)errs.push(t+' http'+r.status()+' '+r.url())});}
const ctx=await b.newContext({viewport:{width:1280,height:720},serviceWorkers:'block'});
const p=await ctx.newPage();hook(p,'desk');
await p.goto(url,{waitUntil:'networkidle'});
await p.waitForFunction(()=>!document.querySelector('#start').disabled,null,{timeout:60000}).catch(()=>console.log('start never enabled'));
await p.waitForTimeout(1500);
await p.screenshot({path:out+'v2-01-title-desktop.png'});
await p.locator('#start').click();await p.waitForTimeout(2000);
const st=()=>p.evaluate(()=>({mode:window.__jw.state.mode,seg:window.__jw.state.segment,min:window.__jw.state.minutes,x:window.__jw.player.x,z:window.__jw.player.z,talking:window.__jw.state.talking,cue:window.__jw.state.cue,conv:window.__jw.state.conversations}));
console.log('spawn',JSON.stringify(await st()));
await p.screenshot({path:out+'v2-02-spawn-outside.png'});
// walk forward through door
await p.keyboard.down('w');await p.waitForTimeout(2500);await p.screenshot({path:out+'v2-03-approach-door.png'});await p.waitForTimeout(2500);await p.keyboard.up('w');
console.log('after walk',JSON.stringify(await st()));
await p.screenshot({path:out+'v2-04-foyer-greeting.png'});
const npcs=await p.evaluate(()=>window.__jw.npcs.map(n=>({id:n.id,name:typeof n.name==='object'?n.name.zh:n.name,x:n.x,z:n.z,group:n.group,talked:n.talked,available:n.available})));
console.log('npcs',npcs.length,JSON.stringify(npcs.slice(0,4)));
// overview from inside near door looking in
await p.evaluate(()=>window.__jw.teleport(0,8));await p.waitForTimeout(1200);
await p.screenshot({path:out+'v2-05-foyer-groups.png'});
// talk
await p.evaluate(()=>window.__jw.talkTo(window.__jw.npcs.find(n=>n.available!==false).id));await p.waitForTimeout(1500);
console.log('talking',JSON.stringify(await st()));
await p.screenshot({path:out+'v2-06-dialogue.png'});
await p.keyboard.press('1');await p.waitForTimeout(800);
await p.screenshot({path:out+'v2-07-dialogue-reply.png'});
for(let i=0;i<4;i++){await p.keyboard.press('1');await p.waitForTimeout(600);}
console.log('after talk',JSON.stringify(await st()));
await p.screenshot({path:out+'v2-08-after-dialogue.png'});
// talk to second npc via real E key: teleport next to another npc
const n2=await p.evaluate(()=>{const n=window.__jw.npcs.filter(n=>!n.talked&&n.available!==false)[3];return {id:n.id,x:n.x,z:n.z}});
await p.evaluate(([x,z])=>window.__jw.teleport(x,z+1.2),[n2.x,n2.z]);await p.waitForTimeout(800);
await p.keyboard.press('e');await p.waitForTimeout(1000);
console.log('E talk',JSON.stringify(await st()));
await p.screenshot({path:out+'v2-09-dialogue-via-E.png'});
await p.evaluate(()=>window.__jw.action('leave'));await p.waitForTimeout(500);
// wait for time to pass: speed up by skip
await p.evaluate(()=>window.__jw.skip());await p.waitForTimeout(1500);
console.log('after skip',JSON.stringify(await st()));
await p.screenshot({path:out+'v2-10-be-seated-cue.png'});
await p.waitForTimeout(8000);
await p.screenshot({path:out+'v2-11-people-taking-seats.png'});
// sit at seat
const seat=await p.evaluate(()=>window.__jw.seats.filter(s=>!s.filled)[5]);
await p.evaluate(([x,z])=>window.__jw.teleport(x,z+0.9),[seat.x,seat.z]);await p.waitForTimeout(500);
await p.keyboard.press('e');await p.waitForTimeout(2500);
console.log('after sit',JSON.stringify(await st()));
await p.screenshot({path:out+'v2-12-seated-meeting-starts.png'});
// auto-seat check: restart and skip with no sit, wait for grace
await p.evaluate(()=>window.__jw.action('restart'));await p.waitForTimeout(1500);
console.log('restart',JSON.stringify(await st()));
await p.evaluate(()=>window.__jw.skip());
let t0=Date.now();
for(let i=0;i<60;i++){await p.waitForTimeout(1000);const s=await st();if(s.seg!=='cue'&&s.seg!=='fellowship'){console.log('auto progressed after',(Date.now()-t0)/1000,'s ->',JSON.stringify(s));break;}}
await p.screenshot({path:out+'v2-13-auto-seated.png'});
console.log('renderinfo',await p.evaluate(()=>JSON.stringify(window.__jw.renderer.info.render)));
// EN toggle during fellowship
await p.evaluate(()=>window.__jw.action('restart'));await p.waitForTimeout(800);
await p.evaluate(()=>window.__jw.action('lang'));await p.evaluate(()=>window.__jw.talkTo(window.__jw.npcs[2].id));await p.waitForTimeout(1200);
await p.screenshot({path:out+'v2-14-dialogue-english.png'});
// mobile
const m=await (await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'})).newPage();hook(m,'mob');
await m.goto(url,{waitUntil:'networkidle'});
await m.waitForFunction(()=>!document.querySelector('#start').disabled,null,{timeout:60000}).catch(()=>console.log('mob start never enabled'));
await m.waitForTimeout(1000);await m.screenshot({path:out+'v2-15-title-mobile.png'});
await m.locator('#start').click();await m.waitForTimeout(2000);
await m.screenshot({path:out+'v2-16-spawn-mobile.png'});
await m.evaluate(()=>window.__jw.teleport(0,8));await m.waitForTimeout(1200);
await m.screenshot({path:out+'v2-17-foyer-mobile.png'});
const n3=await m.evaluate(()=>{const n=window.__jw.npcs.find(n=>n.available!==false);return {x:n.x,z:n.z}});
await m.evaluate(([x,z])=>window.__jw.teleport(x,z+1.2),[n3.x,n3.z]);await m.waitForTimeout(900);
await m.screenshot({path:out+'v2-18-talk-button-mobile.png'});
await m.locator('#sit').click().catch(e=>console.log('click err',e.message.slice(0,100)));await m.waitForTimeout(1200);
await m.screenshot({path:out+'v2-19-dialogue-mobile.png'});
console.log('ERRORS',errs.length);errs.forEach(e=>console.log(e));
await b.close();