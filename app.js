import {createViewport} from './viewport.js?r000034';
const $=s=>document.querySelector(s);
const H=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pretty=s=>s.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
function hasIslandPlan(md){
 const outlet=md.appliance_layout?.outlet_reservation;
 return outlet?.bay==='microwave'||outlet?.left_of_dishwasher_center_mm!=null;
}
const labels={island_length:'Length',island_width:'Depth',countertop_height:'Countertop height'};
const pantryViews=['fruit','drygoods','grains'];
const hoodViews=['spicebook','oils','hoodopen','hoodclosed'];
const stationNames={cupboard:'Drinkware',station:'Closed doors',coffee:'Coffee bar',extended:'Slide out',brew:'Jet & kettle',racks:'Sliding shelves',snacks:'Snack bins'};
const names={...stationNames,nellie:'Nellie china',garage:'Appliance tower',pockets:'Side pockets',uppers:'Upper interiors',spicebook:'Spice book',oils:'Oils & baking',hoodopen:'Both doors open',hoodclosed:'Brass fronts',bakeware:'Bakeware',boards:'Walnut board',sponge:'Sponge trays',sinktip:'Tilt open',fruit:'Produce',drygoods:'Flour & nuts',grains:'Rice & legumes',islandplan:'Island plan',waste:'Sink drawer',carriage:'Drawer assembly',service:'Service access',flatware:'1 · Flatware',tools:'2 · Cooking tools',wraps:'3 · Wraps & bags',baking:'4 · Bakeware',coffee:'Coffee bar',extended:'Slide out',cookware:'Cookware',oven:'Wolf oven',fridge:'Sub-Zero',folded:'Fold door',cookopen:'Open wall',spices:'Spice rack',produce:'Produce baskets',cooking:'Cooking wall',returnwall:'Fridge return',hero:'Perspective',wrap:'Stone rear',grip:'Pull detail',front:'Front',rear:'Rear',side:'Side',top:'Top',open:'Open',storage:'Storage drawers',exploded:'Exploded',detail:'Detail'};
function number(mm){const n=Number(mm);if(unit==='mm')return Number(n.toFixed(4))+' mm';
 const inch=n/25.4,thirty=Math.round(inch*32),whole=Math.floor(thirty/32);let a=thirty%32,b=32;
 if(Math.abs(thirty/32-inch)>.000001)return Number(inch.toFixed(4))+' in';
 if(!a)return whole+' in';while(a%2===0){a/=2;b/=2;}return (whole?whole+' ':'')+a+'/'+b+' in';}
function buttonList(items,active,attr){return items.map(([id,label])=>`<button ${attr}="${id}" class="${id===active?'on':''}">${label}</button>`).join('');}
function partInfo(){const p=model.parts.find(x=>x.id===selected);$('#part').value=p?.id||'';$('#partinfo').innerHTML=p?`<b>${H(p.label)}</b><br>${H(p.id)}<br>${p.bounds[1].map((v,i)=>number(v-p.bounds[0][i])).join(' × ')}<br>${H(pretty(p.material))} · ${p.cuttable?'Finished part':'Fixture or hardware study'}`:'Select a part in the 3D view or choose it here.';
 if(p?.motion_group==='PEN-BAR-SWING' && mode==='3d' && $('#cycle')?.isConnected && ['station','coffee','extended'].includes(scene))return;
 if(p?.motion_group && mode==='3d' && !['section','exploded','folded'].includes(scene)){
    const btn=document.createElement('button');
    btn.className='linkbtn';btn.style.display='block';
    btn.textContent=(viewport?.groupIsOpen(p.motion_group)?'Close':'Open')+(model.coffee&&p.motion_group===(model.garage?'PEN-BAR-SWING':'PEN-RIGHT-FOLD')?' coffee bar':p.motion_group==='PEN-COOKWARE'?' cookware bay':p.motion.kind==='slide'?' this drawer':' this door');
    btn.onclick=()=>{viewport.toggleGroup(p.motion_group);
      document.querySelectorAll('[data-wing]').forEach(el=>{
        if(model.wings[el.dataset.wing].group===p.motion_group){
            el.value=viewport.groupIsOpen(p.motion_group)?90:0;
            el.nextElementSibling.textContent=el.value+'°';
        }
      });$('#canvas').refreshMotion?.({detail:p.motion_group});partInfo();};$('#partinfo').append(btn);
 }}
