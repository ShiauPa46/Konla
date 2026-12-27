import { GitBranch, Maximize2, Minus, Plus, RotateCcw, Scan, Sparkles } from 'lucide-react';
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import type { LexicalEntry, LexicalRelation, RelationType } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { IpaText } from './IpaText';

export interface MorphologyRelationPanelProps {
  currentEntry: LexicalEntry;
  allEntries: LexicalEntry[];
  relations: LexicalRelation[];
  relationTypes: RelationType[];
  onNavigateEntry?: (entry: LexicalEntry) => void;
  className?: string;
}

interface TreeNodeData {
  id: string;
  key: string;
  side: 'left' | 'center' | 'right';
  depth: number;
  entry: LexicalEntry | null;
  relationLabel?: string;
  note?: string;
  isPlaceholder?: boolean;
  placeholderText?: string;
  children: TreeNodeData[];
}

interface LayoutNode {
  data: TreeNodeData;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

interface LayoutEdge {
  key: string;
  from: LayoutNode;
  to: LayoutNode;
  side: 'left' | 'right';
  label?: string;
  dashed?: boolean;
}

const NODE_W = 160;
const CENTER_W = 176;
const NODE_H = 66;
const CENTER_H = 78;
const PLACEHOLDER_H = 50;
const LEVEL_GAP_X = 88;
const SIBLING_GAP_Y = 18;
const PAD_X = 24;
const PAD_Y = 24;

function getNodeHeight(node: TreeNodeData): number {
  if (node.side === 'center') return CENTER_H;
  if (node.isPlaceholder) return PLACEHOLDER_H;
  return NODE_H;
}

function getNodeWidth(node: TreeNodeData): number {
  return node.side === 'center' ? CENTER_W : NODE_W;
}

function measureSubtreeHeight(node: TreeNodeData): number {
  const selfH = getNodeHeight(node);
  if (node.children.length === 0) return selfH;
  const childrenTotal =
    node.children.reduce((sum, child) => sum + measureSubtreeHeight(child), 0) +
    SIBLING_GAP_Y * (node.children.length - 1);
  return Math.max(selfH, childrenTotal);
}

function getMaxDepth(nodes: TreeNodeData[]): number {
  if (nodes.length === 0) return 0;
  let max = 0;
  for (const node of nodes) {
    max = Math.max(max, node.depth, getMaxDepth(node.children));
  }
  return max;
}

function buildMindMapLayout(
  currentEntry: LexicalEntry,
  allEntries: LexicalEntry[],
  relations: LexicalRelation[],
  relationTypes: RelationType[],
  maxDepth: number,
  emptyAncestorsText: string,
  emptyDescendantsText: string
) {
  const entryMap = new Map(allEntries.map((e) => [e.id, e]));
  const typeMap = new Map(relationTypes.map((rt) => [rt.id, rt]));

  const morphRelations = relations.filter((rel) => {
    const rt = typeMap.get(rel.relationTypeId);
    return rt && !rt.isSymmetric;
  });

  const buildAncestors = (
    entryId: string,
    depth: number,
    visited: Set<string>
  ): TreeNodeData[] => {
    if (depth > maxDepth) return [];
    const matches = morphRelations.filter((rel) => rel.sourceEntryId === entryId);
    const result: TreeNodeData[] = [];
    for (const rel of matches) {
      if (visited.has(rel.targetEntryId)) continue;
      const target = entryMap.get(rel.targetEntryId);
      const rt = typeMap.get(rel.relationTypeId);
      if (!target || !rt) continue;
      const nextVisited = new Set(visited);
      nextVisited.add(target.id);
      result.push({
        id: target.id,
        key: `anc_${depth}_${rel.id}_${target.id}`,
        side: 'left',
        depth,
        entry: target,
        relationLabel: rt.name,
        note: rel.notes,
        children: buildAncestors(target.id, depth + 1, nextVisited),
      });
    }
    return result;
  };

  const buildDescendants = (
    entryId: string,
    depth: number,
    visited: Set<string>
  ): TreeNodeData[] => {
    if (depth > maxDepth) return [];
    const matches = morphRelations.filter((rel) => rel.targetEntryId === entryId);
    const result: TreeNodeData[] = [];
    for (const rel of matches) {
      if (visited.has(rel.sourceEntryId)) continue;
      const source = entryMap.get(rel.sourceEntryId);
      const rt = typeMap.get(rel.relationTypeId);
      if (!source || !rt) continue;
      const nextVisited = new Set(visited);
      nextVisited.add(source.id);
      result.push({
        id: source.id,
        key: `desc_${depth}_${rel.id}_${source.id}`,
        side: 'right',
        depth,
        entry: source,
        relationLabel: rt.inverseName,
        note: rel.notes,
        children: buildDescendants(source.id, depth + 1, nextVisited),
      });
    }
    return result;
  };

  const rootVisited = new Set([currentEntry.id]);
  const ancestorBranches = buildAncestors(currentEntry.id, 1, rootVisited);
  const descendantBranches = buildDescendants(currentEntry.id, 1, rootVisited);

  const leftBranches: TreeNodeData[] =
    ancestorBranches.length > 0
      ? ancestorBranches
      : [
          {
            id: '__placeholder_left__',
            key: '__placeholder_left__',
            side: 'left',
            depth: 1,
            entry: null,
            isPlaceholder: true,
            placeholderText: emptyAncestorsText,
            children: [],
          },
        ];

  const rightBranches: TreeNodeData[] =
    descendantBranches.length > 0
      ? descendantBranches
      : [
          {
            id: '__placeholder_right__',
            key: '__placeholder_right__',
            side: 'right',
            depth: 1,
            entry: null,
            isPlaceholder: true,
            placeholderText: emptyDescendantsText,
            children: [],
          },
        ];

  const maxLeftDepth = getMaxDepth(leftBranches);
  const maxRightDepth = getMaxDepth(rightBranches);

  const leftSpanH =
    leftBranches.reduce((sum, n) => sum + measureSubtreeHeight(n), 0) +
    SIBLING_GAP_Y * Math.max(0, leftBranches.length - 1);
  const rightSpanH =
    rightBranches.reduce((sum, n) => sum + measureSubtreeHeight(n), 0) +
    SIBLING_GAP_Y * Math.max(0, rightBranches.length - 1);

  const contentH = Math.max(CENTER_H, leftSpanH, rightSpanH);
  const totalH = contentH + PAD_Y * 2;
  const centerY = totalH / 2;

  const leftColumnSpan = maxLeftDepth * (NODE_W + LEVEL_GAP_X);
  const rightColumnSpan = maxRightDepth * (NODE_W + LEVEL_GAP_X);
  const centerX = PAD_X + leftColumnSpan;
  const totalW = centerX + CENTER_W + rightColumnSpan + PAD_X;

  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];

