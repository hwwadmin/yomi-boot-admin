#!/usr/bin/env bash
# 按 go.work 发现所有主模块，不再维护第二份清单。
# 用法: source script/dev/workspace-modules.sh

module_paths="$(cd "${root}" && go list -m -f '{{.Path}}')"
WORKSPACE_MODULES=()
while IFS= read -r mod; do
  mod="${mod%$'\r'}"
  case "$mod" in
    yomi-admin-backend/apps/server|yomi-admin-backend/persist|yomi-admin-backend/domains/*)
      WORKSPACE_MODULES+=("${mod#yomi-admin-backend/}") ;;
    *) echo "未识别的工作区模块: $mod" >&2; exit 1 ;;
  esac
done <<< "$module_paths"
