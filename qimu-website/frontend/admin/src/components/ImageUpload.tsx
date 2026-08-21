/**
 * 图片上传字段（UIUX §5.5 imgUploadField L512-524）：
 * 先传文件拿 URL，再写入表单字段；支持单图预览/移除、多图列表
 */
import { useState } from 'react';
import { Button, Upload, message } from 'antd';
import { DeleteOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { uploadFile } from '../api';

const ACCEPT = '.jpg,.jpeg,.png,.webp';
// 与后端 app/api/admin/upload.py:_MAX_IMAGE 保持一致（服务端为权威硬限，此处仅做提前友好拦截）
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

interface SingleUploadProps {
  value?: string | null;
  fallback?: string | null; // 色值兜底
  onChange?: (url: string | null) => void;
  label?: string;
}

export function ImageUploadField({ value, fallback, onChange, label = '图片' }: SingleUploadProps) {
  const [uploading, setUploading] = useState(false);

  const doUpload = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadFile(file, 'image');
      onChange?.(url);
      message.success('上传成功');
    } catch (e) {
      message.error('上传失败，请检查文件类型与大小（≤5MB，jpg/png/webp）');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      {/* 预览区 w-16 h-16 */}
      <div className="w-16 h-16 rounded border border-line overflow-hidden shrink-0 flex items-center justify-center">
        {value ? (
          <img src={value} alt={label} className="w-full h-full object-cover" />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center text-xs text-muted"
            style={{ background: fallback || '#F0F0F0' }}
          >
            无图
          </div>
        )}
      </div>
      <Upload
        accept={ACCEPT}
        showUploadList={false}
        beforeUpload={(file) => {
          // 前端软限：超过 5MB 直接拦截，避免无谓请求；服务端仍有硬限兜底
          if ((file as unknown as File).size > MAX_IMAGE_BYTES) {
            message.error('图片大小不能超过 5MB，请压缩后再上传');
            return false;
          }
          doUpload(file as unknown as File);
          return false;
        }}
      >
        <Button icon={<UploadOutlined />} loading={uploading} size="small">
          上传{label}
        </Button>
      </Upload>
      {value && (
        <Button
          size="small"
          danger
          icon={<DeleteOutlined />}
          onClick={() => onChange?.(null)}
          aria-label="移除图片"
        >
          移除
        </Button>
      )}
    </div>
  );
}

interface MultiUploadProps {
  value?: string[] | null;
  onChange?: (urls: string[]) => void;
  max?: number;
}

export function MultiImageField({ value = [], onChange, max = 9 }: MultiUploadProps) {
  const [uploading, setUploading] = useState(false);
  const urls = value || [];

  const doUpload = async (file: File) => {
    if (urls.length >= max) {
      message.warning(`最多上传 ${max} 张图片`);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadFile(file, 'image');
      onChange?.([...urls, url]);
      message.success('上传成功');
    } catch {
      message.error('上传失败，请检查文件类型与大小');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {urls.map((u, i) => (
        <div key={`${u}-${i}`} className="relative w-14 h-14 rounded border border-line overflow-hidden group">
          <img src={u} alt={`图片 ${i + 1}`} className="w-full h-full object-cover" />
          <button
            type="button"
            className="absolute top-0 right-0 w-5 h-5 bg-danger text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={() => onChange?.(urls.filter((_, idx) => idx !== i))}
            aria-label="删除图片"
          >
            ×
          </button>
        </div>
      ))}
      {urls.length < max && (
        <Upload
          accept={ACCEPT}
          showUploadList={false}
          beforeUpload={(file) => {
            // 前端软限：超过 5MB 直接拦截；服务端硬限兜底
            if ((file as unknown as File).size > MAX_IMAGE_BYTES) {
              message.error('图片大小不能超过 5MB，请压缩后再上传');
              return false;
            }
            doUpload(file as unknown as File);
            return false;
          }}
        >
          <button
            type="button"
            className="w-14 h-14 rounded border border-dashed border-line flex flex-col items-center justify-center text-muted hover:text-primary hover:border-primary"
            disabled={uploading}
          >
            <PlusOutlined />
            <span className="text-[10px]">{urls.length}/{max}</span>
          </button>
        </Upload>
      )}
    </div>
  );
}
