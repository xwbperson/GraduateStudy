import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import Database from 'better-sqlite3';
import fs from 'fs';
import crypto from 'crypto';
import os from 'os';
import { execFileSync } from 'child_process';

let mainWindow: BrowserWindow | null = null;
let database: Database.Database | null = null;
let currentRootPath = '';
let preloadBootDetected = false;
let rendererBootDetected = false;
let rendererReloadAttempts = 0;
let rendererWatchdogTimer: NodeJS.Timeout | null = null;

const DB_FILE_NAME = 'graduate-os.db';
const CONFIG_PATH = path.join(app.getPath('userData'), 'config.json');
const DEFAULT_ROOT_PATH = 'D:\\GraduateOS-data';
const RENDERER_BOOT_TIMEOUT_MS = 8000;
const MAX_RENDERER_RELOAD_ATTEMPTS = 2;
const LOG_DIR = 'D:\\Project\\MIMO\\GraduateStudy\\log';
const LOG_FILE_PATH = path.join(
  LOG_DIR,
  `graduate-os-${new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 23)}.log`
);

function formatLogValue(value: unknown): string {
  if (value instanceof Error) return value.stack || value.message;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function writeLogLine(level: string, args: unknown[]): void {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const message = args.map(formatLogValue).join(' ');
    fs.appendFileSync(LOG_FILE_PATH, `[${new Date().toISOString()}] [${level}] ${message}\n`, 'utf-8');
  } catch {
    // Logging must never break database startup.
  }
}

function installFileLogging(): void {
  const originalConsole = {
    log: console.log.bind(console),
    info: console.info.bind(console),
    warn: console.warn.bind(console),
    error: console.error.bind(console),
  };

  (['log', 'info', 'warn', 'error'] as const).forEach((level) => {
    console[level] = (...args: unknown[]) => {
      originalConsole[level](...args);
      writeLogLine(level, args);
    };
  });

  process.on('uncaughtException', (error) => {
    console.error('Uncaught exception:', error);
  });
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled rejection:', reason);
  });

  console.info('Graduate OS main process starting.', { logFile: LOG_FILE_PATH });
}

installFileLogging();

const WORKSPACE_DIRS = [
  'data',
  'notes',
  'papers',
  'files',
  'projects',
  'experiments',
  'resumes',
  'certificates',
  'backups',
];

