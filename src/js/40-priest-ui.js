/* Clean rebuild module: Priest hand, HUD, menu, interactive tutorial. Original execution order preserved. */

/* source: compactPriestHandCarouselScript */
(()=>{
  'use strict';
  const carouselState=new Map();
  function stateForPlayer(){
    const key=Number.isFinite(S?.current)?S.current:0;
    if(!carouselState.has(key))carouselState.set(key,{index:0,cardId:null});
    return carouselState.get(key);
  }
  function clampIndex(i,n){return n?Math.max(0,Math.min(n-1,i||0)):0}
  function selectedIndex(hand){
    const st=stateForPlayer();
    // Empowering can request a one-time hand focus. Putting that card at the
    // carousel center guarantees it is one of the two full front cards.
    if(S?._focusHandCardId){
      const focusId=S._focusHandCardId;
      const focusIndex=hand.findIndex(c=>c.id===focusId);
      delete S._focusHandCardId;
      if(focusIndex>=0){st.index=focusIndex;st.cardId=focusId;return focusIndex}
    }
    if(st.cardId){
      const found=hand.findIndex(c=>c.id===st.cardId);
      if(found>=0){st.index=found;return found}
    }
    st.index=clampIndex(st.index,hand.length);
    st.cardId=hand[st.index]?.id||null;
    return st.index;
  }
  function enhanceHandCarousel(){
    const handHost=document.getElementById('handContent');
    const handEl=handHost?.querySelector('.hand');
    if(!handEl||!S?.started||!S.players?.length)return;
    const hand=S.players[S.current]?.hand||[];
    const cards=[...handEl.children].filter(el=>el.classList?.contains('card'));
    if(!cards.length)return;
    // Keep a reference to the rendered seat, including a remote player's
    // read-only turn. Rotating the hand must not rebuild the Priest panel.
    const state=stateForPlayer(),n=cards.length;
    let idx=selectedIndex(hand);
    handEl.classList.add('carouselTrack');
    cards.forEach(card=>card.classList.add('carouselCard'));
    const wrap=document.createElement('div');
    wrap.className='handCarousel twoFrontMode fourVisibleMode';
    wrap.tabIndex=0;
    wrap.setAttribute('role','region');
    wrap.setAttribute('aria-label','Priest hand carousel');
    handEl.parentNode.insertBefore(wrap,handEl);wrap.appendChild(handEl);
    const prev=document.createElement('button');prev.type='button';prev.className='btn carouselNav carouselPrev';prev.setAttribute('aria-label','Previous Priest card');prev.textContent='‹';prev.disabled=n<2;
    const next=document.createElement('button');next.type='button';next.className='btn carouselNav carouselNext';next.setAttribute('aria-label','Next Priest card');next.textContent='›';next.disabled=n<2;
    wrap.insertBefore(prev,handEl);wrap.appendChild(next);
    const meta=document.createElement('div');
    meta.className='carouselMeta';
    meta.innerHTML='<span class="carouselCount" aria-live="polite"></span><span class="carouselHint"></span>';
    meta.lastElementChild.textContent=n>2?'Use ‹ › or tap a rear card to rotate':'Use ‹ › to rotate cards';
    wrap.appendChild(meta);
    const slots=[];
    function selectIndex(index){
      idx=(index+n)%n;
      state.index=idx;
      state.cardId=hand[idx]?.id||null;
      const right=(idx+1)%n;
      cards.forEach((card,i)=>{
        const slot=i===idx?'is-center':i===right?'is-right':
          i===(idx+n-1)%n?'is-back-left':i===(idx+2)%n?'is-back-right':null;
        if(slots[i]===slot)return;
        if(slots[i])card.classList.remove(slots[i]);
        slots[i]=slot;
        const front=i===idx||i===right;
        card.hidden=!slot;
        card.setAttribute('aria-hidden',String(!front));
        card.onclick=null;
        if(!slot)return;
        card.classList.add(slot);
        const actions=card.querySelector('.actions');
        actions?.toggleAttribute('inert',!front);
        if(!front){
          card.onclick=()=>selectIndex(slot==='is-back-left'?idx-1:idx+1);
          return;
        }
        // Make long descriptions scroll independently of Play and Discard.
        const body=actions?.parentElement;
        if(body&&!body.querySelector('.cardDescription')){
          const copy=document.createElement('div');
          copy.className='cardDescription';
          while(body.firstChild!==actions)copy.appendChild(body.firstChild);
          body.prepend(copy);
        }
      });
      const range=n>1?`${idx+1} &amp; ${right+1}`:String(idx+1);
      meta.firstElementChild.innerHTML=`<b>${range}</b> / ${n}`;
      wrap.dispatchEvent(new Event('sanctumhandchange',{bubbles:true}));
    }
    selectIndex(idx);
    prev.onclick=()=>selectIndex(idx-1);next.onclick=()=>selectIndex(idx+1);
    wrap.onkeydown=e=>{
      if(e.target.closest('button,input,select,textarea'))return;
      if(e.key==='ArrowLeft'){e.preventDefault();selectIndex(idx-1)}
      else if(e.key==='ArrowRight'){e.preventDefault();selectIndex(idx+1)}
    };
    let startX=null;
    wrap.onpointercancel=()=>{startX=null};
    wrap.onpointerdown=e=>{if(e.target.closest('button'))return;startX=e.clientX};
    wrap.onpointerup=e=>{if(startX===null)return;const dx=e.clientX-startX;startX=null;if(Math.abs(dx)<38)return;selectIndex(idx+(dx<0?1:-1))};
  }
  const baseRenderPlayer=renderPlayer;
  renderPlayer=function(){const out=baseRenderPlayer();enhanceHandCarousel();return out};
  // Apply immediately when loading a saved/in-progress run.
  if(S?.started)renderPlayer();
})();


