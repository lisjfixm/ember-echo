import type { LayerId, RoomDefinition, RoomType } from './types';

export type LayerVisualTheme = 'forge' | 'glacier' | 'void';
export type BossArenaTheme = 'molten_colossus' | 'frozen_bell' | 'nameless_eclipse';

export interface HazardDetail {
  title: string;
  effect: string;
  accentHex: string;
  bgHex: string;
}

export interface RoomUiProfile {
  roomType: RoomType;
  paradigmId: 'tactical' | 'bounty' | 'cathedral' | 'bazaar' | 'sanctuary' | 'grimoire';
  layerTheme: LayerVisualTheme;
  bossTheme: BossArenaTheme;
  badgeTitle: string;
  englishKicker: string;
  flavorSubtitle: string;
  primaryActionLabel: string;
  accentHex: string;
  secondaryHex: string;
  surfaceBg: string;
  showCombatSkillBar: boolean;
  showMinimap: boolean;
  isPeacefulRoom: boolean;
}

export function getLayerVisualTheme(layer: LayerId): LayerVisualTheme {
  if (layer === 2) return 'glacier';
  if (layer === 3) return 'void';
  return 'forge';
}

export function getBossArenaTheme(roomId: string, layer: LayerId): BossArenaTheme {
  if (roomId === 'B2' || layer === 2) return 'frozen_bell';
  if (roomId === 'B3' || layer === 3) return 'nameless_eclipse';
  return 'molten_colossus';
}

export function getHazardDetail(hazard: RoomDefinition['hazard'] | undefined): HazardDetail | null {
  switch (hazard) {
    case 'blood_slow':
      return {
        title: '血泊領域',
        effect: '黏稠血跡地面將降低移動速度，善用閃避脫離包圍',
        accentHex: '#e84855',
        bgHex: 'rgba(42, 10, 16, 0.92)',
      };
    case 'ice_slide':
      return {
        title: '極寒冰面',
        effect: '霜鎖地面帶有慣性滑行，急停轉向時預留走位空間',
        accentHex: '#63dcff',
        bgHex: 'rgba(11, 28, 42, 0.90)',
      };
    case 'void_edges':
      return {
        title: '虛空裂淵',
        effect: '場地邊緣為坍縮裂隙，避免遭擊退墜入深淵邊界',
        accentHex: '#c07cff',
        bgHex: 'rgba(24, 12, 42, 0.92)',
      };
    case 'fire_lanes':
      return {
        title: '噴湧火道',
        effect: '熔爐火道週期性灼燒，留心地面預警並保持位移',
        accentHex: '#ff8a3d',
        bgHex: 'rgba(42, 18, 9, 0.92)',
      };
    case 'lava_pit':
      return {
        title: '熾熔陷坑',
        effect: '熾熱熔岩溝壑貫穿戰場，引導殘影卡位可壓制敵群',
        accentHex: '#ff6633',
        bgHex: 'rgba(46, 15, 8, 0.92)',
      };
    default:
      return null;
  }
}

export function getHazardLabel(hazard: RoomDefinition['hazard'] | undefined): string | null {
  const detail = getHazardDetail(hazard);
  return detail ? `地形警示：${detail.title}（${detail.effect}）` : null;
}

export function getBossEpithet(roomId: string, layer: LayerId): string {
  if (roomId === 'B1' || layer === 1) return '熔爐核心・第一層守門巨像';
  if (roomId === 'B2' || layer === 2) return '冰封鐘塔・第二層霜鎖看守';
  return '虛空深處・終末迴響之鐘';
}

