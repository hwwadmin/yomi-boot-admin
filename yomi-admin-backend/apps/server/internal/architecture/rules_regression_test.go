package architecture

import (
	"fmt"
	"strings"
	"testing"
)

func TestGoFileLineLimits(t *testing.T) {
	for _, tc := range []struct {
		name  string
		limit int
	}{
		{"domains/notice/internal/service/notice.go", 500},
		{"apps/server/internal/architecture/example_test.go", 700},
	} {
		for _, newline := range []string{"\n", "\r\n"} {
			atLimit := "package example" + newline + strings.Repeat("// comment"+newline, tc.limit-2) + newline
			if issues := checkSource(tc.name, []byte(atLimit)); len(issues) != 0 {
				t.Errorf("达到上限应通过: %v", issues)
			}
			for _, end := range []string{"", newline} {
				issues := checkSource(tc.name, []byte(atLimit+"// extra"+end))
				want := fmt.Sprintf("%s 共 %d 行，上限 %d 行", tc.name, tc.limit+1, tc.limit)
				if len(issues) != 1 || !strings.Contains(issues[0], want) {
					t.Errorf("应报告 %q，实际 %v", want, issues)
				}
			}
		}
	}
}

// 用仓库里不存在的新域写用例，防止规则退化为对现有域名做特判。
func TestDependencyRules(t *testing.T) {
	const (
		app    = "apps/server/internal/"
		domain = "domains/notice/"
	)
	for _, tc := range []struct {
		from, to string
		allow    bool
	}{
		{app + "bootstrap", domain + "provider", true},
		{app + "handler", app + "usecase/notice", true},
		{app + "handler", domain + "pkg/shared/enums", true},
		{app + "handler", domain + "service_contract", false},
		{app + "consumer", domain + "provider", false},
		{app + "view", domain + "service_contract", false},
		{app + "usecase/notice", domain + "service_contract", true},
		{app + "usecase/notice", "domains/user/service_contract", true},
		{app + "usecase/notice", app + "usecase/user", false},
		{app + "usecase/notice", domain + "provider", false},
		{app + "usecase/notice", app + "support/httpx", false},
		{app + "support", "apps/server/test", false},
		{domain + "internal/service", domain + "internal/repo_contract", true},
		{domain + "internal/service", domain + "internal/repo", false},
		{domain + "internal/service", "domains/notice_extra/service_contract", false},
		{domain + "internal/repo", domain + "internal/service", false},
		{domain + "pkg/shared/entity", "domains/user/pkg/shared/enums", false},
		{domain + "provider", "domains/user/service_contract", false},
		{domain + "service_contract", domain + "internal/repo_contract", false},
		{domain + "internal/repo_contract", domain + "internal/repo", false},
		{"domains/rbac/internal/projection", "domains/rbac/internal/snapshot", true},
	} {
		if reason := violation(classify(tc.from), modulePrefix+tc.to); (reason == "") != tc.allow {
			t.Errorf("%s -> %s: allow=%t, reason=%s", tc.from, tc.to, tc.allow, reason)
		}
	}
}

func TestBootstrapBoundaries(t *testing.T) {
	for _, pkg := range []string{boot + "plugin", boot + "capability", boot + "app", infra + "standard", infra + "token/plugin", infra + "redis/plugin", infra + "database/setup", infra + "token/setup", infra + "httprecord/setup"} {
		if reason := violation(classify("apps/server/internal/bootstrap"), pkg); reason != "" {
			t.Errorf("bootstrap -> %s: %s", pkg, reason)
		}
		for _, dir := range []string{"apps/server/internal/usecase/notice", "domains/notice/provider", "domains/notice/internal/repo"} {
			if violation(classify(dir), pkg) == "" {
				t.Errorf("unexpected dependency: %s -> %s", dir, pkg)
			}
		}
	}
}

