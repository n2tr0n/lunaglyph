"use strict";
function createHalfBlockView({layer, statusRoot, rendering, renderer, columns}) {
    const root=document.createElement('div'),pair=document.createElement('div'),target=document.createElement('div'),markers=document.createElement('div'),status=document.createElement('span');
    root.id='big5-half-block-preview';root.style.pointerEvents='none';root.append(pair,markers,target);layer.append(root);
    status.id='big5-half-block-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');statusRoot.append(status);
    pair.className='big5-half-block-pair';target.className='big5-half-block-target';markers.className='big5-half-block-marks';
    let generation=0,disposed=false;const pending=new Set();
    function clear(){generation++;root.hidden=true;pair.replaceChildren();markers.replaceChildren();status.textContent='';}
    clear();
    function show({outcome:o,isCurrent,color}) {
        clear();if(disposed||!isCurrent())return Promise.resolve();
        const version=generation,valid=()=>!disposed&&version===generation&&isCurrent();
        const task=(async()=>{
            try {
                const canvases=[];
                if(o.cells) {
                    const cells=o.cells,attrs=cells.map(({fg,bg})=>({fg,bg}));
                    if(cells[0].bytes.length===2) {
                        const result=await renderer.renderGlyph({bytes:[...cells[0].bytes],attrs,rendering});
                        if(!valid())return;canvases.push(result.canvas);
                    } else for(let i=0;i<2;i++) {
                        const result=await renderer.renderGlyph({bytes:[...cells[i].bytes],attrs:[attrs[i]],rendering});
                        if(!valid())return;canvases.push(result.canvas);
                    }
                }
                if(!valid())return;
                pair.replaceChildren(...canvases);
                if(o.owner!==null) Object.assign(pair.style,{left:`${o.owner%columns*10}px`,top:`${Math.floor(o.owner/columns)*20}px`});
                const stair = "pixelX" in o.target;
                const size = stair ? 3 : 10;
                const left = o.target.x * 10 + (stair ? o.target.pixelX - 1 : 0);
                const top = o.target.hy * 10 + (stair ? o.target.pixelY % 10 - 1 : 0);
                Object.assign(target.style,{left:`${Math.max(0, left)}px`,top:`${Math.max(0, top)}px`,width:`${size}px`,height:`${size}px`});
                target.dataset.status=o.status;
                for(let q=0;q<4;q++)if(o.approximateMask&(1<<q)) {
                    const mark=document.createElement('div');Object.assign(mark.style,{left:`${(o.owner%columns+q%2)*10}px`,top:`${Math.floor(o.owner/columns)*20+(q>>1)*10}px`});markers.append(mark);
                }
                const reasons={PROTECTED_CONTENT:'protected text or unsupported shape',PAIR_EDGE:'no complete pair at edge',NOT_REPRESENTABLE:'cannot preserve artwork in both Blink phases',BLOCK_UNAVAILABLE:'active resources lack half/full blocks'};
                const count=[0,1,2,3].filter(q=>o.approximateMask&(1<<q)).length;
                const name = stair ? 'Stair Step' : 'Half Block';
                status.textContent=o.status==='refused'?`${name} skipped: ${reasons[o.reason]}.`:o.approximateMask?`${name} approximated${Number.isInteger(color)?` ${color} → ${color-8}`:''}: ${count} quarter(s).`:o.status==='noop'?`${name}: already exact (unchanged).`:`${name}: exact.`;
                root.hidden=false;
            } catch {
                if(valid()){root.hidden=true;status.textContent='Half Block preview unavailable; no artwork changed.';}
            }
        })().finally(()=>pending.delete(task));pending.add(task);return task;
    }
    return {show,clear,idle:async()=>{while(pending.size)await Promise.all([...pending]);},dispose(){if(disposed)return;clear();disposed=true;root.remove();status.remove();}};
}
module.exports={createHalfBlockView};
