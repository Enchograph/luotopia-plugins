#!/usr/bin/env python3
"""Validate every plugin folder in function-plugins/ without building anything.

The repository is the package: a plugin folder with manifest.json, main.js and
LICENSE.txt is exactly what the app downloads. This script mirrors the host
checks so a bad folder fails in CI instead of on a user's device.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLUGINS = ROOT / "function-plugins"
OFFICIAL = ROOT / "official-plugins.json"

ID_RE = re.compile(r"^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$")
LOCAL_ID_RE = re.compile(r"^[a-z][a-z0-9_-]{0,47}$")
VERSION_RE = re.compile(r"^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$")
HOST_RE = re.compile(
    r"^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$"
)
CONFIG_KEY_RE = re.compile(r"^[a-zA-Z][a-zA-Z0-9_]{0,47}$")
ICONS = {
    "timer", "tune", "home", "list", "forum", "school", "settings",
    "book", "calendar", "star", "code", "cloud", "chart", "info",
}
COLORS = {"sky", "blue", "green", "amber", "purple", "pink", "slate"}
PERMISSIONS = {"storage.self", "network.https", "schoolTimetable.read"}
MODERN_PERMISSIONS = PERMISSIONS | {"location.read"}
SLOTS = {"campusCard"}
FILES = {"manifest.json", "main.js", "LICENSE.txt", "README.md", "CHANGELOG.md"}
LIMITS = {"manifest.json": 64 * 1024, "main.js": 2 * 1024 * 1024, "LICENSE.txt": 1024 * 1024}


class Invalid(Exception):
    pass


def fail(message: str) -> None:
    raise Invalid(message)


def load_json(text: str) -> dict:
    def no_duplicates(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                fail(f"duplicate JSON key: {key}")
            result[key] = value
        return result

    try:
        value = json.loads(text, object_pairs_hook=no_duplicates)
    except Invalid:
        raise
    except Exception as error:
        fail(f"invalid JSON: {error}")
    if not isinstance(value, dict):
        fail("manifest must be a JSON object")
    return value


def require(condition: bool, message: str) -> None:
    if not condition:
        fail(message)


def text(value, limit: int, field: str, allow_empty: bool = False) -> str:
    require(isinstance(value, str), f"{field} must be a string")
    require(allow_empty or value, f"{field} must not be empty")
    require(len(value) <= limit, f"{field} exceeds {limit} characters")
    return value


def string_list(value, limit: int, field: str) -> list[str]:
    require(isinstance(value, list), f"{field} must be a list")
    require(len(value) <= limit, f"{field} exceeds {limit} entries")
    require(all(isinstance(item, str) for item in value), f"{field} must contain strings")
    require(len(set(value)) == len(value), f"{field} contains duplicates")
    return value


def validate_field(field: dict, value, where: str) -> None:
    kind = field.get("type")
    if kind in {"text", "input"}:
        limit = field.get("maxLength")
        require(isinstance(limit, int) and 0 < limit <= 4096, f"{where}.maxLength invalid")
        require(isinstance(value, str) and len(value) <= limit, f"{where} text too long")
    elif kind == "number":
        minimum, maximum = field.get("min"), field.get("max")
        require(
            isinstance(minimum, (int, float))
            and isinstance(maximum, (int, float))
            and minimum <= maximum,
            f"{where} range invalid",
        )
        require(
            isinstance(value, (int, float))
            and not isinstance(value, bool)
            and minimum <= value <= maximum,
            f"{where} value outside range",
        )
    elif kind in {"boolean", "toggle"}:
        require(isinstance(value, bool), f"{where} must be boolean")
    elif kind in {"choice", "select"}:
        options = field.get("options")
        require(isinstance(options, list) and 1 <= len(options) <= 100, f"{where} options invalid")
        keys = set()
        for option in options:
            require(isinstance(option, dict), f"{where} option must be an object")
            require(set(option) == {"value", "label"}, f"{where} option fields invalid")
            option_key = text(option["value"], 128, f"{where}.value")
            text(option["label"], 128, f"{where}.label")
            require(option_key not in keys, f"{where} duplicate option")
            keys.add(option_key)
        require(isinstance(value, str) and value in keys, f"{where} value not in options")
    else:
        fail(f"{where} has unsupported type {kind!r}")


def validate_manifest(manifest: dict, folder: str) -> None:
    allowed = {
        "schemaVersion", "apiVersion", "id", "name", "version", "entry",
        "description", "author", "license", "permissions", "networkHosts",
        "views", "contributions", "config", "aiTools",
    }
    require(set(manifest) <= allowed, "manifest fields must be known: " + ", ".join(sorted(allowed)))
    require(set(manifest) >= allowed - {"aiTools"}, "manifest is missing required fields")
    api_version = manifest["apiVersion"]
    require(
        type(manifest["schemaVersion"]) is int
        and manifest["schemaVersion"] == 1
        and type(api_version) is int
        and api_version in (1, 2, 3, 4),
        "unsupported schema/api version",
    )
    if "aiTools" in manifest:
        require(api_version >= 3, "aiTools requires apiVersion 3")
        require(isinstance(manifest["aiTools"], list) and len(manifest["aiTools"]) <= 16, "aiTools must be 0..16 entries")
    plugin_id = text(manifest["id"], 96, "id")
    require(ID_RE.fullmatch(plugin_id) is not None, "id format invalid")
    require(not plugin_id.startswith("luotopia."), "luotopia.* IDs are reserved for the app")
    require(plugin_id == folder, "folder name must equal manifest id")
    for field in ("name", "description", "author", "license"):
        text(manifest[field], 2000 if field == "description" else 128, field)
    require(VERSION_RE.fullmatch(text(manifest["version"], 32, "version")) is not None, "version must be major.minor.patch")
    require(manifest["entry"] == "main.js", "entry must be main.js")

    permissions = string_list(manifest["permissions"], 4, "permissions")
    allowed_permissions = MODERN_PERMISSIONS if api_version >= 2 else PERMISSIONS
    require(set(permissions) <= allowed_permissions, "unsupported permission")
    require(
        "location.read" not in permissions or api_version >= 2,
        "location.read requires apiVersion 2",
    )
    hosts = string_list(manifest["networkHosts"], 16, "networkHosts")
    require(not hosts or "network.https" in permissions, "networkHosts requires network.https")
    require(all(HOST_RE.fullmatch(host) is not None for host in hosts), "networkHosts must be exact domains")

    views = string_list(manifest["views"], 32, "views")
    require(views, "views must not be empty")
    require(all(LOCAL_ID_RE.fullmatch(view) is not None for view in views), "view id invalid")

    contributions = manifest["contributions"]
    require(isinstance(contributions, list) and 1 <= len(contributions) <= 32, "contributions must be 1..32")
    seen = set()
    for index, contribution in enumerate(contributions):
        where = f"contributions[{index}]"
        require(isinstance(contribution, dict), f"{where} must be an object")
        require(set(contribution) <= {"id", "slot", "title", "icon", "viewId", "allowedViews", "size", "color", "group"}, f"{where} has unknown fields")
        contribution_id = text(contribution.get("id"), 48, f"{where}.id")
        require(LOCAL_ID_RE.fullmatch(contribution_id) is not None, f"{where}.id invalid")
        require(contribution_id not in seen, f"{where}.id duplicate")
        seen.add(contribution_id)
        require(contribution.get("slot") in SLOTS, f"{where}.slot unsupported")
        text(contribution.get("title"), 64, f"{where}.title")
        require(contribution.get("icon") in ICONS, f"{where}.icon unsupported")
        allowed_views = string_list(contribution.get("allowedViews"), 32, f"{where}.allowedViews")
        view_id = contribution.get("viewId")
        require(view_id in views and view_id in allowed_views and set(allowed_views) <= set(views), f"{where} view permissions invalid")
        if "size" in contribution:
            require(contribution["slot"] == "campusCard" and contribution["size"] in {"small", "wide"}, f"{where}.size invalid")
        if "color" in contribution:
            require(contribution["slot"] == "campusCard" and contribution["color"] in COLORS, f"{where}.color invalid")
        if "group" in contribution:
            require(contribution["slot"] == "settingsRow" and contribution["group"] == "extensions", f"{where}.group invalid")

    config = manifest["config"]
    require(isinstance(config, list) and len(config) <= 32, "config must be a list of at most 32 fields")
    keys = set()
    for index, field in enumerate(config):
        where = f"config[{index}]"
        require(isinstance(field, dict), f"{where} must be an object")
        require(set(field) <= {"key", "type", "label", "default", "min", "max", "maxLength", "options"}, f"{where} has unknown fields")
        key = text(field.get("key"), 48, f"{where}.key")
        require(CONFIG_KEY_RE.fullmatch(key) is not None and key not in keys, f"{where}.key invalid or duplicate")
        keys.add(key)
        text(field.get("label"), 128, f"{where}.label")
        require("default" in field, f"{where}.default missing")
        validate_field(field, field["default"], where)


def validate_folder(folder: Path) -> dict:
    require(folder.is_dir(), f"{folder} is not a directory")
    require(ID_RE.fullmatch(folder.name) is not None, "folder name must be a lowercase plugin id")
    files = {path.name for path in folder.iterdir() if path.is_file()}
    unknown = files - FILES
    require(not unknown, f"unknown files: {', '.join(sorted(unknown))}")
    require({"manifest.json", "main.js", "LICENSE.txt"} <= files, "manifest.json, main.js and LICENSE.txt are required")

    decoded = {}
    for name, limit in LIMITS.items():
        path = folder / name
        size = path.stat().st_size
        require(size <= limit, f"{name} exceeds {limit} bytes")
        try:
            decoded[name] = path.read_text(encoding="utf-8")
        except UnicodeDecodeError as error:
            fail(f"{name} is not UTF-8: {error}")
    require(decoded["main.js"].strip(), "main.js must not be empty")
    require(decoded["LICENSE.txt"].strip(), "LICENSE.txt must not be empty")

    manifest = load_json(decoded["manifest.json"])
    validate_manifest(manifest, folder.name)
    return manifest


def validate_official(path: Path) -> int:
    if not path.exists():
        return 0
    document = load_json(path.read_text(encoding="utf-8"))
    require(isinstance(document, dict), "official metadata must be an object")
    require(document.get("schema") == 1, "unsupported official schema")
    plugins = document.get("plugins")
    require(isinstance(plugins, list) and plugins, "official plugins must be a non-empty list")
    seen = set()
    for index, entry in enumerate(plugins):
        where = f"official[{index}]"
        require(isinstance(entry, dict), f"{where} must be an object")
        require(
            set(entry) <= {"id", "name", "description", "version", "icon", "color", "kind", "route"},
            f"{where} has unknown fields",
        )
        plugin_id = text(entry.get("id"), 96, f"{where}.id")
        require(ID_RE.fullmatch(plugin_id) is not None and plugin_id not in seen, f"{where}.id invalid or duplicate")
        seen.add(plugin_id)
        text(entry.get("name"), 64, f"{where}.name")
        text(entry.get("description"), 500, f"{where}.description")
        version = entry.get("version")
        require(version == "内置" or (isinstance(version, str) and VERSION_RE.fullmatch(version)), f"{where}.version invalid")
        require(entry.get("icon") in ICONS, f"{where}.icon invalid")
        require(entry.get("color") in COLORS, f"{where}.color invalid")
        require(entry.get("kind") in {"native", "bundled"}, f"{where}.kind invalid")
        if "route" in entry:
            require(isinstance(entry["route"], str) and entry["route"].startswith("/"), f"{where}.route invalid")
    print(f"ok  official-plugins  {len(plugins)} entries")
    return len(plugins)


def main() -> int:
    if not PLUGINS.is_dir():
        print(f"missing directory: {PLUGINS}", file=sys.stderr)
        return 1
    errors = []
    plugins = sorted(path for path in PLUGINS.iterdir() if path.is_dir())
    if not plugins:
        print("no plugin folders found", file=sys.stderr)
        return 1
    for folder in plugins:
        try:
            manifest = validate_folder(folder)
            print(f"ok  {folder.name}  {manifest['version']}  {manifest['name']}")
        except Invalid as error:
            errors.append(f"{folder.name}: {error}")
            print(f"ERR {folder.name}: {error}", file=sys.stderr)
    try:
        validate_official(OFFICIAL)
    except Invalid as error:
        errors.append(f"official-plugins.json: {error}")
        print(f"ERR official-plugins.json: {error}", file=sys.stderr)
    if errors:
        print(f"\n{len(errors)} plugin(s) failed validation", file=sys.stderr)
        return 1
    print(f"\n{len(plugins)} plugin(s) valid")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
