import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { 
  useKnowledgeStore, 
  ResearchQuestion, 
  Inspiration, 
  QuestionStatus, 
  InspirationStatus,
  questionStatusConfig,
  inspirationStatusConfig,
  parseTags,
  tagsToString
} from '@/stores/knowledgeStore';
import { useNoteStore } from '@/stores/noteStore';
import { useNavigationStore } from '@/stores/navigationStore';
import { NoteList } from './NoteList';
import { NoteEditor } from './NoteEditor';
import { LiteratureView } from './LiteratureView';

type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
};

function draftSignature(value: unknown): string {
  return JSON.stringify(value);
}

export function KnowledgeView() {
  const { theme } = useTheme();
  const { target: navigationTarget, clearNavigationTarget } = useNavigationStore();
  const { papers, questions, inspirations, addQuestion, updateQuestion, deleteQuestion, addInspiration, updateInspiration, deleteInspiration } = useKnowledgeStore();
  const { notes, fetchNotes, createNote, loadNoteContent } = useNoteStore();
  const [activeTab, setActiveTab] = useState<'literature' | 'notes' | 'questions' | 'inspirations'>('literature');
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [showEditQuestion, setShowEditQuestion] = useState<ResearchQuestion | null>(null);
  const [showAddInspiration, setShowAddInspiration] = useState(false);
  const [showEditInspiration, setShowEditInspiration] = useState<Inspiration | null>(null);
  const [literatureCreateRequestId, setLiteratureCreateRequestId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; type: 'question' | 'inspiration'; item: ResearchQuestion | Inspiration } | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const editQuestionAutoSaveIdRef = useRef<string | null>(null);
  const editQuestionSavedSignatureRef = useRef('');
  const editInspirationAutoSaveIdRef = useRef<string | null>(null);
  const editInspirationSavedSignatureRef = useRef('');

  const [newQuestion, setNewQuestion] = useState<{
    title: string;
    content: string;
    source: string;
    tags: string[];
    status: QuestionStatus;
    value: 'high' | 'medium' | 'low';
    relatedNoteId: string | null;
    relatedPaperId: string | null;
    relatedProjectId: string | null;
  }>({ 
    title: '', 
    content: '', 
    source: '', 
    tags: [] as string[],
    status: 'unsolved' as QuestionStatus, 
    value: 'medium' as const,
    relatedNoteId: null as string | null,
    relatedPaperId: null as string | null, 
    relatedProjectId: null as string | null 
  });
  const [newQuestionTags, setNewQuestionTags] = useState('');
  
  const [newInspiration, setNewInspiration] = useState({ 
    title: '',
    content: '', 
    source: '', 
    tags: [] as string[],
    status: 'not_started' as InspirationStatus,
    relatedNoteId: null as string | null,
    relatedPaperId: null as string | null, 
    relatedProjectId: null as string | null 
  });
  const [newInspirationTags, setNewInspirationTags] = useState('');

  useEffect(() => {
    fetchNotes();
  }, []);

  useEffect(() => {
    if (!navigationTarget || navigationTarget.view !== 'knowledge') return;
    if (
      navigationTarget.section === 'literature' ||
      navigationTarget.section === 'notes' ||
      navigationTarget.section === 'questions' ||
      navigationTarget.section === 'inspirations'
    ) {
      setActiveTab(navigationTarget.section);
    }
    if (navigationTarget.entityType === 'note' && navigationTarget.entityId) {
      const note = notes.find((item) => item.id === navigationTarget.entityId);
      if (note) void loadNoteContent(note);
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'literature') {
      setLiteratureCreateRequestId(navigationTarget.requestId);
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'notes') {
      void createNote('未命名笔记').then((note) => {
        void loadNoteContent(note);
        setActiveTab('notes');
      });
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'questions') {
      setNewQuestion({ title: '', content: '', source: '', tags: [], status: 'unsolved', value: 'medium', relatedNoteId: null, relatedPaperId: null, relatedProjectId: null });
      setNewQuestionTags('');
      setShowAddQuestion(true);
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'inspirations') {
      setNewInspiration({ title: '', content: '', source: '', tags: [], status: 'not_started', relatedNoteId: null, relatedPaperId: null, relatedProjectId: null });
      setNewInspirationTags('');
      setShowAddInspiration(true);
    }
    clearNavigationTarget(navigationTarget.requestId);
  }, [clearNavigationTarget, createNote, loadNoteContent, navigationTarget, notes]);

  // 关闭右键菜单
  useEffect(() => {
    const closeContextMenu = () => setContextMenu(null);
    window.addEventListener('click', closeContextMenu);
    window.addEventListener('scroll', closeContextMenu, true);
    return () => {
      window.removeEventListener('click', closeContextMenu);
      window.removeEventListener('scroll', closeContextMenu, true);
    };
  }, []);

  const handleAddQuestion = () => {
    if (!newQuestion.title.trim()) return;
    const tags = parseTags(newQuestionTags);
    addQuestion({ ...newQuestion, tags });
    setNewQuestion({ title: '', content: '', source: '', tags: [], status: 'unsolved', value: 'medium', relatedNoteId: null, relatedPaperId: null, relatedProjectId: null });
    setNewQuestionTags('');
    setShowAddQuestion(false);
  };

  const handleEditQuestion = () => {
    if (!showEditQuestion) return;
    updateQuestion(showEditQuestion.id, showEditQuestion);
    editQuestionSavedSignatureRef.current = draftSignature(showEditQuestion);
    setShowEditQuestion(null);
  };

  const handleAddInspiration = () => {
    if (!newInspiration.title.trim()) return;
    const tags = parseTags(newInspirationTags);
    addInspiration({ ...newInspiration, tags });
    setNewInspiration({ title: '', content: '', source: '', tags: [], status: 'not_started', relatedNoteId: null, relatedPaperId: null, relatedProjectId: null });
    setNewInspirationTags('');
    setShowAddInspiration(false);
  };

  const handleEditInspiration = () => {
    if (!showEditInspiration) return;
    updateInspiration(showEditInspiration.id, showEditInspiration);
    editInspirationSavedSignatureRef.current = draftSignature(showEditInspiration);
    setShowEditInspiration(null);
  };

  useEffect(() => {
    if (!showEditQuestion) {
      editQuestionAutoSaveIdRef.current = null;
      editQuestionSavedSignatureRef.current = '';
      return;
    }

    const signature = draftSignature(showEditQuestion);
    if (editQuestionAutoSaveIdRef.current !== showEditQuestion.id) {
      editQuestionAutoSaveIdRef.current = showEditQuestion.id;
      editQuestionSavedSignatureRef.current = signature;
      return;
    }
    if (signature === editQuestionSavedSignatureRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      await updateQuestion(showEditQuestion.id, showEditQuestion);
      editQuestionSavedSignatureRef.current = signature;
    }, 700);
    return () => window.clearTimeout(timeoutId);
  }, [showEditQuestion, updateQuestion]);

  useEffect(() => {
    if (!showEditInspiration) {
      editInspirationAutoSaveIdRef.current = null;
      editInspirationSavedSignatureRef.current = '';
      return;
    }

    const signature = draftSignature(showEditInspiration);
    if (editInspirationAutoSaveIdRef.current !== showEditInspiration.id) {
      editInspirationAutoSaveIdRef.current = showEditInspiration.id;
      editInspirationSavedSignatureRef.current = signature;
      return;
    }
    if (signature === editInspirationSavedSignatureRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      await updateInspiration(showEditInspiration.id, showEditInspiration);
      editInspirationSavedSignatureRef.current = signature;
    }, 700);
    return () => window.clearTimeout(timeoutId);
  }, [showEditInspiration, updateInspiration]);

  const handleDeleteQuestion = (question: ResearchQuestion) => {
    setConfirmRequest({
      title: '删除问题',
      description: `确定删除问题「${question.title || '未命名问题'}」吗？`,
      confirmLabel: '删除问题',
      onConfirm: async () => {
        await deleteQuestion(question.id);
      },
    });
  };

  const handleDeleteInspiration = (inspiration: Inspiration) => {
    setConfirmRequest({
      title: '删除灵感',
      description: `确定删除灵感「${inspiration.title || '未命名灵感'}」吗？`,
      confirmLabel: '删除灵感',
      onConfirm: async () => {
        await deleteInspiration(inspiration.id);
      },
    });
  };

  const handleConfirm = async () => {
    const action = confirmRequest?.onConfirm;
    setConfirmRequest(null);
    await action?.();
  };

  // 右键菜单处理
  const handleContextMenu = (e: React.MouseEvent, type: 'question' | 'inspiration', item: ResearchQuestion | Inspiration) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, type, item });
  };

  // 打开或新建笔记
  const handleOpenNote = async () => {
    if (!contextMenu) return;
    const { type, item } = contextMenu;
    const noteId = type === 'question' ? (item as ResearchQuestion).relatedNoteId : (item as Inspiration).relatedNoteId;
    
    if (noteId) {
      // 有关联笔记，直接打开
      const note = notes.find(n => n.id === noteId);
      if (note) {
        await loadNoteContent(note);
        setActiveTab('notes');
      }
    } else {
      // 没有关联笔记，新建笔记
      const prefix = type === 'question' ? '问题笔记' : '灵感笔记';
      const title = type === 'question' ? (item as ResearchQuestion).title : (item as Inspiration).title;
      const content = type === 'question' ? (item as ResearchQuestion).content : (item as Inspiration).content;
      
      const newNote = await createNote(`${prefix}-${title}`);
      
      // 写入内容
      if (content) {
        const { saveNoteContent } = useNoteStore.getState();
        await loadNoteContent(newNote);
        await saveNoteContent(`# ${title}\n\n${content}`);
      }
      
      // 更新关联笔记ID
      if (type === 'question') {
        await updateQuestion(item.id, { relatedNoteId: newNote.id });
      } else {
        await updateInspiration(item.id, { relatedNoteId: newNote.id });
      }
      
      setActiveTab('notes');
    }
    setContextMenu(null);
  };

  const inputStyle = { background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}`, color: theme.colors.foreground.primary };

  const tabs = [
    { id: 'literature' as const, label: '文献', count: papers.length },
    { id: 'notes' as const, label: '笔记', count: notes.length },
    { id: 'questions' as const, label: '问题池', count: questions.length },
    { id: 'inspirations' as const, label: '灵感池', count: inspirations.length },
  ];

  return (
    <>
      {/* 右键菜单 */}
      {contextMenu && (
        <div
          className="fixed z-50 w-[160px] overflow-hidden rounded-xl py-1 shadow-xl"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
            background: theme.colors.background.secondary,
            border: `1px solid ${theme.colors.border.default}`,
            color: theme.colors.foreground.primary,
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="w-full px-4 py-2.5 text-left text-sm transition-colors"
            style={{ color: theme.colors.foreground.primary }}
            onClick={handleOpenNote}
          >
            {((contextMenu.type === 'question' ? (contextMenu.item as ResearchQuestion).relatedNoteId : (contextMenu.item as Inspiration).relatedNoteId)) ? '打开笔记' : '新建笔记'}
          </button>
        </div>
      )}

      <div className="space-y-6">
      {/* 标签页 */}
      <div className="flex gap-2 p-1 rounded-xl" style={{ background: theme.colors.background.tertiary, width: 'fit-content' }}>
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className="px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2"
            style={{ background: activeTab === tab.id ? theme.card.background : 'transparent', color: activeTab === tab.id ? theme.colors.foreground.primary : theme.colors.foreground.tertiary, boxShadow: activeTab === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>
            {tab.label}
            <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: activeTab === tab.id ? theme.colors.primary[100] : theme.colors.border.default, color: activeTab === tab.id ? theme.colors.primary[700] : theme.colors.foreground.tertiary }}>{tab.count}</span>
          </button>
        ))}
      </div>

      {/* 文献标签页 */}
      {activeTab === 'literature' && (
        <LiteratureView onOpenNotes={() => setActiveTab('notes')} createRequestId={literatureCreateRequestId} />
      )}

      {/* 笔记标签页 */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-[320px_1fr] gap-5" style={{ height: 'calc(100vh - 200px)' }}>
          <NoteList />
          <NoteEditor />
        </div>
      )}

      {/* 问题池标签页 */}
      {activeTab === 'questions' && (
        <div className="rounded-xl overflow-hidden" style={{ background: theme.card.background, border: `1px solid ${theme.colors.border.default}` }}>
          <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: theme.colors.border.default }}>
            <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>共 {questions.length} 个问题</div>
            <button onClick={() => setShowAddQuestion(true)} className="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2" style={{ background: theme.colors.primary[500], color: '#fff' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
              新建问题
            </button>
          </div>
          {questions.length === 0 ? (
            <div className="text-center py-16" style={{ color: theme.colors.foreground.tertiary }}>
              <div className="text-4xl mb-3">❓</div>
              <p className="font-medium">暂无研究问题</p>
              <p className="text-sm mt-1">点击"新建问题"按钮添加</p>
            </div>
          ) : (
            <div className="p-5 grid grid-cols-3 gap-4">
              {questions.map((q) => {
                const statusConfig = questionStatusConfig[q.status];
                return (
                  <div 
                    key={q.id} 
                    className="p-4 rounded-xl transition-all hover:shadow-md cursor-pointer"
                    style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}` }}
                    onContextMenu={(e) => handleContextMenu(e, 'question', q)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <p className="text-sm flex-1 font-medium" style={{ color: theme.colors.foreground.primary }}>{q.title}</p>
                      <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                        <button onClick={(e) => { e.stopPropagation(); setShowEditQuestion(q); }} className="p-1 rounded hover:bg-gray-100" style={{ color: theme.colors.primary[500] }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteQuestion(q); }} className="p-1 rounded hover:bg-red-50" style={{ color: '#ef4444' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                        </button>
                      </div>
                    </div>
                    {q.content && <p className="text-xs mb-2 line-clamp-2" style={{ color: theme.colors.foreground.tertiary }}>{q.content}</p>}
                    {q.source && <p className="text-xs mb-2" style={{ color: theme.colors.foreground.tertiary }}>来源：{q.source}</p>}
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded text-xs font-medium"
                        style={{ background: statusConfig.bg, color: statusConfig.color }}>
                        {statusConfig.label}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-medium"
                        style={{ background: q.value === 'high' ? 'rgba(147, 51, 234, 0.1)' : q.value === 'medium' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(107, 114, 128, 0.1)', color: q.value === 'high' ? '#9333ea' : q.value === 'medium' ? '#2563eb' : '#6b7280' }}>
                        {q.value === 'high' ? '高价值' : q.value === 'medium' ? '中价值' : '低价值'}
                      </span>
                    </div>
                    {q.tags && q.tags.length > 0 && (
                      <div className="flex gap-1 flex-wrap mb-2">
                        {q.tags.slice(0, 3).map((tag, index) => (
                          <span key={index} className="px-1.5 py-0.5 rounded text-xs" style={{ background: theme.colors.primary[50], color: theme.colors.primary[600] }}>{tag}</span>
                        ))}
                        {q.tags.length > 3 && (
                          <span className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>+{q.tags.length - 3}</span>
                        )}
                      </div>
                    )}
                    <div className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>{new Date(q.createdAt).toLocaleDateString('zh-CN')}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 灵感池标签页 */}
      {activeTab === 'inspirations' && (
        <div className="rounded-xl overflow-hidden" style={{ background: theme.card.background, border: `1px solid ${theme.colors.border.default}` }}>
          <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: theme.colors.border.default }}>
            <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>共 {inspirations.length} 条灵感</div>
            <button onClick={() => setShowAddInspiration(true)} className="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2" style={{ background: theme.colors.primary[500], color: '#fff' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
              记录灵感
            </button>
          </div>
          {inspirations.length === 0 ? (
            <div className="text-center py-16" style={{ color: theme.colors.foreground.tertiary }}>
              <div className="text-4xl mb-3">💡</div>
              <p className="font-medium">暂无灵感</p>
              <p className="text-sm mt-1">点击"记录灵感"按钮添加</p>
            </div>
          ) : (
            <div className="p-5 grid grid-cols-3 gap-4">
              {inspirations.map((insp) => {
                const statusConfig = inspirationStatusConfig[insp.status];
                return (
                  <div 
                    key={insp.id} 
                    className="p-4 rounded-xl transition-all hover:shadow-md cursor-pointer"
                    style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}` }}
                    onContextMenu={(e) => handleContextMenu(e, 'inspiration', insp)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <p className="text-sm flex-1 font-medium" style={{ color: theme.colors.foreground.primary }}>{insp.title}</p>
                      <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                        <button onClick={(e) => { e.stopPropagation(); setShowEditInspiration(insp); }} className="p-1 rounded hover:bg-gray-100" style={{ color: theme.colors.primary[500] }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteInspiration(insp); }} className="p-1 rounded hover:bg-red-50" style={{ color: '#ef4444' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                        </button>
                      </div>
                    </div>
                    {insp.content && <p className="text-xs mb-2 line-clamp-2" style={{ color: theme.colors.foreground.tertiary }}>{insp.content}</p>}
                    {insp.source && <p className="text-xs mb-2" style={{ color: theme.colors.foreground.tertiary }}>来源：{insp.source}</p>}
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded text-xs font-medium"
                        style={{ background: statusConfig.bg, color: statusConfig.color }}>
                        {statusConfig.label}
                      </span>
                    </div>
                    {insp.tags && insp.tags.length > 0 && (
                      <div className="flex gap-1 flex-wrap mb-2">
                        {insp.tags.slice(0, 3).map((tag, index) => (
                          <span key={index} className="px-1.5 py-0.5 rounded text-xs" style={{ background: theme.colors.primary[50], color: theme.colors.primary[600] }}>{tag}</span>
                        ))}
                        {insp.tags.length > 3 && (
                          <span className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>+{insp.tags.length - 3}</span>
                        )}
                      </div>
                    )}
                    <div className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>{new Date(insp.createdAt).toLocaleDateString('zh-CN')}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      </div>

      {/* 添加问题对话框 */}
      {showAddQuestion && (
        <Dialog title="新建研究问题" onClose={() => setShowAddQuestion(false)} onSave={handleAddQuestion}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>问题标题 *</label>
          <input type="text" value={newQuestion.title} onChange={(e) => setNewQuestion({ ...newQuestion, title: e.target.value })} placeholder="输入问题标题" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>问题内容</label>
          <textarea value={newQuestion.content} onChange={(e) => setNewQuestion({ ...newQuestion, content: e.target.value })} placeholder="详细描述问题..." rows={4} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>来源</label>
          <input type="text" value={newQuestion.source} onChange={(e) => setNewQuestion({ ...newQuestion, source: e.target.value })} placeholder="问题来源（文献、实验等）" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>标签（用逗号分隔）</label>
          <input type="text" value={newQuestionTags} onChange={(e) => setNewQuestionTags(e.target.value)} placeholder="标签1, 标签2, 标签3" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>关联笔记</label>
          <select value={newQuestion.relatedNoteId || ''} onChange={(e) => setNewQuestion({ ...newQuestion, relatedNoteId: e.target.value || null })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            <option value="">不关联笔记</option>
            {notes.map((note) => (
              <option key={note.id} value={note.id}>{note.title}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>状态</label>
              <select value={newQuestion.status} onChange={(e) => setNewQuestion({ ...newQuestion, status: e.target.value as QuestionStatus })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
                {Object.entries(questionStatusConfig).map(([value, config]) => (
                  <option key={value} value={value}>{config.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>价值评估</label>
              <select value={newQuestion.value} onChange={(e) => setNewQuestion({ ...newQuestion, value: e.target.value as 'high' | 'medium' | 'low' })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
                <option value="high">高价值</option>
                <option value="medium">中价值</option>
                <option value="low">低价值</option>
              </select>
            </div>
          </div>
        </Dialog>
      )}

      {/* 编辑问题对话框 */}
      {showEditQuestion && (
        <Dialog title="编辑研究问题" onClose={() => setShowEditQuestion(null)} onSave={handleEditQuestion}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>问题标题 *</label>
          <input type="text" value={showEditQuestion.title} onChange={(e) => setShowEditQuestion({ ...showEditQuestion, title: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>问题内容</label>
          <textarea value={showEditQuestion.content} onChange={(e) => setShowEditQuestion({ ...showEditQuestion, content: e.target.value })} rows={4} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>来源</label>
          <input type="text" value={showEditQuestion.source} onChange={(e) => setShowEditQuestion({ ...showEditQuestion, source: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>标签（用逗号分隔）</label>
          <input type="text" value={tagsToString(showEditQuestion.tags)} onChange={(e) => setShowEditQuestion({ ...showEditQuestion, tags: parseTags(e.target.value) })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>关联笔记</label>
          <select value={showEditQuestion.relatedNoteId || ''} onChange={(e) => setShowEditQuestion({ ...showEditQuestion, relatedNoteId: e.target.value || null })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            <option value="">不关联笔记</option>
            {notes.map((note) => (
              <option key={note.id} value={note.id}>{note.title}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>状态</label>
              <select value={showEditQuestion.status} onChange={(e) => setShowEditQuestion({ ...showEditQuestion, status: e.target.value as QuestionStatus })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
                {Object.entries(questionStatusConfig).map(([value, config]) => (
                  <option key={value} value={value}>{config.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>价值评估</label>
              <select value={showEditQuestion.value} onChange={(e) => setShowEditQuestion({ ...showEditQuestion, value: e.target.value as 'high' | 'medium' | 'low' })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
                <option value="high">高价值</option>
                <option value="medium">中价值</option>
                <option value="low">低价值</option>
              </select>
            </div>
          </div>
        </Dialog>
      )}

      {/* 添加灵感对话框 */}
      {showAddInspiration && (
        <Dialog title="记录灵感" onClose={() => setShowAddInspiration(false)} onSave={handleAddInspiration}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>灵感标题 *</label>
          <input type="text" value={newInspiration.title} onChange={(e) => setNewInspiration({ ...newInspiration, title: e.target.value })} placeholder="输入灵感标题" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>灵感内容</label>
          <textarea value={newInspiration.content} onChange={(e) => setNewInspiration({ ...newInspiration, content: e.target.value })} placeholder="详细描述灵感..." rows={5} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>来源</label>
          <input type="text" value={newInspiration.source} onChange={(e) => setNewInspiration({ ...newInspiration, source: e.target.value })} placeholder="灵感来源" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>标签（用逗号分隔）</label>
          <input type="text" value={newInspirationTags} onChange={(e) => setNewInspirationTags(e.target.value)} placeholder="标签1, 标签2, 标签3" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>关联笔记</label>
          <select value={newInspiration.relatedNoteId || ''} onChange={(e) => setNewInspiration({ ...newInspiration, relatedNoteId: e.target.value || null })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            <option value="">不关联笔记</option>
            {notes.map((note) => (
              <option key={note.id} value={note.id}>{note.title}</option>
            ))}
          </select>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>状态</label>
          <select value={newInspiration.status} onChange={(e) => setNewInspiration({ ...newInspiration, status: e.target.value as InspirationStatus })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            {Object.entries(inspirationStatusConfig).map(([value, config]) => (
              <option key={value} value={value}>{config.label}</option>
            ))}
          </select>
        </Dialog>
      )}

      {/* 编辑灵感对话框 */}
      {showEditInspiration && (
        <Dialog title="编辑灵感" onClose={() => setShowEditInspiration(null)} onSave={handleEditInspiration}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>灵感标题 *</label>
          <input type="text" value={showEditInspiration.title} onChange={(e) => setShowEditInspiration({ ...showEditInspiration, title: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>灵感内容</label>
          <textarea value={showEditInspiration.content} onChange={(e) => setShowEditInspiration({ ...showEditInspiration, content: e.target.value })} rows={5} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>来源</label>
          <input type="text" value={showEditInspiration.source} onChange={(e) => setShowEditInspiration({ ...showEditInspiration, source: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>标签（用逗号分隔）</label>
          <input type="text" value={tagsToString(showEditInspiration.tags)} onChange={(e) => setShowEditInspiration({ ...showEditInspiration, tags: parseTags(e.target.value) })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>关联笔记</label>
          <select value={showEditInspiration.relatedNoteId || ''} onChange={(e) => setShowEditInspiration({ ...showEditInspiration, relatedNoteId: e.target.value || null })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            <option value="">不关联笔记</option>
            {notes.map((note) => (
              <option key={note.id} value={note.id}>{note.title}</option>
            ))}
          </select>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>状态</label>
          <select value={showEditInspiration.status} onChange={(e) => setShowEditInspiration({ ...showEditInspiration, status: e.target.value as InspirationStatus })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            {Object.entries(inspirationStatusConfig).map(([value, config]) => (
              <option key={value} value={value}>{config.label}</option>
            ))}
          </select>
        </Dialog>
      )}
      {confirmRequest && (
        <ConfirmDialog
          request={confirmRequest}
          onCancel={() => setConfirmRequest(null)}
          onConfirm={handleConfirm}
        />
      )}
    </>
  );
}

function ConfirmDialog({
  request,
  onCancel,
  onConfirm,
}: {
  request: ConfirmRequest;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}) {
  const { theme } = useTheme();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="knowledge-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
    >
      <button
        aria-label="关闭确认"
        className="absolute inset-0 cursor-default"
        style={{ background: 'rgba(15, 23, 42, 0.34)' }}
        onClick={onCancel}
      />
      <div
        className="relative w-full max-w-[420px] rounded-xl p-5 shadow-2xl"
        style={{
          background: theme.colors.background.secondary,
          border: `1px solid ${theme.colors.border.default}`,
          color: theme.colors.foreground.primary,
        }}
      >
        <h3 id="knowledge-confirm-title" className="text-base font-semibold">
          {request.title}
        </h3>
        <p className="mt-2 text-sm leading-6" style={{ color: theme.colors.foreground.secondary }}>
          {request.description}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 min-w-[88px] rounded-lg px-4 text-sm font-medium"
            style={{
              background: theme.colors.background.tertiary,
              color: theme.colors.foreground.secondary,
              border: `1px solid ${theme.colors.border.default}`,
            }}
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 min-w-[96px] rounded-lg px-4 text-sm font-medium"
            style={{ background: '#dc2626', color: '#fff' }}
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function Dialog({ title, children, onClose, onSave }: { title: string; children: React.ReactNode; onClose: () => void; onSave: () => void }) {
  const { theme } = useTheme();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={onClose}>
      <div className="w-[500px] max-h-[80vh] overflow-y-auto rounded-2xl shadow-xl" style={{ background: theme.card.background }} onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b sticky top-0" style={{ background: theme.card.background, borderColor: theme.colors.border.default }}>
          <h3 className="text-lg font-semibold" style={{ color: theme.colors.foreground.primary }}>{title}</h3>
        </div>
        <div className="px-6 py-5 space-y-4">{children}</div>
        <div className="px-6 py-4 border-t flex justify-end gap-3 sticky bottom-0" style={{ background: theme.card.background, borderColor: theme.colors.border.default }}>
          <button onClick={onClose} className="px-5 py-2.5 rounded-lg text-sm font-medium" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}>取消</button>
          <button onClick={onSave} className="px-5 py-2.5 rounded-lg text-sm font-medium" style={{ background: theme.colors.primary[500], color: '#fff' }}>保存</button>
        </div>
      </div>
    </div>
  );
}