/* source: leftHandRightCharacterScript */
(()=>{
  'use strict';
  const handPanel=document.getElementById('handPanel');
  const handContent=document.getElementById('handContent');
  const ritualPanel=document.getElementById('ritualPanel');
  if(!handPanel||!handContent||!ritualPanel||document.getElementById('handCharacterStage'))return;
  const stage=document.createElement('div');stage.id='handCharacterStage';stage.className='handCharacterStage';
  const cards=document.createElement('div');cards.className='handCharacterCards';
  const priest=document.createElement('div');priest.className='handCharacterPriest';
  handPanel.insertBefore(stage,handPanel.firstChild);
  stage.appendChild(cards);stage.appendChild(priest);
  cards.appendChild(handContent);priest.appendChild(ritualPanel);
})();


// Reuse this badge when the player rotates their hand. The Relics button
// attaches next to it before the full encounter HUD refreshes.
(()=>{
  'use strict';
  const badge=document.createElement('span');
  badge.id='actionCinderBadge';
  badge.className='badge cinderActionBadge';
  badge.innerHTML='Cinders: <b id="actionCinders">0</b>';
  const previous=renderPlayer;
  renderPlayer=function(){
    const result=previous.apply(this,arguments);
    const tracker=document.querySelector('#ritualContent .ritualTracker');
    if(tracker){
      badge.firstElementChild.textContent=String(Math.max(0,Number(S?.rogue?.cindersRun)||0));
      tracker.appendChild(badge);
    }
    return result;
  };
})();

/* source: legacyCloseHeaderOrderCenteredHandScript */
(()=>{
  'use strict';

  function closeLegacySafely(){
    const modal=document.getElementById('rogueLegacyModal');
    if(!modal)return;
    const r=(S&&S.rogue&&S.rogue.enabled)?rogueState():null;
    if(r&&r.legacyCheckpoint){
      // A checkpoint has no active combat state to return to; closing advances to
      // the next cycle so the player can never become trapped behind the shop.
      rogueliteContinueAfterLegacy();
      return;
    }
    modal.classList.add('hidden');
    resumeTurnTimerIfReady();
  }

  function ensureLegacyDismiss(){
    const box=document.querySelector('#rogueLegacyModal .rogueModalBox');
    if(!box)return;
    let btn=document.getElementById('rogueLegacyDismiss');
    if(!btn){
      btn=document.createElement('button');
      btn.type='button';
      btn.id='rogueLegacyDismiss';
      btn.className='btn';
      btn.textContent='Close ✕';
      btn.setAttribute('aria-label','Close Legacy Store');
      box.insertBefore(btn,box.firstChild);
    }
    btn.onclick=closeLegacySafely;
  }

  if(typeof rogueliteOpenLegacy==='function'){
    const priorOpen=rogueliteOpenLegacy;
    rogueliteOpenLegacy=function(forceCheckpoint=false){
      const out=priorOpen(forceCheckpoint);
      ensureLegacyDismiss();
      return out;
    };
  }

  ensureLegacyDismiss();
  document.title='Sanctum of the Damned';
})();

