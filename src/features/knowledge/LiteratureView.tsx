import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ExternalLink, FileText, Languages, Link2, Plus, Save, Trash2, Upload } from 'lucide-react';
import { useSurfaceStyle } from '@/components/ui/PageLayout';
import { useTheme } from '@/hooks/useTheme';
import {
  Paper,
  PaperReadStatus,
  paperReadStatusConfig,
  parseTags,
  tagsToString,
  useKnowledgeStore,
} from '@/stores/knowledgeStore';
import { Note, useNoteStore } from '@/stores/noteStore';
import { useFileStore } from '@/stores/fileStore';
import { useToastStore } from '@/stores/toastStore';
import { formatFileSize } from '@/lib/fileUtils';

type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
};

type PaperDraft = Omit<Paper, 'id' | 'createdAt' | 'updatedAt' | 'version'>;
type ImportMode = 'select' | 'endnote' | 'bibtex';

function createEmptyPaper(): PaperDraft {
  return {
    title: '',
    authors: '',
    year: null,
    venue: '',
    doi: '',
    url: '',
    abstract: '',
    citationKey: '',
    paperType: '',
    affiliations: '',
    volume: '',
    issue: '',
    pageRange: '',
    startPage: null,
    endPage: null,
    pageCount: null,
    issn: '',
    cnkiClassification: '',
    sourceDatabase: '',
    publisher: '',
    editor: '',
    isbn: '',
    publishedMonth: '',
    importNote: '',
    keywords: [],
    tags: [],
    readStatus: 'not_started',
    importance: 0,
    fileId: null,
    translationFileId: null,
    translationNoteId: null,
    relatedNoteId: null,
    citationBibtex: '',
  };
}

function buildPaperPayload(draft: PaperDraft, keywordsInput: string): PaperDraft {
  return { ...draft, keywords: parseTags(keywordsInput) };
}

function parseEndNoteReference(text: string): PaperDraft {
  const fields = new Map<string, string[]>();

  text.split(/\r?\n/).forEach((line) => {
    const match = line.match(/^%([A-Z0-9@+])\s*(.*)$/);
    if (!match) return;
    const [, key, value] = match;
    fields.set(key, [...(fields.get(key) || []), value.trim()]);
  });

  const first = (key: string) => fields.get(key)?.[0] || '';
  const authors = (fields.get('A') || []).filter(Boolean).join('，');
  const keywords = first('K')
    .split(/[;；,，]/)
    .map((keyword) => keyword.trim())
    .filter(Boolean);
  const pageRange = first('P');
  const pageInfo = parsePageInfo(pageRange);
  const venue = first('J') || first('B');

  return {
    ...createEmptyPaper(),
    title: first('T') || '未命名文献',
    authors,
    year: first('D') ? Number(first('D')) || null : null,
    venue,
    doi: first('R'),
    url: first('U'),
    abstract: first('X'),
    paperType: first('0'),
    affiliations: first('+'),
    volume: first('V'),
    issue: first('N'),
    pageRange,
    startPage: pageInfo.startPage,
    endPage: pageInfo.endPage,
    pageCount: pageInfo.pageCount,
    issn: first('@'),
    cnkiClassification: first('L'),
    sourceDatabase: first('W') || 'EndNote',
    publisher: first('I'),
    editor: (fields.get('E') || []).filter(Boolean).join('，'),
    publishedMonth: first('8'),
    importNote: first('Z') || first('O') || first('C'),
    citationBibtex: text,
    keywords,
  };
}

function parseBibtexReference(text: string): PaperDraft {
  const entry = parseBibtexEntry(text);
  const field = (name: string) => cleanBibtexValue(entry.fields[name] || '');
  const rawPages = field('pages');
  const pageRange = rawPages.replace(/\s*--+\s*/g, '-');
  const pageInfo = parsePageInfo(pageRange);
  const keywords = splitKeywords(field('keywords') || field('keyword'));

  return {
    ...createEmptyPaper(),
    title: field('title') || '未命名文献',
    authors: parseBibtexAuthors(field('author')),
    year: field('year') ? Number(field('year')) || null : null,
    venue: field('journal') || field('booktitle') || field('school') || field('institution') || field('organization'),
    doi: field('doi'),
    url: field('url'),
    abstract: field('abstract'),
    citationKey: entry.key,
    paperType: entry.type,
    volume: field('volume'),
    issue: field('number'),
    pageRange,
    startPage: pageInfo.startPage,
    endPage: pageInfo.endPage,
    pageCount: pageInfo.pageCount,
    issn: field('issn'),
    sourceDatabase: 'BibTeX',
    publisher: field('publisher'),
    editor: parseBibtexAuthors(field('editor')),
    isbn: field('isbn'),
    publishedMonth: field('month'),
    importNote: field('note') || field('address') || field('edition') || field('series'),
    keywords,
    citationBibtex: text,
  };
}

