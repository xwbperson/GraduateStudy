'use strict';

const { contextBridge, ipcRenderer } = require('electron');

ipcRenderer.send('app:preloadReady');

contextBridge.exposeInMainWorld('electronAPI', {
  // 目录选择
  selectDirectory: () => ipcRenderer.invoke('select-directory'),

  // 数据库操作
  db: {
    query: (dbName, conditions) => ipcRenderer.invoke('db:query', dbName, conditions),
    get: (dbName, id) => ipcRenderer.invoke('db:get', dbName, id),
    insert: (dbName, data) => ipcRenderer.invoke('db:insert', dbName, data),
    update: (dbName, id, data) => ipcRenderer.invoke('db:update', dbName, id, data),
    delete: (dbName, id) => ipcRenderer.invoke('db:delete', dbName, id),
    setRootPath: (path, migrate = true) => ipcRenderer.invoke('db:setRootPath', path, migrate),
    getRootPath: () => ipcRenderer.invoke('db:getRootPath'),
    ensureReady: () => ipcRenderer.invoke('db:ensureReady'),
    restartWorkspace: () => ipcRenderer.invoke('db:restartWorkspace'),
    reloadRootPath: () => ipcRenderer.invoke('db:reloadRootPath'),
  },

  // 笔记文件操作
  notes: {
    getDir: () => ipcRenderer.invoke('notes:getDir'),
    readFile: (filePath) => ipcRenderer.invoke('notes:readFile', filePath),
    writeFile: (filePath, content) => ipcRenderer.invoke('notes:writeFile', filePath, content),
    deleteFile: (filePath) => ipcRenderer.invoke('notes:deleteFile', filePath),
  },

  // 文件导入
  files: {
    importAssetFiles: () => ipcRenderer.invoke('files:importAssetFiles'),
    copyDroppedAssetFiles: (filePaths) => ipcRenderer.invoke('files:copyDroppedAssetFiles', filePaths),
    archiveAssetFile: (relativePath, category) => ipcRenderer.invoke('files:archiveAssetFile', relativePath, category),
    importCareerFiles: (target = 'resume') => ipcRenderer.invoke('files:importCareerFiles', target),
    importPaperFiles: (target = 'original') => ipcRenderer.invoke('files:importPaperFiles', target),
    importResearchFiles: (target = 'project') => ipcRenderer.invoke('files:importResearchFiles', target),
  },

  log: {
    info: (message, meta) => ipcRenderer.send('app:rendererLog', 'info', message, meta),
    warn: (message, meta) => ipcRenderer.send('app:rendererLog', 'warn', message, meta),
    error: (message, meta) => ipcRenderer.send('app:rendererLog', 'error', message, meta),
  },

  backup: {
    create: () => ipcRenderer.invoke('backup:create'),
    restore: () => ipcRenderer.invoke('backup:restore'),
  },

  // 通用 IPC
  send: (channel, data) => {
    ipcRenderer.send(channel, data);
  },
  receive: (channel, func) => {
    ipcRenderer.on(channel, (_event, ...args) => func(...args));
  },
});
