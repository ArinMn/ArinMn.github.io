FROM python:3.12-slim
# espeak-ng: Piper phonemizer. piper-tts extras zh/ja/th add the
# pinyin/OpenJTalk/TLTK phonemizers those three voices need.
RUN apt-get update && apt-get install -y --no-install-recommends espeak-ng \
    && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir "piper-tts[zh,ja,th]"
WORKDIR /app
COPY server.py .
ENV PORT=8080 VOICE_DIR=/tmp/piper-voices
EXPOSE 8080
CMD ["python3", "server.py"]
