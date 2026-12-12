import type { GameComponentProps } from '../../types';
import { SKY_OFFLINE_PATH, skyBetaBuild } from './beta-mode';

export default function SkyArtilleryGame({ onExit }: Partial<GameComponentProps> & { onExit?: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#101e25] text-white">
      <header className="flex shrink-0 items-center px-3">
        <button type="button" className="min-h-11 px-2 text-sm underline underline-offset-4" onClick={onExit}>Về sảnh</button>
      </header>
      <iframe title="Pháo Đài Gió" src={skyBetaBuild ? '/sky-artillery/' : SKY_OFFLINE_PATH} className="block min-h-0 w-full flex-1 border-0" />
    </div>
  );
}
