import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Trash2, Edit3, Eye, MapPin, QrCode } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import { QrCodeCardModal } from '../../shared/components/QrCodeCard';
import { HealthBadge, formatDateAr } from '../../shared/components/StatusBadge';
import { FarmSummary, HealthStatus, TreeRecord, ZoneRecord } from '../../types/domain';

type TabKey = 'farms' | 'zones' | 'trees';

export const FarmsPage: React.FC = () => {
  const { isAdmin, isOwner, isSupervisor } = useAuth();
  const [tab, setTab] = useState<TabKey>('farms');
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [zones, setZones] = useState<ZoneRecord[]>([]);
  const [trees, setTrees] = useState<TreeRecord[]>([]);
  const [search, setSearch] = useState('');
  const [farmFilter, setFarmFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals
  const [farmModalOpen, setFarmModalOpen] = useState(false);
  const [editingFarm, setEditingFarm] = useState<FarmSummary | null>(null);
  const [farmForm, setFarmForm] = useState({
    name: '',
    location: 'اليمن — محافظة الحديدة',
    areaHectares: '',
    irrigationSystem: 'ري بالتنقيط',
    notes: '',
  });

  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [zoneForm, setZoneForm] = useState({
    farmId: '',
    code: '',
    name: '',
    areaSqm: '',
    soilType: '',
  });

  const [treeModalOpen, setTreeModalOpen] = useState(false);
  const [editingTree, setEditingTree] = useState<TreeRecord | null>(null);
  const [treeForm, setTreeForm] = useState({
    farmId: '',
    zoneId: '',
    treeCode: '',
    qrCode: '',
    rowLabel: '',
    positionInRow: '',
    variety: 'ليمون بلدي',
    ageYears: '',
    growthStage: 'إثمار نشط',
    healthStatus: 'HEALTHY' as HealthStatus,
  });

  const [treeDetail, setTreeDetail] = useState<any | null>(null);
  const [qrTree, setQrTree] = useState<TreeRecord | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (farmFilter) qs.set('farmId', farmFilter);
      if (search.trim()) qs.set('search', search.trim());
      const queryStr = qs.toString() ? `?${qs.toString()}` : '';

      const [f, z, t] = await Promise.all([
        api.get<FarmSummary[]>(search.trim() ? `/farms?search=${encodeURIComponent(search.trim())}` : '/farms'),
        api.get<ZoneRecord[]>(`/zones${queryStr}`),
        api.get<TreeRecord[]>(`/trees${queryStr}`),
      ]);
      setFarms(f);
      setZones(z);
      setTrees(t);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل بيانات المزارع والأشجار.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [farmFilter]);

  const handleSaveFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const payload = {
        name: farmForm.name,
        location: farmForm.location,
        areaHectares: farmForm.areaHectares ? Number(farmForm.areaHectares) : undefined,
        irrigationSystem: farmForm.irrigationSystem || undefined,
        notes: farmForm.notes || undefined,
      };
      if (editingFarm) {
        await api.patch(`/farms/${editingFarm.id}`, payload);
        setSuccess('تم تحديث بيانات المزرعة بنجاح.');
      } else {
        await api.post('/farms', payload);
        setSuccess('تمت إضافة المزرعة بنجاح.');
      }
      setFarmModalOpen(false);
      setEditingFarm(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ المزرعة.');
    }
  };

  const handleDeleteFarm = async (id: string) => {
    if (!window.confirm('هل تريد حذف هذه المزرعة وسجلاتها المرتبطة؟')) return;
    try {
      await api.delete(`/farms/${id}`);
      setSuccess('تم حذف المزرعة.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حذف المزرعة.');
    }
  };

  const handleCreateZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/zones', {
        farmId: zoneForm.farmId,
        code: zoneForm.code,
        name: zoneForm.name,
        areaSqm: zoneForm.areaSqm ? Number(zoneForm.areaSqm) : undefined,
        soilType: zoneForm.soilType || undefined,
      });
      setSuccess('تمت إضافة المنطقة الزراعية بنجاح.');
      setZoneModalOpen(false);
      setZoneForm({ farmId: farms[0]?.id || '', code: '', name: '', areaSqm: '', soilType: '' });
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إضافة المنطقة الزراعية.');
    }
  };

  const handleSaveTree = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingTree) {
        await api.patch(`/trees/${editingTree.id}`, {
          zoneId: treeForm.zoneId,
          rowLabel: treeForm.rowLabel || undefined,
          positionInRow: treeForm.positionInRow || undefined,
          variety: treeForm.variety || undefined,
          ageYears: treeForm.ageYears ? Number(treeForm.ageYears) : undefined,
          growthStage: treeForm.growthStage || undefined,
          healthStatus: treeForm.healthStatus,
        });
        setSuccess('تم تحديث بيانات الشجرة بنجاح.');
      } else {
        await api.post('/trees', {
          farmId: treeForm.farmId,
          zoneId: treeForm.zoneId,
          treeCode: treeForm.treeCode,
          qrCode: treeForm.qrCode || undefined,
          rowLabel: treeForm.rowLabel || undefined,
          positionInRow: treeForm.positionInRow || undefined,
          variety: treeForm.variety || undefined,
          ageYears: treeForm.ageYears ? Number(treeForm.ageYears) : undefined,
          growthStage: treeForm.growthStage || undefined,
          healthStatus: treeForm.healthStatus,
        });
        setSuccess('تم تسجيل شجرة الليمون وتوليد رمزها بنجاح.');
      }
      setTreeModalOpen(false);
      setEditingTree(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ بيانات الشجرة.');
    }
  };

  const handleDeleteTree = async (id: string) => {
    if (!window.confirm('هل تريد حذف هذه الشجرة من السجل؟')) return;
    try {
      await api.delete(`/trees/${id}`);
      setSuccess('تم حذف الشجرة.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حذف الشجرة.');
    }
  };

  const openTreeDetail = async (id: string) => {
    try {
      const detail = await api.get<any>(`/trees/${id}`);
      setTreeDetail(detail);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل سجل الشجرة.');
    }
  };

  const availableZonesForTreeForm = zones.filter((z) => z.farmId === treeForm.farmId);

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tabs">
        <button type="button" className={`tab-btn${tab === 'farms' ? ' active' : ''}`} onClick={() => setTab('farms')}>
          المزارع ({farms.length})
        </button>
        <button type="button" className={`tab-btn${tab === 'zones' ? ' active' : ''}`} onClick={() => setTab('zones')}>
          المناطق والمربعات الزراعية ({zones.length})
        </button>
        <button type="button" className={`tab-btn${tab === 'trees' ? ' active' : ''}`} onClick={() => setTab('trees')}>
          أشجار الليمون ({trees.length})
        </button>
      </div>

      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            className="input"
            style={{ width: 250 }}
            placeholder="بحث بالاسم أو الرمز أو QR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadAll()}
          />
          {tab !== 'farms' && (
            <select
              className="select"
              style={{ width: 220 }}
              value={farmFilter}
              onChange={(e) => setFarmFilter(e.target.value)}
            >
              <option value="">كل المزارع المخوّلة</option>
              {farms.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          )}
          <button type="button" className="btn btn-secondary" onClick={loadAll}>
            <Search size={15} />
            بحث
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {tab === 'farms' && (isAdmin || isOwner) && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingFarm(null);
                setFarmForm({ name: '', location: 'اليمن — محافظة الحديدة', areaHectares: '', irrigationSystem: 'ري بالتنقيط', notes: '' });
                setFarmModalOpen(true);
              }}
            >
              <Plus size={16} />
              إضافة مزرعة
            </button>
          )}
          {tab === 'zones' && (isAdmin || isOwner || isSupervisor) && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setZoneForm({ farmId: farms[0]?.id || '', code: '', name: '', areaSqm: '', soilType: '' });
                setZoneModalOpen(true);
              }}
            >
              <Plus size={16} />
              إضافة منطقة زراعية
            </button>
          )}
          {tab === 'trees' && (isAdmin || isOwner || isSupervisor) && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const defaultFarmId = farmFilter || farms[0]?.id || '';
                const firstZone = zones.find((z) => z.farmId === defaultFarmId)?.id || '';
                setEditingTree(null);
                setTreeForm({
                  farmId: defaultFarmId,
                  zoneId: firstZone,
                  treeCode: '',
                  qrCode: '',
                  rowLabel: '',
                  positionInRow: '',
                  variety: 'ليمون بلدي',
                  ageYears: '',
                  growthStage: 'إثمار نشط',
                  healthStatus: 'HEALTHY',
                });
                setTreeModalOpen(true);
              }}
            >
              <Plus size={16} />
              تسجيل شجرة ليمون
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">جارٍ تحميل السجلات...</div>
      ) : tab === 'farms' ? (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>المزرعة</th>
                  <th>المالك</th>
                  <th>الموقع</th>
                  <th>المناطق</th>
                  <th>الأشجار</th>
                  <th>تغطية الفحص</th>
                  <th>حالات مفتوحة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {farms.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {f.irrigationSystem || '—'} {f.areaHectares ? `· ${f.areaHectares} هكتار` : ''}
                      </div>
                    </td>
                    <td>{f.owner.fullName}</td>
                    <td>{f.location}</td>
                    <td>{f.zonesCount}</td>
                    <td>{f.treesCount}</td>
                    <td><span className="badge badge-info">{f.coveragePercent}%</span></td>
                    <td><span className={`badge ${f.openCasesCount > 0 ? 'badge-warning' : 'badge-success'}`}>{f.openCasesCount}</span></td>
                    <td>
                      {(isAdmin || isOwner) && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setEditingFarm(f);
                              setFarmForm({
                                name: f.name,
                                location: f.location,
                                areaHectares: f.areaHectares ? String(f.areaHectares) : '',
                                irrigationSystem: f.irrigationSystem || '',
                                notes: f.notes || '',
                              });
                              setFarmModalOpen(true);
                            }}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteFarm(f.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'zones' ? (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الرمز</th>
                  <th>اسم المنطقة الزراعية</th>
                  <th>المزرعة</th>
                  <th>المساحة (م²)</th>
                  <th>نوع التربة</th>
                  <th>الأشجار</th>
                  <th>الفحوص</th>
                  <th>التحليل والخريطة</th>
                </tr>
              </thead>
              <tbody>
                {zones.map((z) => (
                  <tr key={z.id}>
                    <td><strong>{z.code}</strong></td>
                    <td>{z.name}</td>
                    <td>{z.farm.name}</td>
                    <td>{z.areaSqm || '—'}</td>
                    <td>{z.soilType || '—'}</td>
                    <td>{z._count?.trees ?? 0}</td>
                    <td>{z._count?.inspections ?? 0}</td>
                    <td>
                      <Link to={`/zones/${z.id}`} className="btn btn-secondary btn-sm">
                        <MapPin size={14} /> تحليل القطعة
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>رمز الشجرة</th>
                  <th>رمز QR</th>
                  <th>المزرعة / المنطقة</th>
                  <th>الصنف ومرحلة النمو</th>
                  <th>الحالة الصحية</th>
                  <th>الملاحظات / الحالات</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {trees.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.treeCode}</strong></td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{t.qrCode}</td>
                    <td>
                      <div>{t.farm.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {t.zone.code} {t.rowLabel ? `· ${t.rowLabel}` : ''}
                      </div>
                    </td>
                    <td>
                      <div>{t.variety || 'ليمون بلدي'}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {t.growthStage || '—'} {t.ageYears ? `· ${t.ageYears} سنة` : ''}
                      </div>
                    </td>
                    <td><HealthBadge status={t.healthStatus} /></td>
                    <td>{t._count?.inspections ?? 0} ملاحظة · {t._count?.cases ?? 0} حالة</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQrTree(t)} title="عرض وطباعة بطاقة QR">
                          <QrCode size={14} /> QR
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openTreeDetail(t.id)}>
                          <Eye size={14} /> سجلها
                        </button>
                        {(isAdmin || isOwner || isSupervisor) && (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setEditingTree(t);
                                setTreeForm({
                                  farmId: t.farmId,
                                  zoneId: t.zoneId,
                                  treeCode: t.treeCode,
                                  qrCode: t.qrCode,
                                  rowLabel: t.rowLabel || '',
                                  positionInRow: t.positionInRow || '',
                                  variety: t.variety || '',
                                  ageYears: t.ageYears ? String(t.ageYears) : '',
                                  growthStage: t.growthStage || '',
                                  healthStatus: t.healthStatus,
                                });
                                setTreeModalOpen(true);
                              }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteTree(t.id)}>
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Farm Modal */}
      <Modal
        open={farmModalOpen}
        title={editingFarm ? 'تعديل بيانات المزرعة' : 'إضافة مزرعة جديدة'}
        onClose={() => setFarmModalOpen(false)}
      >
        <form onSubmit={handleSaveFarm}>
          <div className="field">
            <label>اسم المزرعة *</label>
            <input className="input" required value={farmForm.name} onChange={(e) => setFarmForm({ ...farmForm, name: e.target.value })} />
          </div>
          <div className="field">
            <label>الموقع الجغرافي *</label>
            <input className="input" required value={farmForm.location} onChange={(e) => setFarmForm({ ...farmForm, location: e.target.value })} />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>المساحة (هكتار)</label>
              <input className="input" type="number" step="0.1" value={farmForm.areaHectares} onChange={(e) => setFarmForm({ ...farmForm, areaHectares: e.target.value })} />
            </div>
            <div className="field">
              <label>نظام الري</label>
              <input className="input" value={farmForm.irrigationSystem} onChange={(e) => setFarmForm({ ...farmForm, irrigationSystem: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>ملاحظات عامة</label>
            <textarea className="textarea" value={farmForm.notes} onChange={(e) => setFarmForm({ ...farmForm, notes: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">حفظ المزرعة</button>
        </form>
      </Modal>

      {/* Zone Modal */}
      <Modal open={zoneModalOpen} title="إضافة منطقة / مربع زراعي" onClose={() => setZoneModalOpen(false)}>
        <form onSubmit={handleCreateZone}>
          <div className="field">
            <label>المزرعة *</label>
            <select className="select" required value={zoneForm.farmId} onChange={(e) => setZoneForm({ ...zoneForm, farmId: e.target.value })}>
              <option value="">اختر المزرعة...</option>
              {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>رمز المنطقة (مثل SQ-08) *</label>
              <input className="input" required value={zoneForm.code} onChange={(e) => setZoneForm({ ...zoneForm, code: e.target.value })} />
            </div>
            <div className="field">
              <label>اسم المنطقة *</label>
              <input className="input" required value={zoneForm.name} onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })} />
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>المساحة (م²)</label>
              <input className="input" type="number" value={zoneForm.areaSqm} onChange={(e) => setZoneForm({ ...zoneForm, areaSqm: e.target.value })} />
            </div>
            <div className="field">
              <label>نوع التربة</label>
              <input className="input" value={zoneForm.soilType} onChange={(e) => setZoneForm({ ...zoneForm, soilType: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">حفظ المنطقة</button>
        </form>
      </Modal>

      {/* Tree Modal */}
      <Modal
        open={treeModalOpen}
        title={editingTree ? `تعديل الشجرة ${editingTree.treeCode}` : 'تسجيل شجرة ليمون جديدة'}
        onClose={() => setTreeModalOpen(false)}
      >
        <form onSubmit={handleSaveTree}>
          {!editingTree && (
            <div className="form-grid">
              <div className="field">
                <label>المزرعة *</label>
                <select
                  className="select"
                  required
                  value={treeForm.farmId}
                  onChange={(e) => {
                    const nextFarm = e.target.value;
                    const firstZone = zones.find((z) => z.farmId === nextFarm)?.id || '';
                    setTreeForm({ ...treeForm, farmId: nextFarm, zoneId: firstZone });
                  }}
                >
                  <option value="">اختر المزرعة...</option>
                  {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>رمز الشجرة (مثل TREE-030) *</label>
                <input className="input" required value={treeForm.treeCode} onChange={(e) => setTreeForm({ ...treeForm, treeCode: e.target.value })} />
              </div>
            </div>
          )}

          <div className="form-grid">
            <div className="field">
              <label>المنطقة الزراعية *</label>
              <select className="select" required value={treeForm.zoneId} onChange={(e) => setTreeForm({ ...treeForm, zoneId: e.target.value })}>
                <option value="">اختر المنطقة...</option>
                {availableZonesForTreeForm.map((z) => <option key={z.id} value={z.id}>{z.code} — {z.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>الحالة الصحية</label>
              <select className="select" value={treeForm.healthStatus} onChange={(e) => setTreeForm({ ...treeForm, healthStatus: e.target.value as HealthStatus })}>
                <option value="HEALTHY">سليمة</option>
                <option value="ATTENTION">تحتاج انتباهًا</option>
                <option value="WARNING">تحذير</option>
                <option value="CRITICAL">حرجة</option>
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>الصنف</label>
              <input className="input" value={treeForm.variety} onChange={(e) => setTreeForm({ ...treeForm, variety: e.target.value })} />
            </div>
            <div className="field">
              <label>العمر بالسنوات</label>
              <input className="input" type="number" step="0.5" value={treeForm.ageYears} onChange={(e) => setTreeForm({ ...treeForm, ageYears: e.target.value })} />
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>الصف</label>
              <input className="input" value={treeForm.rowLabel} onChange={(e) => setTreeForm({ ...treeForm, rowLabel: e.target.value })} />
            </div>
            <div className="field">
              <label>مرحلة النمو</label>
              <input className="input" value={treeForm.growthStage} onChange={(e) => setTreeForm({ ...treeForm, growthStage: e.target.value })} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary">حفظ بيانات الشجرة</button>
        </form>
      </Modal>

      {/* Tree Timeline Detail Modal */}
      <Modal
        open={Boolean(treeDetail)}
        title={treeDetail ? `السجل التاريخي للشجرة ${treeDetail.treeCode}` : ''}
        onClose={() => setTreeDetail(null)}
      >
        {treeDetail && (
          <div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
              <HealthBadge status={treeDetail.healthStatus} />
              <span className="badge badge-muted">QR: {treeDetail.qrCode}</span>
              <span className="badge badge-info">{treeDetail.zone.code} · {treeDetail.farm.name}</span>
            </div>
            <h4 style={{ marginBottom: 8 }}>الملاحظات والفحوص ({treeDetail.inspections?.length || 0})</h4>
            {treeDetail.inspections?.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: 13 }}>لا توجد ملاحظات مسجلة بعد.</p>
            ) : (
              treeDetail.inspections.map((ins: any) => (
                <div key={ins.id} style={{ padding: 10, background: '#F8FCFA', borderRadius: 8, marginBottom: 8, border: '1px solid #E2EEE9' }}>
                  <div style={{ fontWeight: 600 }}>{ins.observationText}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    بواسطة {ins.inspector.fullName} · {formatDateAr(ins.capturedAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      <QrCodeCardModal tree={qrTree} onClose={() => setQrTree(null)} />
    </div>
  );
};
