package architecture

import (
	"strings"
	"testing"
)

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
		{app + "middleware", "persist/orm", false},
		{app + "support", "apps/server/test", false},
		{domain + "internal/service", domain + "internal/repo_contract", true},
		{domain + "internal/service", domain + "internal/repo", false},
		{domain + "internal/service", "domains/notice_extra/service_contract", false},
		{domain + "internal/repo", "persist/orm", true},
		{domain + "internal/repo", domain + "internal/service", false},
		{domain + "pkg/shared/entity", "domains/user/pkg/shared/enums", false},
		{domain + "provider", "domains/user/service_contract", false},
		{domain + "service_contract", domain + "internal/repo_contract", false},
		{domain + "internal/repo_contract", domain + "internal/repo", false},
		{"persist/orm", domain + "pkg/shared/entity", false},
		{"domains/rbac/internal/projection", "domains/rbac/internal/snapshot", true},
	} {
		if reason := violation(classify(tc.from), modulePrefix+tc.to); (reason == "") != tc.allow {
			t.Errorf("%s -> %s: allow=%t, reason=%s", tc.from, tc.to, tc.allow, reason)
		}
	}
}

func TestSourceInspection(t *testing.T) {
	for _, tc := range []struct{ dir, pkg string }{
		{"apps/server/internal/usecase/notice", "gorm.io/gorm/clause"},
		{"apps/server/internal/handler", "database/sql"},
		{"domains/notice/internal/service", "github.com/gin-gonic/gin"},
		{"domains/notice/internal/service", boot + "component/common/db/tx"},
		{"domains/notice/pkg/shared", boot + "plugin/contract/database"},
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
