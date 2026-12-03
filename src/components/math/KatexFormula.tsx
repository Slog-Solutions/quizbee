import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface KatexFormulaProps {
  expression: string;
  displayMode?: boolean;
  className?: string;
}

export const KatexFormula: React.FC<KatexFormulaProps> = ({
  expression,
  displayMode = false,
  className = '',
}) => {
  const clean = String(expression || '').trim();
  if (!clean) return null;

  let html = '';
  try {
    html = katex.renderToString(clean, {
      throwOnError: false,
      displayMode,
      strict: false,
    });
  } catch {
    html = '';
  }

  if (!html) {
    return <span className={`font-mono ${className}`}>{clean}</span>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
