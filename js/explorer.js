/**
 * DuckGPT Local Series 1.0 — Local File Explorer Module
 * Uses Browser File System Access API with explicit permission checks,
 * Read-Only vs Assisted access enforcement, and clear error reporting.
 */

const DuckGPTExplorer = (() => {
  'use strict';

  function isSupported() {
    return typeof window.showDirectoryPicker === 'function';
  }

  async function pickWorkspaceDirectory() {
    if (!isSupported()) {
      throw new Error(
        'File System Access API (showDirectoryPicker) is unavailable in this browser. Use a Chromium desktop browser or Android Chrome/Edge with File System Access support.'
      );
    }

    const dirHandle = await window.showDirectoryPicker({
      id: 'duckgpt_workspace_picker',
      mode: 'readwrite'
    });

    const granted = await verifyPermission(dirHandle, false);
    if (!granted) {
      throw new Error('Folder read permission was denied by the user.');
    }

    return dirHandle;
  }

  async function verifyPermission(handle, requireWrite = false) {
    if (!handle) return false;
    const mode = requireWrite ? 'readwrite' : 'read';

    if (typeof handle.queryPermission === 'function') {
      const current = await handle.queryPermission({ mode });
      if (current === 'granted') return true;
    }

    if (typeof handle.requestPermission === 'function') {
      const requested = await handle.requestPermission({ mode });
      return requested === 'granted';
    }

    return false;
  }

  async function readDirectoryTree(rootHandle, expandedSet, parentPath = '', depth = 0) {
    if (!rootHandle || depth > 5) return [];

    const entries = [];
    for await (const [name, handle] of rootHandle.entries()) {
      const fullPath = parentPath ? `${parentPath}/${name}` : name;
      const isDir = handle.kind === 'directory';
      const node = {
        name,
        kind: handle.kind,
        path: fullPath,
        handle,
        parentHandle: rootHandle,
        children: []
      };

      if (isDir && expandedSet.has(fullPath)) {
        node.children = await readDirectoryTree(handle, expandedSet, fullPath, depth + 1);
      }

      entries.push(node);
    }

    entries.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    return entries;
  }

  async function readFileContent(fileHandle) {
    const file = await fileHandle.getFile();
    if (file.size > 2 * 1024 * 1024) {
      throw new Error(`File "${file.name}" exceeds the 2 MB preview safety limit.`);
    }
    const text = await file.text();
    return {
      name: file.name,
      size: file.size,
      lastModified: file.lastModified,
      text
    };
  }

  async function writeFileContent(fileHandle, content) {
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }

  async function createFile(parentDirHandle, fileName) {
    if (!fileName || fileName.includes('/') || fileName.includes('\\')) {
      throw new Error('Invalid file name. Path separators are not allowed.');
    }
    const fileHandle = await parentDirHandle.getFileHandle(fileName, { create: true });
    return fileHandle;
  }

  async function createFolder(parentDirHandle, folderName) {
    if (!folderName || folderName.includes('/') || folderName.includes('\\')) {
      throw new Error('Invalid folder name. Path separators are not allowed.');
    }
    const dirHandle = await parentDirHandle.getDirectoryHandle(folderName, { create: true });
    return dirHandle;
  }

  async function renameEntry(parentDirHandle, entryHandle, oldName, newName) {
    if (!newName || newName === oldName || newName.includes('/') || newName.includes('\\')) {
      throw new Error('Invalid target name.');
    }

    if (typeof entryHandle.move === 'function') {
      await entryHandle.move(newName);
      return;
    }

    if (entryHandle.kind === 'file') {
      const file = await entryHandle.getFile();
      const buffer = await file.arrayBuffer();
      const newHandle = await parentDirHandle.getFileHandle(newName, { create: true });
      const writable = await newHandle.createWritable();
      await writable.write(buffer);
      await writable.close();
      await parentDirHandle.removeEntry(oldName);
      return;
    }

    throw new Error('Directory renaming requires FileSystemHandle.move(), which is not supported in this browser.');
  }

  async function deleteEntry(parentDirHandle, name, isDirectory) {
    await parentDirHandle.removeEntry(name, { recursive: Boolean(isDirectory) });
  }

  return {
    isSupported,
    pickWorkspaceDirectory,
    verifyPermission,
    readDirectoryTree,
    readFileContent,
    writeFileContent,
    createFile,
    createFolder,
    renameEntry,
    deleteEntry
  };
})();
