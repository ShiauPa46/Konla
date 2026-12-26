import {
  ArrowLeftRight,
  BookOpen,
  Check,
  Copy,
  FileCode2,
  GitBranch,
  Hash,
  Image as ImageIcon,
  Languages,
  Link2,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/Dialog';
import { getIsoLanguageLabel } from '@/data/iso-languages';
import type { EntryStatus, LexicalEntry, LexicalRelation, Project } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { sanitizeFontFamilyName } from '@/lib/custom-font-loader';
import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';
import { EntryImageGallery } from './EntryImageGallery';
import { IpaText } from './IpaText';
import { MorphologyRelationPanel } from './MorphologyRelationPanel';

export interface EntryDetailViewProps {
  entry: LexicalEntry;
  project: Project;
  allEntries: LexicalEntry[];
  relations: LexicalRelation[];
  projectImages: ProjectAssetRecord[];
  onEdit: () => void;
  onDelete: (entryId: string) => Promise<void>;
  onToggleStar: (entry: LexicalEntry) => Promise<void>;
  onNavigateEntry: (entry: LexicalEntry) => void;
  expanded?: boolean;
}

/**
 * 词条只读详情视图（先阅后编）：
 * 以干净、舒展的现代辞书排版平铺展示所有信息，点击「编辑」图标后才切换为表单编辑器。
 */
export function EntryDetailView({
  entry,
  project,
  allEntries,
  relations,
  projectImages,
  onEdit,
  onDelete,
  onToggleStar,
  onNavigateEntry,
  expanded = false,
}: EntryDetailViewProps) {
  const { locale, messages } = useI18n();
  const [copied, setCopied] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const statusVariantMap: Record<EntryStatus, 'success' | 'warning' | 'neutral'> = {
    complete: 'success',
    review: 'warning',
    draft: 'neutral',
  };

  const posMap = new Map(project.posCategories.map((p) => [p.id, p]));
  const tagMap = new Map(project.tags.map((t) => [t.id, t]));
  const wsMap = new Map(project.writingSystems.map((w) => [w.id, w]));
  const entryMap = new Map(allEntries.map((e) => [e.id, e]));
  const typeMap = new Map(project.relationTypes.map((rt) => [rt.id, rt]));

  const primaryGlossLang =
    project.glossLanguages.find((l) => l.isPrimary)?.code ??
    project.glossLanguages[0]?.code ??
    'zh-CN';

  const posList = entry.posIds.map((id) => posMap.get(id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const tagList = entry.tagIds.map((id) => tagMap.get(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  const relevantRelations = relations.filter(
    (rel) => rel.sourceEntryId === entry.id || rel.targetEntryId === entry.id
  );

  const populatedCustomFields = [...project.customFields]
    .sort((a, b) => a.order - b.order)
    .filter((def) => {
      const val = entry.customFieldValues[def.key];
      return val !== undefined && val !== '';
    });

  const extraEntries = entry.extraFields ? Object.entries(entry.extraFields) : [];

  const handleCopyHeadword = async () => {
    try {
      await navigator.clipboard?.writeText(entry.headword);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(entry.id);
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const hasAnySecondaryContent =
    entry.forms.length > 0 ||
    (entry.images?.length ?? 0) > 0 ||
    entry.senses.length > 0 ||
    Boolean(entry.etymologyNote) ||
    relevantRelations.length > 0 ||
    tagList.length > 0 ||
    populatedCustomFields.length > 0 ||
    extraEntries.length > 0;

  return (
    <div
      className={cn(
        'konla-selectable mx-auto flex w-full flex-col gap-5 p-5 sm:p-7',
        expanded ? 'max-w-5xl' : 'max-w-3xl'
      )}
    >
      {/* Hero Header: Headword, IPA, Status, Star & Edit Button */}
      <Card variant="elevated" padding="md" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="m-0 min-w-0 font-headword text-[1.75rem] leading-tight font-bold break-words [overflow-wrap:anywhere] text-ink sm:text-[2rem]">
                {entry.headword || messages.lexicon.unnamedEntry}
              </h2>
              {entry.ipa ? (
                <IpaText value={entry.ipa} className="text-[1.0625rem]" />
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Badge variant={statusVariantMap[entry.status]}>
                {messages.entryStatus[entry.status]}
              </Badge>
              {posList.map((pos) => (
                <Badge key={pos.id} tone={pos.tone}>
                  <span className="font-mono-gloss text-[0.6875rem] font-semibold">{pos.abbr}</span>
                  <span className="opacity-85">{pos.name}</span>
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={
                entry.starred
                  ? messages.lexicon.unstarEntryAria(entry.headword)
                  : messages.lexicon.starEntryAria(entry.headword)
              }
              onClick={() => void onToggleStar(entry)}
            >
              <Star
                className={cn(
                  'size-4',
                  entry.starred ? 'fill-current text-[var(--tone-amber-fg)]' : 'text-ink-muted'
                )}
                aria-hidden="true"
              />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              title={copied ? messages.lexicon.copiedHeadword : messages.lexicon.copyHeadword}
              aria-label={messages.lexicon.copyHeadword}
              onClick={() => void handleCopyHeadword()}
            >
              {copied ? (
                <Check className="size-4 text-[var(--status-success)]" aria-hidden="true" />
              ) : (
                <Copy className="size-4 text-ink-muted" aria-hidden="true" />
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              title={messages.lexicon.deleteEntry}
              aria-label={messages.lexicon.deleteEntry}
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="size-4 text-[var(--status-error)]" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="filled"
              size="sm"
              onClick={onEdit}
              leadingIcon={<Pencil className="size-3.5" aria-hidden="true" />}
            >
              {messages.lexicon.editEntry}
            </Button>
          </div>
        </div>

        {/* Alternate Word Forms & Scripts */}
        {entry.forms.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line-subtle)] pt-3">
            <span className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-ink-muted">
              <Languages className="size-3.5" aria-hidden="true" />
              <span>{messages.lexicon.detailsSectionForms}</span>
            </span>
            {entry.forms.map((form) => {
              const ws = wsMap.get(form.writingSystemId);
              return (
                <span
                  key={form.id}
                  dir={ws?.direction ?? 'ltr'}
                  className="inline-flex items-baseline gap-1.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/70 px-2.5 py-1 text-[0.8438rem]"
                >
                  <span className="font-mono-gloss text-[0.6563rem] font-medium uppercase text-ink-muted">
                    {ws?.code ?? 'ALT'}
                  </span>
                  <span
                    style={
                      ws?.fontFamily
                        ? {
                            fontFamily: `"${sanitizeFontFamilyName(ws.fontFamily)}", var(--konla-font-conlang-custom)`,
                          }
                        : undefined
                    }
                    className="font-conlang-custom font-medium text-ink"
                  >
                    {form.form}
                  </span>
                  {form.label ? (
                    <span className="text-[0.7188rem] text-ink-muted">({form.label})</span>
                  ) : null}
                  {form.ipa ? <IpaText value={form.ipa} className="text-[0.75rem]" /> : null}
                </span>
              );
            })}
          </div>
        ) : null}
      </Card>

      {/* Entry Images */}
      {entry.images && entry.images.length > 0 ? (
        <section className="flex flex-col gap-2.5">
          <h3 className="m-0 flex items-center gap-1.5 text-[0.875rem] font-semibold text-ink">
            <ImageIcon className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{messages.lexicon.detailsSectionImages}</span>
          </h3>
          <EntryImageGallery images={entry.images} assets={projectImages} />
        </section>
      ) : null}

      {/* Senses & Interlinear Examples */}
      {entry.senses.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h3 className="m-0 flex items-center gap-1.5 text-[0.875rem] font-semibold text-ink">
            <BookOpen className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{messages.lexicon.detailsSectionSenses}</span>
          </h3>
          <Card variant="outlined" padding="md" className="divide-y divide-[var(--line-subtle)]">
            {entry.senses.map((sense, idx) => {
              const orderedLangs = [...project.glossLanguages].sort((a, b) =>
                a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1
              );
              const extraLangCodes = Object.keys(sense.glosses).filter(
                (code) => !orderedLangs.some((lang) => lang.code === code)
              );

              return (
                <div
                  key={sense.id}
                  className={cn(
                    'flex flex-col gap-2.5',
                    idx > 0 && 'pt-4',
                    idx < entry.senses.length - 1 && 'pb-4'
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="font-display-slab mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-container)] text-[0.75rem] font-bold text-[var(--color-on-primary-container)]">
                      {idx + 1}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      {sense.semanticDomain ? (
                        <Badge variant="sky" className="w-fit">
                          {sense.semanticDomain}
                        </Badge>
                      ) : null}

                      <div className="flex flex-col gap-1">
                        {orderedLangs.map((lang) => {
                          const text = sense.glosses[lang.code];
                          if (!text) return null;
                          const isPrimary = lang.code === primaryGlossLang;
                          return (
                            <p
                              key={lang.code}
                              lang={lang.code}
                              className={cn(
                                'm-0 leading-relaxed break-words',
                                isPrimary
                                  ? 'text-[0.9688rem] font-medium text-ink'
                                  : 'text-[0.8438rem] text-ink-secondary italic'
                              )}
                            >
                              {!isPrimary ? (
                                <span className="mr-1.5 font-mono text-[0.6875rem] not-italic text-ink-muted">
                                  {lang.code}
                                </span>
                              ) : null}
                              {text}
                            </p>
                          );
                        })}
                        {extraLangCodes.map((code) => {
                          const text = sense.glosses[code];
                          if (!text) return null;
                          return (
                            <p key={code} lang={code} className="m-0 text-[0.8438rem] text-ink-secondary">
                              <span className="mr-1.5 font-mono text-[0.6875rem] text-ink-muted">
                                {getIsoLanguageLabel(code, locale)}
                              </span>
                              {text}
                            </p>
                          );
                        })}
                        {Object.values(sense.glosses).every((v) => !v?.trim()) ? (
                          <p className="m-0 text-[0.8438rem] text-ink-muted">
                            {messages.lexicon.noGlossYet}
                          </p>
                        ) : null}
                      </div>

                      {sense.definitionNotes ? (
                        <p className="m-0 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]/55 px-3 py-2 text-[0.8125rem] leading-relaxed text-ink-secondary">
                          {sense.definitionNotes}
                        </p>
                      ) : null}

                      {/* Interlinear Examples */}
                      {sense.examples.length > 0 ? (
                        <div className="mt-1 flex flex-col gap-2.5">
                          {sense.examples.map((ex) => {
                            const textTokens = ex.text.trim() ? ex.text.trim().split(/\s+/) : [];
                            const rawIpa = ex.ipa?.trim().replace(/^\/|\/$/g, '') ?? '';
                            const ipaTokens = rawIpa ? rawIpa.split(/\s+/) : [];
                            const glossTokens = ex.morphemeGloss?.trim()
                              ? ex.morphemeGloss.trim().split(/\s+/)
                              : [];
                            const hasAlignedIpa =
                              ipaTokens.length > 0 &&
                              textTokens.length > 0 &&
                              ipaTokens.length === textTokens.length;
                            const maxCols = Math.max(textTokens.length, glossTokens.length);

                            return (
                              <div
                                key={ex.id}
                                className="flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5"
                              >
                                {rawIpa && !hasAlignedIpa ? (
                                  <IpaText value={rawIpa} className="text-[0.7813rem]" />
                                ) : null}

                                {glossTokens.length > 0 || hasAlignedIpa ? (
                                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                                    {Array.from({ length: maxCols }).map((_, colIdx) => (
                                      <div key={colIdx} className="flex flex-col">
                                        {hasAlignedIpa ? (
                                          <span className="font-ipa text-[0.7188rem] leading-tight text-ink-muted">
                                            {ipaTokens[colIdx]}
                                          </span>
                                        ) : null}
                                        <span className="font-headword text-[0.875rem] font-medium text-ink">
                                          {textTokens[colIdx] ?? '—'}
                                        </span>
                                        {glossTokens.length > 0 ? (
                                          <span className="font-mono-gloss text-[0.7188rem] font-medium text-[var(--color-primary)]">
                                            {glossTokens[colIdx] ?? '—'}
                                          </span>
                                        ) : null}
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="m-0 font-headword text-[0.9063rem] font-medium text-ink">
                                    {ex.text}
                                  </p>
                                )}

                                {Object.entries(ex.translations).map(([code, tr]) => {
                                  if (!tr?.trim()) return null;
                                  return (
                                    <p
                                      key={code}
                                      lang={code}
                                      className="m-0 text-[0.8125rem] text-ink-secondary"
                                    >
                                      {tr}
                                    </p>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>
        </section>
      ) : null}

      {/* Etymology & Expandable Mind-Map Genealogy */}
      <section className="flex flex-col gap-3">
        <h3 className="m-0 flex items-center gap-1.5 text-[0.875rem] font-semibold text-ink">
          <GitBranch className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          <span>{messages.lexicon.detailsSectionEtymology}</span>
        </h3>
        {entry.etymologyNote ? (
          <Card variant="outlined" padding="sm" className="text-[0.8438rem] leading-relaxed text-ink-secondary">
            {entry.etymologyNote}
          </Card>
        ) : null}
        <MorphologyRelationPanel
          currentEntry={entry}
          allEntries={allEntries}
          relations={relations}
          relationTypes={project.relationTypes}
          onNavigateEntry={onNavigateEntry}
        />
      </section>

      {/* Semantic & Lexical Relations */}
      {relevantRelations.length > 0 ? (
        <section className="flex flex-col gap-2.5">
          <h3 className="m-0 flex items-center gap-1.5 text-[0.875rem] font-semibold text-ink">
            <Link2 className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{messages.lexicon.detailsSectionRelations}</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {relevantRelations.map((rel) => {
              const rt = typeMap.get(rel.relationTypeId);
              const isSource = rel.sourceEntryId === entry.id;
              const peerId = isSource ? rel.targetEntryId : rel.sourceEntryId;
              const peer = entryMap.get(peerId);
              if (!peer || !rt) return null;
              const relationLabel = isSource || rt.isSymmetric ? rt.name : rt.inverseName;

              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onNavigateEntry(peer)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] px-3 py-1.5 text-[0.8125rem] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--state-selected-bg)]/55"
                >
                  <Badge
                    variant={rt.isSymmetric ? 'sage' : 'sky'}
                    icon={
                      rt.isSymmetric ? (
                        <ArrowLeftRight className="size-3" aria-hidden="true" />
                      ) : (
                        <Link2 className="size-3" aria-hidden="true" />
                      )
                    }
                  >
                    {relationLabel}
                  </Badge>
                  <span className="font-headword font-semibold text-ink">{peer.headword}</span>
                  {peer.ipa ? <IpaText value={peer.ipa} className="text-[0.75rem]" /> : null}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Tags, Custom Fields & Extra Imported Fields */}
      {tagList.length > 0 || populatedCustomFields.length > 0 || extraEntries.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h3 className="m-0 flex items-center gap-1.5 text-[0.875rem] font-semibold text-ink">
            <Hash className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{messages.lexicon.detailsSectionTagsFields}</span>
          </h3>
          <Card variant="outlined" padding="md" className="flex flex-col gap-3.5">
            {tagList.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {tagList.map((tag) => (
                  <Badge key={tag.id} tone={tag.colorTone}>
                    #{tag.name}
                  </Badge>
                ))}
              </div>
            ) : null}

            {populatedCustomFields.length > 0 ? (
              <dl className="m-0 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {populatedCustomFields.map((field) => {
                  const val = entry.customFieldValues[field.key];
                  return (
                    <div
                      key={field.id}
                      className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3 py-2"
                    >
                      <dt className="text-[0.7188rem] font-medium text-ink-muted">{field.label}</dt>
                      <dd className="m-0 mt-0.5 text-[0.8438rem] font-medium text-ink">
                        {typeof val === 'boolean' ? (val ? '✓' : '—') : String(val)}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : null}

            {extraEntries.length > 0 ? (
              <div className="flex flex-col gap-1.5 border-t border-[var(--line-subtle)] pt-3">
                <span className="text-[0.75rem] font-semibold text-ink-secondary">
                  {messages.lexicon.extraFieldsTitle}
                </span>
                {extraEntries.map(([key, val]) => (
                  <div
                    key={key}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]/45 px-3 py-1.5 text-[0.7813rem]"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono font-medium text-ink">
                      <FileCode2 className="size-3.5 text-ink-muted" aria-hidden="true" />
                      {key}
                    </span>
                    <span className="font-mono break-all text-ink-secondary">
                      {typeof val === 'string' ? val : JSON.stringify(val)}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </Card>
        </section>
      ) : null}

      {!hasAnySecondaryContent ? (
        <p className="m-0 text-center text-[0.8125rem] text-ink-muted">
          {messages.lexicon.detailsNoContent}
        </p>
      ) : null}

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent
          title={messages.lexicon.deleteConfirmTitle}
          description={messages.lexicon.deleteConfirmDesc(entry.headword)}
          footer={
            <>
              <DialogClose asChild>
                <Button type="button" variant="ghost" size="sm">
                  {messages.lexicon.cancel}
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
              >
                {deleting ? messages.lexicon.deleting : messages.lexicon.deleteConfirmAction}
              </Button>
            </>
          }
        >
          <p className="m-0 text-[0.8125rem] text-ink-secondary">
            {messages.lexicon.deleteConfirmHint}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
