/// <reference types="vite/client" />

// CKEditor 5 v48 主包 exports 只声明了 "." 与 "./*"。
// 当通过 `ckeditor5/dist/translations/zh-cn.js` 直接导入默认翻译字典时，
// 解析器会把 `dist/` 前缀再加一次得到 `./dist/dist/...` 而报错。
// 实际上该文件确实存在且为 ESM default export，对应 EditorConfig.translations 的数组项类型。
// 这里只声明结构、跳过精细类型，运行时由 vite 加载真正的 zh-cn.js。
declare module 'ckeditor5/dist/translations/zh-cn.js' {
  const translations: {
    'zh-cn': {
      dictionary: Record<string, string | ReadonlyArray<string>>;
      getPluralForm?: ((n: number) => number | boolean) | null;
    };
  };
  export default translations;
}
