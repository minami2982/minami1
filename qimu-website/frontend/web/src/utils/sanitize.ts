/**
 * 富文本 XSS 过滤（技术文档 §7.6：前台渲染富文本前 sanitize）
 * 白名单标签 + 剔除事件属性，基于浏览器 DOMParser 实现
 */

const ALLOWED_TAGS = new Set([
  // 基础行内/块级文本
  'P', 'BR', 'STRONG', 'EM', 'U', 'S', 'B', 'I', 'SMALL', 'MARK', 'DEL', 'INS', 'SUB', 'SUP',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'UL', 'OL', 'LI', 'BLOCKQUOTE', 'SPAN', 'DIV',
  // 富文本常见块：分隔线 / 代码 / 引用块
  'HR', 'PRE', 'CODE',
  // 图片与图注（CKEditor 将图片包在 figure 内，figcaption 为图注）
  'FIGURE', 'FIGCAPTION',
  // 表格（含表头/表体/单元格，合并单元格需 colspan/rowspan）
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TD', 'TH', 'CAPTION',
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  A: new Set(['href', 'target', 'rel']),
  IMG: new Set(['src', 'alt', 'width', 'height']),
  TD: new Set(['colspan', 'rowspan']),
  TH: new Set(['colspan', 'rowspan']),
};

const SAFE_HREF = /^(https?:|mailto:|tel:|#|\/)/i;

function sanitizeNode(node: Node, out: Node, doc: Document) {
  if (node.nodeType === Node.TEXT_NODE) {
    out.appendChild(doc.createTextNode(node.textContent || ''));
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const el = node as Element;
  const tag = el.tagName;

  // 图片允许，但校验 src
  if (tag === 'IMG') {
    const img = doc.createElement('img');
    const src = el.getAttribute('src') || '';
    if (src && (src.startsWith('/') || src.startsWith('http'))) {
      img.setAttribute('src', src);
    }
    const alt = el.getAttribute('alt');
    if (alt) img.setAttribute('alt', alt);
    out.appendChild(img);
    return;
  }

  // 链接允许，校验 href
  if (tag === 'A') {
    const a = doc.createElement('a');
    const href = el.getAttribute('href') || '';
    if (href && SAFE_HREF.test(href)) {
      a.setAttribute('href', href);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
    for (const child of Array.from(el.childNodes)) sanitizeNode(child, a, doc);
    out.appendChild(a);
    return;
  }

  // 白名单标签：复制节点 + 递归子节点
  if (ALLOWED_TAGS.has(tag)) {
    const copy = doc.createElement(tag.toLowerCase());
    const allowed = ALLOWED_ATTRS[tag];
    if (allowed) {
      for (const attr of allowed) {
        const v = el.getAttribute(attr);
        if (v) copy.setAttribute(attr, v);
      }
    }
    for (const child of Array.from(el.childNodes)) sanitizeNode(child, copy, doc);
    out.appendChild(copy);
    return;
  }

  // 非白名单标签（script/iframe/onerror 等）：跳过标签，保留其文本内容
  for (const child of Array.from(el.childNodes)) sanitizeNode(child, out, doc);
}

/** 过滤富文本 HTML，移除脚本/事件属性/危险标签 */
export function sanitizeHtml(html: string | null | undefined): string {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const out = doc.createElement('div');
    for (const child of Array.from(doc.body.childNodes)) {
      sanitizeNode(child, out, doc);
    }
    return out.innerHTML;
  } catch {
    // 解析失败时退化为纯文本
    const el = document.createElement('div');
    el.textContent = html;
    return el.innerHTML;
  }
}
