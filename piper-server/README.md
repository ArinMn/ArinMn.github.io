# Agent Vahagn Piper server

Copyright © 2026 Arin Menasakanian. All rights reserved.

Server-side Piper talk-back for Agent Vahagn, deployed on Render free
(plan: free, no card) from the root `render.yaml` Blueprint.

- Voices download lazily on the Render server from GitHub Release
  `voices-v1` (~63 MB per voice, cached in ephemeral disk).
- Nothing downloads to a visitor's phone or PC; visitors receive audio only.
- `POST /tts` requires header `X-Agent-Vahagn-Secret` matching the
  `PIPER_SHARED_SECRET` environment variable (Render-generated).
- `GET /health` lists the 20 languages and cached voices.
- Free tier sleeps after 15 minutes idle; first request wakes it (~1 min)
  and may re-download the voice.
