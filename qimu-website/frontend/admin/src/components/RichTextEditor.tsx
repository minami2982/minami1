/**
 * 富文本编辑器封装组件（用于后台「产品描述」等富文本字段）
 * 基于 CKEditor 5 ESM 主包（ckeditor5）+ 经典编辑器（@ckeditor/ckeditor5-editor-classic）：
 *   - 自带图文工具栏（加粗/斜体/标题/列表/链接/上传图片/表格/引用/撤销等）
 *   - 通过 CKEditorImageUploadAdapter 复用后台上传接口，图片直接存后端
 *   - 作为 Ant Design Form 受控组件：value 为 HTML 字符串，onChange(html) 回写表单
 * 注意：value 仅在初次挂载时作为 initial data 初始化；切换编辑记录时用 key 强制
 *   重挂载以回填内容（ClassicEditor 不支持后续 setData 之外的多次 data 同步）。
 *
 * 实现要点：
 *   - 不用 @ckeditor/ckeditor5-react 包装器（其依赖 classic-build IIFE，在
 *     `@ckeditor/ckeditor5-build-classic@44` 中 IIFE 模式不导出 ES default，导致
 *     `import ClassicEditor` 拿到 undefined，wrapper 静默崩，编辑器永不挂载）。
 *   - 直接用主包 ckeditor5（纯 ESM barrel，导出 ClassicEditor + 所有插件类），
 *     自定义 CustomClassicEditor 类静态注册 builtinPlugins 与 defaultConfig，
 *     通过 useRef + useEffect 调用 ClassicEditor.create(element, config) 挂载。
 */
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { ClassicEditor } from 'ckeditor5';
import {
  Essentials,
  Paragraph,
  Heading,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Link,
  Image,
  ImageUpload,
  ImageToolbar,
  ImageCaption,
  ImageStyle,
  List,
  BlockQuote,
  Table,
  TableToolbar,
  PasteFromOffice,
} from 'ckeditor5';
// 显式导入 CKEditor 5 主题样式（toolbar / 编辑区 / 下拉等），容器必须依赖此 CSS 才有尺寸
import 'ckeditor5/dist/ckeditor5.css';
// 简体中文字典：把 UI / tooltip / dialog 文案替换为中文
// 数据形态：{ "zh-cn": { dictionary: { ... }, getPluralForm: n => 0 } }，与 EditorConfig.translations 数组项类型一致
import zhCnTranslations from 'ckeditor5/dist/translations/zh-cn.js';
import { uploadFile } from '../api/client';

interface RichTextEditorProps {
  value?: string;
  onChange?: (html: string) => void;
  /**
   * 字段标题（可选）。启用时会在编辑器顶部紧贴渲染一个小标签，
   * 让 label 与编辑区视觉"侧"对一体，避免 antd Form.Item 默认 label
   * 与控件之间的较大间距。label 风格与 antd label 对齐：14px、500 字重、
   * rgba(0,0,0,0.88)。注意：这与 Form.Item 的内置 label 二选一，不要同时使用。
   */
  label?: ReactNode;
  /**
   * 外层持久容器最小高度（px）。仅用于 label 与编辑区之间、编辑区与下方按钮之间
   * 的留白下限；真正决定编辑区高度的不是它，而是 editorMinHeight。
   * - 长文编辑（案例正文/职位职责等）默认 200
   * - 紧凑字段（产品描述等）可显式传更小值（如 160）让页面更紧凑
   */
  minHeight?: number;
  /**
   * CKEditor 内部 `.ck-editor__editable_inline` 的 min-height（px），即编辑区实际高度。
   * 在编辑器创建成功后由 effect 直接写到 CKEditor 渲染出的 editable DOM 元素上
   * （行内 style 优先级高于 index.css 的 260px 兜底规则），因此一定能生效。
   * 默认 160。产品描述等短文字段可传更小值（如 110）。
   *
   * 重要坑：不能在 ref 容器上挂 CSS 变量来下传这个值——ClassicEditor.create()
   * 会整体替换 ref 对应的 DOM 节点，变量随之丢失、回退到 260px（此前一直没生效）。
   */
  editorMinHeight?: number;
}

// 自定义上传适配器（ClassicEditor SimpleUploadAdapter 等价实现）
// - 接收 CKEditor 传来的 File
// - 通过后端 uploadFile 接口 POST 到 /api/admin/upload/image（带 Bearer token）
// - 返回 { default: '/uploads/images/...' } 给 CKEditor 写入 image widget
class BackendImageUploadAdapter {
  private loader: any;
  constructor(loader: any) {
    this.loader = loader;
    // CKEditor 把待上传的文件放到 loader.file 后调用 upload()
    this.upload();
  }
  upload() {
    return this.loader.file.then(
      (file: File) =>
        new Promise(async (resolve, reject) => {
          try {
            const url = await uploadFile(file, 'image');
            resolve({ default: url });
          } catch (err: any) {
            reject(err);
          }
        })
    );
  }
  abort() {
    // 简化处理：取消不支持（uploadFile 不可中断）。CKEditor 偶尔会调到此方法。
  }
}

