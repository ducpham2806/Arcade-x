import {useEffect, useRef} from 'react';
import {useAuth} from '../../context/AuthContext';
import type {GameComponentProps} from '../../types';

// Keep the launcher as the only hosted HTML page. A second page gets a
// second hosting badge. Only embed the trusted, build-time board template.
declare const __TYPHU_BOARD_HTML__: string;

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
    srcDoc={__TYPHU_BOARD_HTML__} />;
}