/* source: tabMenuOnlyScript */
(()=>{
  'use strict';
  function addMenuButton(id,label,handler,cls='btn'){
    const host=document.querySelector('#pauseOverlay .pauseActions');
    if(!host||document.getElementById(id))return;
    const b=document.createElement('button');
    b.type='button'; b.id=id; b.className=cls; b.textContent=label;
    b.addEventListener('click',handler);
    const resume=document.getElementById('resumeGameBtn');
    host.insertBefore(b,resume||null);
  }
  function clickExisting(id){const el=document.getElementById(id);if(el)el.click();}
  addMenuButton('pauseRulesBtn','Rules',()=>clickExisting('rulesBtn'));
  addMenuButton('pauseDemonDeckBtn','Demon Deck',()=>clickExisting('demonDeckBtn'));
  addMenuButton('pauseBossDeckBtn','Boss Deck',()=>clickExisting('bossDeckBtn'));
  addMenuButton('pauseRunGuideBtn','Run Guide',()=>{
    if(typeof rogueliteShowGuide==='function')rogueliteShowGuide();
    else clickExisting('tutorialBuildBadge');
  });
  addMenuButton('pauseLegacyBtn','Legacy',()=>{
    if(typeof rogueliteOpenLegacy==='function')rogueliteOpenLegacy(false);
    else clickExisting('rogueLegacyBtn');
  });
  // Keep Resume visually last.
  const host=document.querySelector('#pauseOverlay .pauseActions');
  const resume=document.getElementById('resumeGameBtn');
  if(host&&resume)host.appendChild(resume);
})();


