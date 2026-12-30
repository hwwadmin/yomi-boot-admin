package httpx

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot/errs"
)

// TestHandleFailureCodes 验证用例出口的错误码收敛：
// 领域 BizError 保留 code，未知内部错误统一 INTERNAL_ERROR，超时映射 REQUEST_TIMEOUT。
func TestHandleFailureCodes(t *testing.T) {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /unknown", func(w http.ResponseWriter, r *http.Request) {
		Handle(w, r, func(context.Context) (any, error) {
			return nil, errors.New("repo: query failed")
		})
	})
	mux.HandleFunc("GET /biz", func(w http.ResponseWriter, r *http.Request) {
		Handle(w, r, func(context.Context) (any, error) {
			return nil, errs.NewBiz("ADMIN_ROLE_NOT_FOUND", "角色不存在")
		})
	})
	mux.HandleFunc("GET /timeout", func(w http.ResponseWriter, r *http.Request) {
		HandleVoid(w, r, func(context.Context) error {
			return context.DeadlineExceeded
		})
	})
	mux.HandleFunc("GET /invalid-input", func(w http.ResponseWriter, r *http.Request) {
		HandleVoid(w, r, func(context.Context) error {
			return errs.ErrInvalidInput
		})
	})
	mux.HandleFunc("GET /canceled-error", func(w http.ResponseWriter, r *http.Request) {
		Handle(w, r, func(context.Context) (any, error) {
			return nil, fmt.Errorf("查询失败: %w", context.Canceled)
		})
	})
	mux.HandleFunc("GET /raw-error", func(w http.ResponseWriter, r *http.Request) {
		WriteError(w, r, errors.New("dial tcp 127.0.0.1:3306: connect: connection refused"), nil)
	})
	mux.HandleFunc("GET /wrapped-sentinel", func(w http.ResponseWriter, r *http.Request) {
		WriteError(w, r, errs.Wrap(errs.ErrInvalidInput, "解析查询参数失败"), nil)
	})
	mux.HandleFunc("GET /token-invalid", func(w http.ResponseWriter, r *http.Request) {
		WriteError(w, r, errs.Sentinel(token.ErrTokenInvalid), nil)
	})

	tests := []struct {
		path string
		code string
		leak string
	}{
		{path: "/unknown", code: "INTERNAL_ERROR", leak: "repo: query failed"},
		{path: "/biz", code: "ADMIN_ROLE_NOT_FOUND"},
		{path: "/timeout", code: "REQUEST_TIMEOUT"},
		{path: "/invalid-input", code: "INVALID_INPUT"},
		{path: "/canceled-error", code: "INTERNAL_ERROR", leak: "查询失败"},
		{path: "/raw-error", code: "INTERNAL_ERROR", leak: "dial tcp"},
		{path: "/wrapped-sentinel", code: "INTERNAL_ERROR", leak: "解析查询参数失败"},
		{path: "/token-invalid", code: "TOKEN_INVALID"},
	}

	for _, tt := range tests {
		recorder := httptest.NewRecorder()
		mux.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, tt.path, nil))

		var body struct {
			Code string `json:"code"`
		}
		if err := json.Unmarshal(recorder.Body.Bytes(), &body); err != nil {
			t.Fatalf("%s 响应不是合法 JSON：%v", tt.path, err)
		}
		if body.Code != tt.code {
			t.Fatalf("%s 期望 code=%s，实际 code=%s", tt.path, tt.code, body.Code)
		}
		if tt.leak != "" && strings.Contains(recorder.Body.String(), tt.leak) {
			t.Fatalf("%s 响应泄漏内部错误文本 %q: %s", tt.path, tt.leak, recorder.Body.String())
		}
	}
}

// TestHandleClientCanceled 验证客户端取消请求时不写响应体也不输出 INTERNAL_ERROR
func TestHandleClientCanceled(t *testing.T) {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /canceled", func(w http.ResponseWriter, r *http.Request) {
		Handle(w, r, func(context.Context) (any, error) {
			return nil, fmt.Errorf("查询失败: %w", context.Canceled)
		})
	})

	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	req := httptest.NewRequest(http.MethodGet, "/canceled", nil).WithContext(ctx)
	recorder := httptest.NewRecorder()
	mux.ServeHTTP(recorder, req)

	if recorder.Code != statusClientClosedRequest {
		t.Fatalf("客户端取消期望状态码 %d，实际 %d", statusClientClosedRequest, recorder.Code)
	}
	if recorder.Body.Len() != 0 {
		t.Fatalf("客户端取消不应写响应体，实际 %s", recorder.Body.String())
	}
}
