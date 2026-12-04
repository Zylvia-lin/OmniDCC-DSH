"""Install OmniDCC DCC-side bridges (Houdini, Nuke, Maya) for DSH without touching Codex config.

Reuses upstream OmniDCC's own bridge generation helpers (`install_codex`, `install_nuke`,
`install_maya`) so upstream changes stay automatically in sync.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from datetime import datetime
from pathlib import Path


def _documents_dirs() -> list[Path]:
    home = Path.home()
    candidates = [home / "Documents"]
    one_drive = os.environ.get("OneDrive")
    if one_drive:
        candidates.append(Path(one_drive) / "Documents")
    unique: list[Path] = []
    seen: set[str] = set()
    for path in candidates:
        key = os.path.normcase(str(path))
        if key not in seen and path.is_dir():
            seen.add(key)
            unique.append(path)
    return unique


def _find_houdini_pref_dir() -> Path | None:
    env_dir = os.environ.get("HOUDINI_USER_PREF_DIR")
    if env_dir and Path(env_dir).is_dir():
        return Path(env_dir).resolve()
    matches: list[tuple[tuple[int, ...], Path]] = []
    for doc_dir in _documents_dirs():
        for entry in doc_dir.iterdir():
            if not entry.is_dir():
                continue
            hit = re.fullmatch(r"houdini(\d+\.\d+)", entry.name, re.IGNORECASE)
            if hit:
                ver = tuple(int(part) for part in hit.group(1).split("."))
                matches.append((ver, entry.resolve()))
    if not matches:
        return None
    matches.sort(key=lambda item: item[0], reverse=True)
    return matches[0][1]


def _detect_nuke_installed() -> bool:
    nuke_home = Path.home() / ".nuke"
    if nuke_home.is_dir():
        return True
    for root_var in ("ProgramFiles", "ProgramFiles(x86)"):
        root = os.environ.get(root_var)
        if not root or not Path(root).is_dir():
            continue
        for entry in Path(root).iterdir():
            if entry.is_dir() and re.match(r"^Nuke\d+\.\d+v\d+$", entry.name):
                return True
    return False


def _find_maya_modules_dir() -> Path | None:
    for doc_dir in _documents_dirs():
        maya_dir = doc_dir / "maya"
        if maya_dir.is_dir():
            return maya_dir / "modules"
    return None


def _backup_file(path: Path, backup_dir: Path) -> None:
    if not path.exists():
        return
    backup_dir.mkdir(parents=True, exist_ok=True)
    target = backup_dir / path.name
    target.write_bytes(path.read_bytes())


def _atomic_write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f"{path.name}.omnidcc-dsh.tmp")
    tmp.write_text(content, encoding="utf-8", newline="\n")
    os.replace(tmp, path)


def _install_houdini(omnidcc_root: Path, port: int, backup_dir: Path) -> dict[str, object]:
    pref_dir = _find_houdini_pref_dir()
    if pref_dir is None:
        return {"dcc": "houdini", "status": "skipped", "reason": "Houdini user pref directory not found"}

    import install_codex  # type: ignore[import-not-found]
    from omnidcc.houdini_runtime import prepare_runtime, upstream_plugin

    install_codex.ROOT = omnidcc_root
    prepare_runtime(omnidcc_root, upstream_plugin())

    package_path = pref_dir / "packages" / "omnidcc.json"
    old_packages = [pref_dir / "packages" / "fxhoudinimcp.json", pref_dir / "packages" / "fx-agent.json"]
    existing = next((p for p in (package_path, *old_packages) if p.exists()), None)
    rendered = install_codex.houdini_package(port, existing)

    _backup_file(package_path, backup_dir)
    _atomic_write_text(package_path, rendered)
    return {"dcc": "houdini", "status": "installed", "path": str(package_path), "port": port}


def _install_nuke(omnidcc_root: Path, port: int, data_root: Path, backup_dir: Path) -> dict[str, object]:
    if not _detect_nuke_installed():
        return {"dcc": "nuke", "status": "skipped", "reason": "Nuke installation / ~/.nuke not found"}

    import install_nuke  # type: ignore[import-not-found]

    install_nuke.ROOT = omnidcc_root
    install_nuke.prepare_vendor(omnidcc_root / "integrations" / "nuke" / "vendor")

    menu_path = Path.home() / ".nuke" / "menu.py"
    original = menu_path.read_text(encoding="utf-8") if menu_path.exists() else ""
    rendered = install_nuke.menu_content(original, omnidcc_root, port, data_root=data_root)

    _backup_file(menu_path, backup_dir)
    _atomic_write_text(menu_path, rendered)
    return {"dcc": "nuke", "status": "installed", "path": str(menu_path), "port": port}


def _install_maya(omnidcc_root: Path, data_root: Path, backup_dir: Path) -> dict[str, object]:
    modules_dir = _find_maya_modules_dir()
    if modules_dir is None:
        return {"dcc": "maya", "status": "skipped", "reason": "Maya user directory (Documents/maya) not found"}

    import install_maya  # type: ignore[import-not-found]

    install_maya.ROOT = omnidcc_root
    mod_path = modules_dir / "omnidcc_maya.mod"
    rendered = install_maya.module_content(omnidcc_root, data_root)

    _backup_file(mod_path, backup_dir)
    _atomic_write_text(mod_path, rendered)
    return {"dcc": "maya", "status": "installed", "path": str(mod_path)}


def main() -> int:
    parser = argparse.ArgumentParser(description="Install OmniDCC DCC bridges for DSH.")
    parser.add_argument("--omnidcc-root", type=Path, required=True)
    parser.add_argument("--data-root", type=Path, required=True)
    parser.add_argument("--target", choices=("auto", "houdini", "nuke", "maya", "all"), default="auto")
    parser.add_argument("--houdini-port", type=int, default=18186)
    parser.add_argument("--nuke-port", type=int, default=8187)
    args = parser.parse_args()

    omnidcc_root = args.omnidcc_root.resolve()
    data_root = args.data_root.resolve()
    scripts_dir = omnidcc_root / "scripts"
    if str(scripts_dir) not in sys.path:
        sys.path.insert(0, str(scripts_dir))

    targets = ["houdini", "nuke", "maya"] if args.target in ("auto", "all") else [args.target]
    stamp = datetime.now().strftime("dsh-dcc-%Y%m%d-%H%M%S")
    backup_dir = Path.home() / ".omnidcc-install-backups" / stamp

    results: list[dict[str, object]] = []
    has_error = False

    for target in targets:
        try:
            if target == "houdini":
                results.append(_install_houdini(omnidcc_root, args.houdini_port, backup_dir))
            elif target == "nuke":
                results.append(_install_nuke(omnidcc_root, args.nuke_port, data_root, backup_dir))
            elif target == "maya":
                results.append(_install_maya(omnidcc_root, data_root, backup_dir))
        except Exception as exc:  # noqa: BLE001
            has_error = True
            results.append({"dcc": target, "status": "error", "error": str(exc)})

    print(json.dumps({"ok": not has_error, "results": results}, ensure_ascii=False))
    return 1 if has_error else 0


if __name__ == "__main__":
    raise SystemExit(main())
