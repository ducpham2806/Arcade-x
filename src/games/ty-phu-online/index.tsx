import {useEffect, useRef} from 'react';
import {useAuth} from '../../context/AuthContext';
import type {GameComponentProps} from '../../types';
import boardHtml from '../../../vendor/ty-phu-online/web/index.html?raw';

// Keep the launcher as the only hosted HTML page. A second page gets a
// second hosting badge. Only embed the trusted, build-time board template.
const boardDocument = boardHtml.replace('<head>', '<head><base href="/standalone/ty-phu-online/">');

export default function TyPhuOnline({isPaused,isMuted}:GameComponentProps) {
  const {currentUser,isGuest} = useAuth();
  const owner = isGuest ? 'guest' : currentUser?.id ?? 'guest';
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(()=>{
    frame.current?.contentWindow?.postMessage({type:'arcadex:ty-phu',isPaused,isMuted},location.origin);
  },[isPaused,isMuted,owner]);
  return <iframe key={owner} ref={frame} title="Cờ Tỷ Phú Online"
    className="block h-full w-full border-0" data-no-swipe=""
    data-owner={owner} data-muted={String(isMuted)} data-paused={String(isPaused)}
    data-room-origin={import.meta.env.MODE==='ty-phu' ? '' : import.meta.env.VITE_TYPHU_ROOM_ORIGIN || ''}
    data-local-rooms={String(import.meta.env.DEV)}
    srcDoc={boardDocument} />;
}
