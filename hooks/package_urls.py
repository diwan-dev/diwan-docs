"""Serves each package's pages under <package>/<version>/ and publishes docs.json.

The pages live in docs/<lang>/<package>/ with no version folder, because one branch holds one
version. This hook moves them in the built site to <package>/main/ (the version the branch
builds), so the local preview uses the same links as the published site: /diwan/<package>/<version>/.
It also copies docs.json into the site root, where the package and version switcher reads it.
"""
import json
import os
import shutil
from pathlib import Path

from mkdocs.plugins import event_priority

MANIFEST = "docs.json"
BUILT_VERSION = "main"


def _package_keys(config):
    manifest = Path(config["config_file_path"]).parent / MANIFEST
    with manifest.open(encoding="utf-8") as handle:
        return [package["key"] for package in json.load(handle)["packages"]]


def _versioned(dest_uri, keys):
    """Returns dest_uri with the version inserted after the package, or None when it is no package page."""
    parts = dest_uri.split("/")
    start = 1 if len(parts) > 2 and parts[0] not in keys and parts[1] in keys else 0
    if len(parts) - start < 2 or parts[start] not in keys:
        return None
    return "/".join(parts[: start + 1] + [BUILT_VERSION] + parts[start + 1 :])


@event_priority(-100)  # after the i18n plugin has placed each language's files
def on_files(files, config, **kwargs):
    keys = _package_keys(config)
    for file in files:
        versioned = _versioned(file.dest_uri, keys)
        if versioned:
            file.dest_uri = versioned
            file.__dict__.pop("url", None)
            file.abs_dest_path = os.path.normpath(os.path.join(config["site_dir"], file.dest_path))
    return files


def on_post_build(config, **kwargs):
    source = Path(config["config_file_path"]).parent / MANIFEST
    shutil.copyfile(source, Path(config["site_dir"]) / MANIFEST)