  const centerNode: LayoutNode = {
    data: {
      id: currentEntry.id,
      key: `center_${currentEntry.id}`,
      side: 'center',
      depth: 0,
      entry: currentEntry,
      children: [],
    },
    x: centerX,
    y: centerY - CENTER_H / 2,
    w: CENTER_W,
    h: CENTER_H,
    cx: centerX + CENTER_W / 2,
    cy: centerY,
  };
  nodes.push(centerNode);

  const placeSideBranch = (
    branches: TreeNodeData[],
    parent: LayoutNode,
    side: 'left' | 'right',
    startY: number
  ) => {
    let cursorY = startY;
    for (const branch of branches) {
      const subtreeH = measureSubtreeHeight(branch);
      const w = getNodeWidth(branch);
      const h = getNodeHeight(branch);
      const nodeCenterY = cursorY + subtreeH / 2;
      const x =
        side === 'left'
          ? parent.x - LEVEL_GAP_X - w
          : parent.x + parent.w + LEVEL_GAP_X;

      const placed: LayoutNode = {
        data: branch,
        x,
        y: nodeCenterY - h / 2,
        w,
        h,
        cx: x + w / 2,
        cy: nodeCenterY,
      };
      nodes.push(placed);
      edges.push({
        key: `edge_${parent.data.key}_${branch.key}`,
        from: side === 'left' ? placed : parent,
        to: side === 'left' ? parent : placed,
        side,
        label: branch.relationLabel,
        dashed: branch.isPlaceholder,
      });

      if (branch.children.length > 0) {
        const childrenSpan =
          branch.children.reduce((sum, c) => sum + measureSubtreeHeight(c), 0) +
          SIBLING_GAP_Y * (branch.children.length - 1);
        placeSideBranch(branch.children, placed, side, nodeCenterY - childrenSpan / 2);
      }

      cursorY += subtreeH + SIBLING_GAP_Y;
    }
  };

  placeSideBranch(leftBranches, centerNode, 'left', centerY - leftSpanH / 2);
  placeSideBranch(rightBranches, centerNode, 'right', centerY - rightSpanH / 2);

