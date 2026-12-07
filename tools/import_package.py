#!/usr/bin/env python3
"""Import a .luoplugin archive into function-plugins/<manifest id>/.

The archive is only a transport format for this repository. Once imported,
the folder itself is the package and the app downloads its three files
directly from Git; no catalog or pointer file is written.
"""
from __future__ import annotations

import argparse
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate import (  # noqa: E402
    Invalid,
    LIMITS,
    ROOT,
    load_json,
    text,
    validate_manifest,
)

PLUGINS = ROOT / "function-plugins"
ALLOWED = ("manifest.json", "main.js", "LICENSE.txt")


def read_archive(path: Path) -> dict[str, str]:
    try:
        with zipfile.ZipFile(path) as archive:
            infos = archive.infolist()
            if len(infos) != 3:
                raise Invalid("archive must contain exactly three files")
            names = []
            for info in infos:
                name = info.filename
                if name not in ALLOWED:
                    raise Invalid(f"unexpected archive entry: {name}")
                if info.is_dir() or info.flag_bits & 0x1:
                    raise Invalid(f"unsupported archive entry: {name}")
                if info.file_size > LIMITS[name]:
                    raise Invalid(f"{name} exceeds {LIMITS[name]} bytes")
                names.append(name)
            if set(names) != set(ALLOWED):
                raise Invalid("archive is missing manifest.json, main.js or LICENSE.txt")
            files = {}
            for name in ALLOWED:
                raw = archive.read(name)
                try:
                    files[name] = raw.decode("utf-8")
                except UnicodeDecodeError as error:
                    raise Invalid(f"{name} is not UTF-8: {error}") from error
    except zipfile.BadZipFile as error:
        raise Invalid(f"not a valid zip archive: {error}") from error
    return files


def write_text(path: Path, value: str) -> None:
    with path.open("w", encoding="utf-8", newline="\n") as stream:
        stream.write(value)


def readme(manifest: dict) -> str:
    permissions = "\n".join(f"- `{item}`" for item in manifest["permissions"]) or "- 无"
    hosts = "\n".join(f"- `{item}`" for item in manifest["networkHosts"]) or "- 无"
    entries = "\n".join(
        f"- {item['slot']} · {item['title']}" for item in manifest["contributions"]
    )
    return f"""# {manifest['name']}

{manifest['description']}

- 插件 ID：`{manifest['id']}`
- 版本：`{manifest['version']}`
- 作者：{manifest['author']}
- 许可证：{manifest['license']}

## 权限

{permissions}

## 网络域名

{hosts}

## 入口

{entries}

## 开发

直接修改本目录下的 `main.js`、`manifest.json` 或 `LICENSE.txt`，然后提交 PR。
CI 会运行 `python tools/validate.py` 校验清单与文件约束；宿主在安装时还会再次校验。
"""


def changelog(manifest: dict) -> str:
    return f"""# Changelog

## {manifest['version']}

- 从 Luotopia 应用内置插件包迁移到 `function-plugins/{manifest['id']}/`。
"""


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="path to a .luoplugin file")
    parser.add_argument("--force", action="store_true", help="overwrite an existing folder")
    args = parser.parse_args()

    try:
        files = read_archive(args.archive)
        manifest = load_json(files["manifest.json"])
        plugin_id = text(manifest.get("id"), 96, "id")
        validate_manifest(manifest, plugin_id)
    except Invalid as error:
        print(f"error: {error}", file=sys.stderr)
        return 1

    target = PLUGINS / plugin_id
    if target.exists() and not args.force:
        print(f"error: {target} already exists (use --force to overwrite)", file=sys.stderr)
        return 1
    target.mkdir(parents=True, exist_ok=True)
    for name in ALLOWED:
        write_text(target / name, files[name])
    if not (target / "README.md").exists() or args.force:
        write_text(target / "README.md", readme(manifest))
    if not (target / "CHANGELOG.md").exists() or args.force:
        write_text(target / "CHANGELOG.md", changelog(manifest))
    print(f"imported {plugin_id} {manifest['version']} -> {target}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
