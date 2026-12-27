import { useState } from 'react';
import {
  IPA_DIACRITICS,
  IPA_NON_PULMONIC_GROUPS,
  IPA_OTHER_SYMBOLS,
  IPA_PLACES,
  IPA_PULMONIC_ROWS,
  IPA_SUPRASEGMENTALS,
  IPA_TONES,
  IPA_VOWEL_ROWS,
  type IpaSymbolItem,
} from '@/data/ipa-2020';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

type IpaTabKey = 'pulmonic' | 'vowels' | 'non-pulmonic' | 'diacritics' | 'supra';

export interface IpaChartPadProps {
  mode?: 'insert' | 'toggle';
  selectedSymbols?: string[];
  onSelectSymbol: (symbol: string) => void;
  disabled?: boolean;
  className?: string;
}

const TAB_LABELS: Record<IpaTabKey, { 'zh-CN': string; 'zh-TW': string; en: string }> = {
  pulmonic: { 'zh-CN': '肺部辅音', 'zh-TW': '肺部輔音', en: 'Pulmonic' },
  vowels: { 'zh-CN': '元音', 'zh-TW': '母音', en: 'Vowels' },
  'non-pulmonic': { 'zh-CN': '其他辅音', 'zh-TW': '其他輔音', en: 'Other Consonants' },
  diacritics: { 'zh-CN': '附加符号', 'zh-TW': '附加符號', en: 'Diacritics' },
  supra: { 'zh-CN': '超音段与声调', 'zh-TW': '超音段與聲調', en: 'Supra & Tones' },
};

function pickIpaLabel(
  entry: { zhCN: string; zhTW: string; en: string },
  locale: 'zh-CN' | 'zh-TW' | 'en'
): string {
  if (locale === 'zh-TW') return entry.zhTW;
  if (locale === 'en') return entry.en;
  return entry.zhCN;
}

/**
 * 完整国际音标表（2020 修订版）输入盘：
 * - 不显示多余的字体名称标注
 * - 支持 insert（向光标插入）与 toggle（快捷音标栏勾选/取消）双模式
 * - 连续点击不会自动收起，适合快速转写
 */
