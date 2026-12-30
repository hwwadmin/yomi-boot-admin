package middleware

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot/web/router"
)

// fakeAuthService 只实现接口访问判定，其余方法由嵌入接口兜底
type fakeAuthService struct {
	rbaccontract.RbacAuthService
	allowed  bool
	err      error
	calls    int
	lastUser int64
	lastPath string
}

func (f *fakeAuthService) CanAccessAPI(_ context.Context, userID int64, _, path string) (bool, error) {
	f.calls++
	f.lastUser = userID
	f.lastPath = path
	return f.allowed, f.err
}

type testAPI struct{}

func (testAPI) Routes(register func(string, http.HandlerFunc)) {
	register("GET /system/role", func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte("ok")) })
	register("POST /system/role", func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte("posted")) })
}

// newRBACEngine 构造带令牌会话与 RBAC 中间件的测试引擎
func newRBACEngine(t *testing.T, auth rbaccontract.RbacAuthService, skip map[string]struct{}) http.Handler {
	t.Helper()
	next, err := router.NewRouter("/api", []router.Registrar{testAPI{}}, []router.Middleware{RBAC(auth, skip)}, nil)
	if err != nil {
		t.Fatal(err)
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		next.ServeHTTP(w, r.WithContext(token.WithSession(r.Context(), &token.TokenSession{UserID: 7})))
	})
}

// serve 执行一次请求并返回响应
func serve(engine http.Handler, method, path string) *httptest.ResponseRecorder {
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(method, path, nil)
	engine.ServeHTTP(recorder, request)
	return recorder
}

// bodyCode 解析统一响应体里的业务码
func bodyCode(t *testing.T, recorder *httptest.ResponseRecorder) string {
	t.Helper()
	var body struct {
		Code string `json:"code"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &body); err != nil {
		t.Fatalf("解析响应体失败: %v body=%s", err, recorder.Body.String())
	}
	return body.Code
}

// TestRBACHidesInternalErrorDetails 验证权限查询异常时不向响应泄漏内部错误文本
func TestRBACHidesInternalErrorDetails(t *testing.T) {
	auth := &fakeAuthService{
		err: fmt.Errorf("查询用户权限失败: %w", fmt.Errorf("dial tcp 127.0.0.1:3306: connect: connection refused")),
	}
	engine := newRBACEngine(t, auth, nil)
	recorder := serve(engine, http.MethodGet, "/api/system/role")

	if code := bodyCode(t, recorder); code != "INTERNAL_ERROR" {
		t.Fatalf("权限查询失败应返回 INTERNAL_ERROR，实际 %s body=%s", code, recorder.Body.String())
	}
	body := recorder.Body.String()
	for _, leaked := range []string{"127.0.0.1", "dial tcp", "查询用户权限失败"} {
		if strings.Contains(body, leaked) {
			t.Fatalf("响应泄漏了内部错误细节 %q: %s", leaked, body)
		}
	}
}

// TestRBACSkipsCanceledRequest 验证客户端取消请求时不输出错误响应
func TestRBACSkipsCanceledRequest(t *testing.T) {
	auth := &fakeAuthService{err: fmt.Errorf("权限查询失败: %w", context.Canceled)}
	engine := newRBACEngine(t, auth, nil)
	recorder := httptest.NewRecorder()
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	request := httptest.NewRequest(http.MethodGet, "/api/system/role", nil).WithContext(ctx)
	engine.ServeHTTP(recorder, request)

	if recorder.Code != 499 || recorder.Body.Len() != 0 {
		t.Fatalf("客户端取消不应写错误响应: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
}

// TestRBACDeniesUnmatchedRoute 校验未匹配路由按默认拒绝处理，不再放行
func TestRBACDeniesUnmatchedRoute(t *testing.T) {
	auth := &fakeAuthService{allowed: true}
	engine := newRBACEngine(t, auth, nil)

	cases := []struct {
		name   string
		method string
		path   string
	}{
		{name: "未注册路径", method: http.MethodGet, path: "/api/not-exists"},
		{name: "方法不允许", method: http.MethodDelete, path: "/api/system/role"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			recorder := serve(engine, tc.method, tc.path)
			if code := bodyCode(t, recorder); code != "ADMIN_PERMISSION_DENIED" {
				t.Fatalf("期望默认拒绝，实际 code=%s body=%s", code, recorder.Body.String())
			}
			if auth.calls != 0 {
				t.Fatalf("未匹配路由不应查询权限: calls=%d", auth.calls)
			}
		})
	}
}

// TestRBACChecksMatchedRoute 校验已注册路由按权限判定放行或拒绝
func TestRBACChecksMatchedRoute(t *testing.T) {
	denied := &fakeAuthService{allowed: false}
	engine := newRBACEngine(t, denied, nil)

	recorder := serve(engine, http.MethodGet, "/api/system/role")
	if code := bodyCode(t, recorder); code != "ADMIN_PERMISSION_DENIED" {
		t.Fatalf("无权限期望拒绝，实际 code=%s body=%s", code, recorder.Body.String())
	}
	if denied.calls != 1 || denied.lastUser != 7 || denied.lastPath != "/api/system/role" {
		t.Fatalf("权限查询入参不符: calls=%d user=%d path=%s", denied.calls, denied.lastUser, denied.lastPath)
	}

	allowed := &fakeAuthService{allowed: true}
	engine = newRBACEngine(t, allowed, nil)
	recorder = serve(engine, http.MethodGet, "/api/system/role")
	if recorder.Code != http.StatusOK || recorder.Body.String() != "ok" {
		t.Fatalf("有权限应放行: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
}

// TestRBACSkipsPublicPaths 校验跳过名单与预检请求不参与鉴权
func TestRBACSkipsPublicPaths(t *testing.T) {
	auth := &fakeAuthService{allowed: false}
	engine := newRBACEngine(t, auth, map[string]struct{}{"GET /api/system/role": {}})

	// 命中跳过名单：交给后续处理，不查权限
	if recorder := serve(engine, http.MethodGet, "/api/system/role"); recorder.Code != http.StatusOK || recorder.Body.String() != "ok" {
		t.Fatalf("跳过名单应交给后续处理: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	if recorder := serve(engine, http.MethodOptions, "/api/not-exists"); recorder.Code != http.StatusNotFound {
		t.Fatalf("预检请求应放行: status=%d", recorder.Code)
	}
	if auth.calls != 0 {
		t.Fatalf("跳过名单与预检不应查询权限: calls=%d", auth.calls)
	}

	// 同一路径的其它方法不在跳过名单里：必须查询权限
	if recorder := serve(engine, http.MethodPost, "/api/system/role"); bodyCode(t, recorder) != "ADMIN_PERMISSION_DENIED" {
		t.Fatalf("同一路径的其它方法不应被跳过: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	if auth.calls != 1 {
		t.Fatalf("同一路径的其它方法应查询权限: calls=%d", auth.calls)
	}
}
