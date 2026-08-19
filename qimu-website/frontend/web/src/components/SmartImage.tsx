/**
 * 智能图片：img 存在显示图，否则渲染色值/渐变块兜底（UIUX §5.4 thumbOrColor）
 */
interface SmartImageProps {
  src?: string | null;
  fallback?: string | null;
  alt?: string;
  className?: string;
  imgClassName?: string;
}

export default function SmartImage({ src, fallback, alt = '', className = '', imgClassName = '' }: SmartImageProps) {
  const showImg = !!src;

  if (showImg) {
    return (
      <div className={`overflow-hidden ${className}`}>
        <img src={src!} alt={alt} loading="lazy" className={`w-full h-full object-cover ${imgClassName}`} />
      </div>
    );
  }
  // 色值/渐变兜底
  return (
    <div
      className={`w-full h-full flex items-center justify-center ${className}`}
      style={{ background: fallback || '#E7DFD3' }}
      role="img"
      aria-label={alt || '图片占位'}
    />
  );
}
