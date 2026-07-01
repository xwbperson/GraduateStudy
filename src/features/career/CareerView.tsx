import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  GraduationCap,
  Link,
  MapPin,
  Paperclip,
  Plus,
  Save,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import {
  Achievement,
  AchievementType,
  JobApplication,
  JobStatus,
  ResumeMaterial,
  useCareerStore,
} from '@/stores/careerStore';
import { useFileStore } from '@/stores/fileStore';
import { useNavigationStore } from '@/stores/navigationStore';
import { formatFileSize } from '@/lib/fileUtils';

type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
};

const jobStatusLabels: Record<JobStatus, string> = {
  saved: '收藏',
  contacting: '沟通中',
  applied: '已投递',
  interview: '面试中',
  offer: 'Offer',
  rejected: '未通过',
};

const achievementTypeLabels: Record<AchievementType, string> = {
  paper: '论文',
  project: '项目',
  patent: '专利',
  software: '软著',
  competition: '比赛',
  certificate: '证书',
  internship: '实习',
  course_project: '课程项目',
  honor: '荣誉',
};

const materialTypeLabels: Record<ResumeMaterial['materialType'], string> = {
  project: '项目',
  paper: '论文',
  certificate: '证书',
  internship: '实习',
  competition: '比赛',
  skill: '技能',
  other: '其他',
};

const careerSplitLayoutClass = 'grid grid-cols-[340px_minmax(0,1fr)] gap-5 min-h-[640px]';

function createEmptyAchievement(): Omit<Achievement, 'id' | 'createdAt' | 'updatedAt' | 'version'> {
  return {
    type: 'project',
    title: '新的成果记录',
    background: '',
    techStack: '',
    role: '',
    difficulty: '',
    solution: '',
    measurableResult: '',
    tags: [],
    fileIds: [],
    relatedProjectId: null,
    relatedFileId: null,
    resumeReady: false,
  };
}

function createEmptyMaterial(): Omit<ResumeMaterial, 'id' | 'createdAt' | 'updatedAt' | 'version'> {
  return {
    title: '新的简历素材',
    materialType: 'project',
    summary: '',
    result: '',
    tags: [],
    fileIds: [],
  };
}

function createEmptyJob(): Omit<JobApplication, 'id' | 'createdAt' | 'updatedAt' | 'version'> {
  return {
    title: '',
    company: '',
    location: '',
    salary: '',
    experience: '',
    education: '',
    status: 'saved',
    jobContent: '',
    requirements: [],
    techStack: [],
    sourceUrl: '',
    notes: '',
    favorite: false,
  };
}

function listToText(items: string[]): string {
  return items.join(', ');
}

