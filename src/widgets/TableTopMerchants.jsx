import { useMemo } from 'react';
import WidgetFrame from '../components/WidgetFrame';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { topMerchants } from '../utils/metrics';
import { formatCurrency, formatNumber, formatPercent } from '../utils/format';

/**
 * Merchants ranked by collected revenue.
 *
 * The success-rate column carries a thin bar behind the number. It is a meter,
 * not decoration: it lets you scan down the column and spot the merchant whose
 * payments are failing without reading every figure.
 */
export default function TableTopMerchants({ id, density }) {
  const { rows, setFilter, filters } = useDashboard();

  const merchants = useMemo(() => topMerchants(rows, 8), [rows]);

  if (merchants.length === 0) {
    return (
      <WidgetFrame id={id} title="Top merchants">
        <EmptyState title="No merchant activity" hint="No transactions match the filters." />
      </WidgetFrame>
    );
  }

  return (
    <WidgetFrame
      id={id}
      title="Top merchants"
      subtitle="By collected revenue - click a row to filter"
      bodyClassName="p-0"
    >
      <div className="overflow-auto" style={{ maxHeight: density === 'compact' ? 240 : 320 }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Merchant</th>
              <th className="text-right">Txns</th>
              <th className="text-right">Revenue</th>
              <th>Success rate</th>
            </tr>
          </thead>
          <tbody>
            {merchants.map((merchant) => {
              const active = filters.merchant === merchant.merchant;
              return (
                <tr
                  key={merchant.merchant}
                  className={'cursor-pointer ' + (active ? 'bg-brand-50' : '')}
                  onClick={() => setFilter('merchant', active ? 'all' : merchant.merchant)}
                >
                  <td className="font-medium text-ink">{merchant.merchant}</td>
                  <td className="text-right text-ink-muted tabular-nums">
                    {formatNumber(merchant.count)}
                  </td>
                  <td className="text-right font-medium tabular-nums">
                    {formatCurrency(Math.round(merchant.revenue))}
                  </td>
                  <td className="w-32">
                    <div className="flex items-center gap-2">
                      <span className="relative block h-1.5 flex-1 rounded-control bg-canvas overflow-hidden">
                        <span
                          className="absolute inset-y-0 left-0 rounded-control"
                          style={{
                            width: Math.max(2, merchant.successRate) + '%',
                            background: merchant.successRate < 85 ? '#dc3c3d' : '#1E3A5F',
                          }}
                        />
                      </span>
                      <span className="text-tiny tabular-nums text-ink-muted w-10 text-right">
                        {formatPercent(merchant.successRate, 0)}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </WidgetFrame>
  );
}