function parseBibtexEntry(text: string): { type: string; key: string; fields: Record<string, string> } {
  const trimmed = text.trim();
  const header = trimmed.match(/^@(\w+)\s*{\s*([^,]+)\s*,/i);
  if (!header) {
    throw new Error('Invalid BibTeX entry');
  }

  const type = header[1].toLowerCase();
  const key = header[2].trim();
  const bodyStart = header[0].length;
  const body = trimmed.slice(bodyStart, trimmed.lastIndexOf('}'));
  const fields: Record<string, string> = {};
  let index = 0;

  while (index < body.length) {
    while (index < body.length && /[\s,]/.test(body[index])) index += 1;
    const nameMatch = body.slice(index).match(/^([A-Za-z][\w-]*)\s*=/);
    if (!nameMatch) break;

    const name = nameMatch[1].toLowerCase();
    index += nameMatch[0].length;
    while (index < body.length && /\s/.test(body[index])) index += 1;

    const { value, nextIndex } = readBibtexValue(body, index);
    fields[name] = value;
    index = nextIndex;
  }

  return { type, key, fields };
}

function readBibtexValue(body: string, startIndex: number): { value: string; nextIndex: number } {
  const opener = body[startIndex];
  if (opener === '{') {
    let depth = 0;
    for (let index = startIndex; index < body.length; index += 1) {
      if (body[index] === '{') depth += 1;
      if (body[index] === '}') depth -= 1;
      if (depth === 0) {
        return { value: body.slice(startIndex + 1, index), nextIndex: index + 1 };
      }
    }
  }

  if (opener === '"') {
    let escaped = false;
    for (let index = startIndex + 1; index < body.length; index += 1) {
      if (body[index] === '"' && !escaped) {
        return { value: body.slice(startIndex + 1, index), nextIndex: index + 1 };
      }
      escaped = body[index] === '\\' && !escaped;
      if (body[index] !== '\\') escaped = false;
    }
  }

  const commaIndex = body.indexOf(',', startIndex);
  const endIndex = commaIndex === -1 ? body.length : commaIndex;
  return { value: body.slice(startIndex, endIndex).trim(), nextIndex: endIndex + 1 };
}

function cleanBibtexValue(value: string): string {
  return value
    .replace(/[{}]/g, '')
    .replace(/\\&/g, '&')
    .replace(/\\_/g, '_')
    .replace(/\\%/g, '%')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseBibtexAuthors(value: string): string {
  if (!value) return '';
  return value
    .split(/\s+and\s+/i)
    .map((author) => {
      const parts = author.split(',').map((part) => part.trim()).filter(Boolean);
      return parts.length >= 2 ? `${parts.slice(1).join(' ')} ${parts[0]}` : author.trim();
    })
    .filter(Boolean)
    .join('，');
}

function splitKeywords(value: string): string[] {
  return value
    .split(/[;；,，]/)
    .map((keyword) => keyword.trim())
    .filter(Boolean);
}

function parsePageInfo(pageRange: string): Pick<PaperDraft, 'startPage' | 'endPage' | 'pageCount'> {
  const rangeMatch = pageRange.match(/(\d+)\s*[-–—~至]\s*(\d+)/);
  if (rangeMatch) {
    const startPage = Number(rangeMatch[1]);
    const endPage = Number(rangeMatch[2]);
    return {
      startPage,
      endPage,
      pageCount: endPage >= startPage ? endPage - startPage + 1 : null,
    };
  }

  const singleMatch = pageRange.match(/^\s*(\d+)\s*$/);
  if (singleMatch) {
    const page = Number(singleMatch[1]);
    return { startPage: page, endPage: page, pageCount: 1 };
  }

  return { startPage: null, endPage: null, pageCount: null };
}

export function LiteratureView({ onOpenNotes, createRequestId }: { onOpenNotes: () => void; createRequestId?: string | null }) {
  const { theme } = useTheme();
  const { papers, fetchPapers, addPaper, updatePaper, deletePaper } = useKnowledgeStore();
  const { notes, fetchNotes, createNote, loadNoteContent } = useNoteStore();
  const { files, fetchFiles, addFile } = useFileStore();
  const { showToast } = useToastStore();

  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PaperDraft>(createEmptyPaper());
  const [keywordsInput, setKeywordsInput] = useState('');
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>('select');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const autoSaveTimerRef = useRef<number | null>(null);
  const lastSavedSignatureRef = useRef('');
  const handledCreateRequestRef = useRef<string | null>(null);

  useEffect(() => {
    fetchPapers();
    fetchNotes();
    fetchFiles();
  }, [fetchPapers, fetchNotes, fetchFiles]);

  const selectedPaper = useMemo(
    () => papers.find((paper) => paper.id === selectedPaperId) ?? papers[0] ?? null,
    [papers, selectedPaperId]
  );

  const originalFile = files.find((file) => file.id === draft.fileId) ?? null;
  const translationFile = files.find((file) => file.id === draft.translationFileId) ?? null;
  const translationNote = notes.find((note) => note.id === draft.translationNoteId) ?? null;
  const relatedNote = notes.find((note) => note.id === draft.relatedNoteId) ?? null;
  const relatedNoteOptions = notes;
  const canImportTranslation = !draft.translationNoteId;
  const canCreateTranslationNote = !draft.relatedNoteId && !draft.translationFileId && !draft.translationNoteId;

  useEffect(() => {
    if (!selectedPaper) return;
    setSelectedPaperId(selectedPaper.id);
    const nextDraft: PaperDraft = {
      title: selectedPaper.title,
      authors: selectedPaper.authors,
      year: selectedPaper.year,
      venue: selectedPaper.venue,
      doi: selectedPaper.doi,
      url: selectedPaper.url,
      abstract: selectedPaper.abstract,
      citationKey: selectedPaper.citationKey,
      paperType: selectedPaper.paperType,
      affiliations: selectedPaper.affiliations,
      volume: selectedPaper.volume,
      issue: selectedPaper.issue,
      pageRange: selectedPaper.pageRange,
      startPage: selectedPaper.startPage,
      endPage: selectedPaper.endPage,
      pageCount: selectedPaper.pageCount,
      issn: selectedPaper.issn,
      cnkiClassification: selectedPaper.cnkiClassification,
      sourceDatabase: selectedPaper.sourceDatabase,
      publisher: selectedPaper.publisher,
      editor: selectedPaper.editor,
      isbn: selectedPaper.isbn,
      publishedMonth: selectedPaper.publishedMonth,
      importNote: selectedPaper.importNote,
      keywords: selectedPaper.keywords,
      tags: selectedPaper.tags,
      readStatus: selectedPaper.readStatus,
      importance: selectedPaper.importance,
      fileId: selectedPaper.fileId,
      translationFileId: selectedPaper.translationFileId,
      translationNoteId: selectedPaper.translationNoteId,
      relatedNoteId: selectedPaper.relatedNoteId,
      citationBibtex: selectedPaper.citationBibtex,
    };
    const nextKeywordsInput = tagsToString(selectedPaper.keywords);
    setDraft(nextDraft);
    setKeywordsInput(nextKeywordsInput);
    lastSavedSignatureRef.current = JSON.stringify(buildPaperPayload(nextDraft, nextKeywordsInput));
  }, [selectedPaper?.id]);

  useEffect(() => {
    if (!selectedPaper) return;
    if (typeof window === 'undefined' || !window.electronAPI) return;

    const payload = buildPaperPayload(draft, keywordsInput);
    const signature = JSON.stringify(payload);
    if (signature === lastSavedSignatureRef.current) return;

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(async () => {
      await updatePaper(selectedPaper.id, payload);
      lastSavedSignatureRef.current = signature;
    }, 500);

    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [draft, keywordsInput, selectedPaper?.id, updatePaper]);

  const inputStyle = {
    background: theme.colors.background.tertiary,
    border: `1px solid ${theme.colors.border.default}`,
    color: theme.colors.foreground.primary,
  };

  const cardStyle = useSurfaceStyle();

  const ensureDesktopRuntime = () => {
    if (typeof window !== 'undefined' && window.electronAPI) return true;
    showToast('文件和数据库操作需要在 Graduate OS 桌面应用中使用。', 'warning');
    return false;
  };

  const savePaper = async () => {
    if (!ensureDesktopRuntime()) return null;
    const payload = buildPaperPayload(draft, keywordsInput);
    if (selectedPaper) {
      await updatePaper(selectedPaper.id, payload);
      lastSavedSignatureRef.current = JSON.stringify(payload);
      return { ...selectedPaper, ...payload };
    }
    const paper = await addPaper(payload);
    if (paper) setSelectedPaperId(paper.id);
    return paper;
  };

  const ensurePaper = async () => {
    return savePaper();
  };

  const handleCreatePaper = async () => {
    if (!ensureDesktopRuntime()) return;
    const paper = await addPaper(createEmptyPaper());
    if (paper) setSelectedPaperId(paper.id);
  };

  useEffect(() => {
    if (!createRequestId || handledCreateRequestRef.current === createRequestId) return;
    handledCreateRequestRef.current = createRequestId;
    void handleCreatePaper();
  }, [createRequestId]);

  const openImportDialog = () => {
    setImportDialogOpen(true);
    setImportMode('select');
    setImportText('');
    setImportError('');
  };

  const handleImportReferenceText = async (text: string, mode: Exclude<ImportMode, 'select'>) => {
    const sourceText = text.trim();
    if (!sourceText) return;
    if (!ensureDesktopRuntime()) return;

    let parsed: PaperDraft;
    try {
      parsed = mode === 'endnote' ? parseEndNoteReference(sourceText) : parseBibtexReference(sourceText);
    } catch {
      setImportError(mode === 'endnote' ? '没有识别到 EndNote 标签格式，请确认包含 %T、%A 等字段。' : '没有识别到 BibTeX 格式，请确认以 @article{...} 等条目开头。');
      return;
    }

    if (!parsed.title || parsed.title === '未命名文献') {
      setImportError(mode === 'endnote' ? '没有识别到标题，请确认 EndNote 文本包含 %T 字段。' : '没有识别到标题，请确认 BibTeX 文本包含 title 字段。');
      return;
    }

    const paper = await addPaper(parsed);
    if (!paper) {
      setImportError('导入失败，请稍后重试。');
      return;
    }

    setSelectedPaperId(paper.id);
    setDraft(parsed);
    setKeywordsInput(tagsToString(parsed.keywords));
    lastSavedSignatureRef.current = JSON.stringify(parsed);
    setImportDialogOpen(false);
    setImportMode('select');
    setImportText('');
    setImportError('');
  };

  const handleImportFile = async (target: 'original' | 'translation') => {
    if (!ensureDesktopRuntime()) return;
    if (target === 'translation' && !canImportTranslation) return;

    const paper = await ensurePaper();
    if (!paper) return;

    const importedFiles = await window.electronAPI.files.importPaperFiles(target);
    const imported = importedFiles[0];
    if (!imported) return;

    const created = await addFile(imported);
    if (!created) return;

    const updates = target === 'original' ? { fileId: created.id } : { translationFileId: created.id };
    setDraft((current) => ({ ...current, ...updates }));
    await updatePaper(paper.id, updates);
  };

  const handleCreateTranslationNote = async () => {
    if (!ensureDesktopRuntime()) return;
    if (!canCreateTranslationNote) return;

    const paper = await ensurePaper();
    if (!paper) return;

    const title = `${draft.title || '未命名文献'} 翻译`;
    const note = await createNote(title, ['文献翻译']);
    await updatePaper(paper.id, {
      translationNoteId: note.id,
      relatedNoteId: note.id,
    });
    setDraft((current) => ({ ...current, translationNoteId: note.id, relatedNoteId: note.id }));
    await loadNoteContent(note);
    onOpenNotes();
  };

  const handleCreateRelatedNote = async () => {
    if (!ensureDesktopRuntime()) return;
    const paper = await ensurePaper();
    if (!paper) return;

    const note = await createNote(`${draft.title || '未命名文献'} 阅读笔记`, ['文献笔记']);
    await updatePaper(paper.id, { relatedNoteId: note.id });
    setDraft((current) => ({ ...current, relatedNoteId: note.id }));
    await loadNoteContent(note);
    onOpenNotes();
  };

  const handleOpenNote = async (note: Note | null) => {
    if (!note) return;
    await savePaper();
    await loadNoteContent(note);
    onOpenNotes();
  };

  const updatePageRange = (pageRange: string) => {
    setDraft((current) => ({
      ...current,
      pageRange,
      ...parsePageInfo(pageRange),
    }));
  };

  const handleDeletePaper = () => {
    if (!selectedPaper) return;
    const paperId = selectedPaper.id;
    setConfirmRequest({
      title: '删除文献',
      description: `确定删除文献「${selectedPaper.title || '未命名文献'}」吗？`,
      confirmLabel: '删除文献',
      onConfirm: async () => {
        await deletePaper(paperId);
        setSelectedPaperId(null);
        await fetchFiles();
      },
    });
  };

  const handleConfirm = async () => {
    const action = confirmRequest?.onConfirm;
    setConfirmRequest(null);
    await action?.();
  };

  return (
    <div className="grid grid-cols-[360px_minmax(0,1fr)] gap-5 min-h-[680px]">
      <section className="theme-surface rounded-xl overflow-hidden" style={cardStyle}>
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: theme.colors.border.default }}>
          <div>
            <div className="text-sm font-semibold" style={{ color: theme.colors.foreground.primary }}>文献库</div>
            <div className="text-xs mt-1" style={{ color: theme.colors.foreground.tertiary }}>{papers.length} 篇论文</div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={openImportDialog} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}>
              <Upload size={14} />
              导入文献
            </button>
            <button onClick={handleCreatePaper} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: theme.colors.primary[500], color: '#fff' }}>
              <Plus size={14} />
              新建文献
            </button>
          </div>
        </div>
        <div className="p-3 space-y-3 max-h-[720px] overflow-y-auto">
          {papers.length === 0 ? (
            <EmptyState label="暂无文献" hint="先新建文献，再导入原文和整理阅读笔记。" />
          ) : (
            papers.map((paper) => {
              const status = paperReadStatusConfig[paper.readStatus] || paperReadStatusConfig.not_started;
              return (
                <button
                  key={paper.id}
                  onClick={() => setSelectedPaperId(paper.id)}
                  className="w-full text-left rounded-xl p-4"
                  style={{
                    background: selectedPaper?.id === paper.id ? 'rgba(59, 130, 246, 0.08)' : theme.colors.background.secondary,
                    border: `1px solid ${selectedPaper?.id === paper.id ? theme.colors.primary[500] : theme.colors.border.default}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium line-clamp-2" style={{ color: theme.colors.foreground.primary }}>
                        {paper.title || '未命名文献'}
                      </div>
                      <div className="text-xs mt-1 truncate" style={{ color: theme.colors.foreground.tertiary }}>
                        {paper.authors || '未填写作者'}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-xs font-medium flex-shrink-0" style={{ background: status.bg, color: status.color }}>
                      {status.label}
                    </span>
                  </div>
                  {paper.keywords.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {paper.keywords.slice(0, 4).map((keyword) => (
                        <span key={keyword} className="px-2 py-0.5 rounded text-xs" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}>
                          {keyword}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </section>

      <section className="theme-surface rounded-xl p-6 space-y-5" style={cardStyle}>
        {!selectedPaper && papers.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <EmptyState label="选择或新建文献" hint="管理论文原文、翻译文件和阅读笔记。" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-4">
              <div className="min-w-0 space-y-3">
                <input
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  placeholder="论文标题"
                  className="w-full px-4 py-3 rounded-lg text-xl font-semibold"
                  style={inputStyle}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input value={draft.authors} onChange={(event) => setDraft({ ...draft, authors: event.target.value })} placeholder="作者，多个作者可用逗号分隔" className="px-4 py-3 rounded-lg text-sm" style={inputStyle} />
                  <input value={draft.doi} onChange={(event) => setDraft({ ...draft, doi: event.target.value })} placeholder="DOI" className="px-4 py-3 rounded-lg text-sm" style={inputStyle} />
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <button onClick={savePaper} className="w-[96px] h-10 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 flex-shrink-0" style={{ background: theme.colors.primary[500], color: '#fff' }}>
                  <Save size={16} />
                  保存
                </button>
                {selectedPaper && (
                  <button onClick={handleDeletePaper} className="w-[96px] h-10 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 flex-shrink-0" style={{ background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>
                    <Trash2 size={16} />
                    删除
                  </button>
                )}
              </div>
              <div className="col-span-2 grid grid-cols-[260px_minmax(0,1fr)] gap-3">
                <select value={draft.readStatus} onChange={(event) => setDraft({ ...draft, readStatus: event.target.value as PaperReadStatus })} className="px-4 py-3 rounded-lg text-sm" style={inputStyle}>
                  {Object.entries(paperReadStatusConfig).map(([value, config]) => (
                    <option key={value} value={value}>{config.label}</option>
                  ))}
                </select>
                <input value={keywordsInput} onChange={(event) => setKeywordsInput(event.target.value)} placeholder="关键词，使用逗号分隔" className="px-4 py-3 rounded-lg text-sm" style={inputStyle} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5 items-stretch">
              <div className="flex h-full flex-col">
                <h3 className="text-base font-semibold mb-3" style={{ color: theme.colors.foreground.primary }}>摘要</h3>
                <textarea value={draft.abstract} onChange={(event) => setDraft({ ...draft, abstract: event.target.value })} placeholder="论文摘要..." className="w-full flex-1 min-h-[330px] px-4 py-3 rounded-lg text-sm leading-7 resize-none" style={inputStyle} />
              </div>

              <aside className="space-y-4 pt-9 h-full">
                <InfoPanel title="关联笔记">
                  <select value={draft.relatedNoteId || ''} onChange={(event) => setDraft({ ...draft, relatedNoteId: event.target.value || null })} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle}>
                    <option value="">不关联笔记</option>
                    {relatedNoteOptions.map((note) => (
                      <option key={note.id} value={note.id}>{note.title}</option>
                    ))}
                  </select>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!draft.relatedNoteId && (
                      <button onClick={handleCreateRelatedNote} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}>
                        <Plus size={15} />
                        新建笔记
                      </button>
                    )}
                    {relatedNote && (
                      <button onClick={() => handleOpenNote(relatedNote)} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ color: theme.colors.primary[600] }}>
                        <Link2 size={15} />
                        打开笔记
                      </button>
                    )}
                  </div>
                </InfoPanel>
                <InfoPanel title="扩展信息">
                  <input value={draft.venue} onChange={(event) => setDraft({ ...draft, venue: event.target.value })} placeholder="期刊/会议" className="w-full px-3 py-2 rounded-lg text-sm mb-2" style={inputStyle} />
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <input value={draft.year ?? ''} onChange={(event) => setDraft({ ...draft, year: event.target.value ? Number(event.target.value) : null })} placeholder="年份" type="number" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                    <input value={draft.paperType} onChange={(event) => setDraft({ ...draft, paperType: event.target.value })} placeholder="文献类型" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                  </div>
                  <input value={draft.citationKey} onChange={(event) => setDraft({ ...draft, citationKey: event.target.value })} placeholder="引用键，如 jennings1998roadmap" className="w-full px-3 py-2 rounded-lg text-sm mb-2" style={inputStyle} />
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <input value={draft.volume} onChange={(event) => setDraft({ ...draft, volume: event.target.value })} placeholder="卷" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                    <input value={draft.issue} onChange={(event) => setDraft({ ...draft, issue: event.target.value })} placeholder="期" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2 mb-2">
                    <input value={draft.pageRange} onChange={(event) => updatePageRange(event.target.value)} placeholder="页码，如 63-67" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                    <input value={draft.pageCount ?? ''} onChange={(event) => setDraft({ ...draft, pageCount: event.target.value ? Number(event.target.value) : null })} placeholder="页数" type="number" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <input value={draft.issn} onChange={(event) => setDraft({ ...draft, issn: event.target.value })} placeholder="ISSN" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                    <input value={draft.cnkiClassification} onChange={(event) => setDraft({ ...draft, cnkiClassification: event.target.value })} placeholder="分类号" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                  </div>
                  <input value={draft.url} onChange={(event) => setDraft({ ...draft, url: event.target.value })} placeholder="论文链接" className="w-full px-3 py-2 rounded-lg text-sm mb-2" style={inputStyle} />
                  <input value={draft.sourceDatabase} onChange={(event) => setDraft({ ...draft, sourceDatabase: event.target.value })} placeholder="来源，如 EndNote / BibTeX" className="w-full px-3 py-2 rounded-lg text-sm mb-2" style={inputStyle} />
                  <input value={draft.publisher} onChange={(event) => setDraft({ ...draft, publisher: event.target.value })} placeholder="出版社" className="w-full px-3 py-2 rounded-lg text-sm mb-2" style={inputStyle} />
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <input value={draft.editor} onChange={(event) => setDraft({ ...draft, editor: event.target.value })} placeholder="编辑" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                    <input value={draft.isbn} onChange={(event) => setDraft({ ...draft, isbn: event.target.value })} placeholder="ISBN" className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                  </div>
                  <input value={draft.publishedMonth} onChange={(event) => setDraft({ ...draft, publishedMonth: event.target.value })} placeholder="月份/日期" className="w-full px-3 py-2 rounded-lg text-sm mb-2" style={inputStyle} />
                  <textarea value={draft.importNote} onChange={(event) => setDraft({ ...draft, importNote: event.target.value })} placeholder="导入备注 / 地址 / 版本 / 系列" className="w-full min-h-[64px] px-3 py-2 rounded-lg text-sm resize-none mb-2" style={inputStyle} />
                  <textarea value={draft.affiliations} onChange={(event) => setDraft({ ...draft, affiliations: event.target.value })} placeholder="作者机构" className="w-full min-h-[76px] px-3 py-2 rounded-lg text-sm resize-none" style={inputStyle} />
                </InfoPanel>
              </aside>
            </div>

            <div className="space-y-5">
              <EditorBlock title="原文">
                <FileActionBlock
                  file={originalFile}
                  emptyText="尚未导入论文原文"
                  actionLabel="导入原文"
                  icon={<Upload size={16} />}
                  onAction={() => handleImportFile('original')}
                />
              </EditorBlock>
              <EditorBlock title="翻译文件">
                <div className="space-y-3">
                  <FileActionBlock
                    file={translationFile}
                    emptyText={translationNote ? '已使用翻译笔记管理翻译内容' : '可导入翻译文件，或新建翻译笔记'}
                    actionLabel="导入翻译"
                    icon={<Languages size={16} />}
                    onAction={() => handleImportFile('translation')}
                    disabled={!canImportTranslation}
                  />
                  <div className="flex items-center gap-2">
                    {canCreateTranslationNote && (
                      <button onClick={handleCreateTranslationNote} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}>
                        <FileText size={16} />
                        新建翻译笔记
                      </button>
                    )}
                    {translationNote && (
                      <button onClick={() => handleOpenNote(translationNote)} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ color: theme.colors.primary[600] }}>
                        <ExternalLink size={15} />
                        打开翻译笔记
                      </button>
                    )}
                  </div>
                </div>
              </EditorBlock>
            </div>
          </>
        )}
      </section>

      {confirmRequest && (
        <ConfirmDialog request={confirmRequest} onCancel={() => setConfirmRequest(null)} onConfirm={handleConfirm} />
      )}
      {importDialogOpen && (
        <ImportDialog
          mode={importMode}
          text={importText}
          error={importError}
          onModeChange={setImportMode}
          onTextChange={setImportText}
          onPaste={(text, mode) => void handleImportReferenceText(text, mode)}
          onImport={(mode) => void handleImportReferenceText(importText, mode)}
          onCancel={() => setImportDialogOpen(false)}
        />
      )}
    </div>
  );
}

function ImportDialog({
  mode,
  text,
  error,
  onModeChange,
  onTextChange,
  onPaste,
  onImport,
  onCancel,
}: {
  mode: ImportMode;
  text: string;
  error: string;
  onModeChange: (mode: ImportMode) => void;
  onTextChange: (text: string) => void;
  onPaste: (text: string, mode: Exclude<ImportMode, 'select'>) => void;
  onImport: (mode: Exclude<ImportMode, 'select'>) => void;
  onCancel: () => void;
}) {
  const { theme } = useTheme();
  const activeImportMode = mode === 'select' ? 'endnote' : mode;
  const isBibtex = activeImportMode === 'bibtex';

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button aria-label="关闭导入文献" className="absolute inset-0 cursor-default" style={{ background: 'rgba(15, 23, 42, 0.34)' }} onClick={onCancel} />
      <div className="relative w-full max-w-[640px] rounded-xl p-5 shadow-2xl" style={{ background: theme.colors.background.secondary, border: `1px solid ${theme.colors.border.default}`, color: theme.colors.foreground.primary }}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold">导入文献</h3>
            <p className="mt-1 text-sm" style={{ color: theme.colors.foreground.tertiary }}>
              选择导入来源后粘贴文献信息，系统会自动新建文献并填入可识别字段。
            </p>
          </div>
          {mode !== 'select' && (
            <button type="button" onClick={() => onModeChange('select')} className="h-9 px-3 rounded-lg text-sm" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary, border: `1px solid ${theme.colors.border.default}` }}>
              返回
            </button>
          )}
        </div>

        {mode === 'select' ? (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onModeChange('endnote')}
              className="w-full rounded-xl p-4 text-left"
              style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}` }}
            >
              <div className="text-sm font-semibold" style={{ color: theme.colors.foreground.primary }}>从 EndNote 导入</div>
              <div className="text-xs mt-1" style={{ color: theme.colors.foreground.tertiary }}>
                支持 %A、%T、%J、%D、%K、%X、%P、%R 等标签文本。
              </div>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('bibtex')}
              className="w-full rounded-xl p-4 text-left"
              style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}` }}
            >
              <div className="text-sm font-semibold" style={{ color: theme.colors.foreground.primary }}>从 BibTeX 导入</div>
              <div className="text-xs mt-1" style={{ color: theme.colors.foreground.tertiary }}>
                支持 article、inproceedings、book、thesis 等常见 BibTeX 条目字段。
              </div>
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <textarea
              value={text}
              onChange={(event) => onTextChange(event.target.value)}
              onPaste={(event) => {
                const pasted = event.clipboardData.getData('text');
                if (!pasted.trim()) return;
                event.preventDefault();
                onTextChange(pasted);
                onPaste(pasted, activeImportMode);
              }}
              autoFocus
              placeholder={isBibtex ? '@article{jennings1998roadmap,\n  title={A roadmap of agent research and development},\n  author={Jennings, Nicholas R and Sycara, Katia},\n  journal={Autonomous agents and multi-agent systems},\n  pages={7--38},\n  year={1998}\n}' : '%0 Journal Article\n%A 作者\n%T 论文标题\n%J 期刊名称\n%D 2024...'}
              className="w-full min-h-[260px] rounded-lg px-4 py-3 text-sm leading-6 resize-none"
              style={{
                background: theme.colors.background.tertiary,
                border: `1px solid ${theme.colors.border.default}`,
                color: theme.colors.foreground.primary,
              }}
            />
            {error && <div className="text-sm" style={{ color: '#dc2626' }}>{error}</div>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onCancel} className="h-10 min-w-[88px] rounded-lg px-4 text-sm font-medium" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary, border: `1px solid ${theme.colors.border.default}` }}>取消</button>
              <button type="button" onClick={() => onImport(activeImportMode)} className="h-10 min-w-[112px] rounded-lg px-4 text-sm font-medium" style={{ background: theme.colors.primary[500], color: '#fff' }}>解析并导入</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FileActionBlock({
  file,
  emptyText,
  actionLabel,
  icon,
  onAction,
  disabled = false,
}: {
  file: { name: string; relativePath: string; size: number; extension: string } | null;
  emptyText: string;
  actionLabel: string;
  icon: ReactNode;
  onAction: () => void;
  disabled?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <div className="rounded-lg p-3" style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}` }}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          {file ? (
            <>
              <div className="text-sm font-medium truncate" style={{ color: theme.colors.foreground.primary }}>{file.name}</div>
              <div className="text-xs mt-1 truncate" style={{ color: theme.colors.foreground.tertiary }}>{file.relativePath} · {formatFileSize(file.size)}</div>
            </>
          ) : (
            <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>{emptyText}</div>
          )}
        </div>
        <button
          onClick={onAction}
          disabled={disabled}
          className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 flex-shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}
        >
          {icon}
          {actionLabel}
        </button>
      </div>
    </div>
  );
}

