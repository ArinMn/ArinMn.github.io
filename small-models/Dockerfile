# Small server models — Render free (512 MB / 0.1 CPU), models baked in.
# Build: docker build -t agent-vahagn-models .
# No visitor download: models never leave this server.
FROM debian:bookworm-slim AS fetch
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
ARG LLAMA_TAG=b13895
RUN mkdir -p /opt/llama /opt/models && cd /tmp \
    && curl -sL -o llama.tar.gz "https://github.com/ggml-org/llama.cpp/releases/download/${LLAMA_TAG}/llama-${LLAMA_TAG}-bin-ubuntu-x64.tar.gz" \
    && tar --no-same-owner -xzf llama.tar.gz \
    && cp "llama-${LLAMA_TAG}/llama-server" /opt/llama/ \
    && cp "llama-${LLAMA_TAG}"/*.so* /opt/llama/ 2>/dev/null || true
# Four slots (verified MiB): vision 265.9, coder 326.9, granite 240.6, allround 307.3
RUN cd /opt/models \
    && curl -sL -o smolvlm-Q8_0.gguf https://huggingface.co/ggml-org/SmolVLM2-256M-Video-Instruct-GGUF/resolve/main/SmolVLM2-256M-Video-Instruct-Q8_0.gguf \
    && curl -sL -o smolvlm-mmproj-Q8_0.gguf https://huggingface.co/ggml-org/SmolVLM2-256M-Video-Instruct-GGUF/resolve/main/mmproj-SmolVLM2-256M-Video-Instruct-Q8_0.gguf \
    && curl -sL -o coder-IQ3_M.gguf https://huggingface.co/bartowski/Qwen2.5-Coder-0.5B-Instruct-GGUF/resolve/main/Qwen2.5-Coder-0.5B-Instruct-IQ3_M.gguf \
    && curl -sL -o granite-4.0-h-350m-Q5_K_M.gguf https://huggingface.co/unsloth/granite-4.0-h-350m-GGUF/resolve/main/granite-4.0-h-350m-Q5_K_M.gguf \
    && curl -sL -o LFM2.5-VL-450M-Q4_0.gguf https://huggingface.co/LiquidAI/LFM2.5-VL-450M-GGUF/resolve/main/LFM2.5-VL-450M-Q4_0.gguf \
    && curl -sL -o mmproj-Q8_0.gguf https://huggingface.co/LiquidAI/LFM2.5-VL-450M-GGUF/resolve/main/mmproj-LFM2.5-VL-450m-Q8_0.gguf \
    && curl -sL -o LFM-LICENSE https://huggingface.co/LiquidAI/LFM2.5-VL-450M-GGUF/resolve/main/LICENSE \
    && ls -lh

FROM python:3.12-slim
COPY --from=fetch /opt/llama /opt/llama
COPY --from=fetch /opt/models /opt/models
WORKDIR /app
COPY server.py .
ENV PORT=8080 MODEL_DIR=/opt/models LLAMA_SERVER_BIN=/opt/llama/llama-server \
    LD_LIBRARY_PATH=/opt/llama
EXPOSE 8080
CMD ["python3", "server.py"]