  return { nodes, edges, totalW, totalH };
}

/**
 * 词根与派生构词谱系（思维导图式 + 可放大全屏查看）：
 * - 内联支持 50%–200% 缩放与 Ctrl+滚轮缩放
 * - 点击右上角「放大查看」打开大图弹窗，支持 50%–250% 缩放、适应窗口、拖拽平移与 2/3/4 层深度切换
 */
export function MorphologyRelationPanel({
  currentEntry,
  allEntries,
  relations,
  relationTypes,
  onNavigateEntry,
  className,
}: MorphologyRelationPanelProps) {
  const { messages } = useI18n();
  const [zoom, setZoom] = useState(1);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [modalZoom, setModalZoom] = useState(1);
  const [modalDepth, setModalDepth] = useState<2 | 3 | 4>(3);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const modalViewportRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const inlineLayout = useMemo(
    () =>
      buildMindMapLayout(
        currentEntry,
        allEntries,
        relations,
        relationTypes,
        2,
        messages.lexicon.morphologyAncestorsEmpty,
        messages.lexicon.morphologyDescendantsEmpty
      ),
    [
      allEntries,
      currentEntry,
      messages.lexicon.morphologyAncestorsEmpty,
      messages.lexicon.morphologyDescendantsEmpty,
      relations,
      relationTypes,
    ]
  );

  const modalLayout = useMemo(
    () =>
      buildMindMapLayout(
        currentEntry,
        allEntries,
        relations,
        relationTypes,
        modalDepth,
        messages.lexicon.morphologyAncestorsEmpty,
        messages.lexicon.morphologyDescendantsEmpty
      ),
    [
      allEntries,
      currentEntry,
      messages.lexicon.morphologyAncestorsEmpty,
      messages.lexicon.morphologyDescendantsEmpty,
      modalDepth,
      relations,
      relationTypes,
    ]
  );

  const handleFitModal = useCallback(() => {
    const vp = modalViewportRef.current;
    if (!vp) {
      setModalZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const rect = vp.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scaleX = (rect.width - 32) / modalLayout.totalW;
    const scaleY = (rect.height - 32) / modalLayout.totalH;
    const fitted = Math.min(2.5, Math.max(0.5, Math.min(scaleX, scaleY, 1.25)));
    setModalZoom(Math.round(fitted * 100) / 100);
    setPan({ x: 0, y: 0 });
  }, [modalLayout.totalH, modalLayout.totalW]);

  const handleInlineWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoom((z) => Math.min(2, Math.max(0.5, Math.round((z + delta) * 100) / 100)));
  };

  const handleModalWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setModalZoom((z) => Math.min(2.5, Math.max(0.5, Math.round((z + delta) * 100) / 100)));
  };

  const handleModalPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleModalPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    setPan({
      x: drag.originX + (e.clientX - drag.startX),
      y: drag.originY + (e.clientY - drag.startY),
    });
  };

  const handleModalPointerUp = () => {
    dragStateRef.current = null;
  };

  const renderGraphInner = (
    layout: ReturnType<typeof buildMindMapLayout>,
    onNodeClick?: (entry: LexicalEntry) => void
  ) => (
    <>
      <svg
        width={layout.totalW}
        height={layout.totalH}
        viewBox={`0 0 ${layout.totalW} ${layout.totalH}`}
        className="pointer-events-none absolute inset-0 overflow-visible"
        aria-hidden="true"
      >
        {layout.edges.map((edge) => {
          const x1 = edge.from.x + edge.from.w;
          const y1 = edge.from.cy;
          const x2 = edge.to.x;
          const y2 = edge.to.cy;
          const dx = Math.max(28, (x2 - x1) * 0.5);
          const d = `M ${x1},${y1} C ${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
          return (
            <g key={edge.key}>
              <path
                d={d}
                fill="none"
                stroke={edge.dashed ? 'var(--line-hairline)' : 'var(--color-primary)'}
                strokeOpacity={edge.dashed ? 0.9 : 0.65}
                strokeWidth={edge.dashed ? 1.5 : 2}
                strokeDasharray={edge.dashed ? '4 4' : undefined}
                strokeLinecap="round"
              />
              <circle
                cx={x1}
                cy={y1}
                r={3}
                fill={edge.dashed ? 'var(--line-hairline)' : 'var(--color-primary)'}
              />
              <circle
                cx={x2}
                cy={y2}
                r={3}
                fill={edge.dashed ? 'var(--line-hairline)' : 'var(--color-primary)'}
              />
            </g>
          );
        })}
      </svg>

      {layout.edges.map((edge) => {
        if (!edge.label) return null;
        const mx = (edge.from.x + edge.from.w + edge.to.x) / 2;
        const my = (edge.from.cy + edge.to.cy) / 2;
        return (
          <span
            key={`lbl_${edge.key}`}
            style={{ left: mx, top: my }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--line-hairline)] bg-[var(--surface-card)] px-2 py-0.5 text-[0.6563rem] font-medium whitespace-nowrap text-[var(--color-primary)] shadow-[var(--shadow-xs)]"
          >
            {edge.label}
          </span>
        );
      })}

      {layout.nodes.map((node) => {
        const { data } = node;
        if (data.side === 'center') {
          return (
            <div
              key={data.key}
              style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
              className="absolute z-10 flex flex-col items-center justify-center overflow-hidden rounded-[var(--radius-md)] border-2 border-[var(--color-primary)] bg-[var(--state-selected-bg)] px-3 py-2 text-center shadow-[var(--shadow-sm)]"
            >
              <span className="text-[0.6563rem] font-semibold tracking-wide text-[var(--color-primary)]">
                {messages.lexicon.morphologyCurrentBadge}
              </span>
              <span className="mt-0.5 max-w-full truncate font-headword text-[1.0625rem] font-semibold text-ink">
                {currentEntry.headword || messages.lexicon.unnamedEntry}
              </span>
              {currentEntry.ipa ? (
                <IpaText value={currentEntry.ipa} className="max-w-full truncate text-[0.7188rem]" />
              ) : null}
            </div>
          );
        }

        if (data.isPlaceholder || !data.entry) {
          return (
            <div
              key={data.key}
              style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
              className="absolute z-10 flex items-center justify-center rounded-[var(--radius-sm)] border border-dashed border-[var(--line-hairline)] bg-[var(--surface-card)]/70 px-2.5 text-center text-[0.7188rem] text-ink-muted"
            >
              <span className="line-clamp-2">{data.placeholderText}</span>
            </div>
          );
        }

        const targetEntry = data.entry;
        return (
          <button
            key={data.key}
            type="button"
            onClick={() => onNodeClick?.(targetEntry)}
            title={data.note ? `${targetEntry.headword} · ${data.note}` : targetEntry.headword}
            style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
            className="absolute z-10 flex cursor-pointer flex-col items-start justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-card)] px-3 py-1.5 text-left shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--state-selected-bg)]/60 focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
          >
            <span className="max-w-full truncate font-headword text-[0.875rem] font-semibold text-ink">
              {targetEntry.headword}
            </span>
            {targetEntry.ipa ? (
              <IpaText value={targetEntry.ipa} className="max-w-full truncate text-[0.7188rem]" />
            ) : null}
            {data.note ? (
              <span className="max-w-full truncate text-[0.6563rem] text-ink-muted">
                {data.note}
              </span>
            ) : null}
          </button>
        );
      })}
    </>
  );

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-4',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <GitBranch className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          <span className="text-[0.8438rem] font-semibold text-ink">
            {messages.lexicon.morphologyPanelTitle}
          </span>
          {currentEntry.etymologyNote ? (
            <Badge variant="sky" icon={<Sparkles className="size-3" aria-hidden="true" />}>
              {currentEntry.etymologyNote}
            </Badge>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/70 p-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 rounded-[4px]"
              aria-label={messages.lexicon.morphologyZoomOut}
              disabled={zoom <= 0.5}
              onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.15) * 100) / 100))}
            >
              <Minus className="size-3" aria-hidden="true" />
            </Button>
            <span className="min-w-10 text-center font-mono text-[0.6875rem] text-ink-secondary tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 rounded-[4px]"
              aria-label={messages.lexicon.morphologyZoomIn}
              disabled={zoom >= 2}
              onClick={() => setZoom((z) => Math.min(2, Math.round((z + 0.15) * 100) / 100))}
            >
              <Plus className="size-3" aria-hidden="true" />
            </Button>
            {zoom !== 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6 rounded-[4px]"
                aria-label={messages.lexicon.morphologyZoomReset}
                onClick={() => setZoom(1)}
              >
                <RotateCcw className="size-3" aria-hidden="true" />
              </Button>
            ) : null}
          </div>

          <Button
            type="button"
            variant="outlined"
            size="sm"
            aria-label={messages.lexicon.morphologyFullscreen}
            title={messages.lexicon.morphologyFullscreen}
            onClick={() => {
              setModalZoom(1);
              setPan({ x: 0, y: 0 });
              setFullscreenOpen(true);
            }}
            leadingIcon={<Maximize2 className="size-3.5" aria-hidden="true" />}
          >
            <span className="hidden sm:inline">{messages.lexicon.morphologyFullscreen}</span>
          </Button>
        </div>
      </div>

      {/* Inline Scrollable Mind-Map Canvas */}
      <div
        onWheel={handleInlineWheel}
        className="relative overflow-x-auto rounded-[var(--radius-md)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/35"
      >
        <div className="dot-field absolute inset-0 opacity-30" aria-hidden="true" />
        <div
          className="relative mx-auto"
          style={{
            width: Math.ceil(inlineLayout.totalW * zoom),
            height: Math.ceil(inlineLayout.totalH * zoom),
          }}
        >
          <div
            className="relative origin-top-left"
            style={{
              width: inlineLayout.totalW,
              height: inlineLayout.totalH,
              transform: `scale(${zoom})`,
            }}
          >
            {renderGraphInner(inlineLayout, onNavigateEntry)}
          </div>
        </div>
      </div>

      {/* Fullscreen Enlarged Mind-Map Dialog */}
      <Dialog open={fullscreenOpen} onOpenChange={setFullscreenOpen}>
        <DialogContent
          title={`${messages.lexicon.morphologyPanelTitle} · ${currentEntry.headword || messages.lexicon.unnamedEntry}`}
          className="w-[min(96vw,1160px)] max-h-[90dvh]"
        >
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[0.75rem] font-medium text-ink-secondary">
                  {messages.lexicon.morphologyDepthLabel}:
                </span>
                {([2, 3, 4] as const).map((depth) => (
                  <Button
                    key={depth}
                    type="button"
                    size="sm"
                    variant={modalDepth === depth ? 'filled' : 'outlined'}
                    onClick={() => {
                      setModalDepth(depth);
                      setPan({ x: 0, y: 0 });
                    }}
                  >
                    {depth}
                  </Button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="outlined"
                  size="sm"
                  aria-label={messages.lexicon.morphologyFit}
                  onClick={handleFitModal}
                  leadingIcon={<Scan className="size-3.5" aria-hidden="true" />}
                >
                  {messages.lexicon.morphologyFit}
                </Button>
                <div className="flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)] p-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 rounded-[4px]"
                    aria-label={messages.lexicon.morphologyZoomOut}
                    disabled={modalZoom <= 0.5}
                    onClick={() =>
                      setModalZoom((z) => Math.max(0.5, Math.round((z - 0.15) * 100) / 100))
                    }
                  >
                    <Minus className="size-3.5" aria-hidden="true" />
                  </Button>
                  <span className="min-w-12 text-center font-mono text-[0.75rem] text-ink-secondary tabular-nums">
                    {Math.round(modalZoom * 100)}%
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 rounded-[4px]"
                    aria-label={messages.lexicon.morphologyZoomIn}
                    disabled={modalZoom >= 2.5}
                    onClick={() =>
                      setModalZoom((z) => Math.min(2.5, Math.round((z + 0.15) * 100) / 100))
                    }
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 rounded-[4px]"
                    aria-label={messages.lexicon.morphologyZoomReset}
                    onClick={() => {
                      setModalZoom(1);
                      setPan({ x: 0, y: 0 });
                    }}
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>

            <div
              ref={modalViewportRef}
              onWheel={handleModalWheel}
              onPointerDown={handleModalPointerDown}
              onPointerMove={handleModalPointerMove}
              onPointerUp={handleModalPointerUp}
              onPointerCancel={handleModalPointerUp}
              className="relative h-[min(64dvh,560px)] w-full cursor-grab overflow-hidden rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 active:cursor-grabbing"
            >
              <div className="dot-field absolute inset-0 opacity-35" aria-hidden="true" />
              <div className="flex h-full w-full items-center justify-center">
                <div
                  className="relative shrink-0 origin-center transition-transform duration-75"
                  style={{
                    width: modalLayout.totalW,
                    height: modalLayout.totalH,
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${modalZoom})`,
                  }}
                >
                  {renderGraphInner(modalLayout, (target) => {
                    setFullscreenOpen(false);
                    onNavigateEntry?.(target);
                  })}
                </div>
              </div>
            </div>

            <p className="m-0 text-center text-[0.75rem] text-ink-muted">
              {messages.lexicon.morphologyPanHint}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
