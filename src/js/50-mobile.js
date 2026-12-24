// Drive the hourglass from the game timer, including pause and resume.
// No separate clock is needed while idle or in the setup screen.
(()=>{
  'use strict';
  const box=document.getElementById('turnTimerStat');
  if(!box)return;
  for(const part of ['Pile','Stream','Specks']){
    const layer=document.createElement('div');
    layer.className='turnTimerSand'+part;
    layer.setAttribute('aria-hidden','true');
    box.prepend(layer);
  }
  function updateSand(){
    const remaining=Math.max(0,Number(S?.turnTimerRemaining)||0);
    const duration=Math.max(1,TURN_TIMER_SECONDS);
    const fill=(100*Math.max(0,1-remaining/duration)).toFixed(2)+'%';
    if(box.style.getPropertyValue('--sand-fill')!==fill)box.style.setProperty('--sand-fill',fill);
    box.classList.toggle('sandPaused',!!(document.hidden||window.__sanctumManualPaused||S?.manualPaused||!S?.started||S.phase!=='Priest'));
    box.classList.toggle('sandFinished',remaining<=0);
  }
  const previous=updateTurnTimerDisplay;
  updateTurnTimerDisplay=function(){
    const result=previous.apply(this,arguments);
    updateSand();
    return result;
  };
  document.addEventListener('visibilitychange',updateSand);
  updateSand();
})();

/* source: sanctumPwaRegistration */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}
