/* Cathedral board. All gameplay actions go through the engine's own controls. */
(()=>{
  'use strict';
  const byId=id=>document.getElementById(id);

  const board=byId('boardSection');
  const hand=byId('handContent');
  const sheet=byId('inspectSheet');
  const body=byId('inspectBody');
  const ritual=byId('ritualContent');
  const element=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!=null)node.textContent=text;
    return node;
  };

  // Keep the join form, name fields and lobby subscriptions intact.
  const multiplayer=byId('sanctumOnlinePanel');
  if(multiplayer){
    const online=element('details','onlineOptions');
    const title=element('summary',null,'Online multiplayer');
    multiplayer.before(online);
    online.append(title,multiplayer);
    const roster=multiplayer.querySelector('.mpRoster');
    const notice=byId('mpSavedRunNotice');
    const revealLobby=()=>{
      if(roster?.textContent.trim()||notice&&!notice.hidden)online.open=true;
    };
    const observer=new MutationObserver(revealLobby);
    if(roster)observer.observe(roster,{childList:true,subtree:true});
    if(notice)observer.observe(notice,{attributes:true,attributeFilter:['hidden']});
    revealLobby();
  }
  const setup=byId('setupPlayers');
  function nameFields(){
    setup.querySelectorAll('.setupPlayer').forEach((row,i)=>{
      row.querySelector('input')?.setAttribute('aria-label','Player '+(i+1)+' name');
      row.querySelector('select')?.setAttribute('aria-label','Player '+(i+1)+' priest');
    });
  }
  new MutationObserver(nameFields).observe(setup,{childList:true});
  nameFields();
  byId('boardMenu').onclick=()=>window.openGameMenu();
  byId('rogueSynopsisMore').textContent='How to play';
  const margin=element('div','marginNotes');
  byId('topStatusBar').after(margin);
  margin.append(byId('rogueHud'),byId('defeatCounterStat'),byId('relicXpMeterStat'));
  const rooms=[...board.querySelectorAll(':scope > .room')];
  const symbols=[
    'M5 21V10Q5 5 12 2Q19 5 19 10V21M9 21V11Q9 8 12 7Q15 8 15 11V21M3 21H21',
    'M3 8L12 3L21 8ZM3 21H21M5 18H19M6 10V18M12 10V18M18 10V18',
    'M10 3H14V8H20V12H14V21H10V12H4V8H10Z',
    'M5 20V10A7 7 0 0 1 19 10V20M3 21H21M9 10H15M12 7V15',
    'M3 5L8 10L12 3L16 10L21 5L19 17H5ZM6 20H18'
  ];
  const counts=rooms.map((room,i)=>{
    const h=room.querySelector('h3');
    const count=element('span','occupants');
    const label=element('span','roomName',h.textContent);
    h.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[i]+'"/></svg>';
    h.append(label,count);
    const frame=room.querySelector('.roomEnergyFrame');
    frame.innerHTML='<svg viewBox="0 0 300 320" preserveAspectRatio="none" aria-hidden="true">'+
      '<path d="M5 315V76Q6 30 115 16Q140 12 150 4Q160 12 185 16Q294 30 295 76V315Z"/>'+
      '<path opacity=".55" d="M10 310V78Q10 36 116 21Q140 17 150 10Q160 17 184 21Q290 36 290 78V310Z"/>'+
      '<path d="M5 287L32 315M268 315L295 287M5 298L21 315M279 315L295 298"/>'+
      '<path fill="currentColor" d="M150 2l5 7-5 7-5-7ZM4 76l5 7-5 7-4-7ZM296 76l4 7-4 7-5-7Z"/></svg>';
    return count;
  });

  // A native dialog supports Escape, focus return and tapping the backdrop.
  const close=()=>sheet.close();
  byId('closeSheet').onclick=close;
  sheet.addEventListener('click',e=>{
    if(e.target!==sheet)return;
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  });
  function inspect(title,type){
    const heading=element('h2',null,title);
    heading.id='inspectTitle';
    sheet.className=type;
    body.replaceChildren(heading);
    return heading;
  }
  function action(source){
    const button=element('button','sheetAction',source.textContent);
    button.disabled=source.disabled;
    button.onclick=()=>{
      close();
      // A timer or multiplayer update may have replaced this particular hand.
      if(source.isConnected&&!source.disabled)source.click();
    };
    return button;
  }
  function showCard(card){
    const title=inspect(card.querySelector('h4').textContent,'cardSheet');
    const illustration=element('div','illustration');
    illustration.style.backgroundImage=card.querySelector('.cardArt')?.style.backgroundImage||'none';
    illustration.append(element('span','gem',card.querySelector('.cost').textContent));
    title.before(illustration);
    const text=element('div','reading');
    text.append(title);
    for(const node of card.querySelectorAll('.empoweredTag,p'))text.append(node.cloneNode(true));
    const actions=element('div','sheetActions');
    for(const source of card.querySelectorAll('.actions button'))actions.append(action(source));
    text.append(actions);
    body.append(text);
    sheet.showModal();
  }
  function showRituals(){
    inspect('Rituals','riteSheet');
    body.append(element('p','overline',byId('layoutRitualProgress')?.textContent));
    const list=element('div','riteList');
    for(const source of ritual.querySelectorAll('.ritual:not([hidden])')){
      const item=element('div','rite');
      for(const node of source.childNodes){
        if(node.nodeName==='BUTTON')item.append(action(node));
        else item.append(node.cloneNode(true));
      }
      list.append(item);
    }
    body.append(list);
    sheet.showModal();
  }
  byId('openRites').onclick=showRituals;
  function showLaws(){
    inspect('Laws of Damnation','riteSheet');
    for(const chip of byId('rogueHud').querySelectorAll('.sanctumLawChip[title]')){
      body.append(element('h3',null,chip.textContent),element('p',null,chip.title));
    }
    sheet.showModal();
  }
  function makeInteractive(node,label,fn){
    node.tabIndex=0;
    node.setAttribute('role','button');
    node.setAttribute('aria-label',label);
    node.setAttribute('aria-haspopup','dialog');
    node.onclick=event=>{
      // A delegated action may bubble from a hidden button inside the card.
      if(!event.target.closest(".actions"))fn();
    };
    node.onkeydown=event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();fn();}
    };
  }
  function refreshHand(){
    if(sheet.open)close();
    if(!S?.started)return;
    const cards=[...hand.querySelectorAll('.hand > .card')];
    const row=hand.querySelector('.hand');
    if(row){
      row.style.setProperty('--cards',Math.max(1,cards.length));
      row.classList.toggle('crowded',cards.length>5);
      row.dataset.size=cards.length;
    }
    cards.forEach(card=>{
      const name=card.querySelector('h4').textContent;
      const cost=card.querySelector('.cost').textContent;
      makeInteractive(card,name+' · cost '+cost,()=>showCard(card));
      if(card.classList.contains('empowerable'))card.append(element('span','ready','Merge'));
      if(card.classList.contains('empoweredCard'))card.append(element('span','ready','Empowered'));
      if(S._focusHandCardId&&card.querySelector('[data-play]')?.dataset.play===S._focusHandCardId){
        card.scrollIntoView({block:'nearest',inline:'nearest'});
      }
    });
    if(S._focusHandCardId)delete S._focusHandCardId;
    const gauge=ritual.querySelector('.ritualBloodGauge');
    if(gauge)gauge.dataset.caption='Demon Blood';
    const rites=ritual.querySelectorAll('.ritual:not([hidden])');
    byId('openRites').textContent='Rituals  ·  '+rites.length;
    const actor=ritual.querySelector('.playerTurnTag');
    if(actor)actor.title=actor.textContent;
  }
  function refreshBoard(){
    if(!S?.started)return;
    board.classList.toggle('bossPresent',!!S.bossRevealed);
    rooms.forEach((room,i)=>{
      const n=i===4?Number(!!S.bossRevealed):S.rooms[i].length;
      if(room.dataset.count!==String(n)){
        room.dataset.count=n;
        counts[i].textContent=n;
        counts[i].setAttribute('aria-label',n+' enemies');
      }
      if(i===4)return;
      const meta=room.querySelector('.cap');
      if(!meta)return;
      // Leave the engine's click handler on the desecration info button.
      const info=meta.querySelector('button');
      const score=roomCorruption(i)+' / '+roomDesecrationThreshold(i);
      if(info){
        info.textContent='Desecrated · '+score;
        meta.replaceChildren(info);
      }else{
        meta.textContent=roomConsecrated(i)?'✧ Consecrated':'Corruption   '+score;
      }
    });
    const rail=byId('rogueHud').querySelector('.sanctumLawRail');
    if(rail){
      rail.querySelectorAll('.sanctumLawChip[title]:not([role])').forEach(chip=>{
        makeInteractive(chip,'Read laws · '+chip.textContent,showLaws);
      });
    }
  }
  const previousPlayer=renderPlayer;
  renderPlayer=function(){
    const result=previousPlayer.apply(this,arguments);
    refreshHand();
    return result;
  };
  const previous=render;
  render=function(){
    const result=previous.apply(this,arguments);
    refreshBoard();
    return result;
  };
  refreshHand();
  refreshBoard();
})();
