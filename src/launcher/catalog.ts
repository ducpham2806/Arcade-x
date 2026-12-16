import { ALL_GAMES_LIST, GAME_REGISTRY } from '../games/registry';
import { TY_PHU } from '../games/ty-phu-online/catalog';
import type { GameMetadata } from '../types';
import { SNAKE_GAME_ID } from '../games/snake-legend/catalog-mode';
import { SKY_BETA_GAME_ID, skyBetaBuild, skyPublicBuild } from '../games/sky-artillery/beta-mode';
export type CatalogGame = GameMetadata & { availability: 'published' | 'maintenance'; accessModel: 'free' | 'premium'; supportsOffline: boolean; featured: boolean; sortOrder: number; deviceOnly?: boolean; folkOnlineEnabled?: boolean };
const snakeCatalogBuild=!!GAME_REGISTRY[SNAKE_GAME_ID]?.offlinePackage;
const publicOfflineGameIds=[...(skyPublicBuild ? [SKY_BETA_GAME_ID] : []),'word-chain','tank-clash','o-an-quan','nhay-lo-co'];
export const BUNDLED_FREE_GAME_IDS=[...(GAME_REGISTRY[TY_PHU]?[TY_PHU]:[]),...(snakeCatalogBuild?[SNAKE_GAME_ID]:[]),...publicOfflineGameIds];
export const isBundledFreeGame=(id:string)=>BUNDLED_FREE_GAME_IDS.includes(id);
export const LOCAL_REVIEW_GAME_IDS=['battleship','boom-buddies','brick-breaker'];
export const isDeviceLibraryGame=(id:string)=>isBundledFreeGame(id)||isLocalReviewGame(id)||(id===SKY_BETA_GAME_ID&&Boolean(GAME_REGISTRY[id]));
export const isLocalReviewGame=(id:string)=>import.meta.env.DEV&&LOCAL_REVIEW_GAME_IDS.includes(id);
export type Catalog = { schemaVersion: 1; games: CatalogGame[]; commerceEnabled: boolean; support: { enabled: boolean; bankName?: string; account?: string; beneficiary?: string; message?: string } };
export const bundledCatalog: Catalog = { schemaVersion: 1, commerceEnabled: false, support: { enabled: false }, games: ALL_GAMES_LIST.map((game, i) => ({...game,...(isBundledFreeGame(game.id)?{deviceOnly:true}:{}),availability:'published',accessModel:'free',supportsOffline:![TY_PHU,'caro-gomoku','chess','xiangqi'].includes(game.id),featured:[...publicOfflineGameIds,'battleship','boom-buddies','brick-breaker','rainbow-blocks','hex-match','tile-2048','blocker','car-escape'].includes(game.id),sortOrder:i})) };
// Database metadata can select a bundled engine, never execute remote JavaScript.
export function parseCatalog(raw: any, live = false): Catalog | null {
  if (skyBetaBuild) return bundledCatalog;
  if (raw?.schemaVersion !== 1 || !Array.isArray(raw.games)) return null;
  const seen = new Set<string>();
  const games: CatalogGame[] = raw.games.flatMap((row: any) => {
    const base = GAME_REGISTRY[row?.engine_key];
    if (!base || (snakeCatalogBuild && base.id===SNAKE_GAME_ID) || row.id !== base.id || seen.has(row.id) || !['published','maintenance'].includes(row.status) || !['free','premium'].includes(row.access_model)) return [];
    seen.add(row.id);
    const folkOnlineEnabled=live && row.status==='published' && row.folk_online_enabled===true && (base.id==='o-an-quan' || base.id==='nhay-lo-co');
    const isOaq=base.id==='o-an-quan', onlineOaq=isOaq&&folkOnlineEnabled;
    const detail=onlineOaq?{
      description:`${base.description} Có thể ghép trận online 1vs1 hoặc mời bạn bằng mã phòng 6 ký tự.`,
      tags:[...base.tags,'Online','Mã phòng'],
    }:{};
    const fallbackShortDesc=onlineOaq?'Đấu trí rải sỏi · Đấu bot, 2 người chung máy hoặc ghép trận online':base.shortDesc;
    // Cached and disabled rows can contain outdated Ô Ăn Quan online copy.
    const usesBundledCopy=['hex-match','neon-runner',SKY_BETA_GAME_ID].includes(base.id);
    const bundledShortDesc=usesBundledCopy||(isOaq&&!onlineOaq);
    return [{...base,...detail,title:usesBundledCopy?base.title:typeof row.title==='string'?row.title.slice(0,100):base.title,
      shortDesc:!bundledShortDesc&&typeof row.short_description==='string'?row.short_description.slice(0,500):fallbackShortDesc,
      category:['Arcade','Puzzle','Action','Reflex','Multiplayer'].includes(row.category)?row.category:base.category,
      availability:row.status,accessModel:row.access_model,supportsOffline:row.supports_offline===true,featured:row.featured===true,sortOrder:Number.isFinite(row.sort_order)?row.sort_order:100,
      folkOnlineEnabled}];
  }).sort((a:CatalogGame,b:CatalogGame)=>a.sortOrder-b.sortOrder || a.id.localeCompare(b.id));
  // Add approved free releases absent from an older cloud catalog. Explicit rows
  // retain their access/maintenance policy and never receive the device bypass.
  games.unshift(...BUNDLED_FREE_GAME_IDS.filter(id=>!seen.has(id)).map((id,i)=>{
    seen.add(id);
    return {...GAME_REGISTRY[id],availability:'published' as const,accessModel:'free' as const,supportsOffline:id!==TY_PHU,featured:id!==TY_PHU,sortOrder:i-BUNDLED_FREE_GAME_IDS.length,deviceOnly:true};
  }));
  // Reviewed new games are available in the local preview without publishing server catalog rows.
  if(import.meta.env.DEV) for(const id of LOCAL_REVIEW_GAME_IDS) if(!seen.has(id)) games.push({...GAME_REGISTRY[id],availability:'published',accessModel:'free',supportsOffline:true,featured:true,sortOrder:999});
  const support=raw.support;
  return {schemaVersion:1,games,commerceEnabled:raw.commerceEnabled===true,support:support?.enabled===true && ['bankName','account','beneficiary'].every(key=>typeof support[key]==='string' && support[key].length>0) ? {enabled:true,bankName:support.bankName,account:support.account,beneficiary:support.beneficiary,message:typeof support.message==='string'?support.message:''} : {enabled:false}};
}
export const normalizeSearch = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();


