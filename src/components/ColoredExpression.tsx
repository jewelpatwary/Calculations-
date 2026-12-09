import React from 'react';
import { tokenizeForDisplay } from '../utils/calculator';
import { FontChoice, NumberFormatStyle, NumeralScript } from '../types';

interface ColoredExpressionProps {
  expression: string;
  numberFormat: NumberFormatStyle;
  numeralScript: NumeralScript;
  fontChoice: FontChoice;
  className?: string;
}

export const ColoredExpression: React.FC<ColoredExpressionProps> = ({
  expression,
  numberFormat,
  numeralScript,
  fontChoice,
  className = '',
}) => {
  const parts = tokenizeForDisplay(expression, numberFormat, numeralScript);

  return (
    <span
      className={`calc-numerals calc-font-${fontChoice} break-words ${className}`}
    >
      {parts.map((part, index) => {
        const isAccent =
          part.type === 'operator' ||
          part.type === 'paren' ||
          part.type === 'func';
        return (
          <span
            key={index}
            className={
              isAccent
                ? 'text-[var(--calc-accent)]'
                : 'text-[#212427] dark:text-[#F1F3F5]'
            }
          >
            {part.text}
          </span>
        );
      })}
    </span>
  );
};
