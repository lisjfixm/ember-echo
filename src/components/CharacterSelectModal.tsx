import { CHARACTER_LIST, WEAPON_LIST } from '../game/data/characters';
import {
  getLocalizedCharacter,
  getLocalizedElement,
  getLocalizedSkillName,
  getLocalizedWeapon,
  getUiStrings,
} from '../game/i18n';
import { getEffectiveSkillSoulfireCost } from '../game/rules';
import type { CharacterId, ElementType, LayerId, LocaleCode, WeaponId } from '../game/types';
import { BladeIcon, CloseIcon, EchoRingIcon, ElementGlyph, PlayIcon, ShieldIcon } from './Icons';

interface CharacterSelectModalProps {
  locale?: LocaleCode;
  strictGddMode?: boolean;
  unlockedCharacters?: CharacterId[];
  selectedCharacter: CharacterId;
  selectedWeapon: WeaponId;
  selectedElement: ElementType;
  startingLayer: LayerId;
  bossTrialRoomId: 'B1' | 'B2' | 'B3' | null;
  namelessMode: boolean;
  namelessModeUnlocked: boolean;
  dailyMode: boolean;
  dailyLabel: string;
  dailyCharId: CharacterId;
  onSelectCharacter: (id: CharacterId) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onSelectElement: (el: ElementType) => void;
  onSelectLayer: (layer: LayerId) => void;
  onSelectBossTrial: (roomId: 'B1' | 'B2' | 'B3' | null) => void;
  onToggleNameless: () => void;
  onToggleDaily: () => void;
  onConfirmStart: () => void;
  onClose: () => void;
}

