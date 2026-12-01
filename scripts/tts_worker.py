import sys
import json
import asyncio
import base64
import edge_tts

async def synthesize_one(req_id: str, voice: str, text: str, rate: str):
    try:
        comm = edge_tts.Communicate(text, voice, rate=rate)
        async for chunk in comm.stream():
            if chunk["type"] == "audio" and chunk["data"]:
                b64 = base64.b64encode(chunk["data"]).decode("ascii")
                sys.stdout.write(json.dumps({"id": req_id, "b64": b64}) + "\n")
                sys.stdout.flush()
        sys.stdout.write(json.dumps({"id": req_id, "done": True}) + "\n")
        sys.stdout.flush()
    except Exception as exc:
        sys.stdout.write(json.dumps({"id": req_id, "error": str(exc)}) + "\n")
        sys.stdout.flush()

async def main():
    loop = asyncio.get_running_loop()
    reader = asyncio.StreamReader()
    protocol = asyncio.StreamReaderProtocol(reader)
    await loop.connect_read_pipe(lambda: protocol, sys.stdin)

    while True:
        raw = await reader.readline()
        if not raw:
            break
        line = raw.decode("utf-8", errors="ignore").strip()
        if not line:
            continue
        try:
            payload = json.loads(line)
            req_id = str(payload["id"])
            voice = str(payload.get("voice") or "hi-IN-SwaraNeural")
            text = str(payload.get("text") or "")
            rate = str(payload.get("rate") or "+10%")
            asyncio.create_task(synthesize_one(req_id, voice, text, rate))
        except Exception:
            continue

if __name__ == "__main__":
    asyncio.run(main())
