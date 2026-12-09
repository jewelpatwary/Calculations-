import React, { useRef } from 'react';
import {
  DisplayCharToken,
  tokenizeCharsWithIndices,
} from '../utils/calculator';
import { FontChoice, NumberFormatStyle, NumeralScript } from '../types';

export interface TextSelection {
  start: number;
  end: number;
}

interface EditableExpressionProps {
  expression: string;
  selection: TextSelection;
  showCursorHandle: boolean;
  numberFormat: NumberFormatStyle;
  numeralScript: NumeralScript;
  fontChoice: FontChoice;
  className?: string;
  onSelectionChange: (next: TextSelection, showHandle: boolean) => void;
}

const TeardropHandle: React.FC<{
  variant: 'center' | 'start' | 'end';
  onPointerDown: (e: React.PointerEvent<HTMLSpanElement>) => void;
}> = ({ variant, onPointerDown }) => {
  // Generous 40x40 touch hitbox anchored directly under the caret baseline
  const offsetClass =
    variant === 'start'
      ? '-translate-x-[75%]'
      : variant === 'end'
      ? '-translate-x-[25%]'
      : '-translate-x-1/2';

  return (
    <span
      onPointerDown={onPointerDown}
      role="slider"
      aria-label="Cursor handle"
      aria-valuenow={0}
      className={`absolute top-full left-1/2 ${offsetClass} -mt-0.5 w-10 h-10 flex items-start justify-center cursor-grab active:cursor-grabbing z-30 touch-none select-none`}
    >
      <svg
        viewBox="0 0 24 28"
        className="w-[20px] h-[23px] text-[var(--calc-accent)] drop-shadow-sm"
        fill="currentColor"
      >
        {variant === 'start' ? (
          <path d="M20 2 C20 2 18 11 18 17 A8 8 0 1 1 4 17 C4 11 15 4 20 2 Z" />
        ) : variant === 'end' ? (
          <path d="M4 2 C4 2 6 11 6 17 A8 8 0 1 0 20 17 C20 11 9 4 4 2 Z" />
        ) : (
          <path d="M12 1 C15 6 21 12 21 17.5 A9 9 0 1 1 3 17.5 C3 12 9 6 12 1 Z" />
        )}
      </svg>
    </span>
  );
};

