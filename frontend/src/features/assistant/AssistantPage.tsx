import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import { formatDateAr } from '../../shared/components/StatusBadge';
import { ChatMessageItem, KnowledgeArticleItem } from '../../types/domain';

const QUICK_PROMPTS = [
  'ما حالة الرطوبة والتربة والحالات في مزرعتي اليوم؟',
  'كيف أميّز وأتعامل مع اصفرار أوراق الليمون؟',
  'ما بروتوكول التعامل مع تبقّع وتقرح الحمضيات؟',
  'ما معايير إرشاد الري FAO 56 للبساتين؟',
  'ما شروط فحص جاهزية طيران الدرون قبل الإقلاع؟',
];

export const AssistantPage: React.FC = () => {
  const { isAdmin, isReviewer, isOwner } = useAuth();
  const canCreateArticle = isAdmin || isReviewer || isOwner;
  const canApproveArticle = isAdmin || isReviewer;

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [articles, setArticles] = useState<KnowledgeArticleItem[]>([]);
  const [question, setQuestion] = useState('');
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [activeArticle, setActiveArticle] = useState<KnowledgeArticleItem | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [artForm, setArtForm] = useState({
    title: '',
    topic: 'أمراض وأعراض الأوراق',
    summary: '',
    content: '',
    scientificSource: 'دليل إرشاد الحمضيات UF/IFAS / FAO',
    keywords: 'ليمون, متابعة',
    imageUrl: '/images/disease-healthy.jpg',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    setError('');
    try {
      const [msgList, artList] = await Promise.all([
        api.get<ChatMessageItem[]>('/assistant/messages'),
        api.get<KnowledgeArticleItem[]>(
          `/assistant/knowledge?includeDrafts=${canApproveArticle ? 'true' : 'false'}${
            search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ''
          }`,
        ),
      ]);
      setMessages(msgList);
      setArticles(artList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل المساعد وقاعدة المعرفة.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const sendPrompt = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;
    setSending(true);
    setError('');
    try {
      const res = await api.post<{ userMessage: ChatMessageItem; assistantMessage: ChatMessageItem }>(
        '/chat/messages',
        { message: trimmed },
      );
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setQuestion('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إرسال السؤال إلى المساعد الزراعي.');
    } finally {
      setSending(false);
    }
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/assistant/knowledge', {
        title: artForm.title,
        topic: artForm.topic,
        summary: artForm.summary,
        content: artForm.content,
        scientificSource: artForm.scientificSource,
        keywords: artForm.keywords
          .split(/[،,]/)
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl: artForm.imageUrl,
      });
      setSuccess('تمت إضافة المادة العلمية إلى قاعدة المعرفة الزراعية.');
      setAddOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ المادة العلمية.');
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/assistant/knowledge/${id}/approval`, { approvalStatus: 'APPROVED' });
      setSuccess('تم اعتماد المادة وتحديث إصدارها لتصبح مرجعًا للمساعد الزراعي.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر اعتماد المادة.');
    }
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Hero Banner */}
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          background: 'linear-gradient(125deg, #0D3522 0%, #19643A 70%, #207A48 100%)',
          color: '#FFFFFF',
          border: 'none',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 1.4fr) minmax(220px, 1fr)',
            gap: 18,
            alignItems: 'center',
            padding: 20,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 12px',
                borderRadius: 999,
                background: 'rgba(255,225,102,0.18)',
                color: '#FFE166',
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              <Sparkles size={14} /> وحدتا M10 وM13 · المساعد الزراعي الموثّق وقاعدة المعرفة (FR-32, FR-44)
            </div>
            <h2 style={{ fontSize: 21, fontWeight: 800, marginBottom: 6 }}>
              إجابات زراعية عربية مستندة إلى المراجع المعتمدة وسياق مزرعتك فقط
            </h2>
            <p style={{ fontSize: 13.5, color: 'rgba(234,244,238,0.85)', lineHeight: 1.65 }}>
              يقرأ المساعد الحالات المفتوحة وقراءات حساسات التربة ومهام الدرون ضمن مزارعك المخوّلة فقط مع توثيق المصدر العلمي لكل إجابة.
            </p>
          </div>
          <img
            src="/images/agronomy-guide-illustration.svg"
            alt="المساعد الزراعي وقاعدة المعرفة"
            style={{ width: '100%', maxHeight: 165, objectFit: 'cover', borderRadius: 14, border: '1px solid rgba(255,255,255,0.2)' }}
          />
        </div>
      </div>

      {/* Main Split Grid: Chat + Knowledge Base */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1.15fr) minmax(300px, 1fr)', gap: 18, alignItems: 'start' }}>
        {/* Chat Column */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 540 }}>
          <div className="card-header">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bot size={20} color="#1B8244" />
              المحادثة الإرشادية الذكية
            </div>
            <span className="badge badge-success">
              <ShieldCheck size={12} /> ملتزم بصلاحيات مزرعتك
            </span>
          </div>

          {/* Quick Prompt Chips */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ fontSize: 11.5, borderRadius: 999 }}
                disabled={sending}
                onClick={() => sendPrompt(q)}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages Stream */}
          <div
            style={{
              flex: 1,
              maxHeight: 370,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: 12,
              background: '#F5FAF7',
              borderRadius: 14,
              border: '1px solid #DFECE5',
              marginBottom: 12,
            }}
          >
            {messages.length === 0 ? (
              <div className="empty-state" style={{ padding: 28 }}>
                ابدأ بطرح سؤالك حول أعراض الليمون، رطوبة التربة، إرشاد الري، أو انقر على أحد الأسئلة السريعة أعلاه.
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    alignSelf: msg.role === 'USER' ? 'flex-start' : 'stretch',
                    background: msg.role === 'USER' ? '#0F6A38' : '#FFFFFF',
                    color: msg.role === 'USER' ? '#FFFFFF' : '#142F20',
                    padding: '11px 14px',
                    borderRadius: 14,
                    border: msg.role === 'USER' ? 'none' : '1px solid #DCE8E1',
                    fontSize: 13.5,
                    lineHeight: 1.7,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  <div>{msg.messageText}</div>
                  {msg.citationsJson && msg.citationsJson.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8, paddingTop: 8, borderTop: '1px dashed #DDE8E2' }}>
                      {msg.citationsJson.map((cit, i) => (
                        <span key={i} className="badge badge-info" style={{ fontSize: 11 }}>
                          مرجع [{cit.code}]: {cit.source}
                        </span>
                      ))}
                    </div>
                  )}
                  <div style={{ fontSize: 10.5, opacity: 0.7, marginTop: 4 }}>
                    {formatDateAr(msg.createdAt)}
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(question);
            }}
            style={{ display: 'flex', gap: 8 }}
          >
            <input
              className="input"
              placeholder="اسأل عن مرض، قراءة رطوبة، أو حالة في مزرعتك..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={sending}
            />
            <button type="submit" className="btn btn-primary" disabled={sending || !question.trim()}>
              <Send size={15} /> {sending ? '...' : 'إرسال'}
            </button>
          </form>
        </div>

        {/* Approved Knowledge Base Column */}
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={19} color="#1B8244" />
              قاعدة المعرفة الزراعية ({articles.length})
            </div>
            {canCreateArticle && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}>
                <Plus size={14} /> إضافة مادة
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              className="input"
              placeholder="بحث في المراجع المعتمدة..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadAll()}
            />
            <button type="button" className="btn btn-secondary" onClick={loadAll}>
              <Search size={15} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 460, overflowY: 'auto' }}>
            {articles.map((art) => (
              <div
                key={art.id}
                style={{
                  display: 'flex',
                  gap: 12,
                  padding: 11,
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  background: '#FAFDFB',
                  cursor: 'pointer',
                }}
                onClick={() => setActiveArticle(art)}
              >
                <img
                  src={art.imageUrl || '/images/disease-healthy.jpg'}
                  alt={art.title}
                  style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>
                    <span className="badge badge-muted">{art.code} · v{art.version}</span>
                    <span className={`badge ${art.approvalStatus === 'APPROVED' ? 'badge-success' : 'badge-warning'}`}>
                      {art.approvalStatus === 'APPROVED' ? 'معتمدة' : 'مسودة'}
                    </span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 13.5, marginTop: 4 }}>{art.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{art.summary.slice(0, 90)}...</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Article Details Modal */}
      <Modal
        open={Boolean(activeArticle)}
        title={activeArticle ? `${activeArticle.code} — ${activeArticle.title}` : ''}
        onClose={() => setActiveArticle(null)}
      >
        {activeArticle && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {activeArticle.imageUrl && (
              <img
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                style={{ width: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 12 }}
              />
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-info">{activeArticle.topic}</span>
              <span className="badge badge-muted">إصدار v{activeArticle.version}</span>
              <span className={`badge ${activeArticle.approvalStatus === 'APPROVED' ? 'badge-success' : 'badge-warning'}`}>
                {activeArticle.approvalStatus === 'APPROVED' ? 'معتمدة للمساعد' : 'مسودة'}
              </span>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.8, color: '#1A3425' }}>{activeArticle.content}</div>
            <div className="alert alert-info" style={{ marginBottom: 0 }}>
              <div>
                <strong>المصدر العلمي:</strong> {activeArticle.scientificSource}
                {activeArticle.approvedBy && ` · اعتمدها: ${activeArticle.approvedBy.fullName}`}
              </div>
            </div>
            {canApproveArticle && activeArticle.approvalStatus !== 'APPROVED' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  handleApprove(activeArticle.id);
                  setActiveArticle(null);
                }}
              >
                <CheckCircle2 size={15} /> اعتماد المادة وتفعيلها في المساعد
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* Add Article Modal */}
      <Modal open={addOpen} title="إضافة مادة إرشادية لقاعدة المعرفة (FR-44)" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleCreateArticle}>
          <div className="field">
            <label>عنوان المادة *</label>
            <input className="input" required value={artForm.title} onChange={(e) => setArtForm({ ...artForm, title: e.target.value })} />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>التصنيف *</label>
              <input className="input" required value={artForm.topic} onChange={(e) => setArtForm({ ...artForm, topic: e.target.value })} />
            </div>
            <div className="field">
              <label>الصورة المرجعية</label>
              <select className="select" value={artForm.imageUrl} onChange={(e) => setArtForm({ ...artForm, imageUrl: e.target.value })}>
                <option value="/images/disease-yellowing.jpg">اصفرار الأوراق</option>
                <option value="/images/disease-canker.jpg">تبقّع الحمضيات</option>
                <option value="/images/disease-leafminer.jpg">صانعة الأنفاق</option>
                <option value="/images/disease-psyllid.jpg">البسيلا والقشرية</option>
                <option value="/images/disease-wilting.jpg">ذبول وجفاف</option>
                <option value="/images/disease-healthy.jpg">أوراق ليمون سليمة</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>ملخص قصير *</label>
            <input className="input" required value={artForm.summary} onChange={(e) => setArtForm({ ...artForm, summary: e.target.value })} />
          </div>
          <div className="field">
            <label>المحتوى الإرشادي المفصّل *</label>
            <textarea className="textarea" required value={artForm.content} onChange={(e) => setArtForm({ ...artForm, content: e.target.value })} />
          </div>
          <div className="field">
            <label>المصدر العلمي المعتمد *</label>
            <input className="input" required value={artForm.scientificSource} onChange={(e) => setArtForm({ ...artForm, scientificSource: e.target.value })} />
          </div>
          <div className="field">
            <label>كلمات مفتاحية (مفصولة بفاصلة)</label>
            <input className="input" value={artForm.keywords} onChange={(e) => setArtForm({ ...artForm, keywords: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">حفظ المادة</button>
        </form>
      </Modal>
    </div>
  );
};
