import React from 'react';
import {
  CASE_STATUS_LABELS,
  CaseFollowUpStatus,
  HEALTH_LABELS,
  HealthStatus,
  OUTCOME_LABELS,
  FollowUpOutcome,
  PRIORITY_LABELS,
  PriorityLevel,
  TASK_STATUS_LABELS,
  TaskStatus,
} from '../../types/domain';

export const HealthBadge: React.FC<{ status: HealthStatus }> = ({ status }) => {
  const cls =
    status === 'HEALTHY'
      ? 'badge-success'
      : status === 'ATTENTION'
      ? 'badge-info'
      : status === 'WARNING'
      ? 'badge-warning'
      : 'badge-danger';
  return <span className={`badge ${cls}`}>{HEALTH_LABELS[status]}</span>;
};

export const PriorityBadge: React.FC<{ priority: PriorityLevel }> = ({ priority }) => {
  const cls =
    priority === 'LOW'
      ? 'badge-muted'
      : priority === 'MEDIUM'
      ? 'badge-info'
      : priority === 'HIGH'
      ? 'badge-warning'
      : 'badge-danger';
  return <span className={`badge ${cls}`}>{PRIORITY_LABELS[priority]}</span>;
};

export const CaseStatusBadge: React.FC<{ status: CaseFollowUpStatus }> = ({ status }) => {
  const cls =
    status === 'CLOSED'
      ? 'badge-success'
      : status === 'OPEN' || status === 'REOPENED'
      ? 'badge-danger'
      : status === 'AWAITING_REINSPECT'
      ? 'badge-warning'
      : 'badge-info';
  return <span className={`badge ${cls}`}>{CASE_STATUS_LABELS[status]}</span>;
};

export const TaskStatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => {
  const cls =
    status === 'DONE'
      ? 'badge-success'
      : status === 'IN_PROGRESS'
      ? 'badge-info'
      : 'badge-warning';
  return <span className={`badge ${cls}`}>{TASK_STATUS_LABELS[status]}</span>;
};

export const OutcomeBadge: React.FC<{ outcome: FollowUpOutcome }> = ({ outcome }) => {
  const cls =
    outcome === 'IMPROVED'
      ? 'badge-success'
      : outcome === 'UNCHANGED'
      ? 'badge-warning'
      : 'badge-danger';
  return <span className={`badge ${cls}`}>{OUTCOME_LABELS[outcome]}</span>;
};

export function formatDateAr(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ar-YE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnlyAr(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('ar-YE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
