const fs = require('node:fs');
const path = require('node:path');

const distElectronPath = path.resolve(__dirname, '..', 'dist-electron');
const preloadSourcePath = path.resolve(__dirname, '..', 'electron', 'preload.cjs');
const preloadTargetPath = path.join(distElectronPath, 'preload.cjs');

fs.rmSync(distElectronPath, { recursive: true, force: true });
fs.mkdirSync(distElectronPath, { recursive: true });
fs.copyFileSync(preloadSourcePath, preloadTargetPath);
