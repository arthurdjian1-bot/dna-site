#!/usr/bin/env python3
import hashlib
import json
import mimetypes
import os
import socket
import time
import urllib.error
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
TOKEN = os.environ["VERCEL_TOKEN"]
PROJECT_NAME = os.environ.get("VERCEL_PROJECT_NAME", "dna-site")
EXCLUDE_NAMES = {".git", ".github", ".DS_Store"}
EXCLUDE_SUFFIXES = {".docx"}
TIMEOUT = 180
MAX_RETRIES = 5


def iter_site_files():
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT)
        if any(part in EXCLUDE_NAMES for part in rel.parts):
            continue
        if path.name in EXCLUDE_NAMES or path.suffix.lower() in EXCLUDE_SUFFIXES:
            continue
        yield path, str(rel).replace("\\", "/")


def request_json(url, method="GET", data=None, headers=None, timeout=TIMEOUT):
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
        return json.loads(raw) if raw else {}


def upload_blob(sha, data, content_type, rel_str):
    headers = {
        "Authorization": f"Bearer {TOKEN}",
        "x-vercel-digest": sha,
        "Content-Type": content_type,
    }
    for attempt in range(1, MAX_RETRIES + 1):
        req = urllib.request.Request(
            "https://api.vercel.com/v2/now/files",
            data=data,
            method="POST",
            headers=headers,
        )
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                resp.read()
            return
        except urllib.error.HTTPError as err:
            body = err.read().decode("utf-8", "replace")
            if err.code == 409:
                return
            if attempt == MAX_RETRIES:
                raise RuntimeError(f"Upload failed for {rel_str}: {err.code} {body}") from err
            time.sleep(2 * attempt)
        except (urllib.error.URLError, socket.timeout, TimeoutError) as err:
            if attempt == MAX_RETRIES:
                raise RuntimeError(f"Upload timed out for {rel_str}: {err}") from err
            time.sleep(2 * attempt)


def main():
    all_files = []
    unique_blobs = {}

    for path, rel_str in iter_site_files():
        data = path.read_bytes()
        sha = hashlib.sha1(data).hexdigest()
        content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        all_files.append({"file": rel_str, "sha": sha, "size": len(data)})
        unique_blobs.setdefault(sha, (data, content_type, rel_str))

    print(f"Deploying {len(all_files)} files ({len(unique_blobs)} unique blobs)")

    for idx, (sha, (data, content_type, rel_str)) in enumerate(unique_blobs.items(), start=1):
        upload_blob(sha, data, content_type, rel_str)
        if idx == 1 or idx % 10 == 0 or idx == len(unique_blobs):
            print(f"Uploaded {idx}/{len(unique_blobs)} blobs")

    payload = {
        "name": PROJECT_NAME,
        "target": "production",
        "public": True,
        "files": all_files,
        "projectSettings": {
            "framework": None,
        },
    }

    deployment = request_json(
        "https://api.vercel.com/v13/deployments?forceNew=1&skipAutoDetectionConfirmation=1",
        method="POST",
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Content-Type": "application/json",
        },
    )

    deployment_id = deployment["id"]
    deployment_url = deployment["url"]
    print(f"Deployment created: https://{deployment_url}")

    for _ in range(90):
        time.sleep(2)
        info = request_json(
            f"https://api.vercel.com/v13/deployments/{deployment_id}",
            headers={"Authorization": f"Bearer {TOKEN}"},
        )
        ready_state = info.get("readyState")
        if ready_state == "READY":
            aliases = info.get("alias") or []
            final_url = aliases[0] if aliases else info.get("url", deployment_url)
            print(f"Production URL: https://{final_url}")
            return
        if ready_state == "ERROR":
            raise RuntimeError(json.dumps(info, indent=2))

    raise RuntimeError("Timed out while waiting for Vercel deployment to become ready")


if __name__ == "__main__":
    main()