export function IpaChartPad({
  mode = 'insert',
  selectedSymbols = [],
  onSelectSymbol,
  disabled = false,
  className,
}: IpaChartPadProps) {
  const { locale, messages } = useI18n();
  const [activeTab, setActiveTab] = useState<IpaTabKey>('pulmonic');
  const selectedSet = new Set(selectedSymbols);

  const renderSymButton = (item: IpaSymbolItem, keyPrefix = '') => {
    const isSelected = mode === 'toggle' && selectedSet.has(item.value);
    const labelText = item.display ?? item.value;
    return (
      <button
        key={`${keyPrefix}${item.value}`}
        type="button"
        disabled={disabled}
        title={item.title ?? item.value}
        aria-pressed={mode === 'toggle' ? isSelected : undefined}
        aria-label={item.title ? `${labelText} (${item.title})` : labelText}
        onClick={() => onSelectSymbol(item.value)}
        className={cn(
          'font-ipa inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border px-2 text-[0.9375rem] leading-none transition-colors',
          isSelected
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)] font-semibold'
            : 'border-[var(--line-hairline)] bg-[var(--surface-card)] text-ink hover:border-[var(--color-primary)] hover:bg-[var(--state-selected-bg)]',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]',
          'disabled:pointer-events-none disabled:opacity-45'
        )}
      >
        {labelText}
      </button>
    );
  };

  const tabs: IpaTabKey[] = ['pulmonic', 'vowels', 'non-pulmonic', 'diacritics', 'supra'];

  return (
    <div
      className={cn(
        'konla-panel-expand rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/60 p-3 space-y-3',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-2">
        <div role="tablist" aria-label={messages.lexicon.ipaMoreSymbols} className="flex flex-wrap gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'cursor-pointer rounded-[var(--radius-xs)] px-2.5 py-1 text-[0.75rem] font-medium transition-colors',
                  active
                    ? 'bg-[var(--surface-card)] text-[var(--color-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-ink-secondary hover:bg-[var(--state-hover-bg)] hover:text-ink'
                )}
              >
                {TAB_LABELS[tab][locale]}
              </button>
            );
          })}
        </div>
        <span className="text-[0.6875rem] text-ink-muted">{messages.lexicon.ipaInsertHint}</span>
      </div>

      {activeTab === 'pulmonic' ? (
        <div className="overflow-x-auto pb-1">
          <table className="w-full min-w-[680px] border-collapse text-center">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-20 bg-[var(--surface-subtle)] px-1.5 py-1 text-left text-[0.6875rem] font-medium text-ink-muted" />
                {IPA_PLACES.map((place) => (
                  <th
                    key={place.key}
                    className="border-b border-[var(--line-subtle)] px-1 py-1 text-[0.6875rem] font-medium whitespace-nowrap text-ink-muted"
                  >
                    {pickIpaLabel(place, locale)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {IPA_PULMONIC_ROWS.map((row) => (
                <tr key={row.key}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 border-b border-[var(--line-subtle)] bg-[var(--surface-subtle)] px-1.5 py-1 text-left text-[0.6875rem] font-medium whitespace-nowrap text-ink-secondary"
                  >
                    {pickIpaLabel(row, locale)}
                  </th>
                  {row.cells.map((cell, idx) => {
                    if (cell.impossible) {
                      return (
                        <td
                          key={idx}
                          className="border border-[var(--line-subtle)] bg-[var(--surface-muted)]/60 p-0.5"
                          aria-hidden="true"
                        />
                      );
                    }
                    return (
                      <td
                        key={idx}
                        className="border border-[var(--line-subtle)] bg-[var(--surface-card)]/65 p-0.5"
                      >
                        <div className="flex items-center justify-center gap-0.5">
                          {cell.voiceless ? (
                            <button
                              type="button"
                              disabled={disabled}
                              aria-pressed={mode === 'toggle' ? selectedSet.has(cell.voiceless) : undefined}
                              aria-label={cell.voiceless}
                              onClick={() => onSelectSymbol(cell.voiceless!)}
                              className={cn(
                                'font-ipa inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-[4px] px-1 text-[0.875rem] transition-colors',
                                mode === 'toggle' && selectedSet.has(cell.voiceless)
                                  ? 'bg-[var(--color-primary-container)] font-semibold text-[var(--color-on-primary-container)]'
                                  : 'text-ink hover:bg-[var(--state-selected-bg)]'
                              )}
                            >
                              {cell.voiceless}
                            </button>
                          ) : null}
                          {cell.voiced ? (
                            <button
                              type="button"
                              disabled={disabled}
                              aria-pressed={mode === 'toggle' ? selectedSet.has(cell.voiced) : undefined}
                              aria-label={cell.voiced}
                              onClick={() => onSelectSymbol(cell.voiced!)}
                              className={cn(
                                'font-ipa inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-[4px] px-1 text-[0.875rem] transition-colors',
                                mode === 'toggle' && selectedSet.has(cell.voiced)
                                  ? 'bg-[var(--color-primary-container)] font-semibold text-[var(--color-on-primary-container)]'
                                  : 'text-ink hover:bg-[var(--state-selected-bg)]'
                              )}
                            >
                              {cell.voiced}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {activeTab === 'vowels' ? (
        <div className="overflow-x-auto pb-1">
          <table className="w-full min-w-[360px] border-collapse text-center">
            <thead>
              <tr>
                <th className="w-20 border-b border-[var(--line-subtle)] px-2 py-1 text-left text-[0.6875rem] font-medium text-ink-muted" />
                <th className="border-b border-[var(--line-subtle)] px-2 py-1 text-[0.6875rem] font-medium text-ink-muted">
                  {locale === 'en' ? 'Front' : '前'}
                </th>
                <th className="border-b border-[var(--line-subtle)] px-2 py-1 text-[0.6875rem] font-medium text-ink-muted">
                  {locale === 'en' ? 'Central' : '央'}
                </th>
                <th className="border-b border-[var(--line-subtle)] px-2 py-1 text-[0.6875rem] font-medium text-ink-muted">
                  {locale === 'en' ? 'Back' : '後'}
                </th>
              </tr>
            </thead>
            <tbody>
              {IPA_VOWEL_ROWS.map((row) => (
                <tr key={row.en}>
                  <th
                    scope="row"
                    className="border-b border-[var(--line-subtle)] px-2 py-1.5 text-left text-[0.7188rem] font-medium whitespace-nowrap text-ink-secondary"
                  >
                    {pickIpaLabel(row, locale)}
                  </th>
                  {[row.front, row.central, row.back].map((group, idx) => (
                    <td key={idx} className="border border-[var(--line-subtle)] bg-[var(--surface-card)]/65 p-1">
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {group.map((sym) => renderSymButton({ value: sym }, `v_${row.en}_`))}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {activeTab === 'non-pulmonic' ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {IPA_NON_PULMONIC_GROUPS.map((group) => (
              <div key={group.en} className="space-y-1.5">
                <span className="block text-[0.7188rem] font-medium text-ink-muted">
                  {pickIpaLabel(group, locale)}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {group.symbols.map((sym) => renderSymButton(sym, `np_${group.en}_`))}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 border-t border-[var(--line-subtle)] pt-2.5">
            <span className="block text-[0.7188rem] font-medium text-ink-muted">
              {locale === 'en'
                ? 'Other symbols & affricates'
                : locale === 'zh-TW'
                  ? '其他符號與塞擦音'
                  : '其他符号与塞擦音'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {IPA_OTHER_SYMBOLS.map((sym) => renderSymButton(sym, 'oth_'))}
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === 'diacritics' ? (
        <div className="flex flex-wrap gap-1.5">
          {IPA_DIACRITICS.map((sym) => renderSymButton(sym, 'dia_'))}
        </div>
      ) : null}

      {activeTab === 'supra' ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <span className="block text-[0.7188rem] font-medium text-ink-muted">
              {locale === 'en'
                ? 'Suprasegmentals'
                : locale === 'zh-TW'
                  ? '超音段符號'
                  : '超音段符号'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {IPA_SUPRASEGMENTALS.map((sym) => renderSymButton(sym, 'sup_'))}
            </div>
          </div>
          <div className="space-y-1.5 border-t border-[var(--line-subtle)] pt-2.5">
            <span className="block text-[0.7188rem] font-medium text-ink-muted">
              {locale === 'en'
                ? 'Tones & word accents'
                : locale === 'zh-TW'
                  ? '聲調與重音符號'
                  : '声调与重音符号'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {IPA_TONES.map((sym) => renderSymButton(sym, 'ton_'))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
