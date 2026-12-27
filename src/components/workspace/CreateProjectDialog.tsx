import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  buildPosCategoriesFromTemplate,
  getPosTemplate,
  POS_TEMPLATES,
  type PosTemplateId,
} from '@/data/pos-templates';
import type { Project } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useWorkspaceStore } from '@/stores/workspace-store';

export interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (project: Project) => void;
}

export function CreateProjectDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateProjectDialogProps) {
  const { locale, messages } = useI18n();
  const createProject = useWorkspaceStore((state) => state.createProject);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [autonym, setAutonym] = useState('');
  const [description, setDescription] = useState('');
  const [posTemplateId, setPosTemplateId] = useState<PosTemplateId>('standard');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedTemplate = getPosTemplate(posTemplateId);

  const resetForm = () => {
    setName('');
    setCode('');
    setAutonym('');
    setDescription('');
    setPosTemplateId('standard');
    setError(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(messages.createProject.errorMissingName);
      return;
    }
    if (!code.trim()) {
      setError(messages.createProject.errorMissingCode);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await createProject({
        name,
        code,
        autonym,
        description,
        posCategories: buildPosCategoriesFromTemplate(posTemplateId, locale),
      });
      resetForm();
      onOpenChange(false);
      onCreated?.(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : messages.createProject.errorFallback);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent title={messages.createProject.title}>
        <form id="create-project-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label={messages.createProject.nameLabel}
              required
              error={error && !name.trim() ? error : undefined}
            >
              {({ id, describedBy, hasError }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  error={hasError}
                  placeholder={messages.createProject.namePlaceholder}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              )}
            </Field>
            <Field
              label={messages.createProject.codeLabel}
              required
              error={error && name.trim() && !code.trim() ? error : undefined}
            >
              {({ id, describedBy, hasError }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  error={hasError}
                  className="font-mono uppercase"
                  placeholder={messages.createProject.codePlaceholder}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
              )}
            </Field>
          </div>

          <Field label={messages.createProject.autonymLabel}>
            {({ id }) => (
              <Input
                id={id}
                className="font-headword"
                placeholder={messages.createProject.autonymPlaceholder}
                value={autonym}
                onChange={(e) => setAutonym(e.target.value)}
              />
            )}
          </Field>

          <Field
            label={messages.createProject.posTemplateLabel}
            hint={messages.createProject.posTemplateHint}
          >
            {({ id, describedBy }) => (
              <div className="flex flex-col gap-2">
                <Select
                  id={id}
                  ariaLabel={messages.createProject.posTemplateLabel}
                  aria-describedby={describedBy}
                  value={posTemplateId}
                  onValueChange={(next) => setPosTemplateId(next as PosTemplateId)}
                  options={POS_TEMPLATES.map((tpl) => ({
                    value: tpl.id,
                    label: tpl.names[locale],
                  }))}
                />
                <div className="flex flex-col gap-1.5 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/55 px-3 py-2">
                  <p className="m-0 text-[0.75rem] text-ink-secondary">
                    {selectedTemplate.descriptions[locale]}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {selectedTemplate.items.map((item) => (
                      <Badge key={item.key} variant="mist" className="font-mono text-[0.6875rem]">
                        {item.abbr}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </Field>

          <Field label={messages.createProject.descriptionLabel}>
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                aria-describedby={describedBy}
                rows={3}
                placeholder={messages.createProject.descriptionPlaceholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            )}
          </Field>

          {error && name.trim() && code.trim() ? (
            <p role="alert" className="m-0 text-[0.7813rem] font-medium text-[var(--status-error)]">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--line-subtle)] pt-4">
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="sm">
                {messages.createProject.cancel}
              </Button>
            </DialogClose>
            <Button type="submit" variant="filled" size="sm" disabled={submitting}>
              {submitting ? messages.createProject.submitting : messages.createProject.submit}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