function setupExplore(){
 const canvas=$('#canvas'),bar=$('#trayBar');
 if(canvas.refreshMotion)canvas.removeEventListener('mechanism',canvas.refreshMotion);
 canvas.refreshMotion=null;
 if(mode!=='3d'||!model.coffee?.rack||!['hero','front','returnwall','cooking','top','rear','side','open','islandplan','fridge','oven'].includes(scene))return;
 const labels={
   'PEN-BAR-SWING':'Coffee bar & shelves','PEN-PLATES-LOWER':names.cupboard,'PEN-PLATES-UPPER':names.nellie,
   'PEN-DL-4':'Flatware','PEN-DL-3':'Knives & serving','PEN-DL-2':'Wraps & bags','PEN-DL-1':'Baking tools',
   'PEN-RIGHT-FOLD':'Appliance tower','PEN-HOOD-OILS':'Oils','PEN-HOOD-SPICES':'Spices',
   'PEN-PRODUCE-DOOR':'Produce pantry','PEN-COOKWARE':'Pots & pans','PEN-SPICE-OPEN':'Boards & utensils',
   'ISL-SINK-WASTE-PULLOUT':'Waste & recycling','ISL-SINK-TILT':'Sponge tray','ISL-LEFT-STORAGE-DRAWER':'Microwave base drawer',
   'ISL-LEFT-WOLF-DRAWER':'Microwave','PEN-COLD-SWING':'Refrigerator','PEN-FREEZE-1':'Freezer 1','PEN-FREEZE-2':'Freezer 2',
   'PEN-UPPER-COFFEE-FACE-1':'Above appliances','PEN-UPRETURN-PANTRY-FACE-1':'Upper pantry · left',
   'PEN-UPRETURN-PANTRY-FACE-2':'Upper pantry · right','PEN-UPRETURN-COLD-FACE-1':model.reserve?.views.lids?'Above fridge · left':'Above refrigerator','PEN-UPRETURN-COLD-FACE-2':'Above fridge · right','PEN-PYREX':'Pyrex rollout',
   'ISL-RIGHT-ASKO-PANEL':'Dishwasher','PEN-OVEN-LOW':'Oven','PEN-SLIDE-LOW':'Dry food','PEN-FOLD-LOW':'Lower pantry'
 };
 const groups=viewport.mechanisms().filter(id=>labels[id]);
 if(!groups.length)return;
 $('.stage-label').textContent='Tap a door or drawer to toggle · Drag to orbit';
 bar.style.display='flex';
 bar.innerHTML='<select id="mechanism" aria-label="Door or drawer"></select><button id="motionToggle"></button><button id="closeAll">Close all</button><span class="help" id="motionState" aria-live="polite"></span>';
 const select=$('#mechanism');
 for(const id of Object.keys(labels))if(groups.includes(id))select.add(new Option(labels[id],id));
 const refresh=e=>{
   if(groups.includes(e?.detail))select.value=e.detail;
   const open=viewport.groupIsOpen(select.value);
   $('#motionToggle').textContent=open?'Close':'Open';
   $('#motionState').textContent=groups.filter(id=>viewport.groupIsOpen(id)).length+' open · Preview motion';
 };
 canvas.refreshMotion=refresh;canvas.addEventListener('mechanism',refresh);
 select.onchange=refresh;
 $('#motionToggle').onclick=()=>{viewport.toggleGroup(select.value);refresh();partInfo();};
 $('#closeAll').onclick=()=>{viewport.closeAll();refresh();partInfo();};
 refresh();
}
function switchView(){
 document.querySelector('h2').textContent=scene==='pockets'?'Plate doors':names[scene]||model.garage.flatMap(r=>r.items).find(i=>i.view===scene)?.name||'Section';
 history.replaceState(null,'','#'+scene+(mode==='3d'?'/3d':''));
const is3d=mode==='3d';$('#hero').style.display=is3d?'none':'block';$('#canvas').style.display=is3d?'block':'none';
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode));
 if(is3d&&!viewport){try{viewport=createViewport($('#canvas'),model,{onSelect:p=>{selected=p?.id;partInfo();}});viewport.select(selected);}catch(e){status('Interactive viewer could not start. '+e.message,true);mode='render';switchView();return;}}
 const product=model.garage?.flatMap(row=>row.items).find(i=>i.view===scene);
 document.querySelectorAll('.catalog button').forEach(b=>b.classList.toggle('active',b.dataset.view===scene));
 if(is3d && scene==='grip')scene='storage';
 if(is3d){const pose=scene==='waste'?'waste':['bulk','lids','racks','turntable','brew','corner','pets','garage','pockets','spicebook','oils','hoodopen','bakeware','boards','sinktip','sponge','coffee','extended','cookware','cookopen','spices','produce'].includes(scene)?'open':['folded','open','storage','exploded','section'].includes(scene)?scene:'closed';viewport.setMode(pose);viewport.setView((model.drinkware&&stationNames[scene])||product||model.reserve?.views[scene]?scene:['nellie','garage','pockets','uppers','returnwall',...hoodViews,'bakeware','boards','sponge','sinktip',...pantryViews,'islandplan','waste','carriage','service','flatware','tools','wraps','baking','coffee','extended','oven','fridge','cookware','folded','cooking','cookopen','spices','produce','front','rear','side','top','storage','wrap'].includes(scene)?scene:'hero');}
 else if(scene==='section')scene='hero';
 if(!is3d)$('#hero').src=asset('renders/'+scene+'.png');
 $('.stage-label').textContent=is3d?'Drag to orbit · Shift-drag to pan · Scroll to zoom':((model.door_actions&&scene==='pockets'?'Plate doors':product?.name||names[scene])+' · '+state.summary.renderer.split(' path tracer')[0]);
 const drawerViews=model.drawers?.levels||[];
 const layout=drawerViews.find(d=>d.view===scene);
 if(drawerViews.length) $('#drawerSummary').textContent=drawerViews.find(d=>d.view===scene)?.summary||'';
 if(model.pantry){
   const bank=model.pantry,row=bank.rows[pantryViews.indexOf(scene)];
   $('#pantryMap').textContent=row?.title||'';
 }
 const basic=model.room?.left_upper?['hero','cooking','returnwall','front',...(model.coffee?.rack?['hero','cooking','returnwall','front']:[]),...(model.drinkware?Object.keys(stationNames):[]),...(model.reserve?["uppers",...Object.keys(model.reserve.views)]:[]),...(drawerViews[0]?.zones?drawerViews.map(r=>r.view):[]),...(model.nellie?['nellie']:[]),...(product||scene==='garage'?['garage']:[]),...(model.door_actions?['pockets','oils','spicebook','sinktip']:[]),...(model.garage?['garage','coffee','extended','front']:[]),...(model.room.stone_top?['cooking','pockets','returnwall','hero']:[]),...(model.room.cabinet_top?['cooking','returnwall','uppers','hero']:[]),...(model.wings?hoodViews:[]),...(model.cookware?.rack?['produce','bakeware','boards','spices']:[]),...(model.pantry?['sinktip','sponge',...pantryViews]:[]),...(hasIslandPlan(model)?['islandplan']:[]),...(model.appliance_layout?.sink_storage?.service?['waste','carriage','service']:[]),...drawerViews.map(d=>d.view),...(model.coffee?['coffee','extended']:[]),'hero','cooking',...(model.room.fold_joint?['folded']:[]),'cookopen',...(model.room.tray_depth?['cookware','oven','fridge']:[]),...(is3d?[]:['returnwall']),'top']:model.room&&!is3d?['hero','cooking','returnwall','top','open']:['hero','front','rear',...(model.appliance_layout?.finishes?['wrap']:[]),'side','top'];
 const views=is3d?[...basic,...(model.appliance_layout?.sink_storage?['storage']:[]),'open','exploded','section']:basic;
 $('#views').innerHTML=buttonList([...new Set(views)].map(k=>[k,model.door_actions&&k==='pockets'?'Plate doors':names[k]||'Section']),scene,'data-view');
 const trayBar=$('#trayBar');
 trayBar.replaceChildren();
 trayBar.style.display=(scene==='cookware'&&model.cookware)?'flex':'none';
 if(product){
   trayBar.style.display='flex';
   trayBar.innerHTML=`<button data-view="garage">← Tower</button><strong>${H(product.model)}</strong><span>${product.size.map(v=>Number(v.toFixed(2))).join(' × ')} mm · W × D × H</span><span>${Number(product.clear_above.toFixed(2))} mm above</span>`;
   if(/^https:\/\//.test(product.url))trayBar.innerHTML+=`<a class="linkbtn" href="${H(product.url)}" target="_blank" rel="noopener noreferrer">Product reference ↗</a>`;
 }
 if(model.drinkware&&is3d&&scene==='cupboard'){
   trayBar.style.display='flex';
   trayBar.innerHTML=buttonList([['0','All rows'],['1','Front row'],['2','Second row'],['3','Third row']],'0','data-cup');
   trayBar.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
     viewport.cupRow(Number(btn.dataset.cup));
     trayBar.querySelectorAll('button').forEach(t=>t.classList.toggle('on',btn===t));
   });
 }
 if(model.reserve?.views.lids&&scene==='bulk'&&is3d){
   trayBar.style.display='flex';
   trayBar.innerHTML='<label>Pyrex access <input type="range" min="0" max="100" value="100" id="cycle"></label><output id="cycleLabel"></output><button id="parkPyrex">Close</button>';
   const slider=$('#cycle'),btn=$('#parkPyrex');
   slider.oninput=()=>{
     const v=Number(slider.value);
     viewport.setCycle(v/100);
     btn.textContent=v?'Close':'Open';
     $('#cycleLabel').textContent=v===0?'Closed':v<50?'Slide left · swing right':v===50?'General shelf':v<=80?'Glass tray forward':'Lid file right';
   };
   btn.onclick=()=>{slider.value=Number(slider.value)?0:100;slider.oninput();};
   slider.oninput();
 }
 if(model.drinkware&&is3d&&['station','coffee','extended'].includes(scene)){
   trayBar.style.display='flex';
   const start={station:0,coffee:50,extended:100}[scene];
   trayBar.innerHTML=`<label>Opening sequence <input type="range" min="0" max="100" value="${start}" id="cycle"></label><output id="cycleLabel"></output>`;
   const update=()=>{
     const v=Number($('#cycle').value);
     viewport.setCycle(v/100);
     $('#cycleLabel').textContent=v===0?'Closed':v<50?'Slide left · fold right':v===50?'Doors open':v<=80?'Extend both appliances':model.coffee.rack?'Slide shelves to the right':'Slide & rotate the corner shelves';
   };
   $('#cycle').oninput=update;update();
 }
 if(model.reserve&&['pets','corner'].includes(scene)&&is3d){
   trayBar.style.display='flex';
   trayBar.innerHTML='<button id="sideShift">Park in corner</button><span>Side travel · '+model.reserve.travel+' mm</span>';
   $('#sideShift').onclick=e=>{
     for(const i of scene==='pets'?[2]:model.drinkware?[2,3]:[0,1,2,3])viewport.toggleGroup('PEN-RS-SHIFT'+i);
     e.currentTarget.textContent=viewport.groupIsOpen('PEN-RS-SHIFT2')?'Park in corner':'Bring into opening';
   };
 }
 if(scene==='nellie'&&is3d){
   trayBar.style.display='flex';
   trayBar.innerHTML='<button aria-pressed="false" id="backRow">Reveal rear stacks</button><span>Two banks · 48 pieces each</span>';
   if(model.split||model.drinkware?.split){
     trayBar.querySelector('span').textContent='48 dishes · 12 stems';
     $('#backRow').textContent='Reveal rear row';
   }
   $('#backRow').onclick=event=>{
     const button=event.currentTarget, rear=button.getAttribute('aria-pressed')==='false';
     button.setAttribute('aria-pressed',String(rear));
     button.textContent=(model.split||model.drinkware?.split)?(rear?'Restore front row':'Reveal rear row'):(rear?'Restore front stacks':'Reveal rear stacks');
     viewport.showRear(rear);
   };
 }
 if(model.garage&&scene==='garage'){
   const titles=['Toaster','Bread maker','Juicer + blender','Fast Slow GO','Smart Scoop','Sous Chef + grinder'];
   trayBar.style.display='flex';
   trayBar.innerHTML=buttonList([['0','All levels'],...model.garage.map(({level})=>[String(level),level+' · '+titles[level-1]])],'0','data-shelf')+'<span id="shelfDetails" class="help" aria-live="polite"></span>';
   const buttons=trayBar.querySelectorAll('[data-shelf]');
   const showLevel=i=>{
      const row=model.garage[i-1];
      buttons.forEach(el=>el.classList.toggle('on',Number(el.dataset.shelf)===i));
      $('#shelfDetails').textContent=!row?'Select a level to inspect the stored dimensions.':number(row.floor)+' above floor · '+number(row.clear)+' clear · '+row.items.map(item=>item.model+' ('+item.size.map(v=>v.toFixed(1)).join(' × ')+' mm)').join(' then ')+(i>3?' · High storage needs review.':'');
      if(is3d)viewport.highlightShelf(row);
      trayBar.querySelectorAll('[data-inspect]').forEach(b=>b.remove());
      for(const item of row?.items||[]){
          if(!item.view)continue;
          const b=document.createElement('button');
          b.dataset.inspect=item.view;b.textContent='Inspect '+item.name;
          b.onclick=()=>{scene=item.view;switchView();};
          trayBar.append(b);
      }
   };
   buttons.forEach(el=>el.onclick=()=>showLevel(Number(el.dataset.shelf)));
   showLevel(0);
 }
 if(model.cookware&&scene==='cookware'){
   trayBar.innerHTML='Inspect '+buttonList([['0','All levels'],['4','4 · Top'],['3','3'],['2','2'],['1','1 · Base']],'0','data-tray')+'<span class="help" id="trayItems">Select a level for full extension in 3D.</span>';
   trayBar.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
     const i=Number(btn.dataset.tray);
     if(mode!=='3d'){mode='3d';switchView();}
     if(!viewport)return;
     viewport.showTray(i);
     trayBar.querySelectorAll('button').forEach(el=>el.classList.toggle('on',Number(el.dataset.tray)===i));
     $('#trayItems').textContent=i?model.cookware.levels[i-1].items.map(o=>o.label).join('  ·  '):'Staggered inspection view';
     partInfo();
   });
 }
 if(is3d && hoodViews.includes(scene)){
    trayBar.style.display='flex';
    const keys=scene==='spicebook'?['R']:scene==='oils'?['L']:['L','R'];
    trayBar.innerHTML=keys.map(k=>`<label>${k==='L'?'Oils':'Spices'} <input type="range" min="0" max="90" data-wing="${k}" value="${scene==='hoodclosed'?0:90}"> <output></output></label>`).join('');
    trayBar.querySelectorAll('[data-wing]').forEach(input=>{
        input.nextElementSibling.textContent=input.value+'°';
        input.oninput=()=>{
            viewport.setWing(model.wings[input.dataset.wing].group,Number(input.value));
            input.nextElementSibling.textContent=input.value+'°';
            partInfo();
        };
    });
 }
 if(is3d&&model.door_actions&&scene==='pockets'){
    trayBar.style.display='flex';
    trayBar.innerHTML=buttonList([['LOWER','Lower plate door'],['UPPER','Upper plate door'],['RIGHT','Appliance pocket']],'','data-plate');
    trayBar.querySelectorAll('[data-plate]').forEach(b=>{
       const id=b.dataset.plate==='RIGHT'?'PEN-RIGHT-FOLD':'PEN-PLATES-'+b.dataset.plate;
       const sync=()=>{b.classList.toggle('on',viewport.groupIsOpen(id));b.setAttribute('aria-pressed',viewport.groupIsOpen(id));};
       sync();
       b.onclick=()=>{viewport.toggleGroup(id);sync();partInfo();};
    });
 }
 if(is3d&&model.door_actions&&['oils','spicebook','sinktip','sponge'].includes(scene)){
    const wing=scene==='oils'?'L':scene==='spicebook'?'R':null;
    const id=wing?model.wings[wing].group:'ISL-SINK-TILT';
    const cfg=model.door_actions;
    trayBar.style.display='flex';
    const buttons=buttonList([['closed','Closed'],['press','Press'],['release','Release'],['open','Open']],'open','data-release');
    if(wing)trayBar.insertAdjacentHTML('beforeend',buttons);
    else trayBar.innerHTML=buttons;
    const status=document.createElement('span');
    status.className='help'; status.setAttribute('aria-live','polite');
    trayBar.append(status);
    const slider=trayBar.querySelector('[data-wing]');
    const reset=()=>{trayBar.querySelectorAll('[data-release]').forEach(el=>el.classList.remove('on'));status.textContent='';};
    if(slider)slider.addEventListener('input',reset);
    trayBar.querySelectorAll('[data-release]').forEach(b=>b.onclick=()=>{
        const phase=b.dataset.release;
        viewport.setRelease(id,phase);
        reset();b.classList.add('on');
        if(slider){
          const angle=phase==='closed'?0:Math.abs(cfg.push[id][phase+'_deg']);
          slider.value=phase==='press'?0:angle;
          slider.nextElementSibling.textContent=(phase==='press'?'-':'')+Number(angle.toFixed(2))+'°';
        }
        status.textContent=phase==='press'?cfg.press_mm+' mm inward · study':phase==='release'?cfg.release_mm+' mm outward · study':'';
        partInfo();
    });
 }
 if(model.pantry?.door && scene==='produce'){
    trayBar.style.display='flex';
    trayBar.innerHTML=buttonList([['-1','Door only'],['0','All three'],['1','Top'],['2','Middle'],['3','Bottom']],'0','data-bank');
    trayBar.querySelectorAll('[data-bank]').forEach(b=>b.onclick=()=>{
       const i=Number(b.dataset.bank);
       if(mode!=='3d'){mode='3d';switchView();}
       if(!viewport)return;
       viewport.showBank(i);
       trayBar.querySelectorAll('[data-bank]').forEach(el=>el.classList.toggle('on',Number(el.dataset.bank)===i));
    });
 }
 if((model.split||model.drinkware?.split)&&$('#drawerSummary')){
   if(scene==='cupboard')$('#drawerSummary').textContent='From the bottom up · 12 dinner and 12 salad plates, then mugs and water glasses, then 12 cereal and 12 small bowls. Extra mugs, tea and espresso cups sit higher up.';
   if(scene==='nellie')$('#drawerSummary').textContent='Reserve · 12 of each Nellie dish, six wine glasses and six Champagne flutes. High storage requires assisted access.';
 }
 if(model.reserve?.views.lids&&$('#drawerSummary')){
   if(scene==='bulk')$('#drawerSummary').textContent='48 bases in ten stacks. Open halfway to use the empty lower shelf. Extend fully to bring the lid rack across. Keep produce closed during rollout.';
   if(scene==='lids')$('#drawerSummary').textContent='Front row · 6-cup and 3-cup rectangles, then 4-cup rounds. Back row · 4-cup squares, 2-cup rectangles and 1-cup rounds. Lid spacing is provisional.';
   if(scene==='returnwall')$('#drawerSummary').textContent='The two doors above the refrigerator open independently. Pyrex and produce share the corner and must open separately.';
 }
 setupExplore();
 $('#strip').innerHTML=is3d?'': [...(model.room?.tray_depth?['cookware','oven','fridge']:[]),...(model.room?.left_upper?['spices','produce']:[]),...(model.room?['front','rear','side']:['hero']),...(model.appliance_layout?.sink_storage?['storage']:[]),...(model.appliance_layout?.finishes?['grip','wrap']:[]),'open','exploded','detail'].map(k=>`<button class="thumb ${scene===k?'on':''}" data-view="${k}"><img src="${asset('renders/'+k+'.png')}" alt="">${names[k]}</button>`).join('');
 $('#strip').style.display=is3d?'none':'flex';document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{scene=b.dataset.view;switchView();});partInfo();}
