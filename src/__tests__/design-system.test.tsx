import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { IpaInput } from '@/components/lexicon/IpaInput';
import { HeadwordFontSwitcher } from '@/components/ui/HeadwordFontSwitcher';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { DesignSystemPage } from '@/pages/DesignSystemPage';
import { useThemeStore } from '@/stores/theme-store';

describe('Theme Store, HeadwordFont & ThemeSwitcher', () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = '<meta name="color-scheme" content="light dark" />';
    useThemeStore.getState().setPreference('system');
    useThemeStore.getState().setHeadwordFont('serif');
  });

  it('updates meta[name="color-scheme"] and html[data-theme] across tri-state switching', async () => {
    const user = userEvent.setup();
    render(<ThemeSwitcher variant="tri-state" />);

    await user.click(screen.getByRole('button', { name: /夜间（暮蓝）/ }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(
      document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')
    ).toBe('dark');
    expect(localStorage.getItem('konla-color-scheme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: /日间（暖白）/ }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(
      document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')
    ).toBe('light');
    expect(localStorage.getItem('konla-color-scheme')).toBe('light');

    await user.click(screen.getByRole('button', { name: /跟随系统/ }));
    expect(
      document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')
    ).toBe('light dark');
    expect(localStorage.getItem('konla-color-scheme')).toBeNull();
  });

  it('switches headword font between Noto Serif and Noto Sans cleanly', async () => {
    const user = userEvent.setup();
    render(<HeadwordFontSwitcher />);

    expect(document.documentElement.dataset.headwordFont).toBe('serif');
    await user.click(screen.getByRole('button', { name: 'Noto Sans' }));
    expect(document.documentElement.dataset.headwordFont).toBe('sans');
    expect(localStorage.getItem('konla-headword-font')).toBe('sans');

    await user.click(screen.getByRole('button', { name: 'Noto Serif' }));
    expect(document.documentElement.dataset.headwordFont).toBe('serif');
  });
});

describe('IpaInput Cursor Insertion', () => {
  it('inserts IPA symbols from quick bar at the current caret position', async () => {
    const user = userEvent.setup();

    function ControlledIpaHarness() {
      const [val, setVal] = useState('lumen');
      return <IpaInput value={val} onChange={setVal} quickBar={['ˈ', 'ː', 'ɛ']} />;
    }

    render(<ControlledIpaHarness />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    input.focus();
    input.setSelectionRange(0, 0);

    await user.click(screen.getByRole('button', { name: '插入快捷音标 ˈ' }));
    expect(input.value).toBe('ˈlumen');

    input.setSelectionRange(3, 3);
    await user.click(screen.getByRole('button', { name: '插入快捷音标 ː' }));
    expect(input.value).toBe('ˈluːmen');
  });
});

describe('DesignSystemPage Conlang Studio', () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = '<meta name="color-scheme" content="light dark" />';
    useThemeStore.getState().setHeadwordFont('serif');
  });

  it('renders Conlang Studio minimal header with icon theme toggle and lexicon dual-pane view', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/design-system']}>
        <DesignSystemPage />
      </MemoryRouter>
    );

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Conlang Studio')).toBeInTheDocument();
    expect(within(header).queryByText('Design Studio')).not.toBeInTheDocument();
    expect(within(header).queryByText(/跟随系统/)).not.toBeInTheDocument();
    expect(within(header).queryByText('Noto Serif')).not.toBeInTheDocument();
    expect(within(header).getByRole('button', { name: '切换至夜间模式' })).toBeInTheDocument();
    expect(screen.queryByText('宽屏紧凑')).not.toBeInTheDocument();

    // Default Lexicon view
    expect(screen.getByLabelText('辞书实时排版预览')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'myosótë' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '数据表' }));
    expect(screen.getByText('词库数据表视图')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '塔尔卡语 (Тарха)' }));
    expect(screen.getByRole('combobox', { name: '关系类型' })).toHaveTextContent('派生自');
  });

  it('switches across Personalization/Typography, Components/8-States, and Brand views', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/design-system']}>
        <DesignSystemPage />
      </MemoryRouter>
    );

    // Switch to Personalization & Typography view
    await user.click(screen.getByRole('button', { name: '个性化与字体' }));
    expect(screen.getByText('Lato (官网源 2.015 全字符集)')).toBeInTheDocument();
    expect(screen.getByText('Noto Sans (非 CJK 官方全量)')).toBeInTheDocument();
    expect(screen.getByText('Noto Sans CJK')).toBeInTheDocument();
    expect(screen.getByText('Noto Serif (非 CJK 官方全量)')).toBeInTheDocument();
    expect(screen.getByText('Noto Serif CJK')).toBeInTheDocument();
    expect(screen.getByText('STIX Two Text')).toBeInTheDocument();
    expect(screen.getByText('Roboto Slab')).toBeInTheDocument();
    expect(screen.getByText('Iosevka Charon Mono')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Noto Sans' })).toBeInTheDocument();

    // Switch to Components & 8-States view
    await user.click(screen.getByRole('button', { name: '组件与 8 态' }));
    expect(screen.getByText('Default 默认')).toBeInTheDocument();
    expect(screen.getByText('Hover 悬停')).toBeInTheDocument();
    expect(screen.getByText('Focus 焦点')).toBeInTheDocument();
    expect(screen.getByText('Active 按下')).toBeInTheDocument();
    expect(screen.getByText('Selected 选中')).toBeInTheDocument();
    expect(screen.getByText('Disabled 禁用')).toBeInTheDocument();
    expect(screen.getByText('Error 错误')).toBeInTheDocument();
    expect(screen.getByText('Loading 加载中')).toBeInTheDocument();

    // Switch to Brand & Colors view
    await user.click(screen.getByRole('button', { name: '色彩与品牌' }));
    expect(screen.getByText('正式选定')).toBeInTheDocument();
    expect(screen.getByText('书脊花序 · Spine Cyme')).toBeInTheDocument();
  });
});
