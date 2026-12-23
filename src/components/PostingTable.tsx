import { useEffect, useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { Posting } from '../ledger/types';
import { clock, money } from '../ledger/format';

export default function PostingTable({ rows, filter }: { rows: Posting[]; filter: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const filtered = useMemo(() => {
    const query = filter.trim().toLowerCase();
    return query ? rows.filter(row => row.source.toLowerCase().includes(query) || row.destination.toLowerCase().includes(query)) : rows;
  }, [rows, filter]);
  const virtual = useVirtualizer({
    count: filtered.length, getScrollElement: () => viewport.current,
    estimateSize: () => 52, overscan: 8, getItemKey: index => filtered[index].id
  });
  useEffect(() => { if (viewport.current) viewport.current.scrollTop = 0; }, [filter]);
  return <div className="table-scroll" aria-label="Posting history" role="table" aria-rowcount={filtered.length + 1}>
    <div className="table-head table-grid" role="row">
      {['Posting ID', 'Source', 'Destination', 'Amount', 'Time', 'Status'].map(label => <span role="columnheader" key={label}>{label}</span>)}
    </div>
    <div className="table-viewport" ref={viewport} data-testid="posting-viewport" tabIndex={0}>
      {filtered.length === 0 ? <div className="empty">No postings match this view.</div> :
        <div style={{ height: virtual.getTotalSize(), position: 'relative' }}>
          {virtual.getVirtualItems().map(item => {
            const row = filtered[item.index];
            return <div role="row" aria-rowindex={item.index + 2} data-testid="posting-row" key={item.key}
              className={'table-grid posting-row ' + (row.status === 'pending' ? 'pending' : '')}
              style={{ height: item.size, transform: `translateY(${item.start}px)` }}>
              <span role="cell" className="mono" title={row.id}>{row.id.slice(0, 12)}</span>
              <span role="cell" className="mono" title={row.source}>{row.source}</span><span role="cell" className="mono" title={row.destination}>{row.destination}</span>
              <span role="cell" className="amount">{money(row.amount)}</span><span role="cell" className="mono">{clock(row.createdAt)}</span>
              <span role="cell"><span className={'status ' + row.status}>{row.status === 'pending' ? 'Pending' : 'Committed'}</span></span>
            </div>;
          })}
        </div>}
    </div>
    <div className="table-foot">{filtered.length.toLocaleString()} postings{filter.trim() ? ' matching filter' : ''}</div>
  </div>;
}
