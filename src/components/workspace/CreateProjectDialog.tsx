import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import type { Project } from '@/domain/types';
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
  const createProject = useWorkspaceStore((state) => state.createProject);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [autonym, setAutonym] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setName('');
    setCode('');
    setAutonym('');
    setDescription('');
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
      setError('请填写语言项目名称');
      return;
    }
    if (!code.trim()) {
      setError('请填写语言代码（如 NRV、TRK）');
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
      });
      resetForm();
      onOpenChange(false);
      onCreated?.(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建项目失败，请重试。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent title="新建语言项目">
        <form id="create-project-form" onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="语言名称" required error={error && !name.trim() ? error : undefined}>
              {({ id, describedBy, hasError }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  error={hasError}
                  placeholder="如：纳尔维语"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              )}
            </Field>
            <Field label="语言代码" required error={error && name.trim() && !code.trim() ? error : undefined}>
              {({ id, describedBy, hasError }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  error={hasError}
                  className="font-mono uppercase"
                  placeholder="如：NRV、TRK"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
              )}
            </Field>
          </div>

          <Field label="自称（可选）">
            {({ id }) => (
              <Input
                id={id}
                className="font-headword"
                placeholder="如：Narvëa / Тарха"
                value={autonym}
                onChange={(e) => setAutonym(e.target.value)}
              />
            )}
          </Field>

          <Field label="语言简介（可选）">
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                aria-describedby={describedBy}
                rows={3}
                placeholder="简述该造语的世界观背景、语系归属或语法特征…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            )}
          </Field>

          {error && name.trim() && code.trim() ? (
            <p role="alert" className="m-0 text-[12.5px] font-medium text-[var(--status-error)]">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--line-subtle)] pt-4">
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="sm">
                取消
              </Button>
            </DialogClose>
            <Button type="submit" variant="filled" size="sm" disabled={submitting}>
              {submitting ? '正在创建…' : '创建语言项目'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