export function getRoomUiProfile(
  roomType: RoomType,
  layer: LayerId,
  roomId = '',
): RoomUiProfile {
  const layerTheme = getLayerVisualTheme(layer);
  const bossTheme = getBossArenaTheme(roomId, layer);

  const layerAccent =
    layerTheme === 'glacier' ? '#58d5f7' : layerTheme === 'void' ? '#c27dff' : '#e87a35';
  const layerSecondary =
    layerTheme === 'glacier' ? '#c2f2ff' : layerTheme === 'void' ? '#ebd08a' : '#f5b841';

  switch (roomType) {
    case 'combat':
      return {
        roomType,
        paradigmId: 'tactical',
        layerTheme,
        bossTheme,
        badgeTitle:
          layerTheme === 'glacier'
            ? '霜鎖戰區'
            : layerTheme === 'void'
              ? '虛空裂戰區'
              : '餘燼戰區',
        englishKicker:
          layerTheme === 'glacier'
            ? 'GLACIAL CLOISTER COMBAT'
            : layerTheme === 'void'
              ? 'VOID RIFT ENGAGEMENT'
              : 'FORGE TACTICAL SECTOR',
        flavorSubtitle: '肅清所有敵軍波次以開啟北方傳送門',
        primaryActionLabel: '前往下一節點',
        accentHex: layerAccent,
        secondaryHex: layerSecondary,
        surfaceBg:
          layerTheme === 'glacier'
            ? 'rgba(11, 24, 36, 0.86)'
            : layerTheme === 'void'
              ? 'rgba(15, 9, 26, 0.92)'
              : 'rgba(17, 13, 19, 0.91)',
        showCombatSkillBar: true,
        showMinimap: true,
        isPeacefulRoom: false,
      };
    case 'elite':
      return {
        roomType,
        paradigmId: 'bounty',
        layerTheme,
        bossTheme,
        badgeTitle: '菁英獵殺令',
        englishKicker: 'HIGH-THREAT ELITE BOUNTY',
        flavorSubtitle: '高危目標出沒・討伐必獲稀有或史詩遺物',
        primaryActionLabel: '領取戰利並啟程',
        accentHex: '#e83b48',
        secondaryHex: '#f5c04e',
        surfaceBg: 'rgba(26, 9, 13, 0.93)',
        showCombatSkillBar: true,
        showMinimap: true,
        isPeacefulRoom: false,
      };
    case 'boss':
      return {
        roomType,
        paradigmId: 'cathedral',
        layerTheme,
        bossTheme,
        badgeTitle:
          bossTheme === 'frozen_bell'
            ? '冰封鐘塔神殿'
            : bossTheme === 'nameless_eclipse'
              ? '終末無名神殿'
              : '熔爐巨像神殿',
        englishKicker: 'ABYSSAL SOVEREIGN ENCOUNTER',
        flavorSubtitle: '擊碎三段階段防線以推進深淵下一層',
        primaryActionLabel: '迎向深淵抉擇',
        accentHex:
          bossTheme === 'frozen_bell'
            ? '#7ce2ff'
            : bossTheme === 'nameless_eclipse'
              ? '#e0bd72'
              : '#e2b254',
        secondaryHex:
          bossTheme === 'frozen_bell'
            ? '#e3f8ff'
            : bossTheme === 'nameless_eclipse'
              ? '#c68cff'
              : '#f07148',
        surfaceBg:
          bossTheme === 'frozen_bell'
            ? 'rgba(9, 19, 30, 0.92)'
            : bossTheme === 'nameless_eclipse'
              ? 'rgba(11, 7, 18, 0.94)'
              : 'rgba(16, 10, 11, 0.93)',
        showCombatSkillBar: true,
        showMinimap: false,
        isPeacefulRoom: false,
      };
    case 'shop':
      return {
        roomType,
        paradigmId: 'bazaar',
        layerTheme,
        bossTheme,
        badgeTitle: '老灰爐邊市集',
        englishKicker: 'OLD ASH LANTERN BAZAAR',
        flavorSubtitle: '爐火微溫・以餘燼換取遺物、藥劑與鍛造服務',
        primaryActionLabel: '開啟老灰貨櫃',
        accentHex: '#f0b849',
        secondaryHex: '#f7d88b',
        surfaceBg: 'rgba(30, 21, 14, 0.93)',
        showCombatSkillBar: false,
        showMinimap: true,
        isPeacefulRoom: true,
      };
    case 'rest':
      return {
        roomType,
        paradigmId: 'sanctuary',
        layerTheme,
        bossTheme,
        badgeTitle: '餘燼營火庇護所',
        englishKicker: 'SANCTUARY HEARTH',
        flavorSubtitle: '遠離戰火・圍爐療傷、淬火鍛造或靜聽鐘鳴',
        primaryActionLabel: '圍坐營火休整',
        accentHex: '#f08b49',
        secondaryHex: '#9ec4d6',
        surfaceBg: 'rgba(21, 24, 31, 0.91)',
        showCombatSkillBar: false,
        showMinimap: true,
        isPeacefulRoom: true,
      };
    case 'event':
      return {
        roomType,
        paradigmId: 'grimoire',
        layerTheme,
        bossTheme,
        badgeTitle: '深淵異象祭壇',
        englishKicker: 'ARCANE ALTAR ANOMALY',
        flavorSubtitle: '星象交錯・每一次凝視皆須以代價換取回聲',
        primaryActionLabel: '踏近祭壇凝視異象',
        accentHex: '#c07cff',
        secondaryHex: '#e0bd72',
        surfaceBg: 'rgba(20, 13, 33, 0.93)',
        showCombatSkillBar: false,
        showMinimap: true,
        isPeacefulRoom: true,
      };
  }
}
