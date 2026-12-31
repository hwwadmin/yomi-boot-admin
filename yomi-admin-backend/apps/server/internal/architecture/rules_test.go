// Package architecture 用实际目录和 import 校验所有域，不维护域名清单。
package architecture

import (
	"fmt"
	"slices"
	"strings"
)

const (
	maxGoLines     = 500
	maxGoTestLines = 700

	modulePrefix = "yomi-admin-backend/"
	infra        = "github.com/hwwadmin/yomi-boot-infra/"
	boot         = "github.com/hwwadmin/yomi-boot/"
)

// 每行列出允许的直接依赖。新目录必须先在 classify 中归类。
// 域内的边还需满足同域条件。不同用例之间通过领域契约或 support 复用能力。
var imports = map[string][]string{
	"cmd":        {"bootstrap"},
	"api":        {},
	"testclient": {},
	"bootstrap":  {"config", "handler", "consumer", "middleware", "usecase", "support", "provider"},
	"config":     {"support"},
	"handler":    {"api", "httpx", "usecase", "view", "enums"},
	"consumer":   {"usecase", "view"},
	"middleware": {"httpx", "contract", "shared", "enums"},
	"usecase":    {"support", "view", "contract", "shared", "enums"},
	"support":    {"support", "contract", "shared", "enums"},
	"httpx":      {"support"},
	"view":       {"support", "shared", "enums"},

	"provider":      {"contract", "service", "repo", "projection", "shared", "enums"},
	"contract":      {"shared", "enums"},
	"service":       {"contract", "repo_contract", "shared", "enums", "projection", "snapshot"},
	"repo_contract": {"shared", "enums"},
	"repo":          {"repo_contract", "shared", "enums"},
	"projection":    {"repo_contract", "snapshot"},
	"snapshot":      {"repo_contract", "shared", "enums"},
	"shared":        {"shared", "enums"},
	"enums":         {},
}

type layer struct {
	name   string
	domain string
}

func under(p, prefix string) bool {
	return p == prefix || strings.HasPrefix(p, prefix+"/")
}

// 分类使用完整路径段，避免 repo 与 repo_contract 或相似域名前缀混淆。
func classify(dir string) layer {
	parts := strings.Split(dir, "/")
	switch {
	case under(dir, "apps/server/cmd"):
		return layer{name: "cmd"}
	case under(dir, "apps/server/api"):
		return layer{name: "api"}
	case under(dir, "apps/server/test"):
		return layer{name: "testclient"}
	case under(dir, "apps/server/internal/support/httpx"):
		return layer{name: "httpx"}
	case len(parts) >= 4 && strings.HasPrefix(dir, "apps/server/internal/"):
		switch parts[3] {
		case "handler", "consumer", "bootstrap", "middleware", "usecase", "view", "support", "config":
			return layer{name: parts[3]}
		}
	case len(parts) >= 3 && parts[0] == "domains":
		domain := parts[1]
		switch parts[2] {
		case "provider":
			return layer{"provider", domain}
		case "service_contract":
			return layer{"contract", domain}
		case "pkg":
			if len(parts) >= 4 && parts[3] == "shared" {
				if len(parts) >= 5 && parts[4] == "enums" {
					return layer{"enums", domain}
				}
				return layer{"shared", domain}
			}
		case "internal":
			if len(parts) >= 4 {
				switch parts[3] {
				case "service", "repo", "repo_contract":
					return layer{parts[3], domain}
				case "projection", "snapshot":
					if domain == "rbac" {
						return layer{parts[3], domain}
					}
				}
			}
		}
	}
	return layer{}
}

func violation(from layer, pkg string) string {
	if dir, local := strings.CutPrefix(pkg, modulePrefix); local {
		to := classify(dir)
		if from.domain != "" && to.domain != "" && from.domain != to.domain {
			return "禁止域间直接引用，在 apps/server/internal/usecase 通过各域 service_contract 编排"
		}
		if !slices.Contains(imports[from.name], to.name) {
			return fmt.Sprintf("%s 不可依赖 %s，可引用的本地层为 %v", from.name, dir, imports[from.name])
		}
		return ""
	}

	switch {
	case under(pkg, boot+"plugin"), under(pkg, boot+"boot"), under(pkg, boot+"app"),
		under(pkg, boot+"capability"), under(pkg, infra+"standard"),
		strings.HasPrefix(pkg, infra) && (strings.Contains(pkg+"/", "/plugin/") || strings.Contains(pkg+"/", "/setup/")):
		if from.name != "bootstrap" && from.name != "cmd" {
			return "基础设施和生命周期由 bootstrap 组合，业务对象只接收构造参数"
		}
	case under(pkg, "github.com/gin-gonic/gin"), under(pkg, boot+"web"), under(pkg, "net/http") && from.name != "testclient":
		if !slices.Contains([]string{"bootstrap", "handler", "middleware", "httpx"}, from.name) {
			return "HTTP 适配限于 bootstrap、handler、middleware 和 support/httpx"
		}
	case under(pkg, infra+"database/tx"):
		if !slices.Contains([]string{"bootstrap", "usecase", "support", "provider", "repo", "projection"}, from.name) {
			return "事务由 usecase 编排，领域服务通过上下文向仓储传递事务"
		}
	case under(pkg, infra+"database/sqlkit"):
		if from.name != "repo" {
			return "SQL 模板和查询执行只归本域 internal/repo"
		}
	case under(pkg, infra+"database/dbtest"):
		return "dbtest 仅供测试文件使用"
	case under(pkg, "gorm.io"):
		return "持久化使用标准库 database/sql，禁止引入 GORM 及其适配器"
	case under(pkg, "database/sql"), under(pkg, infra+"database"),
		under(pkg, "github.com/go-sql-driver/mysql"), under(pkg, "github.com/jackc/pgx"):
		if !slices.Contains([]string{"repo", "provider", "bootstrap"}, from.name) {
			return "数据库访问放入 repo，服务只依赖 repo_contract"
		}
	case under(pkg, "github.com/redis/go-redis"), under(pkg, infra+"redis"):
		if !slices.Contains([]string{"bootstrap", "provider", "repo", "projection"}, from.name) {
			return "Redis 客户端由装配层注入存储适配器"
		}
	}
	return ""
}
