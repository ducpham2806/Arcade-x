// Same-origin ArcadeX shell. Standalone Node hosting retains the original keys.
const host = window.frameElement?.dataset;
export const storageKey = name => host?.owner ? 'arcadex:typhu:'+host.owner+':'+name : 'typhu.'+name;
export const roomEndpoint = host?.roomOrigin ? new URL('/api/room',host.roomOrigin).href : './api/room';
export const hasRoomServer = Boolean(host?.roomOrigin) || !host?.owner || host?.localRooms==='true';
export let paused = host?.paused==='true';
export let muted = host?.muted==='true';
window.addEventListener('message', event=>{
  if (!host?.owner || event.source!==parent || event.origin!==location.origin ||
      event.data?.type!=='arcadex:ty-phu') return;
  const changed=paused!==event.data.isPaused;
  paused=event.data.isPaused;
  muted=event.data.isMuted;
  window.dispatchEvent(new Event('typhu:host'));
  if (changed) window.dispatchEvent(new Event('typhu:pause'));
});