/* source: rogueliteInteractiveTutorialScript */
(function(){
 'use strict';
 const setup=document.getElementById('setupModal');
 const setupActions=setup?.querySelector('.modalbox > div:last-child');
 const start=document.getElementById('startBtn');
 const intro=document.getElementById('rogueTutorialIntro');
 const coach=document.getElementById('rogueTutorialCoach');
 const progress=document.getElementById('rogueTutorialProgress');
 const title=document.getElementById('rogueTutorialTitle');
 const body=document.getElementById('rogueTutorialBody');
 const task=document.getElementById('rogueTutorialTask');
 const prev=document.getElementById('rogueTutorialPrevBtn');
 const next=document.getElementById('rogueTutorialNextBtn');
 const helper=document.getElementById('rogueTutorialHelperBtn');
 let active=false,index=0,poll=null,savedSetup=null,mergeShown=false,linkedShown=false;
 let demoOpen='',demoWard='',demoLaw='';
 if(setupActions&&start&&!document.getElementById('setupTutorialBtn')){
   const b=document.createElement('button');
   b.className='btn';b.id='setupTutorialBtn';b.type='button';b.textContent='Play Tutorial';b.style.flex='1';
   start.insertAdjacentElement('afterend',b);
 }
 const setupTutorialBtn=document.getElementById('setupTutorialBtn');

 function captureSetup(){
   const count=Number(document.getElementById('playerCount')?.value||1);
   const players=[];
   for(let i=0;i<count;i++)players.push({name:document.getElementById(`pname${i}`)?.value||'',char:document.getElementById(`pchar${i}`)?.value||''});
   return {count,timer:document.getElementById('turnTimerSelect')?.value||'60',players};
 }
 function restoreSetup(){
   const snap=savedSetup;
   const count=document.getElementById('playerCount');
   if(count&&snap)count.value=String(snap.count||1);
   setupPlayersUI();
   if(snap){
     const timer=document.getElementById('turnTimerSelect');if(timer)timer.value=snap.timer||'60';
     (snap.players||[]).forEach((p,i)=>{let n=document.getElementById(`pname${i}`),c=document.getElementById(`pchar${i}`);if(n)n.value=p.name;if(c&&p.char)c.value=p.char});
   }
 }
 function tutorialCard(name){
   const base=(window.PRIEST||PRIEST||[]).find(c=>c.n===name);
   return base?{...base,id:`tutorial-${name.replace(/\W/g,'').toLowerCase()}-${uid()}`,empowered:false,empowerPaid:false}:null;
 }
 function seedPracticeHand(){
   const p=currentPlayer();if(!p)return;
   const names=['Quick Prayer','Smite','Smite','Divine Shield'];
   const cards=names.map(tutorialCard).filter(Boolean);
   if(cards.length>=3)p.hand=cards;
 }
 function makeLesser(base,tag='practice'){
   const d={...base,id:`tutorial-${tag}-${uid()}`,greater:false,cur:base.hp,status:{}};
   if(S?.rogue?.enabled&&typeof window.__rogueliteMutateDemon==='function')window.__rogueliteMutateDemon(d);
   d.cur=demonMaxHP(d);return d;
 }
 function seedPracticeDemon(){
   if(!S?.started)return;
   S.rooms=[[],[],[],[]];
   const base=DEMON_TYPES[0];
   if(base)S.rooms[0].push(makeLesser(base,'starter'));
 }
 function clearFocus(){document.querySelectorAll('.rogueTutorialFocus').forEach(el=>el.classList.remove('rogueTutorialFocus'))}
 function resolveTarget(step){try{return typeof step.target==='function'?step.target():document.querySelector(step.target)}catch(e){return null}}
 function focusStep(){clearFocus();const el=resolveTarget(steps[index]);if(el){el.classList.add('rogueTutorialFocus');try{el.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){}}}
 function pause(){try{pauseTurnTimer(false)}catch(e){try{clearTurnTimerInterval()}catch(_){}}}
 function checkDone(step){try{return !step.check||!!step.check()}catch(e){return false}}
 function updateTask(){
   if(!active)return;
   const step=steps[index],done=checkDone(step);
   task.classList.toggle('done',done);
   task.innerHTML=step.task?`${done?'✓ ':''}${step.task}${done?'':' <small style="display:block;margin-top:4px;opacity:.72">Optional practice — Next is always available.</small>'}`:'Read this step, then continue.';
   next.disabled=false;
   next.textContent=index===steps.length-1?'Return to Setup':'Next';
   next.title=done?'Task complete — continue.':'Practice is optional — you can continue now and return with Previous.';
   helper.classList.toggle('hidden',!step.helper);
   if(step.helper)helper.textContent=step.helperLabel||'Practice Helper';
   pause();
 }
 function showStep(){
   if(!active)return;
   const step=steps[index];
   closeTutorialDemo();
   closeTutorialCrucifix();
   progress.textContent=`Tutorial ${index+1} / ${steps.length}`;
   title.textContent=step.title;body.innerHTML=step.body;
   coach.classList.toggle('rogueTutorialTopRight',!!step.priestFocus);
   prev.disabled=index===0;helper.onclick=step.helper||null;
   focusStep();updateTask();
   if(step.demo==='crucifix')openTutorialCrucifix();
   else if(step.demo)openTutorialDemo(step.demo);
 }
 function finishTutorial(message='Tutorial complete — choose your real run setup.'){
   closeTutorialDemo();
   closeTutorialCrucifix();
   active=false;mergeShown=false;linkedShown=false;demoWard='';demoLaw='';
   window.__sanctumTutorialMode=false;window.__rogueliteTutorialSession=false;document.body.classList.remove('rogue-tutorial-active');
   if(poll){clearInterval(poll);poll=null}clearFocus();coach.classList.remove('rogueTutorialTopRight');coach.classList.add('hidden');intro.classList.add('hidden');
   try{clearTurnTimerInterval()}catch(e){}
   S=freshState();
   restoreSetup();
   const cancel=document.getElementById('setupCancelBtn');if(cancel)cancel.classList.add('hidden');
   pauseTurnTimer(true);setup?.classList.remove('hidden');
   try{showGameStatus(message,'good')}catch(e){}
 }
 function prepareTarget(){
   if(!S?.started)return;
   let x=allDemons().find(x=>!x.d.greater);
   if(!x){const base=DEMON_TYPES[0];if(base){const d=makeLesser(base,'target');S.rooms[0].push(d);x={d,r:0,i:S.rooms[0].length-1}}}
   if(x){x.d.cur=1;log(`Tutorial helper: ${demonName(x.d)} is set to 1 HP so you can practice earning Demon Blood and Relic XP.`,'info');render();focusStep()}
 }
 function demonstrateMerge(){
   if(!S?.started)return;
   const base=DEMON_TYPES[0];if(!base)return;
   S.globalMergeBlock=false;S.blockNextMerge=false;S.roomMergeBlock={};S.consecrated=[false,false,false,false];
   S.rooms=[[],[],[],[]];
   const a=makeLesser(base,'merge-a'),b=makeLesser(base,'merge-b');
   S.rooms[0].push(a);S.rooms[1].push(b);
   log(`Tutorial: two matching ${base.n} cards are placed in Gateway and Hall.`,'info');
   resolveBoardDuplicateMerges();mergeShown=true;render();focusStep();updateTask();
 }


 // Use the SAME Gothic choice modal and definitions as actual Ward/Law drafts,
 // but isolate these educational choices from the multiplayer/save state.
 // Only a throwaway practice board is affected; an actual run uses normal drafts.
 function closeTutorialDemo(){
   const modal=document.getElementById('rogueChoiceModal');
   if(!modal?.classList.contains('rogueTutorialDemoModal'))return;
   modal.classList.add('hidden');
   modal.classList.remove('rogueTutorialDemoModal');
   const skip=modal.querySelector('#rogueTutorialDemoSkip');
   if(skip)skip.remove();
   if(demoOpen===modal.dataset.tutorialDemo)demoOpen='';
   delete modal.dataset.tutorialDemo;
 }
 function openTutorialDemo(kind){
   if(!active||!window.__sanctumTutorialMode)return;
   const modal=document.getElementById('rogueChoiceModal');
   if(!modal)return;
   closeTutorialDemo();
   const ward=kind==='ward';
   const definitions=ward?window.__sanctumWards?.definitions:window.__sanctumLaws?.definitions;
   if(!Array.isArray(definitions)||definitions.length<3)return;
   const preferred=ward?['cinder','chains','lantern']:['bloodPower','forbiddenScripture','shiftingSanctum'];
   const picks=preferred.map(key=>definitions.find(d=>d.key===key)).filter(Boolean);
   if(picks.length!==3)return;
   const grid=document.getElementById('rogueChoiceGrid');
   document.getElementById('rogueChoiceEyebrow').textContent='Interactive Tutorial • Practice Only';
   document.getElementById('rogueChoiceTitle').textContent=ward?'Choose a Ward':'Choose Your First Law';
   document.getElementById('rogueChoiceText').textContent=ward
    ?'This is the same Ward selection you will see every third combat passage. Try choosing a Ward; this practice selection does not use Mana or carry into your real run.'
    :'These are real Laws of Damnation. Choose one to learn how the opening Law draft works. Practice choices do not carry into your real run.';
   const htmlEscape=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
   grid.innerHTML=picks.map((choice,i)=>{
     if(!ward)return '<button type="button" class="rogueChoice lawDraftChoice" data-tutorial-demo-option="'+i+'"><div class="nodeIcon">'+htmlEscape(choice.icon||'✧')+'</div><h3>'+htmlEscape(choice.name)+'</h3><p>'+htmlEscape(choice.desc)+'</p><span class="nodeReward">'+htmlEscape(choice.reward||'Run modifier')+'</span></button>';
     const cost=choice.mana+' Mana'+(choice.blood?' + '+choice.blood+' Blood':'');
     const art='./assets/wards/ward-'+choice.key+'.webp';
     return '<button type="button" class="rogueChoice wardDraftChoice" data-tutorial-demo-option="'+i+'">'+
      '<div class="ward-draft-art" style="--ward-image:url(&quot;'+art+'&quot;);--ward-color:'+choice.color+'"><img class="rogueTutorialWardIllustration" src="'+art+'" alt="'+htmlEscape(choice.name)+' illustration" loading="eager" decoding="async"></div>'+
      '<div class="ward-draft-body"><h3>'+htmlEscape(choice.name)+'</h3><small>'+htmlEscape(choice.category)+' · '+htmlEscape(cost)+'</small><p>'+htmlEscape(choice.desc)+'</p><span class="nodeReward">Practice Ward selection</span></div></button>';
   }).join('');
   grid.querySelectorAll('[data-tutorial-demo-option]').forEach(button=>button.onclick=()=>{
     const choice=picks[Number(button.dataset.tutorialDemoOption)];
     if(ward)demoWard=choice.name;
     else demoLaw=choice.name;
     closeTutorialDemo();
     if(active){task.innerHTML='<b>✓ Practice choice:</b> '+htmlEscape(choice.name)+'. No real-run resources were spent.';task.classList.add('done');}
   });
   const skip=document.createElement('button');
   skip.type='button';
   skip.className='btn rogueTutorialDemoSkip';
   skip.id='rogueTutorialDemoSkip';
   skip.textContent='Skip Practice Choice';
   skip.onclick=()=>closeTutorialDemo();
   modal.querySelector('.rogueModalBox')?.appendChild(skip);
   modal.classList.add('rogueTutorialDemoModal');
   modal.dataset.tutorialDemo=kind;
   demoOpen=kind;
   modal.classList.remove('hidden');
   pause();
 }
 // Display real Crucifix entries using the original Crucifix popup and
 // artwork, but deliberately NEVER call drawCrucifix(), fx() or any choice
 // handler. Tutorial reveals must not consume the deck or change resources.
 let tutorialCrucifixIndex=0,originalCrucifixClose=null;
 const crucifixSamples=['Sealed Passage','Shattered Reliquary','Blood for Light'];
 function closeTutorialCrucifix(){
   const modal=document.getElementById('crucifixModal');
   if(!modal?.classList.contains('rogueTutorialCrucifixDemo'))return;
   modal.classList.add('hidden');
   modal.classList.remove('rogueTutorialCrucifixDemo');
   modal.querySelectorAll('.rogueTutorialCrucifixIllustration,.rogueTutorialCrucifixAgain').forEach(el=>el.remove());
   const close=document.getElementById('crucifixClose');
   if(close){close.onclick=originalCrucifixClose;close.textContent='Close';}
   originalCrucifixClose=null;
 }
 function openTutorialCrucifix(nextCard=false){
   if(!active||!window.__sanctumTutorialMode)return;
   if(nextCard)tutorialCrucifixIndex=(tutorialCrucifixIndex+1)%crucifixSamples.length;
   const example=CRUCIFIX.find(x=>x.n===crucifixSamples[tutorialCrucifixIndex]);
   const modal=document.getElementById('crucifixModal');
   if(!example||!modal||typeof renderCrucifixDisplay!=='function')return;
   closeTutorialCrucifix();
   // The game's real popup renderer supplies Blessing/Curse category, name,
   // text, original card borders and readable responsive sizing.
   renderCrucifixDisplay({
     n:example.n,t:example.t,txt:example.txt,
     result:'TUTORIAL ONLY — This is how a Crucifix appears. No effect has been applied.'
   });
   const card=document.getElementById('crucifixCard');
   const image=document.createElement('img');
   image.className='rogueTutorialCrucifixIllustration';
   image.src=example.art||'./assets/embedded/8081e497-16960.webp';
   image.alt=example.n+' Crucifix illustration';
   image.decoding='async';
   const target=document.getElementById('crucifixEffect');
   card.insertBefore(image,target);
   const again=document.createElement('button');
   again.type='button';again.className='btn rogueTutorialCrucifixAgain';
   again.textContent='See Another Crucifix';
   again.onclick=()=>openTutorialCrucifix(true);
   card.appendChild(again);
   const close=document.getElementById('crucifixClose');
   if(originalCrucifixClose==null)originalCrucifixClose=close.onclick;
   close.onclick=closeTutorialCrucifix;
   close.textContent='Return to Tutorial';
   modal.classList.add('rogueTutorialCrucifixDemo');
   pause();
 }
  function demonstrateLinkedDemons(){
   if(!active||!S?.started)return;
   const bases=[DEMON_TYPES[0],DEMON_TYPES.find(x=>x.key!==DEMON_TYPES[0]?.key)].filter(Boolean);
   if(bases.length<2)return;
   S.rooms=[[],[],[],[]];
   const a=makeLesser(bases[0],'linked-a'),b=makeLesser(bases[1],'linked-b');
   a.status.bloodBondPartnerId=String(b.id);
   b.status.bloodBondPartnerId=String(a.id);
   S.rooms[0].push(a);S.rooms[1].push(b);
   linkedShown=true;
   render();focusStep();updateTask();
   log('Tutorial Blood Bond: two different Demons are LINKED. Each receives +1 Attack until a partner is defeated.','info');
 }

 const steps=[
  {title:'The Run at a Glance',target:'.stats',body:'Protect the <b>Altar</b> and share Mana with your party. A cycle has <b>15 floors in 3 Acts</b>; Bosses guard Floors 5, 10, and 15. Choose rewards and passages as you descend.',task:null},
  {title:'Play a Priest Card',target:'#handPanel',priestFocus:true,body:'Priest cards usually cost <b>Shared Mana</b>. Rotate through your hand and use a playable card. This practice run begins with Quick Prayer, Smite, and Divine Shield.',task:'Play one Priest card.',check:()=>Number(S?.runStats?.cardsPlayed||0)>=1},
  {title:'Merge Priest Cards to Empower',target:'#handPanel',priestFocus:true,body:'Two matching unempowered cards can merge into one <b>Empowered</b> version. Combining them costs nothing; the stronger card uses its printed Empowered Mana cost when you play it. Drafting adds extra copies to your run deck.',task:'Empower the two matching Smite cards.',check:()=>!!currentPlayer()?.hand?.some(c=>c.empowered)},
  {title:'Use Your Free Basic Attack',target:()=>document.getElementById('basicBtn')||document.getElementById('ritualPanel'),priestFocus:true,body:'Each Priest has <b>one Basic Attack per turn</b>. It costs no Mana. Basic Attack Relics can add Fire, Poison, Lightning or critical-hit effects.',task:'Use Basic Attack once.',check:()=>!!currentPlayer()?.basic},
  {title:'Spend Demon Blood on a Ritual',target:'#ritualPanel',priestFocus:true,body:'Rituals spend <b>Demon Blood</b>, not Mana. You may resolve one Ritual on each Priest turn. Read its Lesser and Greater roll: current Relic Power bonuses are already included in the displayed effect.',task:'Resolve one Ritual.',check:()=>Number(S?.runStats?.ritualsUsed||0)>=1},
  {title:'Earn Blood and Relic XP',target:()=>document.getElementById('relicXpMeterStat')||document.getElementById('ritualPanel'),body:'Defeat Demons to gain <b>Demon Blood</b> and earn <b>Relic XP</b>. The first XP Relic requires <b>20 XP</b>, then 30, 40, and so on through 100 for the ninth; the tenth requires 120 XP. Relics can change damage, Rituals, resources, and status effects.',task:'Defeat at least one Demon. Use the helper for a 1-HP target.',check:()=>Number(S?.defeats||0)>=1||Number(S?.rogue?.relicXp||0)>0,helper:prepareTarget,helperLabel:'Prepare 1-HP Demon'},
  {title:'End the Turn',target:()=>document.getElementById('endBtn')||document.getElementById('ritualPanel'),body:'Press <b>End Turn</b> when finished. All Priests act before the Demon Phase, when Demons advance toward the Altar and resolve their abilities. Fire from Cinderbrand burns at the end of its owning Priest’s turn.',task:'End the turn and reach Round 2.',check:()=>Number(S?.round||1)>=2},
  {title:'Demons Merge into Greater and Ultra Forms',target:'#boardSection',body:'Two identical Lesser Demons anywhere on the board merge into a <b>Greater Demon</b> that reappears at the <b>Gateway</b>. On <b>Elite</b> passages, matching Greater Demons can become an <b>Ultra</b> form with 15% extra maximum HP. Wards, Consecration, and some Relics can stop merges.',task:'Run the safe Demon merge demonstration.',check:()=>mergeShown,helper:demonstrateMerge,helperLabel:'Show Merge Demo'},
  {title:'Wardcraft — Protect a Room',demo:'ward',helper:()=>openTutorialDemo('ward'),helperLabel:'Reopen Ward Choices',target:()=>document.getElementById('wardcraftCast')||document.getElementById('boardSection'),body:'Every <b>third combat passage</b> offers three Wards; select one for the party. Use <b>Place Ward</b> during a Priest turn to choose an eligible room and pay Mana and sometimes Blood. A Ward triggers when Demons enter, leave or die there. Only one can be active; charges and a two-Demon-Phase duration limit its use. The glowing room overlay shows where it was placed.',task:null},
  {title:'Ward Examples and Timing',target:'#boardSection',body:'<b>Cinder Sigil</b> damages an entering Demon; <b>Chains of Penitence</b> holds a Demon in place; <b>Bell of Return</b> moves one backward; <b>Martyr’s Lantern</b> heals the Altar when a Demon dies in the protected room. Place a Ward before the event you want it to respond to. Sanctuary and Repository visits do not count as combat passages.',task:null},
  {title:'Laws of Damnation',demo:'law',helper:()=>openTutorialDemo('law'),helperLabel:'Reopen Law Choices',target:()=>document.querySelector('.sanctumLawRail')||document.getElementById('rogueHud'),body:'At the beginning of each run choose <b>one of three Laws</b>. Another Law becomes available after each Boss. Keep up to <b>three active Laws</b>; new ones replace the oldest once full. For example, <b>Blood Is Power</b> uses Blood to boost Basic Attacks, while <b>Forbidden Scripture</b> makes Empowered cards cheaper and normal cards more expensive. Laws affect the whole run.',task:null},
  {title:'Linked Demons — Blood Bonds',target:'#boardSection',body:'When a Demon enters, it may form a <b>Blood Bond</b> with a different Demon type already on the board (15% chance when eligible). Both show a <b>LINK</b> chain marker and gain <b>+1 Attack</b>. Defeat one partner and the survivor enters <b>Blood Bond RAGE</b>: <b>+2 Attack</b> and <b>20% extra maximum and current HP</b>, rounded up. This Rage remains after the link breaks. A Demon reaching the Altar breaks the bond <b>without Rage</b>. This is different from temporary kill-based Enrage.',task:'Show a linked pair and find the LINK markers on their Demon artwork.',check:()=>linkedShown,helper:demonstrateLinkedDemons,helperLabel:'Show Linked Demons'},
  {title:'Crucifix Cards — Hidden Surprises',demo:'crucifix',helper:()=>openTutorialCrucifix(true),helperLabel:'Reveal Another Crucifix',target:'#boardSection',body:'About <b>15% of the fresh Demon deck</b> secretly carries a Crucifix. When such a Demon dies or reaches the Altar, it reveals a <b>random Crucifix card</b>. The effect might help, hurt, or ask you to choose. The hidden mark is not shown in advance; untriggered marks transfer to future Demons between passages.',task:null},
  {title:'Elemental Statuses — Fire and Poison',target:'#boardSection',body:'With <b>Cinderbrand</b>, Basic Attack applies Fire that burns at the <b>end of your turn</b> for half your base Basic Attack damage, rounded down (minimum 1). <b>Serpent’s Fang</b> applies Poison: the <b>second Poison Basic Attack</b> on the same target deals extra damage equal to your current Basic Attack and resets the counter. Fire and Poison can stack on one Demon.',task:null},
  {title:'Lightning and Other Control Effects',target:'#boardSection',body:'<b>Lightning Rod</b> makes a Basic Attack arc for <b>half base damage, rounded up</b>, to other Demons in the same room (no splash when hitting a Boss). The lightning marker fades quickly; it is not lasting damage over time. <b>Stop / Bind</b> blocks movement, <b>Silence</b> suppresses abilities, and <b>Marks</b> enhance upcoming hits.',task:null},
  {title:'Rage / Enrage and the Endless Descent',target:()=>document.getElementById('boardSection'),body:'Every Demon you defeat during a Priest turn adds <b>+1 HP and +1 Attack</b> to the Demons still alive on the <b>next Priest turn</b>. This Enrage bonus is temporary and fades after a turn without further kills. At the third Boss, bank Cinders, visit Legacy, then continue the same run into another cycle at <b>1.5×</b> difficulty. Practice progress is discarded on exit.',task:null}
 ];


 function startTutorial(){
   savedSetup=captureSetup();intro.classList.add('hidden');
   document.getElementById('playerCount').value='1';setupPlayersUI();
   const n=document.getElementById('pname0'),c=document.getElementById('pchar0'),timer=document.getElementById('turnTimerSelect');
   if(n)n.value='Tutorial Priest';if(c)c.value='Exorcist';if(timer)timer.value='60';
   window.__sanctumTutorialMode=true;window.__rogueliteTutorialSession=true;
   if(!startGame()){window.__sanctumTutorialMode=false;window.__rogueliteTutorialSession=false;restoreSetup();setup?.classList.remove('hidden');return}
   // The real run's mandatory opening Law popup would otherwise cover the
   // practice coach and intercept Next. Leave Laws untouched for all real runs,
   // but skip this one live-choice modal in the throwaway tutorial state.
   if(S?.rogue?.laws){
     S.rogue.laws.offer=null;
     S.rogue.laws.active=[];
     S.phase='Priest';
     const lawModal=document.getElementById('rogueChoiceModal');
     if(lawModal){lawModal.classList.add('hidden');delete lawModal.dataset.lawOffer;delete lawModal.dataset.lawChoice;}
   }
   active=true;index=0;mergeShown=false;linkedShown=false;demoWard='';demoLaw='';tutorialCrucifixIndex=0;document.body.classList.add('rogue-tutorial-active');
   const p=currentPlayer();if(p){p.blood=4;seedPracticeHand()}
   seedPracticeDemon();S.mana=10;render();pause();coach.classList.remove('hidden');showStep();
   poll=setInterval(()=>{if(active){updateTask();if(!document.querySelector('.rogueTutorialFocus'))focusStep()}},250);
 }

 setupTutorialBtn?.addEventListener('click',()=>{savedSetup=captureSetup();intro.classList.remove('hidden')});
 document.getElementById('rogueTutorialBackBtn')?.addEventListener('click',()=>intro.classList.add('hidden'));
 document.getElementById('rogueTutorialBeginBtn')?.addEventListener('click',startTutorial);
 document.getElementById('rogueTutorialExitBtn')?.addEventListener('click',()=>finishTutorial('Tutorial exited — your practice state was discarded.'));
 prev.addEventListener('click',()=>{if(index>0){index--;showStep()}});
 next.addEventListener('click',()=>{if(index>=steps.length-1)finishTutorial();else{index++;showStep()}});
 window.__startRogueliteTutorial=startTutorial;
})();
