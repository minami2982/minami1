/**
 * MapEmbed · 联系我们页地图（仅展示「广州泰迪智能科技有限公司」一个地点）
 *
 * 两种渲染模式（自动切换）：
 *   1) 有 AK：frontend/web/index.html 配了真实「百度浏览器端 AK」
 *      → MapEmbed mount 时按需懒加载 BMap JS API（带 callback 参数让百度内部
 *        改用 createElement，不再 document.write，零 Chrome 警告）
 *      → 走百度 BMap 自定义交互地图（暖橙 marker + 顶部 label + 信息窗 + 滚轮缩放）
 *      → AK 模式下用 Geocoder 按 address 重新解析坐标
 *   2) 无 AK（项目默认）：渲染「位置预览卡」
 *      → 直接展示公司名称、详细地址、坐标，并提供「在百度地图中打开」跳转链接
 *      → 立即可用，不依赖任何外部 API Key
 *      → 合规（中国大陆境内，国内可达）
 *      → 国内合规的真正可嵌入交互地图（百度 / 腾讯 / 高德 / 天地图）均需 API Key，
 *         没有免密钥方案
 *      → 升级路径：去 lbsyun.baidu.com 申请「浏览器端」AK 填入 index.html，
 *         刷新即自动切到模式 1
 *
 * 坐标说明：
 *   - fallbackCenter 为「广州市黄埔区西成中街17号·联东U谷黄埔总部港」的 BD-09 近似坐标（可微调）
 *   - 模式 1 下 Geocoder 返回的也是 BD-09，与 fallbackCenter 坐标系一致
 *
 * 接入步骤（模式 1 才需要）：
 *   1. lbsyun.baidu.com 注册 → 创建「浏览器端」AK（个人认证：身份证+银行卡，1-3 工作日）
 *   2. 把 frontend/web/index.html 中的占位 AK 替换为真实值
 *   3. 控制台 → Referer 白名单加 localhost / 127.0.0.1（生产加确切域名）
 */
import { useEffect, useRef, useState } from 'react';

export interface MapEmbedProps {
  /** 真实地点文字（用于 geocode + 信息窗展示） */
  address?: string;
  /** Marker / 信息窗标题 */
  name?: string;
  /** 默认坐标兜底（Geocoder 失败或无 AK 时使用），BD-09 坐标系 */
  fallbackCenter?: { lat: number; lng: number };
  /** 容器高度（地图必须固定高度，否则空白） */
  height?: number;
}