// 自定义 ClassicEditor 子类：等价于 @ckeditor/ckeditor5-build-classic。
// 静态注册 builtinPlugins 与 defaultConfig（CKEditor 必需，create 时会读）。
class CustomClassicEditor extends ClassicEditor {
  static builtinPlugins = [
    Essentials,
    Paragraph,
    Heading,
    Bold,
    Italic,
    Underline,
    Strikethrough,
    Link,
    List,
    BlockQuote,
    Image,
    ImageUpload,
    ImageToolbar,
    ImageCaption,
    ImageStyle,
    // 说明：v48 中 PictureEditing 已移入 Productivity Pack（商业插件），
    // 引入会在初始化时触发 license-key-missing。图片裁剪需求通过编辑后端图片实现。
    Table,
    TableToolbar,
    PasteFromOffice,
  ];
  static defaultConfig = {
    // 本项目仅用开源 GPL 插件集，未启用 Productivity Pack 商业功能。
    // v48+ ckeditor5-core 在 Editor 构造时会无条件读 config.licenseKey，
    // 不写会直接抛 license-key-missing；官方明确表示用 GPL 字面量即可。
    // 参考：ckeditor.com/docs/ckeditor5/latest/support/error-codes.html#error-license-key-missing
    licenseKey: 'GPL',
    toolbar: {
      items: [
        'heading',
        '|',
        'bold',
        'italic',
        'underline',
        'strikethrough',
        '|',
        'link',
        'uploadImage',
        'insertTable',
        '|',
        'bulletedList',
        'numberedList',
        'blockQuote',
        '|',
        'undo',
        'redo',
      ],
      shouldNotGroupWhenFull: true,
    },
    image: {
      toolbar: ['imageTextAlternative', 'imageStyle:full', 'imageStyle:side'],
    },
    table: {
      contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'],
    },
    // language 只决定当前 UI 渲染哪种语言；真正生效还要把对应字典通过 translations 数组传进去
    language: 'zh-cn',
    // 简体中文字典：替换 toolbar tooltip / dialog 文案等所有 UI 字符串
    translations: [zhCnTranslations],
    // 链接插件配置：
    //   - defaultProtocol: 新建链接时 URL 输入框为空时自动填 https://（避免被保存成空 href）
    //   - addTargetToExternalLinks: true → 自动为外部 http(s) 链接添加 target="_blank"，与前台
    //     sanitize 渲染时强制 target=_blank 互相补强；编辑时前台统一从 a[target=_blank] 命中
    //   - 这里不再自定义 toggleExternalLink decorator，保留插件自带的『在新标签页打开』默认勾选项
    link: {
      defaultProtocol: 'https://',
      addTargetToExternalLinks: true,
    },
  };
}

export default function RichTextEditor({
  value,
  onChange,
  label,
  minHeight = 200,
  editorMinHeight = 160,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<any>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    let cancelled = false;
    (CustomClassicEditor as any)
      .create(editorRef.current, {
        initialData: value || '',
        // 兜底再传一遍，避免有人 fork 时漏改 defaultConfig
        licenseKey: 'GPL',
        // 兜底再传一遍中文字典，万一 fork 类扩展时覆盖了 defaultConfig 也能保留中文 UI
        translations: [zhCnTranslations],
        extraPlugins: [
          // 自定义 SimpleUploadAdapter 等价实现：监听 uploadImage，把文件交给后端
          function CustomUploadAdapterPlugin(editor: any) {
            editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) =>
              new BackendImageUploadAdapter(loader);
          },
        ],
      })
      .then((editor: any) => {
        if (cancelled) {
          // 已被卸载（如 key 切换），立刻销毁
          editor.destroy();
          return;
        }
        instanceRef.current = editor;

        // 关键修复：把内部编辑区的最小高度直接写到 CKEditor 实际渲染的
        // .ck-editor__editable_inline 元素上（行内 style 优先级高于 index.css 兜底规则）。
        // 不能挂在 ref 容器上用 CSS 变量下传——ClassicEditor.create() 会整体替换 ref 的
        // DOM 节点，变量随之丢失、编辑区回退到 260px（这正是此前"改了等于没改"的元凶）。
        // 取 editable DOM 元素优先用 ui.view.editable.element，个别版本差异再退回 editing.view.getDomRoot()。
        const editableEl =
          ((editor.ui as any)?.view?.editable?.element as HTMLElement | undefined) ||
          ((editor.editing as any)?.view?.getDomRoot?.() as HTMLElement | undefined);
        if (editableEl) editableEl.style.minHeight = `${editorMinHeight}px`;

        // 内容变更时回写 HTML 到 Form
        editor.model.document.on('change:data', () => {
          if (typeof onChange === 'function') onChange(editor.getData());
        });
      })
      .catch((err: any) => {
        // 不静默：把初始化错误打印到 console，便于排查
        // eslint-disable-next-line no-console
        console.error('[RichTextEditor] CKEditor 初始化失败:', err);
      });

    return () => {
      cancelled = true;
      if (instanceRef.current) {
        instanceRef.current.destroy().catch(() => undefined);
        instanceRef.current = null;
      }
    };
    // 仅在初次挂载创建编辑器实例；value 变更（编辑记录切换）由 key 重挂载处理
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      {/* 内置 label：紧贴编辑器上方，与 antd Form.Item label 样式对齐；启用时替代 antd 默认 label */}
      {label != null && (
        <div
          style={{
            fontSize: 14,
            fontWeight: 500,
            color: 'rgba(0, 0, 0, 0.88)',
            lineHeight: 1.5715,
            marginBottom: 6,
          }}
        >
          {label}
        </div>
      )}
      {/*
        外层持久容器：负责 label 与编辑区之间、编辑区与按钮之间的留白下限（minHeight）。
        注意：ref={editorRef} 这个内部 div 会被 CKEditor 整体替换，因此任何高度相关样式
        都不能挂在它身上——只能挂在这个外层容器上；编辑区内部的最小高度由 effect 里
        直接写到 CKEditor 渲染出的 editable 元素（见上面 editableEl.style.minHeight）。
      */}
      <div style={{ minHeight }}>
        <div ref={editorRef} />
      </div>
    </div>
  );
}
