import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { IpaInput, WordFormsEditor } from '@/components/lexicon/LexicalCoreInputs';
import { SensesEditor } from '@/components/lexicon/SensesEditor';
import { TooltipProvider } from '@/components/ui/Overlays';

describe('Konla Design System & Lexicon Components', () => {
  it('renders Button loading and disabled states cleanly without firing clicks', () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button disabled onClick={onClick}>
        保存词条
      </Button>
    );
    const btn = screen.getByRole('button', { name: '保存词条' });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();

    rerender(
      <Button loading onClick={onClick}>
        保存中
      </Button>
    );
    const loadingBtn = screen.getByRole('button', { name: '保存中' });
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true');
    expect(loadingBtn).toBeDisabled();
  });

  it('binds Input label, hint, and error via aria-describedby and aria-invalid', () => {
    render(
      <Input
        label="主词头"
        hint="请填写词典索引形式"
        error="主词头不能为空"
      />
    );
    const input = screen.getByLabelText('主词头');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('主词头不能为空');
    expect(screen.getByText('请填写词典索引形式')).toBeInTheDocument();
  });

  it('inserts phonetic symbol when clicking IpaInput quick bar button', () => {
    function Harness() {
      const [ipa, setIpa] = useState('lu');
      return (
        <TooltipProvider>
          <IpaInput value={ipa} quickBar={['ˈ', 'ː', 'ŋ']} onChange={setIpa} />
        </TooltipProvider>
      );
    }

    render(<Harness />);
    const ipaInput = screen.getByLabelText('IPA 国际音标') as HTMLInputElement;
    expect(ipaInput.value).toBe('lu');

    fireEvent.click(screen.getByRole('button', { name: 'ː' }));
    expect(ipaInput.value).toBe('luː');
  });

  it('allows adding senses and multilingual glosses in SensesEditor', () => {
    const onChange = vi.fn();
    render(
      <SensesEditor
        senses={[
          {
            id: 's1',
            order: 0,
            glosses: { 'zh-CN': '星光' },
            examples: [],
          },
        ]}
        glossLanguages={[
          { code: 'zh-CN', label: '简体中文', isPrimary: true },
          { code: 'en', label: 'English', isPrimary: false },
        ]}
        posCategories={[{ id: 'p1', name: '名词', abbr: 'n.', tone: 'sky', order: 0 }]}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /添加义项/ }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toHaveLength(2);
  });

  it('allows adding additional writing system word forms in WordFormsEditor', () => {
    const onChange = vi.fn();
    render(
      <WordFormsEditor
        forms={[]}
        writingSystems={[
          { id: 'ws1', name: '拉丁转写', code: 'Latn', direction: 'ltr', isPrimary: true },
          { id: 'ws2', name: '铭刻体', code: 'Insc', direction: 'ltr', isPrimary: false },
        ]}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /添加词形/ }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0][0].writingSystemId).toBe('ws2');
  });
});
