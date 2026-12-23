const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class Element{
 constructor(cls='',dataset={}){this.classes=new Set(cls.split(' ').filter(Boolean));this.dataset=dataset;this.children=[];this.attrs={};this.listeners={};this.textContent='';this.disabled=false;this.style={setProperty:(k,v)=>this.style[k]=v};this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),contains:k=>this.classes.has(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)}}
 set className(s){this.classes=new Set(s.split(' '))} addEventListener(e,cb){this.listeners[e]=cb} setAttribute(k,v){this.attrs[k]=String(v)} removeAttribute(k){delete this.attrs[k]} appendChild(e){this.children.push(e)}
 get firstElementChild(){return this.children[0]} focus(){this.focused=true} querySelectorAll(s){return this.q?.[s]??[]} closest(){return null}
}
for(const reduced of [false,true]){
 let ids={}, all={};for(const k of [...html.matchAll(/id="([^"]+)"/g)].map(x=>x[1]))ids[k]=new Element();
 ids.draftBox.textContent='Initial draft'; ids.draftBox.setAttribute('contenteditable','true');
 const panels=Array.from({length:8},(_,i)=>new Element(i===0?'panel active':'panel',{step:String(i)}));
 ids.rail.q={'.rail-node':Array.from({length:7},(_,i)=>new Element('rail-node',{r:String(i)})),'.rail-line':Array.from({length:6},(_,i)=>new Element('rail-line',{rl:String(i)}))};
 const chips=[...html.matchAll(/<button type="button" class="filter-chip[^"]*" data-f="([^"]+)"/g)].map(x=>new Element('filter-chip',{f:x[1]}));
 const cards=[...html.matchAll(/class="product-card glass" data-tag="([^"]+)"/g)].map(x=>new Element('product-card',{tag:x[1]}));
 const bubbles=Array.from({length:8},(_,i)=>new Element(i%2?'bubble ai':'bubble client'));
 const kanban=Array.from({length:4},()=>new Element('kcard'));
 all={'.panel':panels,'[data-icon]':[], '#chatBox .bubble':bubbles,'#kanban .kcard':kanban,'.filter-chip':chips,'#productGrid .product-card':cards,'.fade':[]};
 const document={getElementById:k=>ids[k],createElement:()=>new Element(),querySelectorAll:s=>all[s]||[],querySelector:s=>s==='.panel.active'?panels.find(p=>p.classes.has('active')):null};
 let timers=new Map(),tid=0;
 const context={document,window:{matchMedia:()=>({matches:reduced})},setTimeout:f=>{timers.set(++tid,f);return tid},clearTimeout:id=>timers.delete(id)};
 vm.createContext(context);vm.runInContext(code,context);
 const w=context.window;const step=i=>{assert(panels[i].classes.has('active'));assert.equal(ids.simProgress.attrs['aria-valuenow'],String(i+1));assert.equal(panels.filter(p=>p.classes.has('active')).length,1)};
 step(0);assert(ids.stepper.children[1].disabled); w.nextStep();step(1);w.nextStep();step(2);w.nextStep();step(3);
 assert(ids.nextBtn.disabled);w.nextStep();step(3);
 let swipe=(dx,dy=0)=>{const e={pointerType:'touch',pointerId:1,target:new Element(),clientX:100,clientY:100};ids.simStage.listeners.pointerdown(e);ids.simStage.listeners.pointerup({...e,clientX:100+dx,clientY:100+dy})};
 swipe(-100);step(3);
 ids.draftBox.textContent='';ids.draftBox.listeners.input();assert(ids.approveBtn.disabled);w.approveDraft();assert(ids.nextBtn.disabled);
 ids.draftBox.textContent='edited';ids.draftBox.listeners.input();w.approveDraft();assert(!ids.nextBtn.disabled);assert(ids.approvedNote.classes.has('show'));assert.equal(ids.draftBox.attrs.contenteditable,'false');
 swipe(-20);step(3);swipe(-80,100);step(3);swipe(-100);step(4);
 w.nextStep();step(5);w.prevStep();step(4);w.nextStep();step(5);w.nextStep();step(6);assert.equal(ids.ringAmount.textContent,'3 520 000 ₸');w.prevStep();step(5);assert.equal(ids.ringAmount.textContent,'3 100 000 ₸');w.nextStep();w.nextStep();step(7);
 w.restartSim();step(0);assert.equal(ids.draftBox.textContent,'Initial draft');assert(!ids.approvedNote.classes.has('show'));assert(!ids.approveBtn.disabled);w.nextStep();w.nextStep();w.nextStep();assert(ids.nextBtn.disabled);
 chips.find(x=>x.dataset.f==='Финансы').listeners.click();assert.equal(cards.filter(x=>!x.classes.has('hidden-f')).length,2);assert.equal(ids.filterCount.textContent,'Показано: 2');chips[0].listeners.click();assert.equal(cards.filter(x=>!x.classes.has('hidden-f')).length,9);
 console.log('PASS simulated DOM, reduced motion='+reduced+' (steps, approval, empty draft, touch gesture logic, repeat, totals, filters)');
}
