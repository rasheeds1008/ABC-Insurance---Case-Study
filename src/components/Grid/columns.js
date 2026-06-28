import { formatCurrency, formatDate } from '../../utils/format';
import React from 'react';
import { StatusBadge, PriorityBadge } from './Badges';

// Column definitions drive both the header and each virtualized row. Widths use
// flex-basis (px) so the grid behaves predictably while still being responsive.
export const COLUMNS = [
  { key: 'claimNumber', label: 'Claim #', width: 130, sortable: true },
  { key: 'claimant', label: 'Claimant', width: 150, sortable: true },
  { key: 'type', label: 'Type', width: 90, sortable: true },
  {
    key: 'status',
    label: 'Status',
    width: 130,
    sortable: true,
    render: (r) => <StatusBadge value={r.status} />,
  },
  {
    key: 'priority',
    label: 'Priority',
    width: 100,
    sortable: true,
    render: (r) => <PriorityBadge value={r.priority} />,
  },
  {
    key: 'amount',
    label: 'Amount',
    width: 110,
    sortable: true,
    align: 'right',
    render: (r) => formatCurrency(r.amount),
  },
  { key: 'channel', label: 'Channel', width: 100, sortable: true },
  { key: 'assignedTo', label: 'Assigned To', width: 130, sortable: true,
    render: (r) => r.assignedTo || <span className="muted">Unassigned</span> },
  {
    key: 'dateFiled',
    label: 'Filed',
    width: 110,
    sortable: true,
    render: (r) => formatDate(r.dateFiled),
  },
  { key: 'docCount', label: 'Docs', width: 60, align: 'right' },
];
