import type {GameMetadata} from '../../types';
import {packageLazy} from '../gamePackages';

export const TY_PHU = 'ty-phu-online';
const rooms = import.meta.env?.DEV || Boolean(import.meta.env?.VITE_TYPHU_ROOM_ORIGIN);
export const tyPhuEntries = ['development','production','ty-phu'].includes(import.meta.env?.MODE) ? {
  [TY_PHU]: {
    id:TY_PHU, title:'Cờ Tỷ Phú Online',
    shortDesc:rooms ? 'Bàn cờ Việt Nam 3D · Phòng riêng, đấu máy hoặc chơi chung' : 'Bàn cờ Việt Nam 3D · Đấu máy hoặc chơi chung',
    description:'Gieo xúc xắc, mua đất, xây nhà và thu tiền thuê trên hành trình qua Việt Nam. Chơi cùng máy hoặc rủ bạn thay phiên trên một thiết bị. '+
      (rooms ? 'Tạo phòng và chia sẻ mã 6 ký tự để chơi từ xa.' : 'Phòng online chưa được bật trên máy chủ này.'),
    category:'Multiplayer', difficulty:'Trung Bình', icon:'🎲',
    artwork:{icon:'/ty-phu/icon.svg',banner:'/ty-phu/board.png'},
    bannerGradient:'from-teal-900 to-amber-900', themeColor:'#ffcb64',
    tags:['Cờ tỷ phú','Bàn cờ 3D','1–4 người','Đấu máy',...(rooms?['Phòng riêng']:[])],
    multiplayer:true, supportsAI:true, launcherScores:false,
    controls:[{key:'Chạm',action:'Chọn ô hoặc hành động'},{key:'Kéo',action:'Xoay bàn cờ'},{key:'Chụm / cuộn',action:'Thu phóng'}],
    achievements:[], dropRates:{baseChestDropChance:0,scoreThresholdForDrop:0,chestWeights:[]},
    component:packageLazy(TY_PHU,()=>import('./index')),
  } satisfies GameMetadata,
} : {};
