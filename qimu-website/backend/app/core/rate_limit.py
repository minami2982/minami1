"""登录限流：同一用户名连续 5 次失败锁定 15 分钟（PRD §11.3 / 技术文档 §7.2）

内存缓存实现（生产可替换 Redis，接口已抽象）。
"""
import threading
import time
from dataclasses import dataclass

from ..config import get_settings

settings = get_settings()


@dataclass
class _Attempt:
    fail_count: int = 0
    locked_until: float = 0.0  # unix 秒；0 表示未锁定


class LoginRateLimiter:
    """基于用户名的内存限流器"""

    def __init__(self, max_attempts: int, lock_minutes: int):
        self.max_attempts = max_attempts
        self.lock_minutes = lock_minutes
        self._store: dict[str, _Attempt] = {}
        self._lock = threading.Lock()

    def _cleanup(self, now: float) -> None:
        for key in [k for k, v in self._store.items() if v.locked_until and v.locked_until <= now]:
            del self._store[key]

    def check(self, username: str) -> None:
        """检查是否锁定；锁定则抛出 BizError(42900)"""
        from .errors import too_many  # 延迟导入避免环

        now = time.time()
        with self._lock:
            self._cleanup(now)
            item = self._store.get(username)
            if item and item.locked_until > now:
                remain_min = int((item.locked_until - now) / 60) + 1
                raise too_many(
                    f"登录失败次数过多，账号已锁定，请 {remain_min} 分钟后再试",
                    {"locked_until": item.locked_until},
                )

    def record_failure(self, username: str) -> int:
        """记录一次失败；返回剩余可尝试次数（0 表示已锁定）"""
        now = time.time()
        with self._lock:
            item = self._store.setdefault(username, _Attempt())
            item.fail_count += 1
            if item.fail_count >= self.max_attempts:
                item.locked_until = now + self.lock_minutes * 60
                item.fail_count = 0
                return 0
            return self.max_attempts - item.fail_count

    def reset(self, username: str) -> None:
        """登录成功后清除计数"""
        with self._lock:
            self._store.pop(username, None)


# 全局实例
login_limiter = LoginRateLimiter(
    max_attempts=settings.LOGIN_MAX_ATTEMPTS,
    lock_minutes=settings.LOGIN_LOCK_MINUTES,
)