export const EditableExpression: React.FC<EditableExpressionProps> = ({
  expression,
  selection,
  showCursorHandle,
  numberFormat,
  numeralScript,
  fontChoice,
  className = '',
  onSelectionChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    mode: 'text' | 'caret' | 'start' | 'end' | null;
    anchor: number;
    startX: number;
    startY: number;
    moved: boolean;
    handleOffsetY: number;
  }>({
    mode: null,
    anchor: 0,
    startX: 0,
    startY: 0,
    moved: false,
    handleOffsetY: 0,
  });

  const tokens = tokenizeCharsWithIndices(
    expression,
    numberFormat,
    numeralScript
  );

  const hitTestRawIndex = (clientX: number, clientY: number): number => {
    const container = containerRef.current;
    if (!container || tokens.length === 0) return 0;

    const spans = Array.from(
      container.querySelectorAll<HTMLElement>('[data-tok-idx]')
    );
    if (spans.length === 0) return 0;

    // Group spans into visual lines by vertical center
    const lines: {
      top: number;
      bottom: number;
      midY: number;
      items: { rect: DOMRect; tok: DisplayCharToken }[];
    }[] = [];

    for (const span of spans) {
      const idx = Number(span.dataset.tokIdx);
      const tok = tokens[idx];
      if (!tok) continue;
      const rect = span.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const midY = (rect.top + rect.bottom) / 2;
      let targetLine = lines.find((l) => Math.abs(l.midY - midY) < rect.height * 0.65);
      if (!targetLine) {
        targetLine = { top: rect.top, bottom: rect.bottom, midY, items: [] };
        lines.push(targetLine);
      } else {
        targetLine.top = Math.min(targetLine.top, rect.top);
        targetLine.bottom = Math.max(targetLine.bottom, rect.bottom);
      }
      targetLine.items.push({ rect, tok });
    }

    if (lines.length === 0) return expression.length;

    // Pick closest line vertically
    let bestLine = lines[0];
    let bestDy = Math.abs(clientY - bestLine.midY);
    for (const line of lines) {
      const dy =
        clientY >= line.top && clientY <= line.bottom
          ? 0
          : Math.abs(clientY - line.midY);
      if (dy < bestDy) {
        bestDy = dy;
        bestLine = line;
      }
    }

    const sortedItems = bestLine.items.sort((a, b) => a.rect.left - b.rect.left);
    const first = sortedItems[0];
    const last = sortedItems[sortedItems.length - 1];

    if (clientX <= first.rect.left) return first.tok.rawStart;
    if (clientX >= last.rect.right) return last.tok.rawEnd;

    for (const { rect, tok } of sortedItems) {
      if (clientX <= rect.right) {
        if (tok.isSeparator) {
          return tok.rawStart;
        }
        const midX = rect.left + rect.width / 2;
        return clientX < midX ? tok.rawStart : tok.rawEnd;
      }
    }

    return last.tok.rawEnd;
  };

  const handleContainerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!expression) return;
    e.preventDefault();
    const pos = hitTestRawIndex(e.clientX, e.clientY);
    dragStateRef.current = {
      mode: 'text',
      anchor: pos,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      handleOffsetY: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    onSelectionChange({ start: pos, end: pos }, true);
  };

  const handleHandlePointerDown =
    (mode: 'caret' | 'start' | 'end') =>
    (e: React.PointerEvent<HTMLSpanElement>) => {
      e.stopPropagation();
      e.preventDefault();
      const anchor =
        mode === 'start'
          ? selection.end
          : mode === 'end'
          ? selection.start
          : selection.start;
      dragStateRef.current = {
        mode,
        anchor,
        startX: e.clientX,
        startY: e.clientY,
        moved: true,
        handleOffsetY: -22,
      };
      containerRef.current?.setPointerCapture(e.pointerId);
    };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.mode) return;

    if (
      st.mode === 'text' &&
      !st.moved &&
      Math.hypot(e.clientX - st.startX, e.clientY - st.startY) < 6
    ) {
      return;
    }
    st.moved = true;

    const pos = hitTestRawIndex(e.clientX, e.clientY + st.handleOffsetY);

    if (st.mode === 'caret') {
      onSelectionChange({ start: pos, end: pos }, true);
    } else {
      onSelectionChange(
        {
          start: Math.min(st.anchor, pos),
          end: Math.max(st.anchor, pos),
        },
        true
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.mode) return;
    dragStateRef.current.mode = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!expression) return;
    const pos = hitTestRawIndex(e.clientX, e.clientY);
    const clamped = Math.min(pos, expression.length - 1);
    const ch = expression[clamped] || expression[Math.max(0, pos - 1)];

    if (ch && /[0-9.]/.test(ch)) {
      let s = clamped;
      let end = clamped + 1;
      while (s > 0 && /[0-9.]/.test(expression[s - 1])) s--;
      while (end < expression.length && /[0-9.]/.test(expression[end])) end++;
      onSelectionChange({ start: s, end }, true);
    } else {
      onSelectionChange({ start: 0, end: expression.length }, true);
    }
  };

  // Determine exact token index where collapsed caret or start/end handles sit
  const hasRange = selection.start < selection.end;

  const findCaretTokenIdx = (rawPos: number): number => {
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (!t.isSeparator && t.rawStart >= rawPos) {
        return i;
      }
    }
    return tokens.length;
  };

  const caretIdx = !hasRange ? findCaretTokenIdx(selection.start) : -1;
  const startHandleIdx = hasRange ? findCaretTokenIdx(selection.start) : -1;
  const endHandleIdx = hasRange ? findCaretTokenIdx(selection.end) : -1;

  const renderCaretOrHandle = (idx: number) => {
    const items: React.ReactNode[] = [];

    if (!hasRange && idx === caretIdx) {
      items.push(
        <span
          key={`caret-${idx}`}
          className="relative inline-block w-0 h-[1.05em] align-middle"
        >
          <span className="absolute -left-[1px] top-[0.04em] bottom-[0.04em] w-[2px] rounded-full bg-[var(--calc-accent)] calc-caret-blink pointer-events-none" />
          {showCursorHandle && (
            <TeardropHandle
              variant="center"
              onPointerDown={handleHandlePointerDown('caret')}
            />
          )}
        </span>
      );
    }

    if (hasRange && idx === startHandleIdx) {
      items.push(
        <span
          key={`start-handle-${idx}`}
          className="relative inline-block w-0 h-[1.05em] align-middle"
        >
          <span className="absolute -left-[1px] top-0 bottom-0 w-[2px] bg-[var(--calc-accent)] pointer-events-none" />
          <TeardropHandle
            variant="start"
            onPointerDown={handleHandlePointerDown('start')}
          />
        </span>
      );
    }

    if (hasRange && idx === endHandleIdx) {
      items.push(
        <span
          key={`end-handle-${idx}`}
          className="relative inline-block w-0 h-[1.05em] align-middle"
        >
          <span className="absolute -left-[1px] top-0 bottom-0 w-[2px] bg-[var(--calc-accent)] pointer-events-none" />
          <TeardropHandle
            variant="end"
            onPointerDown={handleHandlePointerDown('end')}
          />
        </span>
      );
    }

    return items;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handleContainerPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      className={`calc-numerals calc-font-${fontChoice} w-full min-w-0 max-w-full pl-2 pr-4 text-right [overflow-wrap:anywhere] break-all cursor-text touch-none select-none pb-5 ${className}`}
    >
      {tokens.map((tok, idx) => {
        const isAccent =
          tok.type === 'operator' ||
          tok.type === 'paren' ||
          tok.type === 'func';
        const isSelected = tok.isSeparator
          ? tok.rawStart > selection.start && tok.rawStart < selection.end
          : tok.rawStart >= selection.start && tok.rawEnd <= selection.end;

        const leadingCaret = renderCaretOrHandle(idx);
        const trailingCaret =
          idx === tokens.length - 1 ? renderCaretOrHandle(tokens.length) : [];
        const tokenEl = (
          <span
            data-tok-idx={idx}
            className={`inline ${
              isAccent
                ? 'text-[var(--calc-accent)]'
                : 'text-[#212427] dark:text-[#F1F3F5]'
            } ${isSelected ? 'bg-[var(--calc-accent)]/25' : ''}`}
          >
            {tok.text}
          </span>
        );

        if (leadingCaret.length > 0 || trailingCaret.length > 0) {
          return (
            <span key={idx} className="inline whitespace-nowrap">
              {leadingCaret}
              {tokenEl}
              {trailingCaret}
            </span>
          );
        }

        return <React.Fragment key={idx}>{tokenEl}</React.Fragment>;
      })}
      {tokens.length === 0 && renderCaretOrHandle(0)}
    </div>
  );
};
