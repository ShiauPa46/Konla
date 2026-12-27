import { Image as ImageIcon, Maximize2 } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import type { EntryImage } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { getAssetObjectUrl } from '@/lib/image-asset-loader';
import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';

export interface EntryImageGalleryProps {
  images: EntryImage[];
  assets: ProjectAssetRecord[];
  className?: string;
}

export function EntryImageGallery({ images, assets, className }: EntryImageGalleryProps) {
  const { messages } = useI18n();
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    caption: string;
    alt: string;
  } | null>(null);

  if (images.length === 0) return null;

  const assetMap = new Map(assets.map((asset) => [asset.id, asset]));

  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3', className)}>
      {images.map((img) => {
        const asset = assetMap.get(img.assetId);
        const url = asset ? getAssetObjectUrl(asset) : null;
        return (
          <figure
            key={img.id}
            className="m-0 flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)]"
          >
            {url ? (
              <button
                type="button"
                aria-label={messages.lexicon.openImageLightbox}
                onClick={() =>
                  setLightboxImage({
                    url,
                    caption: img.caption || asset?.name || '',
                    alt: img.alt || img.caption || asset?.name || '',
                  })
                }
                className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[var(--surface-subtle)]"
              >
                <img
                  src={url}
                  alt={img.alt || img.caption || asset?.name || ''}
                  className="h-full w-full object-cover transition-transform duration-[var(--duration-base)] group-hover:scale-[1.03]"
                />
                <span className="pointer-events-none absolute right-2 bottom-2 inline-flex size-6 items-center justify-center rounded-full bg-[var(--surface-scrim)] text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <Maximize2 className="size-3.5" aria-hidden="true" />
                </span>
              </button>
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center bg-[var(--surface-subtle)] text-ink-muted">
                <ImageIcon className="size-6 opacity-50" aria-hidden="true" />
              </div>
            )}
            {img.caption ? (
              <figcaption className="truncate px-2.5 py-1.5 text-[0.75rem] text-ink-secondary">
                {img.caption}
              </figcaption>
            ) : null}
          </figure>
        );
      })}

      <Dialog open={Boolean(lightboxImage)} onOpenChange={(open) => !open && setLightboxImage(null)}>
        <DialogContent
          title={lightboxImage?.caption || messages.lexicon.imagesTitle}
          className="w-[min(95vw,920px)]"
        >
          {lightboxImage ? (
            <div className="flex flex-col items-center gap-3">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.alt}
                className="max-h-[72dvh] w-auto rounded-[var(--radius-md)] object-contain"
              />
              {lightboxImage.caption ? (
                <p className="m-0 text-center text-[0.8125rem] text-ink-secondary">
                  {lightboxImage.caption}
                </p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
