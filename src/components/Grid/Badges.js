import React from 'react';

const STATUS_CLASS = {
  New: 'badge badge--new',
  'In Review': 'badge badge--review',
  'Pending Docs': 'badge badge--pending',
  Approved: 'badge badge--approved',
  Denied: 'badge badge--denied',
  Escalated: 'badge badge--escalated',
};

const PRIORITY_CLASS = {
  Low: 'badge badge--low',
  Medium: 'badge badge--medium',
  High: 'badge badge--high',
  Critical: 'badge badge--critical',
};

export function StatusBadge({ value }) {
  return <span className={STATUS_CLASS[value] || 'badge'}>{value}</span>;
}

export function PriorityBadge({ value }) {
  return <span className={PRIORITY_CLASS[value] || 'badge'}>{value}</span>;
}