function textToList(value: string): string[] {
  return value
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function draftSignature(value: unknown): string {
  return JSON.stringify(value);
}

export function CareerView() {
  const { theme, isGlass } = useTheme();
  const { target: navigationTarget, clearNavigationTarget } = useNavigationStore();
  const {
    achievements,
    materials,
    jobs,
    fetchCareerData,
    addAchievement,
    updateAchievement,
    deleteAchievement,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    addJob,
    updateJob,
    deleteJob,
  } = useCareerStore();
  const { files, addFile, fetchFiles } = useFileStore();

  const [activeTab, setActiveTab] = useState<'achievements' | 'materials' | 'jobs'>('achievements');
  const [selectedAchievementId, setSelectedAchievementId] = useState<string | null>(null);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const [achievementDraft, setAchievementDraft] =
    useState<Omit<Achievement, 'id' | 'createdAt' | 'updatedAt' | 'version'>>(createEmptyAchievement());
  const [achievementTagsInput, setAchievementTagsInput] = useState('');

  const [materialDraft, setMaterialDraft] =
    useState<Omit<ResumeMaterial, 'id' | 'createdAt' | 'updatedAt' | 'version'>>(createEmptyMaterial());
  const [materialTagsInput, setMaterialTagsInput] = useState('');

  const [jobDraft, setJobDraft] = useState<Omit<JobApplication, 'id' | 'createdAt' | 'updatedAt' | 'version'>>(
    createEmptyJob()
  );
  const [requirementInput, setRequirementInput] = useState('');
  const [techInput, setTechInput] = useState('');
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const achievementSavedSignatureRef = useRef('');
  const achievementAutoSaveIdRef = useRef<string | null>(null);
  const materialSavedSignatureRef = useRef('');
  const materialAutoSaveIdRef = useRef<string | null>(null);
  const jobSavedSignatureRef = useRef('');
  const jobAutoSaveIdRef = useRef<string | null>(null);

  useEffect(() => {
    fetchCareerData();
    fetchFiles();
  }, [fetchCareerData, fetchFiles]);

  useEffect(() => {
    if (!navigationTarget || navigationTarget.view !== 'career') return;
    if (
      navigationTarget.section === 'achievements' ||
      navigationTarget.section === 'materials' ||
      navigationTarget.section === 'jobs'
    ) {
      setActiveTab(navigationTarget.section);
    }
    if (navigationTarget.entityType === 'achievement' && navigationTarget.entityId) {
      setSelectedAchievementId(navigationTarget.entityId);
    }
    if (navigationTarget.entityType === 'resume_material' && navigationTarget.entityId) {
      setSelectedMaterialId(navigationTarget.entityId);
    }
    if (navigationTarget.entityType === 'job' && navigationTarget.entityId) {
      setSelectedJobId(navigationTarget.entityId);
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'achievements') {
      void addAchievement(createEmptyAchievement()).then((achievement) => {
        if (achievement) {
          setSelectedAchievementId(achievement.id);
          setActiveTab('achievements');
        }
      });
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'materials') {
      void addMaterial(createEmptyMaterial()).then((material) => {
        if (material) {
          setSelectedMaterialId(material.id);
          setActiveTab('materials');
        }
      });
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'jobs') {
      void addJob(createEmptyJob()).then((job) => {
        if (job) {
          setSelectedJobId(job.id);
          setActiveTab('jobs');
        }
      });
    }
    clearNavigationTarget(navigationTarget.requestId);
  }, [addAchievement, addJob, addMaterial, clearNavigationTarget, navigationTarget]);

  const selectedAchievement = useMemo(
    () => achievements.find((achievement) => achievement.id === selectedAchievementId) ?? achievements[0] ?? null,
    [achievements, selectedAchievementId]
  );
  const selectedMaterial = useMemo(
    () => materials.find((material) => material.id === selectedMaterialId) ?? materials[0] ?? null,
    [materials, selectedMaterialId]
  );
  const selectedJob = useMemo(
    () => jobs.find((job) => job.id === selectedJobId) ?? jobs[0] ?? null,
    [jobs, selectedJobId]
  );
  const isDesktopRuntime = typeof window !== 'undefined' && !!window.electronAPI;

  useEffect(() => {
    if (!selectedAchievement) return;
    setSelectedAchievementId(selectedAchievement.id);
    const nextDraft = {
      type: selectedAchievement.type,
      title: selectedAchievement.title,
      background: selectedAchievement.background,
      techStack: selectedAchievement.techStack,
      role: selectedAchievement.role,
      difficulty: selectedAchievement.difficulty,
      solution: selectedAchievement.solution,
      measurableResult: selectedAchievement.measurableResult,
      tags: selectedAchievement.tags,
      fileIds: selectedAchievement.fileIds,
      relatedProjectId: selectedAchievement.relatedProjectId,
      relatedFileId: selectedAchievement.relatedFileId,
      resumeReady: selectedAchievement.resumeReady,
    };
    setAchievementDraft(nextDraft);
    setAchievementTagsInput(listToText(selectedAchievement.tags));
    achievementAutoSaveIdRef.current = selectedAchievement.id;
    achievementSavedSignatureRef.current = draftSignature({ ...nextDraft, tags: selectedAchievement.tags });
  }, [selectedAchievement?.id]);

  useEffect(() => {
    if (!selectedMaterial) return;
    setSelectedMaterialId(selectedMaterial.id);
    const nextDraft = {
      title: selectedMaterial.title,
      materialType: selectedMaterial.materialType,
      summary: selectedMaterial.summary,
      result: selectedMaterial.result,
      tags: selectedMaterial.tags,
      fileIds: selectedMaterial.fileIds,
    };
    setMaterialDraft(nextDraft);
    setMaterialTagsInput(listToText(selectedMaterial.tags));
    materialAutoSaveIdRef.current = selectedMaterial.id;
    materialSavedSignatureRef.current = draftSignature({ ...nextDraft, tags: selectedMaterial.tags });
  }, [selectedMaterial?.id]);

  useEffect(() => {
    if (!selectedJob) return;
    setSelectedJobId(selectedJob.id);
    const nextDraft = {
      title: selectedJob.title,
      company: selectedJob.company,
      location: selectedJob.location,
      salary: selectedJob.salary,
      experience: selectedJob.experience,
      education: selectedJob.education,
      status: selectedJob.status,
      jobContent: selectedJob.jobContent,
      requirements: selectedJob.requirements,
      techStack: selectedJob.techStack,
      sourceUrl: selectedJob.sourceUrl,
      notes: selectedJob.notes,
      favorite: selectedJob.favorite,
    };
    setJobDraft(nextDraft);
    jobAutoSaveIdRef.current = selectedJob.id;
    jobSavedSignatureRef.current = draftSignature(nextDraft);
  }, [selectedJob?.id]);

  useEffect(() => {
    if (!selectedAchievement || !isDesktopRuntime) return;
    const payload = { ...achievementDraft, tags: textToList(achievementTagsInput) };
    const signature = draftSignature(payload);

    if (achievementAutoSaveIdRef.current !== selectedAchievement.id) {
      achievementAutoSaveIdRef.current = selectedAchievement.id;
      achievementSavedSignatureRef.current = signature;
      return;
    }
    if (signature === achievementSavedSignatureRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      await updateAchievement(selectedAchievement.id, payload);
      achievementSavedSignatureRef.current = signature;
    }, 700);
    return () => window.clearTimeout(timeoutId);
  }, [achievementDraft, achievementTagsInput, isDesktopRuntime, selectedAchievement, updateAchievement]);

  useEffect(() => {
    if (!selectedMaterial || !isDesktopRuntime) return;
    const payload = { ...materialDraft, tags: textToList(materialTagsInput) };
    const signature = draftSignature(payload);

    if (materialAutoSaveIdRef.current !== selectedMaterial.id) {
      materialAutoSaveIdRef.current = selectedMaterial.id;
      materialSavedSignatureRef.current = signature;
      return;
    }
    if (signature === materialSavedSignatureRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      await updateMaterial(selectedMaterial.id, payload);
      materialSavedSignatureRef.current = signature;
    }, 700);
    return () => window.clearTimeout(timeoutId);
  }, [isDesktopRuntime, materialDraft, materialTagsInput, selectedMaterial, updateMaterial]);

  useEffect(() => {
    if (!selectedJob || !isDesktopRuntime) return;
    const signature = draftSignature(jobDraft);

    if (jobAutoSaveIdRef.current !== selectedJob.id) {
      jobAutoSaveIdRef.current = selectedJob.id;
      jobSavedSignatureRef.current = signature;
      return;
    }
    if (signature === jobSavedSignatureRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      await updateJob(selectedJob.id, jobDraft);
      jobSavedSignatureRef.current = signature;
    }, 700);
    return () => window.clearTimeout(timeoutId);
  }, [isDesktopRuntime, jobDraft, selectedJob, updateJob]);

  const cardStyle = {
    background: theme.card.background,
    border: `1px solid ${theme.card.border}`,
    boxShadow: theme.card.shadow,
    backdropFilter: isGlass ? theme.card.blur : undefined,
  };

  const inputStyle = {
    background: theme.colors.background.tertiary,
    border: `1px solid ${theme.colors.border.default}`,
    color: theme.colors.foreground.primary,
  };

  const ensureDesktopRuntime = () => {
    if (isDesktopRuntime) return true;
    alert('文件和数据库操作需要在 Graduate OS 桌面应用中使用。');
    return false;
  };

  const handleCreateAchievement = async () => {
    if (!ensureDesktopRuntime()) return;
    const achievement = await addAchievement(createEmptyAchievement());
    if (achievement) {
      setSelectedAchievementId(achievement.id);
      setActiveTab('achievements');
    }
  };

  const handleSaveAchievement = async () => {
    if (!ensureDesktopRuntime()) return;
    const payload = { ...achievementDraft, tags: textToList(achievementTagsInput) };
    if (selectedAchievement) {
      await updateAchievement(selectedAchievement.id, payload);
      achievementSavedSignatureRef.current = draftSignature(payload);
      return;
    }
    const achievement = await addAchievement(payload);
    if (achievement) setSelectedAchievementId(achievement.id);
  };

  const handleImportAchievementFiles = async () => {
    if (!ensureDesktopRuntime()) return;
    let targetAchievement: Achievement | null = selectedAchievement;
    if (!targetAchievement) {
      const payload = { ...achievementDraft, tags: textToList(achievementTagsInput) };
      targetAchievement = await addAchievement(payload);
      if (!targetAchievement) return;
      setSelectedAchievementId(targetAchievement.id);
    }
    const importedFiles = await window.electronAPI.files.importCareerFiles('achievement');
    if (importedFiles.length === 0) return;
    const createdIds: string[] = [];
    for (const file of importedFiles) {
      const created = await addFile(file);
      if (created) createdIds.push(created.id);
    }
    const fileIds = Array.from(new Set([...achievementDraft.fileIds, ...createdIds]));
    setAchievementDraft((draft) => ({ ...draft, fileIds }));
    await updateAchievement(targetAchievement.id, { fileIds });
  };

  const handleCreateMaterial = async () => {
    if (!ensureDesktopRuntime()) return;
    const material = await addMaterial(createEmptyMaterial());
    if (material) {
      setSelectedMaterialId(material.id);
      setActiveTab('materials');
    }
  };

  const handleSaveMaterial = async () => {
    if (!ensureDesktopRuntime()) return;
    const payload = { ...materialDraft, tags: textToList(materialTagsInput) };
    if (selectedMaterial) {
      await updateMaterial(selectedMaterial.id, payload);
      materialSavedSignatureRef.current = draftSignature(payload);
      return;
    }
    const material = await addMaterial(payload);
    if (material) setSelectedMaterialId(material.id);
  };

  const handleImportMaterialFiles = async () => {
    if (!ensureDesktopRuntime()) return;
    let targetMaterial: ResumeMaterial | null = selectedMaterial;
    if (!targetMaterial) {
      const payload = { ...materialDraft, tags: textToList(materialTagsInput) };
      targetMaterial = await addMaterial(payload);
      if (!targetMaterial) return;
      setSelectedMaterialId(targetMaterial.id);
    }
    const importedFiles = await window.electronAPI.files.importCareerFiles('resume');
    if (importedFiles.length === 0) return;
    const createdIds: string[] = [];
    for (const file of importedFiles) {
      const created = await addFile(file);
      if (created) createdIds.push(created.id);
    }
    const fileIds = Array.from(new Set([...materialDraft.fileIds, ...createdIds]));
    setMaterialDraft((draft) => ({ ...draft, fileIds }));
    await updateMaterial(targetMaterial.id, { fileIds });
  };

  const handleCreateJob = async () => {
    if (!ensureDesktopRuntime()) return;
    const job = await addJob(createEmptyJob());
    if (job) {
      setSelectedJobId(job.id);
      setActiveTab('jobs');
    }
  };

  const handleSaveJob = async () => {
    if (!ensureDesktopRuntime()) return;
    if (selectedJob) {
      await updateJob(selectedJob.id, jobDraft);
      jobSavedSignatureRef.current = draftSignature(jobDraft);
      return;
    }
    const job = await addJob(jobDraft);
    if (job) setSelectedJobId(job.id);
  };

  const handleAddRequirement = () => {
    const value = requirementInput.trim();
    if (!value) return;
    setJobDraft((draft) => ({ ...draft, requirements: [...draft.requirements, value] }));
    setRequirementInput('');
  };

  const handleRemoveRequirement = (index: number) => {
    setConfirmRequest({
      title: '删除任职要求',
      description: '确定删除这条任职要求吗？',
      confirmLabel: '删除条目',
      onConfirm: () => {
        setJobDraft((draft) => ({
          ...draft,
          requirements: draft.requirements.filter((_, itemIndex) => itemIndex !== index),
        }));
      },
    });
  };

  const handleDeleteAchievement = async () => {
    if (!selectedAchievement) return;

    const title = selectedAchievement.title || '未命名成果';
    const achievementId = selectedAchievement.id;
    setConfirmRequest({
      title: '删除成果',
      description: `确定删除成果「${title}」吗？相关文件索引会在没有其他引用时一并移除。`,
      confirmLabel: '删除成果',
      onConfirm: async () => {
        await deleteAchievement(achievementId);
        setSelectedAchievementId(null);
        await fetchFiles();
      },
    });
  };

  const handleDeleteMaterial = async () => {
    if (!selectedMaterial) return;

    const title = selectedMaterial.title || '未命名素材';
    const materialId = selectedMaterial.id;
    setConfirmRequest({
      title: '删除素材',
      description: `确定删除素材「${title}」吗？相关文件索引会在没有其他引用时一并移除。`,
      confirmLabel: '删除素材',
      onConfirm: async () => {
        await deleteMaterial(materialId);
        setSelectedMaterialId(null);
        await fetchFiles();
      },
    });
  };

  const handleDeleteJob = async () => {
    if (!selectedJob) return;

    const title = selectedJob.title || '未填写职位名称';
    const jobId = selectedJob.id;
    setConfirmRequest({
      title: '删除职位',
      description: `确定删除职位「${title}」吗？`,
      confirmLabel: '删除职位',
      onConfirm: async () => {
        await deleteJob(jobId);
        setSelectedJobId(null);
      },
    });
  };

  const handleConfirm = async () => {
    const action = confirmRequest?.onConfirm;
    setConfirmRequest(null);
    await action?.();
  };

  const handleAddTech = () => {
    const value = techInput.trim();
    if (!value || jobDraft.techStack.includes(value)) return;
    setJobDraft((draft) => ({ ...draft, techStack: [...draft.techStack, value] }));
    setTechInput('');
  };

  const materialFiles = files.filter((file) => materialDraft.fileIds.includes(file.id));
  const achievementFiles = files.filter((file) => achievementDraft.fileIds.includes(file.id));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 p-1 rounded-xl" style={{ background: theme.colors.background.tertiary }}>
          {[
            { id: 'achievements' as const, label: '成果库' },
            { id: 'materials' as const, label: '简历素材' },
            { id: 'jobs' as const, label: '求职看板' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: activeTab === tab.id ? theme.colors.primary[500] : 'transparent',
                color: activeTab === tab.id ? '#fff' : theme.colors.foreground.secondary,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <ActionButton onClick={handleCreateAchievement} label="新建成果" icon={<Trophy size={16} />} />
          <ActionButton onClick={handleCreateMaterial} label="新建素材" icon={<FileText size={16} />} />
          <button
            onClick={handleCreateJob}
            className="px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2"
            style={{ background: '#0fb9b1', color: '#fff' }}
          >
            <Plus size={16} />
            新建职位
          </button>
        </div>
      </div>

      {activeTab === 'achievements' && (
        <div className={careerSplitLayoutClass}>
          <ListPanel title="成果条目" subtitle={`${achievements.length} 条已沉淀成果`} style={cardStyle}>
            {achievements.length === 0 ? (
              <EmptyState label="暂无成果" hint="记录完成过的项目、论文、证书、比赛和实习。" />
            ) : (
              achievements.map((achievement) => (
                <button
                  key={achievement.id}
                  onClick={() => setSelectedAchievementId(achievement.id)}
                  className="w-full text-left rounded-xl p-4"
                  style={{
                    background:
                      selectedAchievement?.id === achievement.id
                        ? 'rgba(15, 185, 177, 0.08)'
                        : theme.colors.background.secondary,
                    border: `1px solid ${
                      selectedAchievement?.id === achievement.id ? '#0fb9b1' : theme.colors.border.default
                    }`,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-semibold truncate" style={{ color: theme.colors.foreground.primary }}>
                      {achievement.title}
                    </div>
                    <Badge>{achievementTypeLabels[achievement.type]}</Badge>
                  </div>
                  <div className="mt-2 text-xs line-clamp-2" style={{ color: theme.colors.foreground.tertiary }}>
                    {achievement.measurableResult || achievement.background || '尚未填写成果描述'}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {achievement.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag}>{tag}</Badge>
                    ))}
                  </div>
                </button>
              ))
            )}
          </ListPanel>

          <section className="rounded-xl p-6 space-y-5" style={cardStyle}>
            {!selectedAchievement && achievements.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <EmptyState label="选择或新建成果" hint="成果库保留原始经历和证明材料，后期可用于整理简历。" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-[1fr_160px_auto] gap-3">
                  <input
                    value={achievementDraft.title}
                    onChange={(event) => setAchievementDraft({ ...achievementDraft, title: event.target.value })}
                    className="px-4 py-3 rounded-lg text-lg font-semibold"
                    style={inputStyle}
                  />
                  <select
                    value={achievementDraft.type}
                    onChange={(event) =>
                      setAchievementDraft({ ...achievementDraft, type: event.target.value as AchievementType })
                    }
                    className="px-3 py-3 rounded-lg text-sm"
                    style={inputStyle}
                  >
                    {Object.entries(achievementTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleSaveAchievement}
                    className="px-4 py-3 rounded-lg text-sm font-medium inline-flex items-center gap-2"
                    style={{ background: '#0fb9b1', color: '#fff' }}
                  >
                    <Save size={16} />
                    保存成果
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    title="我的角色"
                    value={achievementDraft.role}
                    onChange={(value) => setAchievementDraft({ ...achievementDraft, role: value })}
                    placeholder="负责人 / 后端开发 / 第一作者..."
                  />
                  <TextField
                    title="技术栈"
                    value={achievementDraft.techStack}
                    onChange={(value) => setAchievementDraft({ ...achievementDraft, techStack: value })}
                    placeholder="Python, React, SQLite..."
                  />
                </div>

                <EditorBlock title="背景与目标">
                  <TextArea value={achievementDraft.background} onChange={(value) => setAchievementDraft({ ...achievementDraft, background: value })} />
                </EditorBlock>
                <EditorBlock title="难点与挑战">
                  <TextArea value={achievementDraft.difficulty} onChange={(value) => setAchievementDraft({ ...achievementDraft, difficulty: value })} />
                </EditorBlock>
                <EditorBlock title="解决方案">
                  <TextArea value={achievementDraft.solution} onChange={(value) => setAchievementDraft({ ...achievementDraft, solution: value })} />
                </EditorBlock>
                <EditorBlock title="可量化结果">
                  <TextArea
                    value={achievementDraft.measurableResult}
                    onChange={(value) => setAchievementDraft({ ...achievementDraft, measurableResult: value })}
                    placeholder="例如：提升性能 35%，完成 2 篇论文实验，获得校级奖项..."
                  />
                </EditorBlock>
                <EditorBlock title="标签">
                  <input
                    value={achievementTagsInput}
                    onChange={(event) => setAchievementTagsInput(event.target.value)}
                    placeholder="科研项目, 后端, 网络安全"
                    className="w-full px-4 py-3 rounded-lg text-sm"
                    style={inputStyle}
                  />
                </EditorBlock>
                <FileBlock files={achievementFiles} onImport={handleImportAchievementFiles} emptyText="可导入论文、证书、截图、项目文档或代码说明。" />
                {selectedAchievement && (
                  <button
                    onClick={handleDeleteAchievement}
                    className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2"
                    style={{ background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}
                  >
                    <Trash2 size={16} />
                    删除成果
                  </button>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {activeTab === 'materials' && (
        <div className={careerSplitLayoutClass}>
          <ListPanel title="素材库" subtitle="可直接放进简历的表达" style={cardStyle}>
            {materials.length === 0 ? (
              <EmptyState label="暂无素材" hint="把经历改写成简历语气，后续投递时直接取用。" />
            ) : (
              materials.map((material) => (
                <button
                  key={material.id}
                  onClick={() => setSelectedMaterialId(material.id)}
                  className="w-full text-left rounded-xl p-4"
                  style={{
                    background:
                      selectedMaterial?.id === material.id ? 'rgba(15, 185, 177, 0.08)' : theme.colors.background.secondary,
                    border: `1px solid ${selectedMaterial?.id === material.id ? '#0fb9b1' : theme.colors.border.default}`,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium truncate" style={{ color: theme.colors.foreground.primary }}>
                      {material.title}
                    </div>
                    <Badge>{materialTypeLabels[material.materialType]}</Badge>
                  </div>
                  <div className="mt-2 text-xs line-clamp-2" style={{ color: theme.colors.foreground.tertiary }}>
                    {material.summary || '尚未填写素材描述'}
                  </div>
                </button>
              ))
            )}
          </ListPanel>

          <section className="rounded-xl p-6 space-y-5" style={cardStyle}>
            {!selectedMaterial && materials.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <EmptyState label="选择或新建素材" hint="导入证书、论文、作品截图等文件，并记录可复用描述。" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-[1fr_160px_auto] gap-3">
                  <input value={materialDraft.title} onChange={(event) => setMaterialDraft({ ...materialDraft, title: event.target.value })} className="px-4 py-3 rounded-lg text-lg font-semibold" style={inputStyle} />
                  <select value={materialDraft.materialType} onChange={(event) => setMaterialDraft({ ...materialDraft, materialType: event.target.value as ResumeMaterial['materialType'] })} className="px-3 py-3 rounded-lg text-sm" style={inputStyle}>
                    {Object.entries(materialTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                  <button onClick={handleSaveMaterial} className="px-4 py-3 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: '#0fb9b1', color: '#fff' }}>
                    <Save size={16} />
                    保存素材
                  </button>
                </div>
                <EditorBlock title="简历描述">
                  <TextArea value={materialDraft.summary} onChange={(value) => setMaterialDraft({ ...materialDraft, summary: value })} />
                </EditorBlock>
                <EditorBlock title="结果与亮点">
                  <TextArea value={materialDraft.result} onChange={(value) => setMaterialDraft({ ...materialDraft, result: value })} />
                </EditorBlock>
                <EditorBlock title="标签">
                  <input value={materialTagsInput} onChange={(event) => setMaterialTagsInput(event.target.value)} placeholder="Python, 后端, 科研项目" className="w-full px-4 py-3 rounded-lg text-sm" style={inputStyle} />
                </EditorBlock>
                <FileBlock files={materialFiles} onImport={handleImportMaterialFiles} emptyText="可导入证书、论文、截图、作品集或证明材料。" />
                {selectedMaterial && (
                  <button onClick={handleDeleteMaterial} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>
                    <Trash2 size={16} />
                    删除素材
                  </button>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {activeTab === 'jobs' && (
        <div className={careerSplitLayoutClass}>
          <ListPanel title="职位池" subtitle={`${jobs.length} 个机会，按最近更新排序`} style={cardStyle}>
            {jobs.length === 0 ? (
              <EmptyState label="暂无职位" hint="点击新建职位，开始维护投递目标。" />
            ) : (
              jobs.map((job) => (
                <button
                  key={job.id}
                  onClick={() => setSelectedJobId(job.id)}
                  className="w-full text-left rounded-xl p-4 transition-all"
                  style={{
                    background: selectedJob?.id === job.id ? 'rgba(15, 185, 177, 0.08)' : theme.colors.background.secondary,
                    border: `1px solid ${selectedJob?.id === job.id ? '#0fb9b1' : theme.colors.border.default}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold truncate" style={{ color: selectedJob?.id === job.id ? '#079992' : theme.colors.foreground.primary }}>
                      {job.title || '未填写职位名称'}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[job.experience, job.education, ...job.techStack.slice(0, 2)].filter(Boolean).map((item) => (
                          <Badge key={item}>{item}</Badge>
                        ))}
                      </div>
                    </div>
                    <div className="text-lg font-semibold whitespace-nowrap" style={{ color: '#ff5b5b' }}>
                      {job.salary || '薪资'}
                    </div>
                  </div>
                  <div className="mt-4 pt-3 flex items-center justify-between border-t" style={{ borderColor: theme.colors.border.default }}>
                    <span className="inline-flex items-center gap-2 text-sm truncate" style={{ color: theme.colors.foreground.secondary }}>
                      <Building2 size={15} />
                      {job.company || '未填写公司'}
                    </span>
                    <span className="text-sm whitespace-nowrap" style={{ color: theme.colors.foreground.tertiary }}>
                      {job.location || '地点'}
                    </span>
                  </div>
                </button>
              ))
            )}
          </ListPanel>

          <section className="rounded-xl overflow-hidden" style={cardStyle}>
            {!selectedJob && jobs.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <EmptyState label="选择或新建职位" hint="右侧会显示职位详情、任职要求和技术栈。" />
              </div>
            ) : (
              <div className="p-7 space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-4">
                      <input value={jobDraft.title} onChange={(event) => setJobDraft({ ...jobDraft, title: event.target.value })} placeholder="职位名称" className="text-2xl font-bold bg-transparent outline-none min-w-0 flex-1" style={{ color: theme.colors.foreground.primary }} />
                      <input value={jobDraft.salary} onChange={(event) => setJobDraft({ ...jobDraft, salary: event.target.value })} placeholder="薪资" className="text-2xl font-bold bg-transparent outline-none w-32" style={{ color: '#ff5b5b' }} />
                    </div>
                    <div className="grid grid-cols-4 gap-3">
                      <MetaInput icon={<Building2 size={16} />} value={jobDraft.company} placeholder="公司" onChange={(value) => setJobDraft({ ...jobDraft, company: value })} />
                      <MetaInput icon={<MapPin size={16} />} value={jobDraft.location} placeholder="地点" onChange={(value) => setJobDraft({ ...jobDraft, location: value })} />
                      <MetaInput icon={<Briefcase size={16} />} value={jobDraft.experience} placeholder="经验" onChange={(value) => setJobDraft({ ...jobDraft, experience: value })} />
                      <MetaInput icon={<GraduationCap size={16} />} value={jobDraft.education} placeholder="学历" onChange={(value) => setJobDraft({ ...jobDraft, education: value })} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <button onClick={handleSaveJob} className="w-[104px] flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2" style={{ background: '#0fb9b1', color: '#fff' }}>
                      <Save size={16} />
                      保存
                    </button>
                    <button onClick={() => setJobDraft({ ...jobDraft, favorite: !jobDraft.favorite })} className="w-[104px] flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2" style={{ background: jobDraft.favorite ? 'rgba(15, 185, 177, 0.12)' : 'transparent', border: '1px solid #0fb9b1', color: '#0fb9b1' }}>
                      <Star size={16} fill={jobDraft.favorite ? 'currentColor' : 'none'} />
                      收藏
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {jobDraft.techStack.map((tech) => (
                    <span key={tech} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}>
                      {tech}
                      <button onClick={() => setJobDraft({ ...jobDraft, techStack: jobDraft.techStack.filter((item) => item !== tech) })} title="移除技术栈">
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg" style={inputStyle}>
                    <input value={techInput} onChange={(event) => setTechInput(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && handleAddTech()} placeholder="技术栈" className="bg-transparent outline-none text-sm w-20" />
                    <button onClick={handleAddTech} title="添加技术栈">
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-[1fr_220px] gap-5">
                  <div className="space-y-5">
                    <EditorBlock title="职位内容">
                      <TextArea value={jobDraft.jobContent} onChange={(value) => setJobDraft({ ...jobDraft, jobContent: value })} />
                    </EditorBlock>
                    <EditorBlock title="任职要求">
                      <div className="space-y-2">
                        {jobDraft.requirements.map((requirement, index) => (
                          <div key={`${requirement}-${index}`} className="flex items-start gap-2 rounded-lg px-3 py-2" style={{ background: theme.colors.background.tertiary }}>
                            <CheckCircle2 size={16} className="mt-1 flex-shrink-0" style={{ color: '#0fb9b1' }} />
                            <textarea value={requirement} onChange={(event) => {
                              const requirements = [...jobDraft.requirements];
                              requirements[index] = event.target.value;
                              setJobDraft({ ...jobDraft, requirements });
                            }} rows={2} className="flex-1 bg-transparent outline-none resize-none text-sm leading-6" style={{ color: theme.colors.foreground.primary }} />
                            <button onClick={() => handleRemoveRequirement(index)} className="p-1 rounded" title="删除要求" style={{ color: theme.colors.foreground.tertiary }}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        ))}
                        <div className="flex gap-2">
                          <input value={requirementInput} onChange={(event) => setRequirementInput(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && handleAddRequirement()} placeholder="添加一条任职要求" className="flex-1 px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                          <button onClick={handleAddRequirement} className="px-3 py-2 rounded-lg text-sm font-medium" style={{ background: '#0fb9b1', color: '#fff' }}>
                            添加条目
                          </button>
                        </div>
                      </div>
                    </EditorBlock>
                  </div>
                  <aside className="space-y-4">
                    <div className="rounded-xl p-4" style={{ background: theme.colors.background.tertiary }}>
                      <div className="text-xs font-medium mb-2" style={{ color: theme.colors.foreground.tertiary }}>投递阶段</div>
                      <select value={jobDraft.status} onChange={(event) => setJobDraft({ ...jobDraft, status: event.target.value as JobStatus })} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle}>
                        {Object.entries(jobStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </div>
                    <div className="rounded-xl p-4" style={{ background: theme.colors.background.tertiary }}>
                      <div className="text-xs font-medium mb-2" style={{ color: theme.colors.foreground.tertiary }}>岗位链接</div>
                      <div className="flex items-center gap-2">
                        <Link size={16} style={{ color: theme.colors.foreground.tertiary }} />
                        <input value={jobDraft.sourceUrl} onChange={(event) => setJobDraft({ ...jobDraft, sourceUrl: event.target.value })} placeholder="https://" className="min-w-0 flex-1 bg-transparent outline-none text-sm" style={{ color: theme.colors.foreground.primary }} />
                      </div>
                    </div>
                    <div className="rounded-xl p-4" style={{ background: theme.colors.background.tertiary }}>
                      <div className="text-xs font-medium mb-2" style={{ color: theme.colors.foreground.tertiary }}>复盘备注</div>
                      <textarea value={jobDraft.notes} onChange={(event) => setJobDraft({ ...jobDraft, notes: event.target.value })} rows={8} className="w-full bg-transparent outline-none resize-none text-sm leading-6" style={{ color: theme.colors.foreground.primary }} placeholder="记录沟通重点、匹配度、简历调整方向..." />
                    </div>
                    {selectedJob && (
                      <button onClick={handleDeleteJob} className="w-full px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2" style={{ background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>
                        <Trash2 size={16} />
                        删除职位
                      </button>
                    )}
                  </aside>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
      {confirmRequest && (
        <ConfirmDialog
          request={confirmRequest}
          onCancel={() => setConfirmRequest(null)}
          onConfirm={handleConfirm}
        />
      )}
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
      aria-labelledby="career-confirm-title"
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
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg p-2" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626' }}>
            <AlertTriangle size={18} />
          </div>
          <div className="min-w-0">
            <h3 id="career-confirm-title" className="text-base font-semibold">
              {request.title}
            </h3>
            <p className="mt-2 text-sm leading-6" style={{ color: theme.colors.foreground.secondary }}>
              {request.description}
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 min-w-[88px] rounded-lg px-4 text-sm font-medium"
            style={{
              background: theme.button.secondary.background,
              color: theme.button.secondary.text,
              border: `1px solid ${theme.button.secondary.border}`,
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
            {request.confirmLabel || '删除'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ActionButton({ onClick, label, icon }: { onClick: () => void; label: string; icon: ReactNode }) {
  const { theme } = useTheme();
  return (
    <button
      onClick={onClick}
      className="px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2"
      style={{
        background: theme.button.secondary.background,
        color: theme.button.secondary.text,
        border: `1px solid ${theme.button.secondary.border}`,
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function ListPanel({ title, subtitle, children, style }: { title: string; subtitle: string; children: ReactNode; style: React.CSSProperties }) {
  const { theme } = useTheme();
  return (
    <section className="rounded-xl overflow-hidden" style={style}>
      <div className="px-5 py-4 border-b" style={{ borderColor: theme.colors.border.default }}>
        <div className="text-sm font-semibold" style={{ color: theme.colors.foreground.primary }}>
          {title}
        </div>
        <div className="text-xs mt-1" style={{ color: theme.colors.foreground.tertiary }}>
          {subtitle}
        </div>
      </div>
      <div className="p-3 space-y-3 max-h-[720px] overflow-y-auto">{children}</div>
    </section>
  );
}

function MetaInput({
  icon,
  value,
  placeholder,
  onChange,
}: {
  icon: ReactNode;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const { theme } = useTheme();
  return (
    <label className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}>
      {icon}
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent outline-none text-sm"
        style={{ color: theme.colors.foreground.primary }}
      />
    </label>
  );
}

function TextField({ title, value, onChange, placeholder }: { title: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  const { theme } = useTheme();
  return (
    <label>
      <div className="text-sm font-medium mb-2" style={{ color: theme.colors.foreground.secondary }}>{title}</div>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="w-full px-4 py-3 rounded-lg text-sm" style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}`, color: theme.colors.foreground.primary }} />
    </label>
  );
}

function TextArea({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  const { theme } = useTheme();
  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      rows={5}
      className="w-full px-4 py-3 rounded-lg text-sm leading-7 resize-none"
      style={{
        background: theme.colors.background.tertiary,
        border: `1px solid ${theme.colors.border.default}`,
        color: theme.colors.foreground.primary,
      }}
    />
  );
}

function EditorBlock({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <section>
      <h3 className="text-base font-semibold mb-3" style={{ color: theme.colors.foreground.primary }}>
        {title}
      </h3>
      {children}
    </section>
  );
}

function FileBlock({ files, onImport, emptyText }: { files: Array<{ id: string; name: string; relativePath: string; size: number; extension: string }>; onImport: () => void; emptyText: string }) {
  const { theme } = useTheme();
  return (
    <EditorBlock title="相关材料">
      <div className="space-y-3">
        <button onClick={onImport} className="px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}>
          <Paperclip size={16} />
          导入相关文件
        </button>
        {files.length === 0 ? (
          <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>{emptyText}</div>
        ) : (
          <div className="grid gap-2">
            {files.map((file) => (
              <div key={file.id} className="flex items-center justify-between rounded-lg px-3 py-2" style={{ background: theme.colors.background.tertiary }}>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate" style={{ color: theme.colors.foreground.primary }}>{file.name}</div>
                  <div className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>{file.relativePath} · {formatFileSize(file.size)}</div>
                </div>
                <span className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>{file.extension.toUpperCase()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </EditorBlock>
  );
}

function Badge({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <span className="px-2 py-0.5 rounded text-xs" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}>
      {children}
    </span>
  );
}

function EmptyState({ label, hint }: { label: string; hint: string }) {
  const { theme } = useTheme();
  return (
    <div className="text-center py-12 px-4">
      <div className="text-sm font-medium mb-1" style={{ color: theme.colors.foreground.primary }}>
        {label}
      </div>
      <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>
        {hint}
      </div>
    </div>
  );
}