function EditorBlock({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <section>
      <h3 className="text-base font-semibold mb-3" style={{ color: theme.colors.foreground.primary }}>{title}</h3>
      {children}
    </section>
  );
}

function InfoPanel({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <div className="rounded-xl p-4" style={{ background: theme.colors.background.tertiary }}>
      <div className="text-xs font-medium mb-3" style={{ color: theme.colors.foreground.tertiary }}>{title}</div>
      {children}
    </div>
  );
}

function EmptyState({ label, hint }: { label: string; hint: string }) {
  const { theme } = useTheme();
  return (
    <div className="text-center py-12 px-4">
      <div className="text-sm font-medium mb-1" style={{ color: theme.colors.foreground.primary }}>{label}</div>
      <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>{hint}</div>
    </div>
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
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button aria-label="关闭确认" className="absolute inset-0 cursor-default" style={{ background: 'rgba(15, 23, 42, 0.34)' }} onClick={onCancel} />
      <div className="relative w-full max-w-[420px] rounded-xl p-5 shadow-2xl" style={{ background: theme.colors.background.secondary, border: `1px solid ${theme.colors.border.default}`, color: theme.colors.foreground.primary }}>
        <h3 className="text-base font-semibold">{request.title}</h3>
        <p className="mt-2 text-sm leading-6" style={{ color: theme.colors.foreground.secondary }}>{request.description}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="h-10 min-w-[88px] rounded-lg px-4 text-sm font-medium" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary, border: `1px solid ${theme.colors.border.default}` }}>取消</button>
          <button type="button" onClick={onConfirm} className="h-10 min-w-[96px] rounded-lg px-4 text-sm font-medium" style={{ background: '#dc2626', color: '#fff' }}>{request.confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
