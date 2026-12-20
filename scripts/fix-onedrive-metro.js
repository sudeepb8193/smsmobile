/* eslint-disable */
const fs = require('fs');
const path = require('path');

const PATCH_MARKER = '/* patched-onedrive-reparse-fix */';
const MOBILE_ROOT = path.resolve(__dirname, '..');

function applyPatch(relPath, replacer) {
  const fullPath = path.join(MOBILE_ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    return false;
  }

  const original = fs.readFileSync(fullPath, 'utf8');
  if (original.includes(PATCH_MARKER)) {
    return false;
  }

  const updated = replacer(original);
  if (!updated || updated === original) {
    console.warn(`[fix-onedrive-metro] Pattern not matched in ${relPath}; skipping.`);
    return false;
  }

  fs.writeFileSync(fullPath, `${PATCH_MARKER}\n${updated}`, 'utf8');
  console.log(`[fix-onedrive-metro] Patched ${relPath}`);
  return true;
}

// 1. Patch @expo/metro-file-map node crawler so Windows OneDrive cloud reparse tags
// (where dirent.isSymbolicLink() is true but lstat.isSymbolicLink() is false) are not treated as symlinks.
applyPatch(
  path.join('node_modules', '@expo', 'metro-file-map', 'build', 'crawlers', 'node', 'index.js'),
  (content) => {
    const preTarget = `                        const isSymbolicLink = entry.isSymbolicLink();
                        if (ignore(file) || !includeSymlinks && isSymbolicLink) {
                            continue;
                        }`;
    const preReplacement = `                        const isSymbolicLink = entry.isSymbolicLink();
                        if (ignore(file)) {
                            continue;
                        }`;

    const target = `                        _fs().lstat(file, (err, stat)=>{
                            activeCalls--;
                            if (!err && stat) {
                                result.set(childNormal, [
                                    stat.mtime.getTime(),
                                    stat.size,
                                    0,
                                    null,
                                    isSymbolicLink ? 1 : 0,
                                    null
                                ]);
                            }
                            resolveIfDone();
                        });`;

    const replacement = `                        _fs().lstat(file, (err, stat)=>{
                            activeCalls--;
                            if (!err && stat) {
                                const actualIsSymlink = stat.isSymbolicLink();
                                if (!includeSymlinks && actualIsSymlink) {
                                    resolveIfDone();
                                    return;
                                }
                                if (!actualIsSymlink && stat.isDirectory()) {
                                    if (!ignore(childNormal)) {
                                        search(file, childNormal, isWithinRoot || childNormal === '');
                                    }
                                } else if (actualIsSymlink || (0, _hasIncludedExtension.default)(exts, name) || (additionalFileSet.size > 0 && additionalFileSet.has(file))) {
                                    result.set(childNormal, [
                                        stat.mtime.getTime(),
                                        stat.size,
                                        0,
                                        null,
                                        actualIsSymlink ? 1 : 0,
                                        null
                                    ]);
                                }
                            }
                            resolveIfDone();
                        });`;

    if (!content.includes(target)) return null;
    let out = content.includes(preTarget) ? content.replace(preTarget, preReplacement) : content;
    return out.replace(target, replacement);
  },
);

// 2. Patch @expo/metro-file-map index.js so EINVAL on readlink for non-symlink Windows reparse points
// demotes SYMLINK to 0 instead of crashing Metro startup or watch events.
applyPatch(
  path.join('node_modules', '@expo', 'metro-file-map', 'build', 'index.js'),
  (content) => {
    const maybeReadLinkTarget = `    #maybeReadLink(normalPath, fileMetadata) {
        // If we only need to read a link, it's more efficient to do it in-band
        // (with async file IO) than to have the overhead of worker IO.
        if (fileMetadata[_constants.default.SYMLINK] === 1) {
            return _fs().promises.readlink(this.#pathUtils.normalToAbsolute(normalPath)).then((symlinkTarget)=>{
                fileMetadata[_constants.default.VISITED] = 1;
                fileMetadata[_constants.default.SYMLINK] = (0, _normalizePathSeparatorsToPosix.default)(this.#pathUtils.resolveSymlinkToNormal(normalPath, symlinkTarget));
            });
        }
        return null;
    }`;

    const maybeReadLinkReplacement = `    #maybeReadLink(normalPath, fileMetadata) {
        // If we only need to read a link, it's more efficient to do it in-band
        // (with async file IO) than to have the overhead of worker IO.
        if (fileMetadata[_constants.default.SYMLINK] === 1) {
            const absPath = this.#pathUtils.normalToAbsolute(normalPath);
            return _fs().promises.readlink(absPath).then((symlinkTarget)=>{
                fileMetadata[_constants.default.VISITED] = 1;
                fileMetadata[_constants.default.SYMLINK] = (0, _normalizePathSeparatorsToPosix.default)(this.#pathUtils.resolveSymlinkToNormal(normalPath, symlinkTarget));
            }).catch(async (error)=>{
                if (error && error.code === 'EINVAL') {
                    const stat = await _fs().promises.lstat(absPath);
                    if (!stat.isSymbolicLink() && stat.isFile()) {
                        fileMetadata[_constants.default.SYMLINK] = 0;
                        this.#fileProcessor.processRegularFile(normalPath, fileMetadata, {
                            computeSha1: this.#options.computeSha1,
                            maybeReturnContent: false
                        });
                        return;
                    }
                }
                throw error;
            });
        }
        return null;
    }`;

    if (!content.includes(maybeReadLinkTarget)) return null;
    return content.replace(maybeReadLinkTarget, maybeReadLinkReplacement);
  },
);