const MARKER_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40">
      <path d="M16 0C7.2 0 0 7.2 0 16c0 11 16 24 16 24s16-13 16-24C32 7.2 24.8 0 16 0z" fill="#C85B22"/>
      <circle cx="16" cy="16" r="6" fill="#FAF6EE"/>
    </svg>`,
  );

declare global {
  interface Window {
    BMap?: any;
    /** index.html 自检 IIFE 写入：当前是否配置了真实百度 AK（决定走交互地图还是位置预览卡） */
    __QIMU_HAS_MAP_AK__?: boolean;
    /** index.html 自检 IIFE 写入：真实 AK 字符串（供 MapEmbed 懒加载脚本时拼 URL）；未配置时为 null */
    __QIMU_BAIDU_AK__?: string | null;
    /** 百度 SDK 加载完成的回调名（MapEmbed 注入脚本前会在 window 上挂这个函数） */
    __QIMU_BAIDU_CB__?: () => void;
  }
}

export function MapEmbed({
  address = '广州泰迪智能科技有限公司',
  name = '广州泰迪智能科技',
  // 兜底：广州市黄埔区西成中街17号·联东U谷黄埔总部港（BD-09 坐标，可微调）
  fallbackCenter = { lat: 23.1042, lng: 113.4915 },
  height = 320,
}: MapEmbedProps) {
  // ref 移到持久外层 div — 百度交互地图 createMap 会接管该 DOM（仅模式 1 使用）
  const containerRef = useRef<HTMLDivElement>(null);
  // 初始阶段：index.html 已声明是否配了 AK；配了才需要等 SDK，没配直接走位置预览卡
  const hasAk = !!window.__QIMU_HAS_MAP_AK__;
  const [phase, setPhase] = useState<'pending' | 'no-sdk' | 'ready'>(hasAk ? 'pending' : 'no-sdk');
  const [coord, setCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [errMsg, setErrMsg] = useState('');

  // 步骤 1：无 AK → 直接走位置预览卡；有 AK → 懒加载百度 SDK
  // 为什么懒加载：避免在每个页面都触发百度脚本请求，进而消除 Chrome
  //   「A parser-blocking, cross site script ... is invoked via document.write」警告。
  // 关键细节：URL 必须带 &callback=__QIMU_BAIDU_CB__，百度内部加载 getscript 时
  //   会改用 createElement（不再 document.write），警告彻底消失。
  useEffect(() => {
    if (!hasAk) {
      return;
    }
    // 已有 BMap（脚本已被同会话其它 MapEmbed 加载过）直接 ready
    if (window.BMap) {
      setPhase('ready');
      return;
    }
    const AK = window.__QIMU_BAIDU_AK__;
    if (!AK) {
      setPhase('no-sdk');
      return;
    }
    // 注册全局回调：百度 SDK 加载完成后调用
    (window as any).__QIMU_BAIDU_CB__ = function () {
      setPhase('ready');
    };
    // 防重复注入：同页面多次 mount MapEmbed 只挂一个 script 标签
    if (document.getElementById('qimu-baidu-maps-script')) {
      return;
    }
    const s = document.createElement('script');
    s.id = 'qimu-baidu-maps-script';
    s.src =
      'https://api.map.baidu.com/api?v=3.0&ak=' +
      encodeURIComponent(AK) +
      '&callback=__QIMU_BAIDU_CB__';
    s.async = true;
    s.defer = true;
    document.head.appendChild(s);
    // 12s 超时兜底：AK 失效 / Referer 被拒 / 网络不通时降级到位置预览卡
    const timeout = window.setTimeout(() => {
      if (!window.BMap) {
        setPhase('no-sdk');
      }
    }, 12000);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [hasAk]);

  // 步骤 2（仅模式 1）：ready 后做 geocode；失败回退默认坐标
  useEffect(() => {
    if (phase !== 'ready') return;
    const BMap = (window as any).BMap;
    if (!BMap?.Geocoder) {
      setCoord(fallbackCenter);
      return;
    }
    try {
      const geocoder = new BMap.Geocoder();
      geocoder.getPoint(
        address,
        (point: { lat: number; lng: number } | null) => {
          if (point && Number.isFinite(point.lat) && Number.isFinite(point.lng)) {
            setCoord({ lat: point.lat, lng: point.lng });
          } else {
            setCoord(fallbackCenter);
          }
        },
        // 第三个参数 city 不传即全国范围查
      );
    } catch (e: any) {
      setErrMsg(String(e?.message || e));
      setCoord(fallbackCenter);
    }
  }, [phase, address, fallbackCenter.lat, fallbackCenter.lng]);

  // 步骤 3（仅模式 1）：坐标确定后再 initMap，避免拿到 null 时建一个空地图
  useEffect(() => {
    if (phase !== 'ready' || !coord || !containerRef.current) return;
    const BMap = (window as any).BMap;
    try {
      // 百度 BMap.Point 用 (lng, lat) 顺序（与高德/腾讯相反，注意）
      const center = new BMap.Point(coord.lng, coord.lat);
      const map = new BMap.Map(containerRef.current);
      map.centerAndZoom(center, 16);
      map.enableScrollWheelZoom(true);

      const icon = new BMap.Icon(MARKER_SVG, new BMap.Size(28, 40), {
        anchor: new BMap.Size(14, 40),
      });
      const marker = new BMap.Marker(center, { icon });
      map.addOverlay(marker);

      marker.setLabel(
        new BMap.Label(name, {
          offset: new BMap.Size(0, -42),
          position: center,
        }),
      );

      const iw = new BMap.InfoWindow(
        `<div style="font:13px/1.5 -apple-system,'PingFang SC',sans-serif;padding:6px 8px;color:#3D2914;">` +
          `<div style="font-weight:600;">${escapeHtml(name)}</div>` +
          `<div style="color:#7B6B55;font-size:12px;margin-top:2px;">${escapeHtml(address)}</div>` +
          `</div>`,
        { offset: new BMap.Size(0, -38) },
      );
      map.openInfoWindow(iw, center);

      (map as any)._qimu_store_center = { lat: coord.lat, lng: coord.lng };
    } catch (e: any) {
      setErrMsg(String(e?.message || e));
    }
  }, [phase, coord?.lat, coord?.lng, name, address]);

  // 模式 1 等待 SDK 时的中性占位
  const showPending = phase === 'pending';
  // 模式 1 异常：交互地图初始化失败，显示位置卡 + 错误信息
  const showErrorCard = errMsg.length > 0;

  return (
    <div
      className="rounded-2xl overflow-hidden border border-line relative bg-gradient-to-br from-wood/20 to-walnut/20"
      style={{ height }}
    >
      {/* 模式 1：交互地图容器（仅 AK 模式渲染） */}
      {phase === 'ready' && coord && <div ref={containerRef} className="absolute inset-0" />}

      {/* 模式 1 等待 SDK 时的中性占位（不显示「申请 AK」提示，避免误导） */}
      {showPending && !coord && (
        <div className="absolute inset-0 flex items-center justify-center text-center px-4">
          <p className="text-sm text-muted">{name}</p>
        </div>
      )}

      {/* 模式 2（默认）：位置预览卡 — 无 AK 时显示，立即可用 */}
      {(phase === 'no-sdk' || showErrorCard) && (
        <LocationCard
          name={name}
          address={address}
          coord={coord || fallbackCenter}
          errMsg={errMsg}
          hasAk={hasAk}
        />
      )}
    </div>
  );
}

/**
 * 位置预览卡：无 AK 或交互地图异常时的降级展示
 * - 暖木风格：地图针图标 + 公司名 + 完整地址 + BD-09 坐标
 * - 主操作：在百度地图网页版打开该地点（consumer URL，国内可达）
 * - 次提示：填入 AK 后此处自动切换为交互地图
 */
function LocationCard({
  name,
  address,
  coord,
  errMsg,
  hasAk,
}: {
  name: string;
  address: string;
  coord: { lat: number; lng: number };
  errMsg: string;
  hasAk: boolean;
}) {
  // 百度地图 consumer 搜索 URL（pc 网页版，国内可直接打开；用地址搜索更直观）
  const openInBaidu = `https://map.baidu.com/search/${encodeURIComponent(address)}/`;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-5">
      <svg
        className="w-10 h-10 text-walnut"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 21s-6-5.1-6-10a6 6 0 1112 0c0 4.9-6 10-6 10z"
        />
        <circle cx="12" cy="11" r="2.2" />
      </svg>
      <p className="text-base text-walnut-dark font-medium">{name}</p>
      <p className="text-xs text-muted leading-relaxed max-w-md">{address}</p>
      <p className="text-[11px] text-muted/80 font-mono">
        BD-09 · {coord.lng.toFixed(4)}, {coord.lat.toFixed(4)}
      </p>
      {errMsg && <p className="text-xs text-danger mt-1">{errMsg}</p>}
      <a
        href={openInBaidu}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex items-center gap-1.5 min-h-[36px] px-4 rounded-md bg-walnut text-cream text-xs font-medium hover:bg-walnut-dark"
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M14 3h7v7M10 14L21 3M21 14v7H3V3h7" />
        </svg>
        在百度地图中打开
      </a>
      {!hasAk && (
        <p className="text-[11px] text-muted mt-1 max-w-sm leading-relaxed">
          若要在此处直接显示可交互的地图，请到 lbsyun.baidu.com 申请「浏览器端」AK
          并填入 frontend/web/index.html，详见 README_BAIDU_MAPS.md
        </p>
      )}
    </div>
  );
}

// 简易 HTML 转义，防止 InfoWindow 文本注入
function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (m) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[m] || m;
  });
}
