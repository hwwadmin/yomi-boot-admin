package httpx

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/hwwadmin/yomi-boot/component/common/token"
	bizerr "github.com/hwwadmin/yomi-boot/component/core/errors"
	"github.com/hwwadmin/yomi-boot/component/core/response"
	sharederr "github.com/hwwadmin/yomi-boot/component/core/shared/error"

	"github.com/gin-gonic/gin"
)

// TestMain 注册默认编码器：生产环境由 boot.Run 完成，单测需要显式注册。
func TestMain(m *testing.M) {
	if !response.Registered() {
		response.MustRegister(response.DefaultEncoder{})
	}
	os.Exit(m.Run())
}

// TestHandleFailureCodes 验证用例出口的错误码收敛：
// 领域 BizError 保留 code，未知内部错误统一 INTERNAL_ERROR，超时映射 REQUEST_TIMEOUT。
func TestHandleFailureCodes(t *testing.T) {
	gin.SetMode(gin.TestMode)

	router := gin.New()
	router.GET("/unknown", func(c *gin.Context) {
		Handle(c, func(context.Context) (any, error) {
			return nil, errors.New("repo: query failed")
		})
	})
	router.GET("/biz", func(c *gin.Context) {
		Handle(c, func(context.Context) (any, error) {
			return nil, bizerr.NewBiz("ADMIN_ROLE_NOT_FOUND", "角色不存在")
		})
	})
	router.GET("/timeout", func(c *gin.Context) {
		HandleVoid(c, func(context.Context) error {
			return context.DeadlineExceeded
		})
	})
	router.GET("/invalid-input", func(c *gin.Context) {
		HandleVoid(c, func(context.Context) error {
			return sharederr.ErrInvalidInput
		})
	})
	router.GET("/canceled-error", func(c *gin.Context) {
		Handle(c, func(context.Context) (any, error) {
			return nil, fmt.Errorf("查询失败: %w", context.Canceled)
		})
	})
	router.GET("/raw-error", func(c *gin.Context) {
		WriteError(c, errors.New("dial tcp 127.0.0.1:3306: connect: connection refused"), nil)
	})
	router.GET("/wrapped-sentinel", func(c *gin.Context) {
		WriteError(c, bizerr.Wrap(sharederr.ErrInvalidInput, "解析查询参数失败"), nil)
	})
	router.GET("/token-invalid", func(c *gin.Context) {
		WriteError(c, bizerr.Sentinel(token.ErrTokenInvalid), nil)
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
		router.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, tt.path, nil))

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
	gin.SetMode(gin.TestMode)

	router := gin.New()
	router.GET("/canceled", func(c *gin.Context) {
		Handle(c, func(context.Context) (any, error) {
			return nil, fmt.Errorf("查询失败: %w", context.Canceled)
		})
	})

	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	req := httptest.NewRequest(http.MethodGet, "/canceled", nil).WithContext(ctx)
	recorder := httptest.NewRecorder()
	router.ServeHTTP(recorder, req)

	if recorder.Code != statusClientClosedRequest {
		t.Fatalf("客户端取消期望状态码 %d，实际 %d", statusClientClosedRequest, recorder.Code)
	}
	if recorder.Body.Len() != 0 {
		t.Fatalf("客户端取消不应写响应体，实际 %s", recorder.Body.String())
	}
}
