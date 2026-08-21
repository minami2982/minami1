// patch-ckeditor-utils.mjs
// 旁路 @ckeditor/ckeditor5-utils/src/version.js + dist/index.js 的 globalThis.CKEDITOR_VERSION 守卫
// 解决 vite dev 多 chunk 内联时抛 "ckeditor-duplicated-modules"。
// 受影响：admin 顶层 1 个 + 各 ckeditor 子包自带约 28 个嵌套副本，全部 patch。
// 由 package.json postinstall 自动调用，也可手动 node scripts/patch-ckeditor-utils.mjs。

import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'G:/workbuddy/b/dev_master/qimu-website';

// CKEditor 5 v44 的 @ckeditor/ckeditor5-utils 守卫有两种形态：
//
// 形态 A（src + 顶层 dist）：完整块
//   /* istanbul ignore next -- @preserve */
//   if (globalThis.CKEDITOR_VERSION) {
//     /**
//      * ... 注释 ...
//      * @error ckeditor-duplicated-modules
//      */
//     throw new CKEditorError('ckeditor-duplicated-modules', null);
//   } else {
//     globalThis.CKEDITOR_VERSION = version;
//   }
//
// 形态 B（嵌套 dist —— 即 pnpm 在各 ckeditor 子包里复制的 utils.ts dist 输出，没花括号 + 双引号 + else 单行）：
//   /* v8 ignore next -- @preserve */
//   if (globalThis.CKEDITOR_VERSION)
//   /**
//    * ... 注释 ...
//    * @error ckeditor-duplicated-modules
//    */
//   throw new CKEditorError("ckeditor-duplicated-modules", null);
//   else globalThis.CKEDITOR_VERSION = version;
//
// 两种都把它们整段替换成"幂等赋值"，让重复初始化时不再 throw。

const PATTERN_BRACE_BLOCK =
    /if \(globalThis\.CKEDITOR_VERSION\) \{[\s\S]*?@error ckeditor-duplicated-modules[\s\S]*?throw new CKEditorError\(['"]ckeditor-duplicated-modules['"], null\);[\s\S]*?globalThis\.CKEDITOR_VERSION = version;/;

const PATTERN_NO_BRACE =
    /if \(globalThis\.CKEDITOR_VERSION\)\s*\n\s*\/\*\*[\s\S]*?@error ckeditor-duplicated-modules[\s\S]*?throw new CKEditorError\(['"]ckeditor-duplicated-modules['"], null\);\s*\n\s*else\s+globalThis\.CKEDITOR_VERSION = version;/;

const REPLACEMENT_BRACE =
    '/* ckeditor-duplicated-modules guard disabled by patch-ckeditor-utils */\n    globalThis.CKEDITOR_VERSION = version;';

const REPLACEMENT_NO_BRACE =
    '/* ckeditor-duplicated-modules guard disabled by patch-ckeditor-utils */ globalThis.CKEDITOR_VERSION = version;';

function findCkeditorUtilsDirs(rootDir) {
    const result = [];
    function walk(dir, depth = 0) {
        if (depth > 12) return;
        let entries;
        try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
        for (const ent of entries) {
            const full = join(dir, ent.name);
            if (!ent.isDirectory()) continue;
            if (ent.name === 'ckeditor5-utils') { result.push(full); continue; }
            walk(full, depth + 1);
        }
    }
    walk(rootDir);
    return result;
}

function patchFile(filePath) {
    if (!existsSync(filePath)) return false;
    let st;
    try { st = statSync(filePath); } catch { return false; }
    if (!st.isFile()) return false;
    let content = readFileSync(filePath, 'utf8');
    if (content.includes('guard disabled by patch-ckeditor-utils')) return false;
    let patched = content;
    let matched = false;
    if (PATTERN_BRACE_BLOCK.test(patched)) {
        patched = patched.replace(PATTERN_BRACE_BLOCK, REPLACEMENT_BRACE);
        matched = true;
    } else if (PATTERN_NO_BRACE.test(patched)) {
        patched = patched.replace(PATTERN_NO_BRACE, REPLACEMENT_NO_BRACE);
        matched = true;
    }
    if (matched && patched !== content) {
        writeFileSync(filePath, patched, 'utf8');
        return true;
    }
    return false;
}

function main() {
    const dirs = findCkeditorUtilsDirs(ROOT);
    console.log(`[patch-ckeditor-utils] found ${dirs.length} ckeditor5-utils dirs`);
    let patchedFiles = 0;
    for (const dir of dirs) {
        for (const rel of ['src/version.js', 'dist/index.js']) {
            const file = join(dir, rel);
            if (patchFile(file)) {
                console.log(`  ✓ patched ${file}`);
                patchedFiles++;
            }
        }
    }
    console.log(`[patch-ckeditor-utils] total patched: ${patchedFiles}`);
    if (patchedFiles === 0) {
        console.log('[patch-ckeditor-utils] no changes (already patched, or pattern unmatched)');
    }
}

main();
