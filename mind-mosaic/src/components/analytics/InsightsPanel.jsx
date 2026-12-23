import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { generateInsights } from '../../utils/insights';
import { SparkIcon } from '../Icons';

/** A single tile says what sort of finding it is; the words carry the rest. */
const KIND_TILE = {
  strength: 'bg-emerald-500',
  pattern: 'bg-indigo-500',
  watch: 'bg-amber-500',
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
      <div className={`border-y py-6 ${theme.border}`}>
        <p className={`text-lg ${theme.textSecondary}`}>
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
      <div className={`border-y py-6 ${theme.border}`}>
        <p className={`text-lg ${theme.textSecondary}`}>
          No strong patterns yet — your focus is fairly consistent across subjects and times of day.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h3 className={`mb-6 text-3xl font-semibold ${theme.textPrimary}`}>Your patterns</h3>
      <ul className="grid gap-x-16 gap-y-9 lg:grid-cols-2">
        {findings.map((finding) => (
          <li key={finding.id} className="grid grid-cols-[1.25rem_1fr] gap-x-4">
            <span
              aria-hidden="true"
              className={`mt-1.5 h-5 w-5 rounded-sm ${KIND_TILE[finding.kind] || KIND_TILE.pattern}`}
            />
            <div className="max-w-[34rem]">
              <p className={`text-2xl font-semibold leading-tight ${theme.textPrimary}`}>
                {finding.title}
              </p>
              <p className={`mt-2 text-base leading-relaxed ${theme.textSecondary}`}>
                {finding.detail}
              </p>
              {finding.action && (
                <p className={`mt-2 text-base ${theme.textPrimary}`}>{finding.action}</p>
              )}
              {finding.confidence === 'medium' && (
                <p className={`mt-2 text-base ${theme.textSecondary}`}>
                  Based on {finding.sampleSize} sessions — still firming up
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
