import {useChat} from '../chat/ChatContext';
import React,{useEffect,useState} from 'react';
import { Gamepad2, Heart, UserRound, MessageCircle } from 'lucide-react';
import { useGameSession, useLauncherUi } from '../context/GameContext';
import { skyBetaBuild } from '../games/sky-artillery/beta-mode';

export const MobileNav: React.FC = () => {
  const chat=useChat();
  const { activeGameId } = useGameSession(); const { activeModal, setActiveModal, toggleChat, isChatOpen } = useLauncherUi();
  const [category,setCategory]=useState('Tất Cả');
  useEffect(()=>{const handler=(event:Event)=>setCategory((event as CustomEvent<string>).detail);window.addEventListener('arcadex:filter_games',handler);return()=>window.removeEventListener('arcadex:filter_games',handler);},[]);
  if (activeGameId || activeModal !== 'none') return null;
  const browse = (category: string) => {
    window.dispatchEvent(new CustomEvent('arcadex:filter_games', { detail: category }));
    document.getElementById('game-library')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return <nav aria-label="Điều hướng trên điện thoại" className={`simple-mobile-nav fixed bottom-0 inset-x-0 z-40 md:hidden grid ${skyBetaBuild ? 'grid-cols-3' : 'grid-cols-4'} border-t border-white/10 bg-slate-950/95 backdrop-blur-xl safe-area-bottom`}>
    <button id="mobile-nav-games" type="button" aria-pressed={category!=='Yêu Thích'} onClick={() => browse('Tất Cả')}><Gamepad2 size={20}/><span>Game</span></button>
    <button id="mobile-nav-favorites" type="button" aria-pressed={category==='Yêu Thích'} onClick={() => browse('Yêu Thích')}><Heart size={20}/><span>Yêu thích</span></button>
    {!skyBetaBuild && <button id="mobile-nav-chat" type="button" aria-expanded={isChatOpen} onClick={()=>chat?chat.expand():toggleChat()}><MessageCircle size={20}/><span>Chat{chat?.unread?' · ●':''}</span></button>}
    <button id="mobile-nav-profile" type="button" onClick={() => setActiveModal('profile')}><UserRound size={20}/><span>Tài khoản</span></button>
  </nav>;
};