// 仓储和装配层原本允许引入 ORM，改为直接接收标准库连接池。
func TestSQLDependencies(t *testing.T) {
	for _, dir := range []string{"domains/notice/internal/repo", "domains/notice/provider", "apps/server/internal/bootstrap"} {
		from := classify(dir)
		if reason := violation(from, "database/sql"); reason != "" {
			t.Errorf("%s 应允许 database/sql: %s", dir, reason)
		}
		for _, pkg := range []string{"gorm.io/gorm", "gorm.io/driver/mysql", "gorm.io/driver/postgres"} {
			if violation(from, pkg) == "" {
				t.Errorf("%s 不应允许 %s", dir, pkg)
			}
		}
	}
}

func TestLocalModuleDependencies(t *testing.T) {
	modules := map[string]bool{"apps/server": true, "domains/notice": true, "domains/user": true}
	for _, tc := range []struct {
		from, to string
		allow    bool
	}{
		{"apps/server", "domains/notice", true},
		{"apps/server", "domains/unknown", false},
		{"apps/server", "apps/server", false},
		{"domains/user", "domains/notice", false},
		{"domains/user", "apps/server", false},
		{"apps/server", "common", false},
	} {
		if allowedModuleDependency(tc.from, tc.to, modules) != tc.allow {
			t.Errorf("%s -> %s: allow=%v", tc.from, tc.to, tc.allow)
		}
	}
}

func TestRepositorySQLBoundaries(t *testing.T) {
	const repo = "domains/notice/internal/repo"
	for _, dir := range []string{
		repo, "domains/notice/internal/service", "domains/notice/service_contract",
		"domains/notice/internal/repo_contract", "domains/notice/pkg/shared", "domains/notice/provider",
		"apps/server/internal/bootstrap", "apps/server/internal/usecase/notice", "apps/server/internal/middleware",
	} {
		from := classify(dir)
		if (violation(from, infra+"database/sqlkit") == "") != (dir == repo) {
			t.Errorf("%s 的 sqlkit 导入规则错误", dir)
		}
		if violation(from, infra+"database/dbtest") == "" {
			t.Errorf("%s 在生产代码导入了 dbtest", dir)
		}
	}
	src := []byte("package repo\nimport _ \"" + infra + "database/dbtest\"\n")
	if issues := checkSource(repo+"/query_test.go", src); len(issues) > 0 {
		t.Error(issues)
	}
}

func TestSourceInspection(t *testing.T) {
	for _, tc := range []struct{ dir, pkg string }{
		{"apps/server/internal/usecase/notice", "gorm.io/gorm/clause"},
		{"apps/server/internal/handler", "database/sql"},
		{"apps/server/internal/usecase/notice", "database/sql"},
		{"domains/notice/internal/service", "database/sql"},
		{"domains/notice/internal/repo_contract", "database/sql"},
		{"domains/notice/internal/service", "github.com/gin-gonic/gin"},
		{"domains/notice/internal/service", "net/http"},
		{"apps/server/internal/usecase/notice", boot + "web/router"},
		{"domains/notice/internal/service", infra + "database/tx"},
		{"domains/notice/pkg/shared", infra + "database/contract"},
		{"domains/notice/internal/repo", modulePrefix + "domains/user/pkg/shared/entity"},
	} {
		name := tc.dir + "/example_linux.go"
		issues := checkSource(name, []byte("//go:build linux\n\npackage example\nimport _ \""+tc.pkg+"\"\n"))
		if len(issues) != 1 || !strings.Contains(issues[0], name+":4:") || !strings.Contains(issues[0], tc.pkg) {
			t.Errorf("未正确定位 %s -> %s: %v", name, tc.pkg, issues)
		}
	}
	for _, name := range []string{"apps/server/internal/helpers/x.go", "domains/notice/common/helper.go", "domains/notice/internal/repo_extra/x.go"} {
		if len(checkSource(name, []byte("package helper"))) == 0 {
			t.Errorf("未识别的层被放行: %s", name)
		}
	}
}
