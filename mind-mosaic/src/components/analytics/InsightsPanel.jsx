import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { generateInsights } from '../../utils/insights';
import { SparkIcon } from '../Icons';

const KIND_STYLES = {
  strength: 'border-emerald-700 bg-emerald-950/40',
  pattern: 'border-indigo-700 bg-indigo-950/40',
  watch: 'border-amber-700 bg-amber-950/40',
};

const KIND_STYLES_LIGHT = {
  strength: 'border-emerald-300 bg-emerald-50',
  pattern: 'border-indigo-300 bg-indigo-50',
  watch: 'border-amber-300 bg-amber-50',
};

/**
 * Findings from the rule-based insights engine.
 *
 * Deliberately not an LLM: the rules are deterministic, instant, free, work offline, and their
 * output is exactly what the code says it is. Nothing is shown until there is enough history for a
 * finding to mean something — the panel says how many more sessions are needed instead of
 * manufacturing an insight from four data points.
 */
export function InsightsPanel({ sessions }) {
  const theme = useTheme();
  const { findings, ready, needed } = useMemo(() => generateInsights(sessions), [sessions]);

  if (!ready) {
    return (
      <div className={`rounded-xl border border-dashed p-4 text-center ${theme.border}`}>
        <p className={`text-sm ${theme.textMuted}`}>
          <span className="mr-1 inline-block align-text-bottom">
            <SparkIcon />
          </span>
          {needed} more session{needed === 1 ? '' : 's'} and your personal insights will appear here.
        </p>
      </div>
    );
  }

  if (findings.length === 0) {
    return (
      <div className={`rounded-xl border border-dashed p-4 text-center ${theme.border}`}>
        <p className={`text-sm ${theme.textMuted}`}>
          No strong patterns yet — your focus is fairly consistent across subjects and times of day.
        </p>
      </div>
    );
  }

  const styles = theme.dark ? KIND_STYLES : KIND_STYLES_LIGHT;

  return (
    <div>
      <h3 className={`mb-3 flex items-center gap-2 text-sm font-semibold ${theme.textSecondary}`}>
        <SparkIcon />
        Your patterns
      </h3>
      <ul className="grid gap-3 md:grid-cols-2">
        {findings.map((finding) => (
          <li
            key={finding.id}
            className={`rounded-xl border p-4 ${styles[finding.kind] || styles.pattern}`}
          >
            <p className={`text-sm font-bold ${theme.textPrimary}`}>{finding.title}</p>
            <p className={`mt-1 text-xs leading-relaxed ${theme.textSecondary}`}>
              {finding.detail}
            </p>
            {finding.action && (
              <p className={`mt-2 text-xs italic ${theme.textMuted}`}>{finding.action}</p>
            )}
            {finding.confidence === 'medium' && (
              <p className={`mt-2 text-[10px] uppercase tracking-wide ${theme.textMuted}`}>
                Based on {finding.sampleSize} sessions — still firming up
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