const state={summary:{renderer:'Mitsuba'}};
let model,viewport,selected,unit='in',scene='hero',mode='render';
const asset=p=>'./'+p+'?r000034';
const status=msg=>$('#status').textContent=msg;
names.spices='Round board';names.produce='Pantry door';names.section='Section';
async function boot(){
 const res=await fetch('./model.json?r000034');
 if(!res.ok)throw Error('Model unavailable');
 model=await res.json();
 if(model.split){
   stationNames.cupboard=names.cupboard='Everyday dishes';
   names.nellie='Reserve & stemware';
 }
 if(model.drinkware&&!model.coffee.rack){
   delete stationNames.racks;delete names.racks;
   stationNames.turntable=names.turntable='Lazy Susan';
 }
 Object.assign(names,model.reserve?.views||{});
 if(model.drinkware)Object.assign(names,{tools:'2 · Knives & serving',baking:'4 · Baking tools'});
 const products=model.garage.flatMap(row=>row.items);
 $('#catalog').innerHTML=products.map(i=>`<button data-view="${H(i.view)}"><img loading="lazy" src="./renders/${H(i.view)}.png" alt="">${H(i.name)}</button>`).join('');
 $('#part').add(new Option('Choose a component',''));
 for(const p of model.parts)$('#part').add(new Option(p.assembly+' · '+p.label,p.id));
 $('#part').onchange=e=>{selected=e.target.value;if(selected)mode='3d';switchView();viewport?.select(selected);};
 $('#units').onchange=e=>{unit=e.target.value;partInfo();};
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;switchView();});
 const route=()=>{
   const [key,variant]=location.hash.slice(1).split('/');
   scene=model.scenes.includes(key)||key==='section'?key:'hero';
   mode=(variant==='3d'||!key||scene==='section')?'3d':'render';
   switchView();
 };
 window.addEventListener('hashchange',route);
 status('');route();
}
boot().catch(e=>{status('Could not load the preview. Please reload the page.');console.error(e)});
