import React, { useState } from 'react';
import { SymptomGuideItem } from '../../types/domain';
import { Modal } from './Modal';
import { PriorityBadge } from './StatusBadge';

/* ============================================================================
   1. Radial Progress Ring Gauge (Used in Hero Health Card & Sector Cards)
   ============================================================================ */
interface RadialRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  color?: string;
}

export const RadialRing: React.FC<RadialRingProps> = ({
  value,
  size = 96,
  strokeWidth = 9,
  label,
  sublabel,
  color,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  const autoColor =
    color ||
    (clamped >= 85
      ? '#1B8244'
      : clamped >= 70
      ? '#65A832'
      : clamped >= 50
      ? '#E88718'
      : '#D9383A');

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#E6EFEA"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={autoColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.55s ease' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 6,
        }}
      >
        <div
          style={{
            fontSize: size >= 96 ? 21 : 17,
            fontWeight: 800,
            color: '#142F20',
            lineHeight: 1.05,
          }}
        >
          {clamped}%
        </div>
        {label && (
          <div style={{ fontSize: 10.5, fontWeight: 700, color: autoColor, marginTop: 2 }}>
            {label}
          </div>
        )}
        {sublabel && (
          <div style={{ fontSize: 9.5, color: '#6C8076' }}>{sublabel}</div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   2. 7-Day Farm Health Smooth Area Chart (SVG, 100% live PostgreSQL data)
   ============================================================================ */
interface TrendPoint {
  date: string;
  label: string;
  inspectionsCount: number;
  casesOpenedCount: number;
  healthScore: number;
}

export const FarmHealthAreaChart: React.FC<{ data: TrendPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  if (!data || data.length === 0) {
    return <div className="empty-state">لا توجد بيانات زمنية كافية بعد.</div>;
  }

  const width = 520;
  const height = 210;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const coords = data.map((d, i) => {
    const x = padLeft + (data.length === 1 ? chartW / 2 : (i / (data.length - 1)) * chartW);
    const y = padTop + chartH - (d.healthScore / 100) * chartH;
    return { ...d, x, y };
  });

  const linePath = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    padTop + chartH
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`;

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1];

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="agroHealthFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#24964F" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#24964F" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + chartH - (tick / 100) * chartH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#E4EEE8"
                strokeDasharray="4 4"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="#6C8076"
                fontWeight="600"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#agroHealthFill)" />
        <path d={linePath} fill="none" stroke="#1B8244" strokeWidth="3" strokeLinejoin="round" />

        {coords.map((p, idx) => (
          <g
            key={p.date}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx || idx === coords.length - 1 ? 6 : 4.2}
              fill={idx === coords.length - 1 ? '#0F6A38' : '#FFFFFF'}
              stroke="#1B8244"
              strokeWidth="2.5"
            />
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="10.5"
              fill="#6C8076"
              fontWeight="600"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>

      {activePoint && (
        <div
          style={{
            marginTop: 8,
            padding: '8px 12px',
            borderRadius: 10,
            background: '#F5FAF7',
            border: '1px solid #DCE7E1',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            fontSize: 12,
          }}
        >
          <span>
            <strong>{activePoint.label}:</strong> مؤشر الصحة{' '}
            <strong style={{ color: '#0F6A38' }}>{activePoint.healthScore}%</strong>
          </span>
          <span style={{ color: '#435B4E' }}>
            ملاحظات مسجّلة: <strong>{activePoint.inspectionsCount}</strong> · حالات مفتوحة:{' '}
            <strong>{activePoint.casesOpenedCount}</strong>
          </span>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   3. Donut Chart (Live PostgreSQL Health & Age Distribution)
   ============================================================================ */
export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export const TreeDonutChart: React.FC<{
  slices: DonutSlice[];
  centerValue: number;
  centerLabel: string;
}> = ({ slices, centerValue, centerLabel }) => {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const size = 148;
  const strokeWidth = 20;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;

  let cumulative = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 135, display: 'flex', flexDirection: 'column', gap: 9 }}>
        {slices.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          return (
            <div
              key={s.label}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: s.color,
                    display: 'inline-block',
                  }}
                />
                {s.label}
              </span>
              <span style={{ fontWeight: 800, color: '#142F20' }}>
                {s.value} <span style={{ color: '#6C8076', fontWeight: 600 }}>({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>

      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0, margin: '0 auto' }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#EAF1ED"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            slices
              .filter((s) => s.value > 0)
              .map((s) => {
                const segLen = (s.value / total) * circumference;
                const dashOffset = -cumulative;
                cumulative += segLen;
                return (
                  <circle
                    key={s.label}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${segLen} ${circumference - segLen}`}
                    strokeDashoffset={dashOffset}
                  />
                );
              })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 23, fontWeight: 800, color: '#142F20', lineHeight: 1.05 }}>
            {centerValue}
          </div>
          <div style={{ fontSize: 11, color: '#6C8076', fontWeight: 600 }}>{centerLabel}</div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. Disease Photo Lightbox Modal (Inspect High-Res Macro Leaf Photos)
   ============================================================================ */
export const DiseaseLightbox: React.FC<{
  item: SymptomGuideItem | null;
  onClose: () => void;
  onUseSymptom?: (item: SymptomGuideItem) => void;
}> = ({ item, onClose, onUseSymptom }) => {
  return (
    <Modal open={Boolean(item)} title={item ? `${item.label} — الدليل البصري للأمراض` : ''} onClose={onClose}>
      {item && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #DCE7E1', maxHeight: 320 }}>
            <img
              src={item.imageUrl}
              alt={item.label}
              style={{ width: '100%', height: 300, objectFit: 'cover', display: 'block' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <PriorityBadge priority={item.severityLevel} />
            <span className="badge badge-info">{item.category}</span>
            <span className="badge badge-muted" dir="ltr">{item.scientificName}</span>
            {typeof item.observedCount === 'number' && (
              <span className="badge badge-success">
                مرصود في مزارعك: {item.observedCount} مرة
              </span>
            )}
          </div>

          <div style={{ background: '#F6FAF8', padding: 13, borderRadius: 12, border: '1px solid #E2ECE7' }}>
            <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 4 }}>الأسباب المحتملة:</div>
            <div style={{ fontSize: 13.5, color: '#2E4739' }}>{item.possibleCauses}</div>
          </div>

          <div style={{ background: '#F6FAF8', padding: 13, borderRadius: 12, border: '1px solid #E2ECE7' }}>
            <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 4 }}>نقطة التحقق الميداني:</div>
            <div style={{ fontSize: 13.5, color: '#2E4739' }}>{item.fieldCheckHint}</div>
          </div>

          <div className="alert alert-info" style={{ marginBottom: 0 }}>
            <div>
              <strong>الإجراء الإرشادي الآمن:</strong> {item.safeActionHint}
            </div>
          </div>

          {onUseSymptom && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                إغلاق
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onUseSymptom(item);
                  onClose();
                }}
              >
                تسجيل ملاحظة بهذا العَرَض ←
              </button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