const TABLE_COLUMNS: Record<string, string[]> = {
  plans: [
    'id',
    'title',
    'type',
    'description',
    'startDate',
    'endDate',
    'progress',
    'status',
    'priority',
    'parentPlanId',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  tasks: [
    'id',
    'planId',
    'title',
    'description',
    'priority',
    'status',
    'deadline',
    'estimateMinutes',
    'completedAt',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  countdowns: [
    'id',
    'title',
    'description',
    'targetAt',
    'status',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  questions: [
    'id',
    'title',
    'content',
    'source',
    'tags',
    'status',
    'value',
    'relatedNoteId',
    'relatedPaperId',
    'relatedProjectId',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  inspirations: [
    'id',
    'title',
    'content',
    'source',
    'tags',
    'status',
    'relatedNoteId',
    'relatedPaperId',
    'relatedProjectId',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  notes: [
    'id',
    'title',
    'tags',
    'status',
    'progress',
    'filePath',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  file_items: [
    'id',
    'name',
    'extension',
    'mimeType',
    'category',
    'size',
    'hash',
    'relativePath',
    'originalPath',
    'source',
    'status',
    'tags',
    'version',
    'createdAt',
    'updatedAt',
    'deletedAt',
  ],
  papers: [
    'id',
    'title',
    'authors',
    'year',
    'venue',
    'doi',
    'url',
    'abstract',
    'citationKey',
    'paperType',
    'affiliations',
    'volume',
    'issue',
    'pageRange',
    'startPage',
    'endPage',
    'pageCount',
    'issn',
    'cnkiClassification',
    'sourceDatabase',
    'publisher',
    'editor',
    'isbn',
    'publishedMonth',
    'importNote',
    'keywords',
    'tags',
    'readStatus',
    'importance',
    'fileId',
    'translationFileId',
    'translationNoteId',
    'relatedNoteId',
    'citationBibtex',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  research_projects: [
    'id',
    'title',
    'direction',
    'background',
    'objective',
    'researchQuestion',
    'technicalRoute',
    'questionItems',
    'routeItems',
    'innovationPoints',
    'referenceTexts',
    'progress',
    'status',
    'currentStageNote',
    'supervisorFeedback',
    'startDate',
    'expectedEndDate',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  paper_progress_items: [
    'id',
    'projectId',
    'type',
    'customType',
    'title',
    'date',
    'versionName',
    'description',
    'status',
    'fileIds',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  experiments: [
    'id',
    'projectId',
    'title',
    'purpose',
    'environment',
    'datasetId',
    'codeRepo',
    'parameters',
    'resultSummary',
    'resultFiles',
    'status',
    'authorizationStatus',
    'experimentBoundary',
    'fileIds',
    'startTime',
    'endTime',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  weekly_reports: [
    'id',
    'title',
    'weekStart',
    'weekEnd',
    'description',
    'completedWork',
    'papersRead',
    'experimentProgress',
    'problems',
    'nextPlan',
    'supervisorFeedback',
    'relatedProjectId',
    'contentPath',
    'fileIds',
    'status',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  project_issues: [
    'id',
    'projectId',
    'title',
    'description',
    'source',
    'status',
    'resolution',
    'fileIds',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  achievements: [
    'id',
    'type',
    'title',
    'background',
    'techStack',
    'role',
    'difficulty',
    'solution',
    'measurableResult',
    'tags',
    'fileIds',
    'relatedProjectId',
    'relatedFileId',
    'resumeReady',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  resume_materials: [
    'id',
    'title',
    'materialType',
    'summary',
    'result',
    'tags',
    'fileIds',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  job_applications: [
    'id',
    'title',
    'company',
    'location',
    'salary',
    'experience',
    'education',
    'status',
    'jobContent',
    'requirements',
    'techStack',
    'sourceUrl',
    'notes',
    'favorite',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
  entity_relations: [
    'id',
    'sourceType',
    'sourceId',
    'targetType',
    'targetId',
    'relationType',
    'note',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'version',
  ],
};

const TABLE_NAMES = new Set(Object.keys(TABLE_COLUMNS));

function loadConfig(): string {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
      if (config.rootPath) {
        console.info('loadConfig: rootPath loaded.', { rootPath: config.rootPath });
        return config.rootPath;
      }
    }
  } catch (error) {
    console.error('Failed to load config:', error);
  }
  console.info('loadConfig: using default root path fallback.', { defaultRootPath: DEFAULT_ROOT_PATH });
  return fs.existsSync(DEFAULT_ROOT_PATH) ? DEFAULT_ROOT_PATH : '';
}

function saveConfig(rootPath: string): void {
  if (!rootPath) {
    console.warn('Refusing to save an empty workspace root path.');
    return;
  }

  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify({ rootPath }, null, 2));
  } catch (error) {
    console.error('Failed to save config:', error);
  }
}

function ensureWorkspaceDirs(rootPath: string): void {
  for (const dir of WORKSPACE_DIRS) {
    fs.mkdirSync(path.join(rootPath, dir), { recursive: true });
  }
}

function ensureCurrentRootPath(): string {
  if (currentRootPath) return currentRootPath;

  const loadedRootPath = loadConfig();
  if (!loadedRootPath) return '';

  currentRootPath = loadedRootPath;
  ensureWorkspaceDirs(currentRootPath);
  saveConfig(currentRootPath);
  console.info('ensureCurrentRootPath: root path initialized.', { rootPath: currentRootPath });
  return currentRootPath;
}

function getDataDir(): string {
  if (!ensureCurrentRootPath()) return '';
  const dataDir = path.join(currentRootPath, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  return dataDir;
}

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

function validateTableName(tableName: string): void {
  if (!TABLE_NAMES.has(tableName)) {
    throw new Error(`Invalid table name: ${tableName}`);
  }
}

function validateColumns(tableName: string, columns: string[]): void {
  const allowed = new Set(TABLE_COLUMNS[tableName]);
  const invalid = columns.filter((column) => !allowed.has(column));
  if (invalid.length > 0) {
    throw new Error(`Invalid column(s) for ${tableName}: ${invalid.join(', ')}`);
  }
}

function filterAllowedData(tableName: string, data: Record<string, any>): Record<string, any> {
  validateTableName(tableName);
  validateColumns(tableName, Object.keys(data));
  return data;
}

function sleepSync(ms: number): void {
  const buffer = new SharedArrayBuffer(4);
  Atomics.wait(new Int32Array(buffer), 0, 0, ms);
}

function closeDatabase(checkpointMode: 'PASSIVE' | 'TRUNCATE' = 'PASSIVE'): boolean {
  if (!database) return true;
  const db = database;
  database = null;
  console.info('closeDatabase: closing current database connection.');

  try {
    try {
      db.pragma(`wal_checkpoint(${checkpointMode})`);
    } catch (checkpointError) {
      console.warn('Database checkpoint skipped during close:', checkpointError);
    }
    db.close();
    console.info('closeDatabase: database connection closed.');
    return true;
  } catch (error) {
    console.error('Failed to close database:', error);
    return false;
  }
}

function getDatabase(): Database.Database | null {
  if (database) return database;

  const dataDir = getDataDir();
  if (!dataDir) return null;

  let openedDatabase: Database.Database | null = null;
  try {
    ensureWorkspaceDirs(currentRootPath);
    console.info('getDatabase: opening database.', { dbPath: path.join(dataDir, DB_FILE_NAME), rootPath: currentRootPath });
    openedDatabase = new Database(path.join(dataDir, DB_FILE_NAME));
    openedDatabase.pragma('journal_mode = WAL');
    openedDatabase.pragma('foreign_keys = ON');
    openedDatabase.pragma('busy_timeout = 5000');
    runMigrations(openedDatabase);
    try {
      indexExistingCareerFiles(openedDatabase);
    } catch (indexError) {
      console.error('Failed to index existing career files:', indexError);
    }
    database = openedDatabase;
    console.info('getDatabase: database ready.');
    return database;
  } catch (error) {
    console.error('Failed to init database:', error);
    if (openedDatabase) {
      try {
        openedDatabase.close();
      } catch (closeError) {
        console.error('Failed to close partially initialized database:', closeError);
      }
    }
    database = null;
    return null;
  }
}

function getDatabaseWithRetry(attempts = 8): Database.Database | null {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    console.info('getDatabaseWithRetry: attempt.', { attempt: attempt + 1, attempts });
    const db = getDatabase();
    if (db) return db;
    sleepSync(120 * (attempt + 1));
  }
  console.error('getDatabaseWithRetry: all attempts failed.', { attempts });
  return null;
}

function restartWorkspaceDatabase(): boolean {
  console.info('restartWorkspaceDatabase: start.');
  closeDatabase();

  const loadedRootPath = loadConfig();
  if (!loadedRootPath) {
    currentRootPath = '';
    console.error('restartWorkspaceDatabase: no root path available.');
    return false;
  }

  currentRootPath = loadedRootPath;
  ensureWorkspaceDirs(currentRootPath);
  saveConfig(currentRootPath);
  const db = getDatabaseWithRetry();
  const ready = Boolean(db);
  console.info('restartWorkspaceDatabase: complete.', { ready, rootPath: currentRootPath });
  return ready;
}

function clearRendererWatchdog(): void {
  if (!rendererWatchdogTimer) return;
  clearTimeout(rendererWatchdogTimer);
  rendererWatchdogTimer = null;
}

function markRendererBooted(source: string): void {
  if (!rendererBootDetected) {
    console.info('renderer boot detected.', { source });
  }
  rendererBootDetected = true;
  clearRendererWatchdog();
}

function scheduleRendererWatchdog(reason: string): void {
  clearRendererWatchdog();
  rendererWatchdogTimer = setTimeout(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (rendererBootDetected) return;

    console.error('renderer boot signal was not received.', {
      reason,
      preloadBootDetected,
      rendererReloadAttempts,
      url: mainWindow.webContents.getURL(),
    });

    if (rendererReloadAttempts >= MAX_RENDERER_RELOAD_ATTEMPTS) {
      console.error('renderer watchdog stopped after max reload attempts.', {
        rendererReloadAttempts,
      });
      return;
    }

    rendererReloadAttempts += 1;
    preloadBootDetected = false;
    console.warn('renderer watchdog reloading window.', { rendererReloadAttempts });
    mainWindow.webContents.reloadIgnoringCache();
    scheduleRendererWatchdog('watchdog-reload');
  }, RENDERER_BOOT_TIMEOUT_MS);
}

function runMigrations(db: Database.Database): void {
  console.info('runMigrations: start.');
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      appliedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT,
      startDate TEXT,
      endDate TEXT,
      progress INTEGER DEFAULT 0,
      status TEXT DEFAULT 'planned',
      priority INTEGER DEFAULT 0,
      parentPlanId TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      planId TEXT,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'todo',
      deadline TEXT,
      estimateMinutes INTEGER,
      completedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS countdowns (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      targetAt TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT,
      source TEXT,
      tags TEXT,
      status TEXT DEFAULT 'unsolved',
      value TEXT DEFAULT 'medium',
      relatedNoteId TEXT,
      relatedPaperId TEXT,
      relatedProjectId TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS inspirations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT,
      source TEXT,
      tags TEXT,
      status TEXT DEFAULT 'not_started',
      relatedNoteId TEXT,
      relatedPaperId TEXT,
      relatedProjectId TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      tags TEXT,
      status TEXT DEFAULT 'not_started',
      progress INTEGER DEFAULT 0,
      filePath TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS file_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      extension TEXT,
      mimeType TEXT,
      category TEXT,
      size INTEGER DEFAULT 0,
      hash TEXT,
      relativePath TEXT NOT NULL,
      originalPath TEXT,
      source TEXT DEFAULT 'manual',
      status TEXT DEFAULT 'inbox',
      tags TEXT,
      version INTEGER DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS papers (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      authors TEXT,
      year INTEGER,
      venue TEXT,
      doi TEXT,
      url TEXT,
      abstract TEXT,
      citationKey TEXT,
      paperType TEXT,
      affiliations TEXT,
      volume TEXT,
      issue TEXT,
      pageRange TEXT,
      startPage INTEGER,
      endPage INTEGER,
      pageCount INTEGER,
      issn TEXT,
      cnkiClassification TEXT,
      sourceDatabase TEXT,
      publisher TEXT,
      editor TEXT,
      isbn TEXT,
      publishedMonth TEXT,
      importNote TEXT,
      keywords TEXT,
      tags TEXT,
      readStatus TEXT DEFAULT 'unread',
      importance INTEGER DEFAULT 0,
      fileId TEXT,
      translationFileId TEXT,
      translationNoteId TEXT,
      relatedNoteId TEXT,
      citationBibtex TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS research_projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      direction TEXT,
      background TEXT,
      objective TEXT,
      researchQuestion TEXT,
      technicalRoute TEXT,
      questionItems TEXT,
      routeItems TEXT,
      innovationPoints TEXT,
      referenceTexts TEXT,
      progress INTEGER DEFAULT 0,
      status TEXT DEFAULT 'ideation',
      currentStageNote TEXT,
      supervisorFeedback TEXT,
      startDate TEXT,
      expectedEndDate TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS paper_progress_items (
      id TEXT PRIMARY KEY,
      projectId TEXT,
      type TEXT,
      customType TEXT,
      title TEXT NOT NULL,
      date TEXT,
      versionName TEXT,
      description TEXT,
      status TEXT DEFAULT 'draft',
      fileIds TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS experiments (
      id TEXT PRIMARY KEY,
      projectId TEXT,
      title TEXT NOT NULL,
      purpose TEXT,
      environment TEXT,
      datasetId TEXT,
      codeRepo TEXT,
      parameters TEXT,
      resultSummary TEXT,
      resultFiles TEXT,
      status TEXT DEFAULT 'planned',
      authorizationStatus TEXT,
      experimentBoundary TEXT,
      fileIds TEXT,
      startTime TEXT,
      endTime TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS weekly_reports (
      id TEXT PRIMARY KEY,
      title TEXT,
      weekStart TEXT,
      weekEnd TEXT,
      description TEXT,
      completedWork TEXT,
      papersRead TEXT,
      experimentProgress TEXT,
      problems TEXT,
      nextPlan TEXT,
      supervisorFeedback TEXT,
      relatedProjectId TEXT,
      contentPath TEXT,
      fileIds TEXT,
      status TEXT DEFAULT 'draft',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS project_issues (
      id TEXT PRIMARY KEY,
      projectId TEXT,
      title TEXT NOT NULL,
      description TEXT,
      source TEXT,
      status TEXT DEFAULT 'todo',
      resolution TEXT,
      fileIds TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      background TEXT,
      techStack TEXT,
      role TEXT,
      difficulty TEXT,
      solution TEXT,
      measurableResult TEXT,
      tags TEXT,
      fileIds TEXT,
      relatedProjectId TEXT,
      relatedFileId TEXT,
      resumeReady INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS resume_materials (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      materialType TEXT DEFAULT 'project',
      summary TEXT,
      result TEXT,
      tags TEXT,
      fileIds TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT,
      salary TEXT,
      experience TEXT,
      education TEXT,
      status TEXT DEFAULT 'saved',
      jobContent TEXT,
      requirements TEXT,
      techStack TEXT,
      sourceUrl TEXT,
      notes TEXT,
      favorite INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS entity_relations (
      id TEXT PRIMARY KEY,
      sourceType TEXT NOT NULL,
      sourceId TEXT NOT NULL,
      targetType TEXT NOT NULL,
      targetId TEXT NOT NULL,
      relationType TEXT NOT NULL,
      note TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_plan_id ON tasks(planId);
    CREATE INDEX IF NOT EXISTS idx_tasks_deadline ON tasks(deadline);
    CREATE INDEX IF NOT EXISTS idx_countdowns_target_at ON countdowns(targetAt);
    CREATE INDEX IF NOT EXISTS idx_notes_file_path ON notes(filePath);
    CREATE INDEX IF NOT EXISTS idx_file_items_status ON file_items(status);
    CREATE INDEX IF NOT EXISTS idx_file_items_hash ON file_items(hash);
    CREATE INDEX IF NOT EXISTS idx_job_applications_status ON job_applications(status);
    CREATE INDEX IF NOT EXISTS idx_entity_relations_source ON entity_relations(sourceType, sourceId);
    CREATE INDEX IF NOT EXISTS idx_entity_relations_target ON entity_relations(targetType, targetId);
  `);

  for (const [tableName, columns] of Object.entries(TABLE_COLUMNS)) {
    ensureColumns(db, tableName, columns);
  }

  db.prepare('INSERT OR IGNORE INTO schema_migrations (id, appliedAt) VALUES (?, ?)').run(
    '001_initial_single_database',
    new Date().toISOString()
  );
  console.info('runMigrations: complete.');
}

function ensureColumns(db: Database.Database, tableName: string, columns: string[]): void {
  const existing = new Set(
    db.prepare(`PRAGMA table_info(${quoteIdentifier(tableName)})`)
      .all()
      .map((row: any) => row.name)
  );

  for (const column of columns) {
    if (existing.has(column)) continue;
    console.info('ensureColumns: adding missing column.', { tableName, column });
    if (column === 'deletedAt') {
      db.prepare(`ALTER TABLE ${quoteIdentifier(tableName)} ADD COLUMN deletedAt TEXT`).run();
    } else if (column === 'version') {
      db.prepare(`ALTER TABLE ${quoteIdentifier(tableName)} ADD COLUMN version INTEGER DEFAULT 1`).run();
    } else if (['progress', 'priority', 'estimateMinutes', 'year', 'importance', 'size', 'resumeReady', 'favorite', 'startPage', 'endPage', 'pageCount'].includes(column)) {
      db.prepare(`ALTER TABLE ${quoteIdentifier(tableName)} ADD COLUMN ${quoteIdentifier(column)} INTEGER DEFAULT 0`).run();
    } else {
      db.prepare(`ALTER TABLE ${quoteIdentifier(tableName)} ADD COLUMN ${quoteIdentifier(column)} TEXT`).run();
    }
  }
}

function insertRow(
  db: Database.Database,
  tableName: string,
  data: Record<string, any>,
  mode: 'INSERT' | 'INSERT OR IGNORE' = 'INSERT'
) {
  validateTableName(tableName);
  const allowedData = filterAllowedData(tableName, data);
  const keys = Object.keys(allowedData);
  const values = Object.values(allowedData);
  const sql = `${mode} INTO ${quoteIdentifier(tableName)} (${keys
    .map(quoteIdentifier)
    .join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
  db.prepare(sql).run(...values);
}

function resolveWorkspacePath(filePath: string): string | null {
  if (!currentRootPath || !filePath) return null;

  const resolvedPath = path.isAbsolute(filePath)
    ? path.normalize(filePath)
    : path.resolve(currentRootPath, filePath);
  const root = path.resolve(currentRootPath);

  if (resolvedPath !== root && !resolvedPath.startsWith(root + path.sep)) {
    return null;
  }

  return resolvedPath;
}

function copyDirectoryRecursive(sourceDir: string, targetDir: string): void {
  if (!fs.existsSync(sourceDir)) return;
  fs.mkdirSync(targetDir, { recursive: true });

  for (const item of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const sourcePath = path.join(sourceDir, item.name);
    const targetPath = path.join(targetDir, item.name);
    if (item.isDirectory()) {
      copyDirectoryRecursive(sourcePath, targetPath);
    } else if (item.isFile()) {
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

function copyWorkspaceSnapshot(sourceDir: string, targetDir: string): void {
  if (!fs.existsSync(sourceDir)) return;
  fs.mkdirSync(targetDir, { recursive: true });

  for (const item of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    if (item.name === 'backups') continue;
    const sourcePath = path.join(sourceDir, item.name);
    const targetPath = path.join(targetDir, item.name);
    if (item.isDirectory()) {
      copyDirectoryRecursive(sourcePath, targetPath);
    } else if (item.isFile()) {
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

function isDirectoryEmpty(dirPath: string): boolean {
  return !fs.existsSync(dirPath) || fs.readdirSync(dirPath).length === 0;
}

function isSameOrChildPath(parentPath: string, candidatePath: string): boolean {
  const parent = path.resolve(parentPath);
  const candidate = path.resolve(candidatePath);
  return candidate === parent || candidate.startsWith(parent + path.sep);
}

function formatTimestampForFile(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('');
}

function runPowerShellScript(script: string, args: string[]): void {
  const scriptPath = path.join(os.tmpdir(), `graduate-os-${crypto.randomUUID()}.ps1`);
  fs.writeFileSync(scriptPath, script, 'utf-8');
  try {
    execFileSync(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, ...args],
      { stdio: 'pipe', windowsHide: true }
    );
  } finally {
    fs.rmSync(scriptPath, { force: true });
  }
}

function compressDirectoryToZip(sourceDir: string, targetZip: string): void {
  runPowerShellScript(
    `
param([string]$SourceDir, [string]$TargetZip)
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path -LiteralPath $TargetZip) {
  Remove-Item -LiteralPath $TargetZip -Force
}
[System.IO.Compression.ZipFile]::CreateFromDirectory($SourceDir, $TargetZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
`,
    [sourceDir, targetZip]
  );
}

function extractZipToDirectory(zipPath: string, targetDir: string): void {
  runPowerShellScript(
    `
param([string]$ZipPath, [string]$TargetDir)
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::ExtractToDirectory($ZipPath, $TargetDir)
`,
    [zipPath, targetDir]
  );
}

function hashFile(filePath: string): string {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function uniqueWorkspaceFilePath(targetDir: string, originalName: string): string {
  const parsed = path.parse(originalName);
  const safeBase = parsed.name.replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '_') || 'file';
  const safeExt = parsed.ext.replace(/[<>:"/\\|?*]/g, '');
  let candidate = path.join(targetDir, `${safeBase}${safeExt}`);
  let index = 1;

  while (fs.existsSync(candidate)) {
    candidate = path.join(targetDir, `${safeBase}-${index}${safeExt}`);
    index += 1;
  }

  return candidate;
}

function getFileCategory(extension: string): string {
  const categories: Record<string, string[]> = {
    document: ['pdf', 'doc', 'docx', 'txt', 'md', 'rtf', 'odt'],
    spreadsheet: ['xls', 'xlsx', 'csv', 'ods'],
    presentation: ['ppt', 'pptx', 'odp'],
    image: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'],
    video: ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv'],
    audio: ['mp3', 'wav', 'flac', 'aac', 'ogg'],
    archive: ['zip', 'rar', '7z', 'tar', 'gz'],
    code: ['js', 'ts', 'tsx', 'py', 'java', 'cpp', 'c', 'h', 'css', 'html'],
    data: ['json', 'xml', 'yaml', 'yml', 'sql', 'db', 'sqlite', 'csv'],
  };

  const normalized = extension.toLowerCase();
  for (const [category, extensions] of Object.entries(categories)) {
    if (extensions.includes(normalized)) return category;
  }
  return 'other';
}

function buildFilePayload(
  targetPath: string,
  originalPath: string,
  source: 'manual' | 'drag_drop',
  status: 'inbox' | 'archived' | 'linked',
  category?: string,
  tags: string[] = []
) {
  const stats = fs.statSync(targetPath);
  const relativePath = path.relative(currentRootPath, targetPath).replace(/\\/g, '/');
  const extension = path.extname(targetPath).slice(1).toLowerCase();

  return {
    name: path.basename(targetPath),
    extension,
    mimeType: '',
    category: category || getFileCategory(extension),
    size: stats.size,
    hash: hashFile(targetPath),
    relativePath,
    originalPath,
    source,
    status,
    tags,
  };
}

function copyFilesToInbox(filePaths: string[], source: 'manual' | 'drag_drop') {
  if (!currentRootPath) return [];

  const targetDir = path.join(currentRootPath, 'files', 'inbox');
  fs.mkdirSync(targetDir, { recursive: true });

  return filePaths
    .filter((sourcePath) => {
      try {
        return path.isAbsolute(sourcePath) && fs.existsSync(sourcePath) && fs.statSync(sourcePath).isFile();
      } catch {
        return false;
      }
    })
    .map((sourcePath) => {
      const targetPath = uniqueWorkspaceFilePath(targetDir, path.basename(sourcePath));
      fs.copyFileSync(sourcePath, targetPath);
      return buildFilePayload(targetPath, sourcePath, source, 'inbox', undefined, ['未分类']);
    });
}

function indexExistingCareerFiles(db: Database.Database): void {
  if (!currentRootPath) return;

  for (const target of ['achievement', 'resume'] as const) {
    const targetDir = path.join(currentRootPath, 'files', target);
    if (!fs.existsSync(targetDir)) continue;

    const stack = [targetDir];
    while (stack.length > 0) {
      const currentDir = stack.pop()!;
      for (const item of fs.readdirSync(currentDir, { withFileTypes: true })) {
        const absolutePath = path.join(currentDir, item.name);
        if (item.isDirectory()) {
          stack.push(absolutePath);
          continue;
        }
        if (!item.isFile()) continue;

        const relativePath = path.relative(currentRootPath, absolutePath).replace(/\\/g, '/');
        const existing = db.prepare('SELECT id FROM file_items WHERE relativePath = ?').get(relativePath);
        if (existing) continue;

        const stats = fs.statSync(absolutePath);
        const extension = path.extname(absolutePath).slice(1).toLowerCase();
        insertRow(db, 'file_items', {
          id: crypto.randomUUID(),
          name: path.basename(absolutePath),
          extension,
          mimeType: '',
          category: extension || 'file',
          size: stats.size,
          hash: hashFile(absolutePath),
          relativePath,
          originalPath: '',
          source: 'manual',
          status: 'linked',
          tags: JSON.stringify([target === 'achievement' ? '成果材料' : '简历素材']),
          version: 1,
          createdAt: new Date(stats.birthtime).toISOString(),
          updatedAt: new Date(stats.mtime).toISOString(),
          deletedAt: null,
        });
      }
    }
  }
}

function migrateWorkspace(oldPath: string, newPath: string): void {
  if (!oldPath || !newPath || oldPath === newPath) return;
  ensureWorkspaceDirs(newPath);

  for (const dir of WORKSPACE_DIRS) {
    copyDirectoryRecursive(path.join(oldPath, dir), path.join(newPath, dir));
  }
}

type BackupOperationResult = {
  success: boolean;
  canceled?: boolean;
  backupPath?: string;
  restoredPath?: string;
  message: string;
};

async function createWorkspaceBackup(): Promise<BackupOperationResult> {
  const rootPath = ensureCurrentRootPath();
  if (!rootPath) {
    return { success: false, message: '项目根目录未设置，无法创建备份。' };
  }

  ensureWorkspaceDirs(rootPath);
  const backupDir = path.join(rootPath, 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const defaultPath = path.join(backupDir, `graduate-os-backup-${formatTimestampForFile()}.zip`);
  const saveResult = await dialog.showSaveDialog(mainWindow ?? undefined, {
    title: '创建完整备份',
    defaultPath,
    filters: [{ name: 'Graduate OS 备份包', extensions: ['zip'] }],
  });

  if (saveResult.canceled || !saveResult.filePath) {
    return { success: false, canceled: true, message: '已取消备份。' };
  }

  const backupPath = saveResult.filePath.endsWith('.zip') ? saveResult.filePath : `${saveResult.filePath}.zip`;
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'graduate-os-backup-'));
  const snapshotDir = path.join(tempRoot, 'workspace');
  let shouldReopenDatabase = false;

  try {
    if (database) {
      shouldReopenDatabase = true;
      closeDatabase('TRUNCATE');
    }

    copyWorkspaceSnapshot(rootPath, snapshotDir);
    fs.writeFileSync(
      path.join(snapshotDir, 'graduate-os-backup.json'),
      JSON.stringify(
        {
          app: 'Graduate OS',
          backupVersion: 1,
          createdAt: new Date().toISOString(),
          sourceRootPath: rootPath,
          excludedDirectories: ['backups'],
        },
        null,
        2
      ),
      'utf-8'
    );
    compressDirectoryToZip(snapshotDir, backupPath);
    return { success: true, backupPath, message: '备份已创建。' };
  } catch (error) {
    console.error('Failed to create workspace backup:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : '创建备份失败。',
    };
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
    if (shouldReopenDatabase) getDatabaseWithRetry();
  }
}

async function restoreWorkspaceBackup(): Promise<BackupOperationResult> {
  const openResult = await dialog.showOpenDialog(mainWindow ?? undefined, {
    title: '选择备份包',
    properties: ['openFile'],
    filters: [{ name: 'Graduate OS 备份包', extensions: ['zip'] }],
  });

  if (openResult.canceled || openResult.filePaths.length === 0) {
    return { success: false, canceled: true, message: '已取消恢复。' };
  }

  const targetResult = await dialog.showOpenDialog(mainWindow ?? undefined, {
    title: '选择恢复文件夹',
    properties: ['openDirectory', 'createDirectory'],
    buttonLabel: '选择恢复文件夹',
  });

  if (targetResult.canceled || targetResult.filePaths.length === 0) {
    return { success: false, canceled: true, message: '已取消恢复。' };
  }

  const backupPath = openResult.filePaths[0];
  const selectedTarget = targetResult.filePaths[0];
  const currentRoot = ensureCurrentRootPath();

  if (currentRoot && isSameOrChildPath(currentRoot, selectedTarget)) {
    return { success: false, message: '恢复位置不能在当前项目根目录内，请选择外部目录。' };
  }

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'graduate-os-restore-'));
  const extractDir = path.join(tempRoot, 'extracted');
  const timestamp = formatTimestampForFile();
  const targetRoot = isDirectoryEmpty(selectedTarget)
    ? selectedTarget
    : path.join(selectedTarget, `GraduateOS-restored-${timestamp}`);

  try {
    fs.mkdirSync(extractDir, { recursive: true });
    extractZipToDirectory(backupPath, extractDir);

    const manifestPath = path.join(extractDir, 'graduate-os-backup.json');
    const databasePath = path.join(extractDir, 'data', DB_FILE_NAME);
    if (!fs.existsSync(manifestPath) || !fs.existsSync(databasePath)) {
      return { success: false, message: '备份包格式不正确，未找到备份清单或主数据库。' };
    }

    if (fs.existsSync(targetRoot) && !isDirectoryEmpty(targetRoot)) {
      return { success: false, message: '恢复目标目录非空，请选择空目录或上级目录。' };
    }

    fs.mkdirSync(targetRoot, { recursive: true });
    copyDirectoryRecursive(extractDir, targetRoot);
    closeDatabase('TRUNCATE');
    currentRootPath = targetRoot;
    ensureWorkspaceDirs(currentRootPath);
    saveConfig(currentRootPath);
    const db = getDatabaseWithRetry();
    if (!db) {
      return { success: false, backupPath, restoredPath: targetRoot, message: '备份已恢复，但数据库未能打开。' };
    }

    return { success: true, backupPath, restoredPath: targetRoot, message: '备份已恢复并切换到恢复目录。' };
  } catch (error) {
    console.error('Failed to restore workspace backup:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : '恢复备份失败。',
    };
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

function registerIpcHandlers() {
  ipcMain.on('app:preloadReady', () => {
    preloadBootDetected = true;
    console.info('preload boot detected.');
  });

  ipcMain.on('app:rendererLog', (_event, level: 'info' | 'warn' | 'error', message: string, meta?: unknown) => {
    const safeLevel = ['info', 'warn', 'error'].includes(level) ? level : 'info';
    markRendererBooted('renderer-log');
    console[safeLevel](`[renderer] ${message}`, meta ?? '');
  });

  ipcMain.handle('backup:create', async () => {
    console.info('ipc backup:create called.');
    return createWorkspaceBackup();
  });

  ipcMain.handle('backup:restore', async () => {
    console.info('ipc backup:restore called.');
    return restoreWorkspaceBackup();
  });

  ipcMain.handle('db:setRootPath', (_event, newPath: string, migrate = true) => {
    console.info('ipc db:setRootPath called.', { newPath, migrate });
    if (!newPath || !newPath.trim()) {
      console.warn('Ignoring empty workspace root path update.');
      return false;
    }

    newPath = newPath.trim();
    if (newPath === currentRootPath) {
      ensureWorkspaceDirs(currentRootPath);
      saveConfig(currentRootPath);
      return Boolean(getDatabaseWithRetry());
    }

    const oldPath = currentRootPath;
    closeDatabase();

    if (migrate && oldPath && newPath) {
      migrateWorkspace(oldPath, newPath);
    }

    currentRootPath = newPath;
    if (currentRootPath) ensureWorkspaceDirs(currentRootPath);
    saveConfig(newPath);
    const db = getDatabaseWithRetry();

    return Boolean(db);
  });

  ipcMain.handle('db:getRootPath', () => {
    console.info('ipc db:getRootPath called.');
    return ensureCurrentRootPath();
  });

  ipcMain.handle('db:ensureReady', () => {
    console.info('ipc db:ensureReady called.');
    try {
      const rootPath = ensureCurrentRootPath();
      if (!rootPath) return false;
      ensureWorkspaceDirs(rootPath);
      return Boolean(getDatabaseWithRetry());
    } catch (error) {
      console.error('Failed to ensure database ready:', error);
      return false;
    }
  });

  ipcMain.handle('db:restartWorkspace', () => {
    console.info('ipc db:restartWorkspace called.');
    try {
      return restartWorkspaceDatabase();
    } catch (error) {
      console.error('Failed to restart workspace database:', error);
      return false;
    }
  });

  ipcMain.handle('db:reloadRootPath', () => {
    console.info('ipc db:reloadRootPath called.');
    try {
      const rootPath = ensureCurrentRootPath();
      if (!rootPath) return false;

      closeDatabase();
      ensureWorkspaceDirs(rootPath);
      const db = getDatabaseWithRetry();
      return Boolean(db);
    } catch (error) {
      console.error('Failed to reload database root path:', error);
      return false;
    }
  });

  ipcMain.handle('db:query', (_event, tableName: string, conditions?: Record<string, any>) => {
    console.info('ipc db:query called.', { tableName, conditions: conditions ? Object.keys(conditions) : [] });
    try {
      validateTableName(tableName);
      const db = getDatabase();
      if (!db) return [];

      let sql = `SELECT * FROM ${quoteIdentifier(tableName)} WHERE deletedAt IS NULL`;
      const params: any[] = [];

      if (conditions && Object.keys(conditions).length > 0) {
        validateColumns(tableName, Object.keys(conditions));
        const whereClauses = Object.entries(conditions).map(([key, value]) => {
          params.push(value);
          return `${quoteIdentifier(key)} = ?`;
        });
        sql += ` AND ${whereClauses.join(' AND ')}`;
      }

      sql += ` ORDER BY createdAt DESC`;
      const rows = db.prepare(sql).all(...params);
      console.info('ipc db:query complete.', { tableName, rowCount: rows.length });
      return rows;
    } catch (error) {
      console.error('Query error:', error);
      throw error;
    }
  });

  ipcMain.handle('db:get', (_event, tableName: string, id: string) => {
    console.info('ipc db:get called.', { tableName, id });
    try {
      validateTableName(tableName);
      const db = getDatabase();
      if (!db) return null;
      return db
        .prepare(`SELECT * FROM ${quoteIdentifier(tableName)} WHERE id = ? AND deletedAt IS NULL`)
        .get(id);
    } catch (error) {
      console.error('Get error:', error);
      throw error;
    }
  });

  ipcMain.handle('db:insert', (_event, tableName: string, data: Record<string, any>) => {
    console.info('ipc db:insert called.', { tableName, id: data?.id });
    try {
      const db = getDatabase();
      if (!db) throw new Error('Database not initialized');
      insertRow(db, tableName, data);
      console.info('ipc db:insert complete.', { tableName, id: data?.id });
      return data;
    } catch (error) {
      console.error('Insert error:', error);
      throw error;
    }
  });

  ipcMain.handle('db:update', (_event, tableName: string, id: string, data: Record<string, any>) => {
    console.info('ipc db:update called.', { tableName, id, columns: Object.keys(data || {}) });
    try {
      validateTableName(tableName);
      const db = getDatabase();
      if (!db) throw new Error('Database not initialized');

      const allowedData = filterAllowedData(tableName, data);
      const keys = Object.keys(allowedData);
      const values = Object.values(allowedData);
      const setClauses = keys.map((key) => `${quoteIdentifier(key)} = ?`).join(', ');
      db.prepare(`UPDATE ${quoteIdentifier(tableName)} SET ${setClauses} WHERE id = ?`).run(...values, id);
      return { id, ...allowedData };
    } catch (error) {
      console.error('Update error:', error);
      throw error;
    }
  });

  ipcMain.handle('db:delete', (_event, tableName: string, id: string) => {
    console.info('ipc db:delete called.', { tableName, id });
    try {
      validateTableName(tableName);
      const db = getDatabase();
      if (!db) throw new Error('Database not initialized');
      db.prepare(`UPDATE ${quoteIdentifier(tableName)} SET deletedAt = ?, updatedAt = ? WHERE id = ?`).run(
        new Date().toISOString(),
        new Date().toISOString(),
        id
      );
      return true;
    } catch (error) {
      console.error('Delete error:', error);
      throw error;
    }
  });

  ipcMain.handle('notes:getDir', () => 'notes');

  ipcMain.handle('notes:readFile', (_event, filePath: string) => {
    try {
      const resolvedPath = resolveWorkspacePath(filePath);
      if (!resolvedPath || !fs.existsSync(resolvedPath)) return '';
      return fs.readFileSync(resolvedPath, 'utf-8');
    } catch (error) {
      console.error('Read note file error:', error);
      return '';
    }
  });

  ipcMain.handle('notes:writeFile', (_event, filePath: string, content: string) => {
    try {
      const resolvedPath = resolveWorkspacePath(filePath);
      if (!resolvedPath) return false;
      fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
      fs.writeFileSync(resolvedPath, content, 'utf-8');
      return true;
    } catch (error) {
      console.error('Write note file error:', error);
      return false;
    }
  });

  ipcMain.handle('notes:deleteFile', (_event, filePath: string) => {
    try {
      const resolvedPath = resolveWorkspacePath(filePath);
      if (resolvedPath && fs.existsSync(resolvedPath)) {
        const trashDir = path.join(currentRootPath, 'notes', '.trash');
        fs.mkdirSync(trashDir, { recursive: true });
        const trashedName = `${Date.now()}-${path.basename(resolvedPath)}`;
        fs.renameSync(resolvedPath, path.join(trashDir, trashedName));
      }
      return true;
    } catch (error) {
      console.error('Delete note file error:', error);
      return false;
    }
  });

  ipcMain.handle('files:importAssetFiles', async () => {
    if (!mainWindow || !currentRootPath) return [];

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      title: '选择要放入未分类资产箱的文件',
      buttonLabel: '导入资产箱',
    });
    if (result.canceled || result.filePaths.length === 0) return [];

    return copyFilesToInbox(result.filePaths, 'manual');
  });

  ipcMain.handle('files:copyDroppedAssetFiles', async (_event, filePaths: string[]) => {
    if (!Array.isArray(filePaths) || !currentRootPath) return [];
    return copyFilesToInbox(filePaths, 'drag_drop');
  });

  ipcMain.handle('files:archiveAssetFile', async (_event, relativePath: string, category: string) => {
    if (!currentRootPath || !relativePath || !category) return null;

    const sourcePath = resolveWorkspacePath(relativePath);
    if (!sourcePath || !fs.existsSync(sourcePath) || !fs.statSync(sourcePath).isFile()) return null;

    const safeCategory = category.replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '_') || 'other';
    const targetDir = path.join(currentRootPath, 'files', 'archive', safeCategory);
    fs.mkdirSync(targetDir, { recursive: true });

    const targetPath = uniqueWorkspaceFilePath(targetDir, path.basename(sourcePath));
    fs.renameSync(sourcePath, targetPath);
    return buildFilePayload(targetPath, '', 'manual', 'archived', safeCategory, [safeCategory]);
  });

  ipcMain.handle('files:importCareerFiles', async (_event, target: 'achievement' | 'resume' = 'resume') => {
    if (!mainWindow || !currentRootPath) return [];

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      title: target === 'achievement' ? '选择成果相关材料' : '选择简历素材相关文件',
      buttonLabel: '导入文件',
    });
    if (result.canceled || result.filePaths.length === 0) return [];

    const targetDir = path.join(currentRootPath, 'files', target);
    fs.mkdirSync(targetDir, { recursive: true });

    return result.filePaths.map((sourcePath) => {
      const targetPath = uniqueWorkspaceFilePath(targetDir, path.basename(sourcePath));
      fs.copyFileSync(sourcePath, targetPath);
      const stats = fs.statSync(targetPath);
      const relativePath = path.relative(currentRootPath, targetPath).replace(/\\/g, '/');
      const extension = path.extname(targetPath).slice(1).toLowerCase();

      return {
        name: path.basename(targetPath),
        extension,
        mimeType: '',
        category: extension,
        size: stats.size,
        hash: hashFile(targetPath),
        relativePath,
        originalPath: sourcePath,
        source: 'manual',
        status: 'linked',
        tags: [target === 'achievement' ? '成果材料' : '简历素材'],
      };
    });
  });

  ipcMain.handle('files:importPaperFiles', async (_event, target: 'original' | 'translation' = 'original') => {
    if (!mainWindow || !currentRootPath) return [];

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      title: target === 'original' ? '选择论文原文文件' : '选择论文翻译文件',
      buttonLabel: '导入文件',
    });
    if (result.canceled || result.filePaths.length === 0) return [];

    const targetDir = path.join(currentRootPath, 'papers', target === 'original' ? 'originals' : 'translations');
    fs.mkdirSync(targetDir, { recursive: true });

    return result.filePaths.map((sourcePath) => {
      const targetPath = uniqueWorkspaceFilePath(targetDir, path.basename(sourcePath));
      fs.copyFileSync(sourcePath, targetPath);
      const stats = fs.statSync(targetPath);
      const relativePath = path.relative(currentRootPath, targetPath).replace(/\\/g, '/');
      const extension = path.extname(targetPath).slice(1).toLowerCase();

      return {
        name: path.basename(targetPath),
        extension,
        mimeType: '',
        category: 'paper',
        size: stats.size,
        hash: hashFile(targetPath),
        relativePath,
        originalPath: sourcePath,
        source: 'manual',
        status: 'linked',
        tags: [target === 'original' ? '论文原文' : '论文翻译'],
      };
    });
  });

  ipcMain.handle(
    'files:importResearchFiles',
    async (_event, target: 'project' | 'paper_progress' | 'experiment' | 'weekly' | 'issue' = 'project') => {
      if (!mainWindow || !currentRootPath) return [];

      const targetLabels: Record<typeof target, string> = {
        project: '课题附件',
        paper_progress: '论文进度附件',
        experiment: '实验附件',
        weekly: '周报附件',
        issue: '问题附件',
      };

      const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile', 'multiSelections'],
        title: `选择${targetLabels[target]}`,
        buttonLabel: '导入文件',
      });
      if (result.canceled || result.filePaths.length === 0) return [];

      const targetDir = path.join(currentRootPath, 'projects', 'research', target);
      fs.mkdirSync(targetDir, { recursive: true });

      return result.filePaths.map((sourcePath) => {
        const targetPath = uniqueWorkspaceFilePath(targetDir, path.basename(sourcePath));
        fs.copyFileSync(sourcePath, targetPath);
        const stats = fs.statSync(targetPath);
        const relativePath = path.relative(currentRootPath, targetPath).replace(/\\/g, '/');
        const extension = path.extname(targetPath).slice(1).toLowerCase();

        return {
          name: path.basename(targetPath),
          extension,
          mimeType: '',
          category: 'research',
          size: stats.size,
          hash: hashFile(targetPath),
          relativePath,
          originalPath: sourcePath,
          source: 'manual',
          status: 'linked',
          tags: [targetLabels[target]],
        };
      });
    }
  );

  ipcMain.handle('select-directory', async () => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: '选择工作区根目录',
      buttonLabel: '选择文件夹',
    });
    return result.canceled || result.filePaths.length === 0 ? null : result.filePaths[0];
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForPreloadFile(preloadPath: string): Promise<void> {
  if (!process.env.VITE_DEV_SERVER_URL) return;

  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (fs.existsSync(preloadPath)) return;
    await sleep(100);
  }

  console.warn(`Preload file was not ready before window creation: ${preloadPath}`);
}

function getPreloadPath(): string {
  const preloadCjsPath = path.join(app.getAppPath(), 'dist-electron', 'preload.cjs');
  const legacyPreloadPath = path.join(app.getAppPath(), 'dist-electron', 'preload.js');

  if (fs.existsSync(preloadCjsPath)) return preloadCjsPath;
  if (!process.env.VITE_DEV_SERVER_URL && fs.existsSync(legacyPreloadPath)) return legacyPreloadPath;
  return preloadCjsPath;
}

async function createWindow() {
  console.info('createWindow: start.');
  preloadBootDetected = false;
  rendererBootDetected = false;
  rendererReloadAttempts = 0;
  clearRendererWatchdog();

  const preloadPath = getPreloadPath();
  await waitForPreloadFile(preloadPath);

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.on('did-start-loading', () => {
    console.info('webContents: did-start-loading.', { url: mainWindow?.webContents.getURL() });
  });

  mainWindow.webContents.on('dom-ready', () => {
    console.info('webContents: dom-ready.', { url: mainWindow?.webContents.getURL() });
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.info('webContents: did-finish-load.', { url: mainWindow?.webContents.getURL() });
    scheduleRendererWatchdog('did-finish-load');
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error('webContents: did-fail-load.', { errorCode, errorDescription, validatedURL });
  });

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('webContents: render-process-gone.', details);
  });

  mainWindow.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error('webContents: preload-error.', { preloadPath, error });
  });

  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    const logLevel = level >= 2 ? 'error' : level === 1 ? 'warn' : 'info';
    console[logLevel]('[renderer-console]', { message, line, sourceId, level });
  });

  mainWindow.on('unresponsive', () => {
    console.error('mainWindow: unresponsive.');
  });

  mainWindow.on('responsive', () => {
    console.info('mainWindow: responsive.');
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    const devUrl = new URL(process.env.VITE_DEV_SERVER_URL);
    devUrl.searchParams.set('desktop', '1');
    mainWindow.loadURL(devUrl.toString());
  } else {
    mainWindow.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'), {
      query: { desktop: '1' },
    });
  }
  scheduleRendererWatchdog('createWindow-load');

  mainWindow.on('closed', () => {
    console.info('mainWindow: closed.');
    clearRendererWatchdog();
    mainWindow = null;
  });
  console.info('createWindow: complete.');
}

registerIpcHandlers();
currentRootPath = loadConfig();
if (currentRootPath) {
  ensureWorkspaceDirs(currentRootPath);
  saveConfig(currentRootPath);
}

app.whenReady().then(() => {
  console.info('app.whenReady: creating window.');
  createWindow().catch((error) => {
    console.error('Failed to create window:', error);
  });
});

app.on('window-all-closed', () => {
  console.info('app.window-all-closed.');
  closeDatabase();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  console.info('app.before-quit.');
  closeDatabase();
});

app.on('activate', () => {
  console.info('app.activate.');
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow().catch((error) => {
      console.error('Failed to create window:', error);
    });
  }
});