export function CharacterSelectModal({
  locale,
  strictGddMode,
  unlockedCharacters,
  selectedCharacter,
  selectedWeapon,
  selectedElement,
  startingLayer,
  bossTrialRoomId,
  namelessMode,
  namelessModeUnlocked,
  dailyMode,
  dailyLabel,
  dailyCharId,
  onSelectCharacter,
  onSelectWeapon,
  onSelectElement,
  onSelectLayer,
  onSelectBossTrial,
  onToggleNameless,
  onToggleDaily,
  onConfirmStart,
  onClose,
}: CharacterSelectModalProps) {
  const t = getUiStrings(locale);
  const activeChar = CHARACTER_LIST.find((c) => c.id === selectedCharacter) ?? CHARACTER_LIST[0];
  const activeCharLocalized = getLocalizedCharacter(activeChar.id, locale);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/80 p-3 sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col border border-[#d49b4b]/40 bg-[#120e16] text-[#f3e6d3] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d49b4b]/25 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#f7ebd9] sm:text-xl">
              {t.charSelectTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#a99884]">{t.charSelectSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="flex h-8 w-8 items-center justify-center border border-[#d49b4b]/30 text-[#c9b7a0] hover:border-[#e87a35] hover:text-white"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="ember-scroll grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:gap-5 sm:p-6 lg:grid-cols-12">
          {/* Left 7 cols: Characters + Skills */}
          <div className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              {CHARACTER_LIST.map((ch) => {
                const isSelected = ch.id === selectedCharacter;
                const disabledByDaily = dailyMode && ch.id !== dailyCharId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={disabledByDaily}
                    onClick={() => onSelectCharacter(ch.id)}
                    className={`flex flex-col border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#e87a35] bg-[#211826]'
                        : 'border-[#d49b4b]/25 bg-[#16121b] hover:border-[#d49b4b]/60'
                    } ${disabledByDaily ? 'cursor-not-allowed opacity-45' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5"
                          style={{ backgroundColor: ch.accentHex }}
                        />
                        {unlockedCharacters && (
                          <span
                            className={`border px-1.5 py-0.5 text-[9px] font-semibold ${
                              unlockedCharacters.includes(ch.id)
                                ? 'border-[#56c2e8]/55 bg-[#10222e] text-[#8be3ff]'
                                : 'border-[#d49b4b]/35 bg-[#201812] text-[#e8b976]'
                            }`}
                          >
                            {unlockedCharacters.includes(ch.id) ? t.charUnlockedBadge : t.charTrialBadge}
                          </span>
                        )}
                      </div>
                      <span className="font-mono-num text-[11px] text-[#a99884]">
                        HP {ch.baseHp}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-bold text-[#f7ebd9]">
                      {getLocalizedCharacter(ch.id, locale).name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#56c2e8]">
                      {getLocalizedCharacter(ch.id, locale).role}
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-[11px] text-[#b4a38d]">
                      <EchoRingIcon size={13} style={{ color: ch.echoHex }} />
                      <span>
                        {t.charEchoCap} {ch.baseMaxEchoes}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Character Detail + 4 Skills */}
            <div className="border border-[#d49b4b]/25 bg-[#16121c] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="text-base font-bold text-[#f7ebd9]">{activeCharLocalized.name}</span>
                  <span className="ml-2 text-xs text-[#a99884]">
                    {t.charRealName}：{activeChar.realName}
                  </span>
                </div>
                <span className="text-xs italic text-[#e8a968]">「{activeChar.quote}」</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#c6b5a0]">{activeChar.bio}</p>
              <p className="mt-1 text-[11px] text-[#8fa8ba]">{activeChar.unlockHint}</p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {activeChar.skills.map((sk) => {
                  const keyBadge =
                    sk.slot === 'skill1'
                      ? 'Q'
                      : sk.slot === 'skill2'
                        ? 'E'
                        : sk.slot === 'ultimate'
                          ? 'R'
                          : t.charPassiveBadge;
                  const effectiveCost = getEffectiveSkillSoulfireCost(sk, strictGddMode);
                  return (
                    <div
                      key={sk.id}
                      className="border border-[#d49b4b]/20 bg-[#110e15] p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#f5e7d3]">
                          {getLocalizedSkillName(sk.id, sk.name, locale)}
                        </span>
                        <span className="font-mono-num border border-[#e87a35]/40 px-1.5 py-0.5 text-[10px] text-[#f4b36c]">
                          {keyBadge}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-[#b7a590]">
                        {sk.description}
                      </div>
                      {sk.slot !== 'passive' && (
                        <div className="font-mono-num mt-1.5 flex gap-3 text-[10px] text-[#8d7d6a]">
                          <span>
                            {t.charCooldown} {sk.cooldown}s
                          </span>
                          {effectiveCost > 0 && (
                            <span>
                              {t.charSoulfire} {effectiveCost}
                            </span>
                          )}
                          {sk.damage > 0 && (
                            <span>
                              {t.charBaseDmg} {sk.damage}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Weapon, Element, Mode */}
          <div className="space-y-4 lg:col-span-5">
            {/* Weapons */}
            <div className="border border-[#d49b4b]/25 bg-[#16121c] p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-[#e8a968]">
                <BladeIcon size={15} />
                <span>{t.charStartingWeapon}</span>
              </div>
              <div className="space-y-2">
                {WEAPON_LIST.map((wp) => {
                  const active = wp.id === selectedWeapon;
                  const wpLoc = getLocalizedWeapon(wp.id, locale);
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onSelectWeapon(wp.id)}
                      className={`w-full border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#e87a35] bg-[#221826]'
                          : 'border-[#d49b4b]/20 bg-[#110e15] hover:border-[#d49b4b]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#f7ebd9]">{wpLoc.name}</span>
                        <span className="text-[11px] text-[#56c2e8]">{wpLoc.style}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#b2a18c]">{wp.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Starting Element */}
            <div className="border border-[#d49b4b]/25 bg-[#16121c] p-4">
              <div className="mb-2.5 text-xs font-semibold tracking-wider text-[#e8a968]">
                {t.charStartingElement}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['ember', 'frost', 'void'] as ElementType[]).map((el) => {
                  const active = el === selectedElement;
                  const accent =
                    el === 'ember' ? '#e87a35' : el === 'frost' ? '#56c2e8' : '#b76cff';
                  return (
                    <button
                      key={el}
                      type="button"
                      onClick={() => onSelectElement(el)}
                      className={`flex items-center justify-center gap-1.5 border py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#231928] text-white'
                          : 'border-[#d49b4b]/20 bg-[#110e15] text-[#bba994] hover:border-[#d49b4b]/50'
                      }`}
                      style={active ? { borderColor: accent } : undefined}
                    >
                      <ElementGlyph element={el} size={14} />
                      <span>{getLocalizedElement(el, locale)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Layer, Boss Direct Trial & Challenge Modes */}
            <div className="border border-[#d49b4b]/25 bg-[#16121c] p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-[#e8a968]">
                <ShieldIcon size={15} />
                <span>起始層數與快速首領試煉</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as LayerId[]).map((ly) => {
                  const label =
                    ly === 1 ? '層 1 餘燼市集' : ly === 2 ? '層 2 霜鎖迴廊' : '層 3 虛空之喉';
                  const active = startingLayer === ly && !dailyMode && bossTrialRoomId === null;
                  return (
                    <button
                      key={ly}
                      type="button"
                      disabled={dailyMode}
                      onClick={() => {
                        onSelectBossTrial(null);
                        onSelectLayer(ly);
                      }}
                      className={`border px-2 py-2 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#e87a35] bg-[#241926] text-[#fff2e2]'
                          : 'border-[#d49b4b]/20 bg-[#110e15] text-[#b4a38d] hover:border-[#d49b4b]/50'
                      } ${dailyMode ? 'cursor-not-allowed opacity-45' : ''}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Direct Boss Trial Row */}
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {[
                  { id: 'B1' as const, label: '直戰・灰燼巨像' },
                  { id: 'B2' as const, label: '直戰・寒鐘守衛' },
                  { id: 'B3' as const, label: '直戰・無名之鐘' },
                ].map((bt) => {
                  const active = bossTrialRoomId === bt.id && !dailyMode;
                  return (
                    <button
                      key={bt.id}
                      type="button"
                      disabled={dailyMode}
                      onClick={() => onSelectBossTrial(active ? null : bt.id)}
                      className={`border px-1.5 py-1.5 text-[10px] font-semibold transition-colors ${
                        active
                          ? 'border-[#e84855] bg-[#2f1419] text-[#ffd4d8]'
                          : 'border-[#e84855]/25 bg-[#151017] text-[#c7a0a5] hover:border-[#e84855]/65'
                      } ${dailyMode ? 'cursor-not-allowed opacity-45' : ''}`}
                    >
                      {bt.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={onToggleDaily}
                  className={`flex w-full items-center justify-between border px-3 py-2 text-xs transition-colors ${
                    dailyMode
                      ? 'border-[#f5b841] bg-[#282018] text-[#ffe8b3]'
                      : 'border-[#d49b4b]/20 bg-[#110e15] text-[#c7b59e] hover:border-[#f5b841]/60'
                  }`}
                >
                  <span className="text-left">每日挑戰（固定種子 {dailyLabel}）</span>
                  <span className="font-mono-num ml-2 shrink-0 whitespace-nowrap text-[11px]">{dailyMode ? '已啟用' : '關閉'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleNameless}
                  className={`flex w-full items-center justify-between border px-3 py-2 text-xs transition-colors ${
                    namelessMode
                      ? 'border-[#b76cff] bg-[#21162b] text-[#ead4ff]'
                      : 'border-[#d49b4b]/20 bg-[#110e15] text-[#c7b59e] hover:border-[#b76cff]/60'
                  }`}
                >
                  <span className="text-left">
                    無名模式（殘影上限 +1，敵人更兇猛，解鎖真結局）
                    {!namelessModeUnlocked && ' · 可試煉體驗'}
                  </span>
                  <span className="font-mono-num ml-2 shrink-0 whitespace-nowrap text-[11px]">{namelessMode ? '已啟用' : '關閉'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[#d49b4b]/25 px-4 py-3 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="border border-[#d49b4b]/30 px-4 py-2 text-xs font-medium text-[#cbb9a3] hover:border-[#e87a35] hover:text-white"
          >
            返回主畫面
          </button>
          <button
            type="button"
            onClick={onConfirmStart}
            className="flex items-center gap-2 border border-[#f4a261] bg-[#c95b1e] px-6 py-2 text-xs font-bold tracking-wider text-white hover:bg-[#dc6a28]"
          >
            <PlayIcon size={14} />
            <span>{t.charStartExpedition}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