// 3. Patch metro-file-map (used by Jest / Metro) with the same guard if installed.
applyPatch(
  path.join('node_modules', 'metro-file-map', 'src', 'crawlers', 'node', 'index.js'),
  (content) => {
    const target = `              _nodeFs.default.lstat(file, (err, stat) => {
                activeCalls--;
                if (!err && stat) {
                  result.set(childNormal, [
                    stat.mtime.getTime(),
                    stat.size,
                    0,
                    null,
                    isSymbolicLink ? 1 : 0,
                  ]);
                }
                resolveIfDone();
              });`;

    const replacement = `              _nodeFs.default.lstat(file, (err, stat) => {
                activeCalls--;
                if (!err && stat) {
                  const actualIsSymlink = stat.isSymbolicLink();
                  if (!actualIsSymlink && stat.isDirectory()) {
                    if (!ignore(file)) {
                      search(
                        file,
                        file + path.sep,
                        childNormal,
                        isWithinRoot || childNormal === "",
                        watcher,
                      );
                    }
                  } else if (
                    actualIsSymlink ||
                    (0, _hasIncludedExtension.default)(exts, name) ||
                    (additionalBasenameSet.size > 0 && additionalBasenameSet.has(name)) ||
                    (additionalFileSet.size > 0 && additionalFileSet.has(file))
                  ) {
                    result.set(childNormal, [
                      stat.mtime.getTime(),
                      stat.size,
                      0,
                      null,
                      actualIsSymlink ? 1 : 0,
                    ]);
                  }
                }
                resolveIfDone();
              });`;

    if (!content.includes(target)) return null;
    return content.replace(target, replacement);
  },
);

applyPatch(
  path.join('node_modules', 'metro-file-map', 'src', 'index.js'),
  (content) => {
    const target = `  #maybeReadLink(normalPath, fileMetadata) {
    if (fileMetadata[_constants.default.SYMLINK] === 1) {
      return _nodeFs.promises
        .readlink(this.#pathUtils.normalToAbsolute(normalPath))
        .then((symlinkTarget) => {
          fileMetadata[_constants.default.VISITED] = 1;
          fileMetadata[_constants.default.SYMLINK] = (0,
          _normalizePathSeparatorsToPosix.default)(
            this.#pathUtils.resolveSymlinkToNormal(normalPath, symlinkTarget),
          );
        });
    }
    return null;
  }`;

    const replacement = `  #maybeReadLink(normalPath, fileMetadata) {
    if (fileMetadata[_constants.default.SYMLINK] === 1) {
      const absPath = this.#pathUtils.normalToAbsolute(normalPath);
      return _nodeFs.promises
        .readlink(absPath)
        .then((symlinkTarget) => {
          fileMetadata[_constants.default.VISITED] = 1;
          fileMetadata[_constants.default.SYMLINK] = (0,
          _normalizePathSeparatorsToPosix.default)(
            this.#pathUtils.resolveSymlinkToNormal(normalPath, symlinkTarget),
          );
        })
        .catch(async (error) => {
          if (error && error.code === 'EINVAL') {
            const stat = await _nodeFs.promises.lstat(absPath);
            if (!stat.isSymbolicLink() && stat.isFile()) {
              fileMetadata[_constants.default.SYMLINK] = 0;
              this.#fileProcessor.processRegularFile(normalPath, fileMetadata, {
                computeSha1: this.#options.computeSha1,
                maybeReturnContent: false,
              });
              return;
            }
          }
          throw error;
        });
    }
    return null;
  }`;

    if (!content.includes(target)) return null;
    return content.replace(target, replacement);
  },
);
