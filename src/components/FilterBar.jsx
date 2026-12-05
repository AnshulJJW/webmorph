import { useMemo } from 'react';
import Button from './ui/Button';
import Icon from './ui/Icon';
import { useDashboard } from '../hooks/useDashboard';
import {
  PAYMENT_METHODS,
  REGIONS,
  FAILURE_REASONS,
  DEFAULT_FILTERS,
} from '../utils/metrics';
import { reasonLabel, methodLabel, formatNumber } from '../utils/format';

/**
 * The filter row.
 *
 * It does not show every filter - it shows the filters the LAYOUT ENGINE asked
 * for. `layout.filters` is part of each intent's blueprint, so the sales report
 * offers a merchant filter and the incident console does not waste space on one.
 *
 * All controls are plain <select> and <button> elements. Native controls are
 * keyboard accessible and work on mobile without any extra code.
 */
export default function FilterBar() {
  const { filters, setFilter, resetFilters, allTransactions, rows, layout } = useDashboard();
  const available = layout.filters || [];

  // Merchant names come from the data, not a hardcoded list.
  const merchants = useMemo(() => {
    const names = new Set();
    for (const row of allTransactions) names.add(row.merchant);
    return [...names].sort();
  }, [allTransactions]);

  // Count only what the USER changed. A mode that opens on "today" has not
  // applied a filter - that is just where this workspace starts.
  const modeDefaults = { ...DEFAULT_FILTERS, ...(layout.defaults || {}) };
  const activeCount = Object.keys(filters).filter(
    (key) => filters[key] !== modeDefaults[key]
  ).length;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {available.includes('range') ? (
        <div
          className="inline-flex rounded-control border border-border bg-surface p-0.5"
          role="group"
          aria-label="Date range"
        >
          {[
            { value: 'today', label: 'Today' },
            { value: '7d', label: '7 days' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter('range', option.value)}
              aria-pressed={filters.range === option.value}
              className={
                'text-tiny font-medium px-2.5 py-1 rounded-control transition-colors ' +
                (filters.range === option.value
                  ? 'bg-brand-500 text-white'
                  : 'text-ink-muted hover:text-ink')
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}

      {available.includes('status') ? (
        <Select
          label="Status"
          value={filters.status}
          onChange={(value) => setFilter('status', value)}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'success', label: 'Success' },
            { value: 'failed', label: 'Failed' },
            { value: 'pending', label: 'Pending' },
          ]}
        />
      ) : null}

      {available.includes('method') ? (
        <Select
          label="Method"
          value={filters.method}
          onChange={(value) => setFilter('method', value)}
          options={[
            { value: 'all', label: 'All methods' },
            ...PAYMENT_METHODS.map((method) => ({ value: method, label: methodLabel(method) })),
          ]}
        />
      ) : null}

      {available.includes('region') ? (
        <Select
          label="Region"
          value={filters.region}
          onChange={(value) => setFilter('region', value)}
          options={[
            { value: 'all', label: 'All regions' },
            ...REGIONS.map((region) => ({ value: region, label: region })),
          ]}
        />
      ) : null}

      {available.includes('reason') ? (
        <Select
          label="Failure reason"
          value={filters.reason}
          onChange={(value) => setFilter('reason', value)}
          options={[
            { value: 'all', label: 'All reasons' },
            ...FAILURE_REASONS.map((reason) => ({ value: reason, label: reasonLabel(reason) })),
          ]}
        />
      ) : null}

      {available.includes('merchant') ? (
        <Select
          label="Merchant"
          value={filters.merchant}
          onChange={(value) => setFilter('merchant', value)}
          options={[
            { value: 'all', label: 'All merchants' },
            ...merchants.map((merchant) => ({ value: merchant, label: merchant })),
          ]}
        />
      ) : null}

      <span className="text-tiny text-ink-faint ml-auto tabular-nums">
        {formatNumber(rows.length)} of {formatNumber(allTransactions.length)} transactions
      </span>

      {activeCount > 0 ? (
        <Button size="sm" variant="ghost" onClick={resetFilters}>
          <Icon name="close" size={12} />
          Clear {activeCount}
        </Button>
      ) : null}
    </div>
  );
}

/** A labelled native select, styled to match the product. */
function Select({ label, value, onChange, options }) {
  return (
    <label className="inline-flex items-center gap-1.5">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="text-tiny h-7 pl-2 pr-6 rounded-control border border-border bg-surface text-ink
                   hover:border-border-strong focus:outline-none focus:border-brand-400
                   focus:shadow-focus cursor-pointer appearance-none bg-no-repeat"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%235E5B55' stroke-width='2.5' stroke-linecap='round'><path d='M6 9l6 6 6-6'/></svg>\")",
          backgroundPosition: 'right 6px center',
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
