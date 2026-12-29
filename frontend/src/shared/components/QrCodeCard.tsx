import React from 'react';
import { Printer, QrCode } from 'lucide-react';
import { Modal } from './Modal';
import { HealthBadge } from './StatusBadge';
import { TreeRecord } from '../../types/domain';

/**
 * Generates a deterministic high-contrast 21x21 QR-style visual matrix with
 * standard 7x7 finder patterns in 3 corners + data encoding from the tree QR string.
 */
function buildQrMatrix(text: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (inFinder) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      const idx = r * size + c;
      const charVal = text.charCodeAt(idx % text.length) || 42;
      const mixed = (hash ^ Math.imul(idx + 17, charVal + 31)) >>> 0;
      grid[r][c] = (mixed & 1) === 1;
    }
  }

  return grid;
}

export const QrCodeCardModal: React.FC<{
  tree: TreeRecord | null;
  onClose: () => void;
}> = ({ tree, onClose }) => {
  if (!tree) return null;
  const matrix = buildQrMatrix(tree.qrCode);

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=520,height=640');
    if (!win) return;
    const rects = matrix
      .flatMap((row, r) =>
        row.map((cell, c) =>
          cell ? `<rect x="${c * 8 + 8}" y="${r * 8 + 8}" width="8" height="8" fill="#0D3522"/>` : '',
        ),
      )
      .join('');

    win.document.write(`<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>بطاقة QR — ${tree.treeCode}</title>
<style>
body{font-family:'Cairo','Segoe UI',Tahoma,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#F3F7F5;}
.tag{background:#fff;border:2px solid #0F6A38;border-radius:18px;padding:24px 28px;text-align:center;width:320px;}
h2{margin:8px 0 4px;color:#0D3522;}p{margin:3px 0;color:#4C6458;font-size:13px;}
.code{font-family:monospace;background:#EDF6F1;padding:6px 10px;border-radius:8px;margin-top:10px;font-weight:700;color:#0F6A38;}
</style></head><body>
<div class="tag">
  <img src="${window.location.origin}/images/agrocommand-logo.png" width="56" height="56" style="border-radius:50%" />
  <h2>${tree.treeCode}</h2>
  <p>${tree.farm.name} — القطاع ${tree.zone.code}</p>
  <p>${tree.variety || 'ليمون بلدي'} ${tree.rowLabel ? '· ' + tree.rowLabel : ''}</p>
  <svg width="184" height="184" viewBox="0 0 184 184" style="margin:12px auto;display:block;border:1px solid #D5E4DC;border-radius:10px;background:#fff">${rects}</svg>
  <div class="code">${tree.qrCode}</div>
</div>
<script>window.onload=function(){window.print();}</script>
</body></html>`);
    win.document.close();
  };

  return (
    <Modal open={Boolean(tree)} title={`بطاقة الهوية الميدانية QR — ${tree.treeCode} (FR-26)`} onClose={onClose}>
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            border: '2px solid #1B8244',
            borderRadius: 18,
            padding: '18px 26px',
            background: '#FAFDFA',
            width: '100%',
            maxWidth: 340,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <img src="/images/agrocommand-logo.png" alt="AgroCommand" style={{ width: 34, height: 34, borderRadius: '50%' }} />
            <strong style={{ color: '#0D3522', fontSize: 16 }}>AgroCommand</strong>
          </div>

          <svg
            width="184"
            height="184"
            viewBox="0 0 184 184"
            style={{
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #D8E6DF',
              display: 'block',
              margin: '0 auto 10px',
            }}
          >
            {matrix.map((row, r) =>
              row.map((cell, c) =>
                cell ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 8 + 8}
                    y={r * 8 + 8}
                    width={8}
                    height={8}
                    rx={1.5}
                    fill="#0D3522"
                  />
                ) : null,
              ),
            )}
          </svg>

          <div style={{ fontWeight: 800, fontSize: 18, color: '#0D3522' }}>{tree.treeCode}</div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 8 }}>
            {tree.farm.name} · {tree.zone.code} {tree.rowLabel ? `· ${tree.rowLabel}` : ''}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 8 }}>
            <HealthBadge status={tree.healthStatus} />
            <span className="badge badge-info">{tree.variety || 'ليمون بلدي'}</span>
          </div>
          <div
            style={{
              fontFamily: 'monospace',
              fontSize: 12.5,
              background: '#E8F5EE',
              color: '#0F6A38',
              padding: '6px 10px',
              borderRadius: 8,
              fontWeight: 700,
            }}
          >
            <QrCode size={13} style={{ verticalAlign: 'middle', marginLeft: 5 }} />
            {tree.qrCode}
          </div>
        </div>

        <button type="button" className="btn btn-primary" onClick={handlePrint}>
          <Printer size={15} /> طباعة بطاقة الشجرة للتثبيت الميداني
        </button>
      </div>
    </Modal>
  );
};
