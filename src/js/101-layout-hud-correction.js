/* Keep the original live blood gauge above the Rituals heading. */
(()=>{
 'use strict';
 const app=document.querySelector('body > .app.layoutPhase5');
 const ritualRoot=document.getElementById('ritualContent');
 if(!app||!ritualRoot)return;
 app.classList.add('layoutHudCorrected');
 const dock=document.createElement('div');
 dock.id='layoutBloodDock';
 dock.className='layoutBloodDock';
 const label=document.createElement('span');
 label.className='layoutBloodLabel';
 label.textContent='DEMON BLOOD';
 function placeBlood(){
   const heading=ritualRoot.querySelector('.ritualTitleWithBlood');
   const gauge=heading?.querySelector('.ritualBloodGauge');
   if(!gauge)return;
   dock.replaceChildren(label,gauge);
   heading.before(dock);
 }
 const previous=renderPlayer;
 renderPlayer=function(){
   const result=previous.apply(this,arguments);
   placeBlood();
   return result;
 };
 placeBlood();
})();
