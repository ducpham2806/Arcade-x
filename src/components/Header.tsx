import {useChat} from '../chat/ChatContext';
import React from 'react';
import { Gamepad2, Settings, Download, MessageCircle } from 'lucide-react';
import { AccountAvatar } from './AccountAvatar';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useLauncherUi } from '../context/GameContext';
import { skyBetaBuild } from '../games/sky-artillery/beta-mode';

export const Header: React.FC = () => {
  const { profile } = usePlayer();
  const { isGuest, openEntry } = useAuth();
  const showGuestActions = isGuest && !skyBetaBuild;
  const chat=useChat();
  const { setActiveModal, toggleChat, isChatOpen } = useLauncherUi();
  return <header className="arcade-platform-header simple-launcher-header sticky top-0 z-50 border-b border-white/10 backdrop-blur-xl">
    <div className="max-w-7xl mx-auto px-2 min-[360px]:px-3 sm:px-6 py-3 flex items-center justify-between gap-1 sm:gap-3">
      <button id="btn-header-home" type="button" aria-label="ArcadeX — thư viện game" className="flex items-center gap-2.5 text-white font-black tracking-wider" onClick={() => { setActiveModal('none'); window.dispatchEvent(new CustomEvent('arcadex:filter_games', { detail: 'Tất Cả' })); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
        <span className="rounded-xl p-2 bg-lime-300 text-slate-950"><Gamepad2 size={22}/></span><span className={showGuestActions ? 'hidden min-[500px]:inline' : ''}>ARCADE<span className="text-lime-300">X</span></span>
      </button>
      <span className="hidden lg:block text-sm text-slate-400">Chọn game. Bắt đầu chơi.</span>
      <div className="flex items-center gap-1 sm:gap-2">
        {!skyBetaBuild && <>
          <button type="button" aria-label="Mở cộng đồng, chat và bạn bè" aria-expanded={isChatOpen} onClick={()=>chat?chat.expand():toggleChat()} className="simple-icon-button hidden md:flex"><MessageCircle size={18}/></button>
          <button id="btn-header-install-pwa" type="button" aria-label="Cài ứng dụng" title="Cài ứng dụng" onClick={() => window.dispatchEvent(new CustomEvent('arcadex:trigger_pwa_install'))} className="simple-icon-button hidden sm:flex"><Download size={18}/></button>
        </>}
        <button id="btn-header-settings" type="button" aria-label="Cài đặt" title="Cài đặt" onClick={() => setActiveModal('settings')} className="simple-icon-button flex"><Settings size={18}/></button>
        <button id="btn-header-profile" type="button" aria-label="Tài khoản của bạn" onClick={() => setActiveModal('profile')} className="simple-account-button flex items-center gap-2 px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10">
          <span aria-hidden="true" className={`text-lg w-6 h-6 items-center justify-center shrink-0 ${showGuestActions ? 'hidden min-[360px]:inline-flex' : 'inline-flex'}`}><AccountAvatar avatar={profile.avatar}/></span>
          {showGuestActions ? <strong className="text-xs sm:text-sm font-semibold">Khách</strong> : <span className="text-sm font-semibold max-w-[110px] sm:max-w-[180px] truncate">{profile.username}</span>}
        </button>
        {showGuestActions && <>
          <button id="btn-header-login" type="button" onClick={() => openEntry('login')} className="min-h-11 rounded-xl px-1.5 sm:px-3 text-xs sm:text-sm font-bold text-indigo-700 hover:bg-indigo-50">Đăng nhập</button>
          <button id="btn-header-register" type="button" onClick={() => openEntry('register')} className="min-h-11 rounded-xl px-2 sm:px-4 text-xs sm:text-sm font-bold bg-[#3f56d9] hover:bg-indigo-700 text-white">Đăng ký</button>
        </>}
      </div>
    </div>
  </header>;
};
