import { GameChatBubble } from '../../components/GameChatBubble';
import type { GameComponentProps } from '../../types';
import { SKY_BETA_GAME_ID, SKY_OFFLINE_PATH, skyBetaBuild } from './beta-mode';

export default function SkyArtilleryGame({ onExit }: Partial<GameComponentProps> & { onExit?: () => void }) {
  return (
    <div id="game-wrapper-viewport" data-game={SKY_BETA_GAME_ID} className="fixed inset-0 z-50 flex flex-col bg-[#101e25] text-white">
      <header className="flex shrink-0 items-center justify-between px-3">
        <button id="btn-game-exit" type="button" className="min-h-12 px-2 text-sm underline underline-offset-4" onClick={onExit}>Về sảnh</button>
        {!skyBetaBuild && <GameChatBubble />}
      </header>
      <div id="game-viewport-stage" className="flex min-h-0 flex-1">
        <iframe title="Pháo Đài Gió" src={skyBetaBuild ? '/sky-artillery/' : SKY_OFFLINE_PATH} className="block w-full border-0" />
      </div>
    </div>
  );
}
