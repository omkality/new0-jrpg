"""Temporary Docker/HTTPS preview. Uses an explicit project to isolate its data."""

import argparse
import hashlib
import os
import re
import subprocess
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def local_settings():
    values = {}
    for path in (ROOT / ".env.example", ROOT / ".env"):
        if path.exists():
            for line in path.read_text(encoding="utf-8-sig").splitlines():
                if "=" in line and not line.lstrip().startswith("#"):
                    k, v = line.split("=", 1)
                    values[k.strip()] = v.strip().strip('"').strip("'")
    return {**values, **os.environ}


def launch_query(args):
    if args.castle:
        return "chapter=forest&check=castle"
    if args.chapter:
        return "chapter=forest&check=1" if args.autoplay else "chapter=forest"
    return "check=1" if args.action == "bind" else ""


def verified_bundle(url, run):
    # The preview image is built inside Docker. A host dist/ can be stale or absent.
    root = "/usr/share/nginx/html"
    local = run("exec", "-T", "web", "cat", f"{root}/index.html", capture=True).stdout
    with urllib.request.urlopen(url + "/", timeout=20) as response:
        if response.status != 200 or response.geturl() != url + "/":
            raise SystemExit("Не удалось проверить публичную страницу игры.")
        public = response.read().decode("utf-8")
    pattern = re.compile(r'src="/assets/index-([a-zA-Z0-9_-]+)\.js"')
    versions = pattern.findall(local)
    if len(versions) != 1 or versions != pattern.findall(public):
        raise SystemExit("Хеши публичной и локальной сборок не совпадают или не найдены.")

    # A cached page or an HTML fallback can still reference the expected file name.
    version = versions[0]
    asset = f"/assets/index-{version}.js"
    checksum = run("exec", "-T", "web", "sha256sum", root + asset, capture=True).stdout.split()
    digest = hashlib.sha256()
    with urllib.request.urlopen(url + asset, timeout=20) as response:
        if response.status != 200 or response.geturl() != url + asset:
            raise SystemExit("Не удалось проверить публичный файл игры.")
        while chunk := response.read(65536):
            digest.update(chunk)
    if not checksum or checksum[0] != digest.hexdigest():
        raise SystemExit("Содержимое публичного файла игры отличается от локальной сборки.")
    return version


def main():
    parser = argparse.ArgumentParser(description="Временная HTTPS-демка и автопроверка устройств")
    parser.add_argument("action", choices=["start", "status", "url", "bind", "report", "stop"])
    parser.add_argument("--chapter", choices=["forest"], help="Открыть портретную главу в url или bind")
    parser.add_argument("--castle", action="store_true", help="Запустить автопрохождение замка в url или bind")
    parser.add_argument(
        "--autoplay", action="store_true", help="Запустить автопрохождение портретной главы с замером FPS"
    )
    args = parser.parse_args()
    if args.chapter and args.action not in {"url", "bind"}:
        parser.error("--chapter applies to url and bind")
    if args.castle and args.action not in {"url", "bind"}:
        parser.error("--castle applies to url and bind")
    if args.autoplay and not (args.chapter or args.castle):
        parser.error("--autoplay requires --chapter forest")
    values = local_settings()
    project = values.get("PREVIEW_PROJECT_NAME", "new0-preview")
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]*", project):
        parser.error("PREVIEW_PROJECT_NAME must be a Docker Compose project name")
    if project == values.get("COMPOSE_PROJECT_NAME", "new0-game"):
        parser.error("Preview and main Compose projects must have different names")
    command = [
        "docker",
        "compose",
        "--project-name",
        project,
        "-f",
        str(ROOT / "compose.yaml"),
        "-f",
        str(ROOT / "compose.preview.yaml"),
        "--profile",
        "preview",
    ]

    def run(*parts, capture=False):
        return subprocess.run(
            command + list(parts), cwd=ROOT, env=values, check=True, text=True, capture_output=capture
        )

    if args.action == "start":
        run("up", "-d", "--build", "--wait")
        print("HTTPS-адрес: python scripts/preview.py url")
    elif args.action == "status":
        run("ps")
    elif args.action == "stop":
        run("down")  # Persist the isolated volume and device reports.
    elif args.action == "report":
        run("exec", "-T", "api", "python", "-m", "app.device_report")
    else:
        logs = run("logs", "--no-log-prefix", "tunnel", capture=True)
        urls = re.findall(r"https://[a-z0-9-]+\.trycloudflare\.com", logs.stdout + logs.stderr)
        if not urls:
            raise SystemExit("Туннель ещё не сообщил HTTPS-адрес. Проверь status и повтори url.")
        url = urls[-1]
        with urllib.request.urlopen(url + "/api/health", timeout=20) as response:
            if response.status != 200:
                raise SystemExit("HTTPS-проверка не прошла")
        entry = launch_query(args)
        if args.action == "url":
            print(f"{url}/?{entry}" if entry else url)
        else:
            version = verified_bundle(url, run)
            launch_url = f"{url}/?{entry}&v={version}"
            run("exec", "-T", "api", "python", "-m", "app.configure_bot", "--url", launch_url)
            print("Проверенный адрес кнопки: " + launch_url)
            path = ROOT / ".env"
            if path.exists():
                lines = path.read_text(encoding="utf-8-sig").splitlines()
                lines = [f"PUBLIC_APP_URL={url}" if line.startswith("PUBLIC_APP_URL=") else line for line in lines]
                if not any(line.startswith("PUBLIC_APP_URL=") for line in lines):
                    lines.append(f"PUBLIC_APP_URL={url}")
                path.write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
