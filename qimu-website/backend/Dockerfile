# 栖木家居后端镜像（Python 3.12 slim）
FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# 系统依赖（Pillow 需要，alpine 需 libjpeg 等；slim 无需额外包）
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       libjpeg62-turbo zlib1g \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

# 上传目录（生产用 volume 挂载）
RUN mkdir -p uploads

EXPOSE 8000

# 启动：先跑迁移再起服务。
# 注意：登录限流与 refresh token 吊销均为进程内内存态（core/rate_limit.py、
# auth.py 的 _revoked_refresh），多 worker 下不共享，会导致锁定阈值翻倍、登出后
# refresh 仍可跨 worker 换发。故默认单 worker；如需多 worker 须先将上述状态迁至 Redis。
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1"]
