package bootstrap

import (
	"errors"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/hwwadmin/yomi-boot/boot/app"
)

func buildPlan(t *testing.T, path string) (app.Plan, error) {
	t.Helper()
	b, err := New(app.Options{ConfigPath: path})
	if err != nil {
		t.Fatal(err)
	}
	runtime, err := b.Build(t.Context())
	if err != nil {
		return app.Plan{}, err
	}
	defer runtime.RequestStop(nil)
	return runtime.Plan(), nil
}

// 两套部署配置都应在建立网络连接前完成依赖检查。
func TestDeployPlan(t *testing.T) {
	t.Setenv("YOMI_ADMIN_BIZ_AUDIT_ENABLED", "true")
	t.Setenv("YOMI_ADMIN_BIZ_RBAC_CACHE_ENABLED", "true")
	t.Setenv("YOMI_ADMIN_BIZ_RBAC_CACHE_BOOTSTRAP_WARMUP", "true")
	for _, name := range []string{"dev.yml", "prod.yml"} {
		t.Run(name, func(t *testing.T) {
			plan, err := buildPlan(t, filepath.Join("..", "..", "config", name))
			if err != nil {
				t.Fatal(err)
			}
			if plan.Budget.ShutdownTimeout != 10*time.Second {
				t.Fatalf("停机预算 = %s", plan.Budget.ShutdownTimeout)
			}
			dependencies := make(map[string][]string)
			for _, step := range plan.Steps {
				dependencies[step.ID] = step.DependsOn
			}
			for _, chain := range [][]string{
				{"http.listen", "http.engine", "admin.routes", "admin.audit", "admin.modules", "db"},
				{"http.engine", "http.record", "httprecord", "admin.record-handler", "admin.modules"},
				{"admin.rbac-refresh", "admin.modules", "admin.sessions", "token"},
			} {
				for i, consumer := range chain[:len(chain)-1] {
					provider := chain[i+1]
					if !slices.Contains(dependencies[consumer], provider) {
						t.Fatalf("%s 缺少对 %s 的依赖，实际 %v", consumer, provider, dependencies[consumer])
					}
				}
			}
		})
	}
}

func TestOptionalServices(t *testing.T) {
	t.Setenv("YOMI_ADMIN_BIZ_AUDIT_ENABLED", "false")
	t.Setenv("YOMI_ADMIN_BIZ_RBAC_CACHE_ENABLED", "false")
	t.Setenv("YOMI_ADMIN_BIZ_LOGIN_GUARD_ENABLED", "false")
	raw, err := os.ReadFile(filepath.Join("..", "..", "config", "dev.yml"))
	if err != nil {
		t.Fatal(err)
	}
	cfg := strings.ReplaceAll(string(raw), "\r\n", "\n")
	cfg = strings.Replace(cfg, "http_record:\n  enabled: true", "http_record:\n  enabled: false", 1)
	cfg = strings.Replace(cfg, "ratelimit:\n  enabled: true", "ratelimit:\n  enabled: false", 1)
	path := filepath.Join(t.TempDir(), "admin.yml")
	build := func() (app.Plan, error) {
		if err := os.WriteFile(path, []byte(cfg), 0o600); err != nil {
			t.Fatal(err)
		}
		return buildPlan(t, path)
	}
	mustRequireLimiter := func() {
		t.Helper()
		if _, err := build(); !errors.Is(err, app.ErrMissing) || !strings.Contains(err.Error(), "limit.enforced") {
			t.Fatalf("启用防护时不能使用空限流实现，实际 %v", err)
		}
	}
	mustRequireLimiter() // 验证码刷新仍有限流
	cfg = strings.Replace(cfg, "refresh_interval_seconds: 1\n", "refresh_interval_seconds: 0\n", 1)
	plan, err := build()
	if err != nil {
		t.Fatal(err)
	}
	for _, id := range []string{"admin.audit", "admin.rbac-refresh", "admin.record-handler", "httprecord", "http.record"} {
		if slices.Contains(plan.CloseOrder, id) {
			t.Fatalf("关闭后仍装配 %s", id)
		}
	}
	t.Setenv("YOMI_ADMIN_BIZ_LOGIN_GUARD_ENABLED", "true")
	mustRequireLimiter()
}
