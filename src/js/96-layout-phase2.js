/* Phase 2 battlefield presentation, revised: card-only priest view.
 * The third-person model and class portrait have been intentionally removed.
 * Combat rooms, card hand, existing demon targets and multiplayer are untouched.
 */
(()=>{
 'use strict';
 const app=document.querySelector('body > .app.layoutPhase1');
 const board=document.getElementById('boardSection');
 if(!app||!board||!document.getElementById('layoutRoomNav'))return;
 app.classList.add('layoutPhase2');

 // Retain the atmospheric room depth, but no priest figure or character art.
 const stage=document.createElement('div');
 stage.id='layoutBattlefieldAtmosphere';
 stage.setAttribute('aria-hidden','true');
 stage.innerHTML='<div class="layoutDepthHaze"></div><div class="layoutGroundPlane"></div><div class="layoutGroundSigil"></div>';
 board.insertAdjacentElement('afterend',stage);
})();
