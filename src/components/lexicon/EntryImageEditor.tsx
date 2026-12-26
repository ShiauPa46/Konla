import { Image as ImageIcon, ImagePlus, Trash2 } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { createId } from '@/domain/project-factory';
import type { EntryImage } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { getAssetObjectUrl, isSupportedImageFile } from '@/lib/image-asset-loader';
import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';

export interface EntryImageEditorProps {
  images: EntryImage[];
  assets: ProjectAssetRecord[];
  onChange: (images: EntryImage[]) => void;
  onUploadFile: (file: File) => Promise<ProjectAssetRecord>;
  disabled?: boolean;
  className?: string;
}

export function EntryImageEditor({
  images,
  assets,
  onChange,
  onUploadFile,
  disabled = false,
  className,
}: EntryImageEditorProps) {
  const { messages } = useI18n();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const assetMap = new Map(assets.map((asset) => [asset.id, asset]));

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    setUploadError(null);
    const added: EntryImage[] = [];

    try {
      for (const file of files) {
        if (!isSupportedImageFile(file)) {
          setUploadError(messages.lexicon.unsupportedImageFormat);
          continue;
        }
        const saved = await onUploadFile(file);
        added.push({
          id: createId('img'),
          assetId: saved.id,
          caption: '',
          alt: file.name.replace(/\.[^.]+$/, ''),
          createdAt: new Date().toISOString(),
        });
      }
      if (added.length > 0) {
        onChange([...images, ...added]);
      }
    } catch {
      setUploadError(messages.lexicon.imageUploadFailed);
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateCaption = (id: string, caption: string) => {
    onChange(images.map((item) => (item.id === id ? { ...item, caption, alt: caption || item.alt } : item)));
  };

  const handleRemove = (id: string) => {
    onChange(images.filter((item) => item.id !== id));
  };

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {images.length === 0 ? (
        <p className="m-0 rounded-[var(--radius-sm)] border border-dashed border-[var(--line-hairline)] px-3 py-3 text-[0.7813rem] text-ink-muted">
          {messages.lexicon.noImagesYet}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {images.map((img) => {
            const asset = assetMap.get(img.assetId);
            const url = asset ? getAssetObjectUrl(asset) : null;
            return (
              <div
                key={img.id}
                className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/45 p-2.5"
              >
                <div className="size-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-card)]">
                  {url ? (
                    <img
                      src={url}
                      alt={img.alt || img.caption || asset?.name || ''}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-ink-muted">
                      <ImageIcon className="size-5 opacity-50" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Input
                    value={img.caption}
                    disabled={disabled}
                    placeholder={messages.lexicon.imageCaptionPlaceholder}
                    onChange={(e) => handleUpdateCaption(img.id, e.target.value)}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[0.6875rem] text-ink-muted">
                      {asset?.name ?? img.assetId}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 shrink-0"
                      disabled={disabled}
                      aria-label={messages.lexicon.removeImageAria}
                      onClick={() => handleRemove(img.id)}
                    >
                      <Trash2 className="size-3.5 text-[var(--status-error)]" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {uploadError ? (
        <p role="alert" className="m-0 text-[0.75rem] font-medium text-[var(--status-error)]">
          {uploadError}
        </p>
      ) : null}

      <div className="flex justify-end">
        <label
          className={cn(
            'inline-flex min-h-[var(--control-height-sm)] cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-outline)] bg-[var(--surface-card)] px-3 py-1 text-[0.8125rem] font-medium text-ink transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]',
            (disabled || uploading) && 'pointer-events-none opacity-50'
          )}
        >
          <ImagePlus className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <span>{uploading ? '…' : messages.lexicon.addImages}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.png,.jpg,.jpeg,.webp,.gif,.svg"
            multiple
            disabled={disabled || uploading}
            onChange={(e) => void handleFileSelect(e)}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  );
}
