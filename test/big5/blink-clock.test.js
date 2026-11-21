const test=require("node:test"),assert=require("node:assert/strict");
function fixture(options={}) {
    let time=0,id=0;const pending=new Map(),phases=[],errors=[],retired=[];
    const {createBlinkClock}=require("../../app/big5/blink-clock");
    const clock=createBlinkClock({now:()=>time,schedule:(callback,delay)=>{if(options.failSchedule)throw Error("schedule");pending.set(++id,{callback,at:time+delay});return id;},
        cancel:key=>{retired.push(pending.get(key)?.callback);pending.delete(key);},onPhase:visible=>{phases.push(visible);if(options.failPhase)throw Error("phase");},onError:error=>errors.push(error)});
    return {clock,phases,pending,errors,retired,options,advance(value){time=value;const due=[...pending].filter(([,p])=>p.at<=time);for(const [key,p]of due){pending.delete(key);p.callback();}},update:(args={})=>clock.update({epoch:0,hasBlink:true,active:true,...args})};
}
test("window phase boundaries and continuous same-epoch edits do not reset cadence",()=>{
    const f=fixture();f.update();assert.deepEqual(f.phases,[true]);assert.equal(f.pending.size,1);
    f.advance(499);f.update();assert.deepEqual(f.phases,[true]);
    f.advance(500);assert.deepEqual(f.phases,[true,false]);
    f.advance(999);f.update();assert.equal(f.pending.size,1);
    f.advance(1000);assert.deepEqual(f.phases,[true,false,true]);
    // Late wakeup follows elapsed time, not callback count.
    f.advance(2600);assert.equal(f.phases.at(-1),false);assert.equal(f.pending.size,1);
});
test("inactive no-blink epoch replacement and disposal cancel stale callbacks",()=>{
    const f=fixture();f.update();f.advance(500);f.update({active:false});
    assert.equal(f.phases.at(-1),true);assert.equal(f.pending.size,0);
    const old=f.retired.at(-1);f.advance(900);f.update();assert.equal(f.phases.at(-1),true);
    old();assert.equal(f.pending.size,1);f.advance(1400);assert.equal(f.phases.at(-1),false);
    f.update({epoch:1});assert.equal(f.phases.at(-1),true);
    f.update({epoch:1,hasBlink:false});assert.equal(f.pending.size,0);
    f.clock.dispose();const count=f.phases.length;f.retired.filter(Boolean).forEach(fn=>fn());f.update();
    assert.equal(f.pending.size,0);assert.equal(f.phases.length,count);
});
test("scheduler and phase publication errors fall back visible without rearming",()=>{
    for(const key of ["failSchedule","failPhase"]){const f=fixture({[key]:true});assert.doesNotThrow(()=>f.update());assert.equal(f.pending.size,0);assert.equal(f.phases.at(-1),true);assert.equal(f.errors.length,1);f.update();assert.equal(f.pending.size,0);}
});
