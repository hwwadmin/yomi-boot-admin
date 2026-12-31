package bootstrap

import (
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func TestDeployConfig(t *testing.T) {
	t.Setenv("YOMI_ADMIN_BIZ_AUDIT_ENABLED", "true")
	t.Setenv("YOMI_ADMIN_BIZ_RBAC_CACHE_ENABLED", "true")
	t.Setenv("YOMI_ADMIN_BIZ_RBAC_CACHE_BOOTSTRAP_WARMUP", "true")
	for _, name := range []string{"dev.yml", "prod.yml"} {
		t.Run(name, func(t *testing.T) {
			c, err := loadConfig(filepath.Join("..", "..", "config", name))
			if err != nil {
				t.Fatal(err)
			}
			if name == "dev.yml" && c.Infra.Web.HTTP.Host != "127.0.0.1" {
				t.Fatalf("dev http.host = %q, want 127.0.0.1", c.Infra.Web.HTTP.Host)
			}
			if !c.Biz.Audit.EnabledOrDefault() || !c.Biz.Rbac.Cache.EnabledOrDefault() || !c.Infra.Record.Enabled || !c.Infra.Record.CollectHTTP() {
				t.Fatal("missing deployment services")
			}
		})
	}
}

func TestRequiredServicesBeforeConnecting(t *testing.T) {
	raw, err := os.ReadFile(filepath.Join("..", "..", "config", "dev.yml"))
	if err != nil {
		t.Fatal(err)
	}
	for _, service := range []string{"db", "redis", "token"} {
		t.Run(service, func(t *testing.T) {
			text := strings.ReplaceAll(string(raw), "\r\n", "\n")
			text = strings.Replace(text, service+":\n  enabled: true", service+":\n  enabled: false", 1)
			path := filepath.Join(t.TempDir(), "dev.yml")
			if err := os.WriteFile(path, []byte(text), 0o600); err != nil {
				t.Fatal(err)
			}
			if _, err := New(path); err == nil || !strings.Contains(err.Error(), service) {
				t.Fatalf("disabled %s: %v", service, err)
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
	build := func() (serverConfig, error) {
		if err := os.WriteFile(path, []byte(cfg), 0o600); err != nil {
			t.Fatal(err)
		}
		return loadConfig(path)
	}
	mustRequireLimiter := func() {
		t.Helper()
		if _, err := build(); err == nil || !strings.Contains(err.Error(), "ratelimit") {
			t.Fatalf("启用防护时不能使用空限流实现，实际 %v", err)
		}
	}
	mustRequireLimiter() // 验证码刷新仍有限流
	cfg = strings.Replace(cfg, "refresh_interval_seconds: 1\n", "refresh_interval_seconds: 0\n", 1)
	c, err := build()
	if err != nil {
		t.Fatal(err)
	}
	if c.Biz.Audit.EnabledOrDefault() || c.Biz.Rbac.Cache.EnabledOrDefault() || c.Infra.Record.Enabled || c.Infra.Record.CollectHTTP() || c.Infra.RateLimit.EnabledOrDefault() {
		t.Fatal("optional services still enabled")
	}
	t.Setenv("YOMI_ADMIN_BIZ_LOGIN_GUARD_ENABLED", "true")
	mustRequireLimiter()
}

func TestRecordOnlySwitch(t *testing.T) {
	t.Setenv("YOMI_ADMIN_BIZ_AUDIT_ENABLED", "true")
	t.Setenv("YOMI_ADMIN_BIZ_RBAC_CACHE_ENABLED", "true")
	t.Setenv("YOMI_ADMIN_BIZ_RBAC_CACHE_BOOTSTRAP_WARMUP", "true")
	for _, name := range []string{"dev.yml", "prod.yml"} {
		path := filepath.Join("..", "..", "config", name)
		enabled, err := loadConfig(path)
		if err != nil {
			t.Fatal(err)
		}
		raw, err := os.ReadFile(path)
		if err != nil {
			t.Fatal(err)
		}
		cfg := strings.ReplaceAll(string(raw), "\r\n", "\n")
		cfg = strings.Replace(cfg, "http_record:\n  enabled: true", "http_record:\n  enabled: false", 1)
		off := filepath.Join(t.TempDir(), name)
		if err := os.WriteFile(off, []byte(cfg), 0o600); err != nil {
			t.Fatal(err)
		}
		disabled, err := loadConfig(off)
		if err != nil {
			t.Fatal(err)
		}
		if !enabled.Infra.Record.CollectHTTP() || disabled.Infra.Record.CollectHTTP() || disabled.Infra.Record.Enabled {
			t.Fatalf("bad record settings for %s", name)
		}
		enabled.Infra.Record = disabled.Infra.Record
		enabled.Memory = disabled.Memory
		if !reflect.DeepEqual(enabled, disabled) {
			t.Fatalf("unrelated services changed in %s", name)
		}
	}
}
