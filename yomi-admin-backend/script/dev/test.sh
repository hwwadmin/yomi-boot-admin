#!/usr/bin/env bash
# 单元测试：各 module；排除 apps/server/test 集成目录
# 用法: bash script/dev/test.sh
# 集成测试请先启动服务后执行: go test ./apps/server/test -v（在 module-mono 根或 apps/server 下）

set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
# shellcheck source=workspace-modules.sh
source "$(dirname "$0")/workspace-modules.sh"

for mod in "${WORKSPACE_MODULES[@]}"; do
  # 先检查 go list 的退出码。进程替换或 || true 会把加载失败伪装成“没有测试”。
  listed="$(cd "${root}/${mod}" && go list -f '{{if or (len .TestGoFiles) (len .XTestGoFiles)}}{{.ImportPath}}{{end}}' ./...)"
  mapfile -t packages < <(printf '%s\n' "$listed" | tr -d '\r' | grep -Ev '^$|/test($|/)')
  if ((${#packages[@]} == 0)); then
    echo "[test] skip ${mod}: no unit tests"
    continue
  fi
  echo "[test] go test in ${mod} (${#packages[@]} packages)"
  # 架构测试读取其他模块的源码，不能依赖当前模块的测试缓存。
  flags=()
  if [[ "$mod" == "apps/server" ]]; then flags+=(-count=1); fi
  (cd "${root}/${mod}" && go test "${flags[@]}" "${packages[@]}")
done
