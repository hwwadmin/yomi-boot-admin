package bootstrap

import (
	"net/http"
	"sort"
	"strings"
	"testing"
	"yomi-admin-backend/apps/server/api"
	"yomi-admin-backend/apps/server/internal/handler"

	"github.com/getkin/kin-openapi/openapi3"
	"github.com/hwwadmin/yomi-boot/web/router"
)

// 使用生产装配的注册入口，避免在测试里维护第二份业务路由清单。
func registeredRoutes(t *testing.T, prefix string, health router.Registrar) map[string]struct{} {
	t.Helper()
	regs := wire(container{}, health)
	if health != nil {
		// 权限目录还覆盖探针和文档自身的路由。
		regs = append(regs, handler.NewApiDocHandler(prefix))
	}
	mux := http.NewServeMux()
	routes := make(map[string]struct{})
	register := func(pattern string, h http.HandlerFunc) {
		mux.HandleFunc(pattern, h)
		method, path, ok := strings.Cut(pattern, " ")
		if !ok {
			t.Fatalf("missing method: %s", pattern)
		}
		routes[method+" "+prefix+path] = struct{}{}
	}
	for _, reg := range regs {
		if reg != nil {
			reg.Routes(register)
		}
	}
	return routes
}

// TestAPIDocCoverage 校验 openapi.yaml 与已注册路由双向一致。
func TestAPIDocCoverage(t *testing.T) {
	registered := registeredRoutes(t, "", nil)
	loader := openapi3.NewLoader()
	doc, err := loader.LoadFromData(api.Spec)
	if err != nil {
		t.Fatalf("openapi.yaml 解析失败: %v", err)
	}
	documented := make(map[string]struct{})
	for _, path := range doc.Paths.Keys() {
		item := doc.Paths.Value(path)
		if item == nil {
			continue
		}
		for method := range item.Operations() {
			documented[strings.ToUpper(method)+" "+path] = struct{}{}
		}
	}

	var missing []string
	for key := range registered {
		if _, ok := documented[key]; !ok {
			missing = append(missing, key)
		}
	}
	sort.Strings(missing)
	if len(missing) > 0 {
		t.Fatalf("以下路由未写入 openapi.yaml: %v", missing)
	}

	var stale []string
	for key := range documented {
		if _, ok := registered[key]; !ok {
			stale = append(stale, key)
		}
	}
	sort.Strings(stale)
	if len(stale) > 0 {
		t.Fatalf("openapi.yaml 包含未注册的路径: %v", stale)
	}
}
