#!/usr/bin/env python3
"""Copy the single-file build and package a clean project ZIP for delivery."""
from pathlib import Path
import shutil
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT.parent
HTML_NAME = "para-a-beti-original.html"
ZIP_NAME = "para-a-beti-atualizado.zip"
EXCLUDED_DIRS = {
    ".git", ".cache", "node_modules", "dist", "coverage", "build",
    ".aistudio", "shots",
}
EXCLUDED_FILES = {
    "metadata.json", "preview-title.png", "preview-game.png",
    "final-desktop.png", "final-mobile.png",
}

source_html = ROOT / HTML_NAME
if not source_html.is_file() or source_html.stat().st_size < 1024 * 1024:
    raise SystemExit("HTML single-file ausente ou inesperadamente pequeno; rode build e make_single.py antes.")

delivered_html = OUTPUT_DIR / HTML_NAME
shutil.copy2(source_html, delivered_html)
archive_path = OUTPUT_DIR / ZIP_NAME

included = 0
mp3_count = 0
with zipfile.ZipFile(archive_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
    for file_path in sorted(ROOT.rglob("*")):
        if not file_path.is_file() or file_path.is_symlink():
            continue
        relative = file_path.relative_to(ROOT)
        parts = relative.parts
        if any(part in EXCLUDED_DIRS for part in parts):
            continue
        if relative.name in EXCLUDED_FILES or relative.name.endswith(".log"):
            continue
        if relative.name.startswith(".env") and relative.as_posix() != ".env.example":
            continue
        if relative.as_posix().startswith("public/voice-assets/") and relative.suffix.lower() == ".mp3":
            mp3_count += 1
        archive.write(file_path, relative.as_posix())
        included += 1

with zipfile.ZipFile(archive_path, "r") as archive:
    names = archive.namelist()
    unsafe = [name for name in names if any(part in EXCLUDED_DIRS for part in Path(name).parts)]
    secret_envs = [name for name in names if Path(name).name.startswith(".env") and name != ".env.example"]
    if unsafe or secret_envs:
        archive_path.unlink(missing_ok=True)
        raise SystemExit("ZIP recusado: contém caminho excluído ou arquivo .env não permitido.")
    if ".env.example" not in names:
        archive_path.unlink(missing_ok=True)
        raise SystemExit("ZIP incompleto: .env.example não foi incluído.")

print(f"HTML pronto: {delivered_html} ({delivered_html.stat().st_size / 1024 / 1024:.2f} MiB)")
print(f"ZIP seguro: {archive_path} ({archive_path.stat().st_size / 1024 / 1024:.2f} MiB; {included} arquivos; {mp3_count} MP3s)")
