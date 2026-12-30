package middleware

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"

	userentity "yomi-admin-backend/domains/user/pkg/shared/entity"
	userenums "yomi-admin-backend/domains/user/pkg/shared/enums"
	usercontract "yomi-admin-backend/domains/user/service_contract"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot/errs"
)

// fakeActiveUserService 只实现按 ID 查询
type fakeActiveUserService struct {
	usercontract.UserService
	user *userentity.User
	err  error
}

func (f *fakeActiveUserService) GetByID(context.Context, int64) (*userentity.User, error) {
	return f.user, f.err
}

// fakeTokenRevoker 只实现令牌撤销
type fakeTokenRevoker struct {
	token.TokenService
	revoked []string
	err     error
}

func (f *fakeTokenRevoker) Revoke(_ context.Context, tokenValue string) error {
	if f.err != nil {
		return f.err
	}
	f.revoked = append(f.revoked, tokenValue)
	return nil
}

func newActiveUserEngine(t *testing.T, users usercontract.UserService, tokens token.TokenService, withSession bool) http.Handler {
	t.Helper()
	endpoint := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte("ok"))
	})
	next := ActiveUser(users, tokens)(endpoint)
	if !withSession {
		return next
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ctx := token.WithSession(r.Context(), &token.TokenSession{UserID: 7})
		next.ServeHTTP(w, r.WithContext(token.WithTokenValue(ctx, "tok")))
	})
}

func TestActiveUserAllowsEnabledUser(t *testing.T) {
	users := &fakeActiveUserService{user: &userentity.User{ID: 7, Status: userenums.UserStatusEnabled}}
	tokens := &fakeTokenRevoker{}
	recorder := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/secure", nil)
	newActiveUserEngine(t, users, tokens, true).ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK || recorder.Body.String() != "ok" {
		t.Fatalf("启用用户应放行: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	if len(tokens.revoked) != 0 {
		t.Fatalf("启用用户不应撤销令牌: %v", tokens.revoked)
	}
}

func TestActiveUserRejectsDisabledOrMissingUser(t *testing.T) {
	cases := map[string]*fakeActiveUserService{
		"禁用用户":  {user: &userentity.User{ID: 7, Status: userenums.UserStatusDisabled}},
		"已删除用户": {err: errs.Sentinel(usercontract.ErrUserNotFound)},
	}
	for name, users := range cases {
		t.Run(name, func(t *testing.T) {
			tokens := &fakeTokenRevoker{}
			recorder := httptest.NewRecorder()
			req := httptest.NewRequest(http.MethodGet, "/secure", nil)
			newActiveUserEngine(t, users, tokens, true).ServeHTTP(recorder, req)

			if code := responseCode(t, recorder); code != "TOKEN_INVALID" {
				t.Fatalf("期望 TOKEN_INVALID，实际 %s body=%s", code, recorder.Body.String())
			}
			if len(tokens.revoked) != 1 || tokens.revoked[0] != "tok" {
				t.Fatalf("无效用户令牌应撤销: %v", tokens.revoked)
			}
		})
	}
}

func TestActiveUserFailsClosedOnStatusCheckError(t *testing.T) {
	users := &fakeActiveUserService{err: errs.New("db down")}
	tokens := &fakeTokenRevoker{}
	recorder := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/secure", nil)
	newActiveUserEngine(t, users, tokens, true).ServeHTTP(recorder, req)

	if code := responseCode(t, recorder); code != "INTERNAL_ERROR" {
		t.Fatalf("状态查询失败应拒绝并返回 INTERNAL_ERROR，实际 %s body=%s", code, recorder.Body.String())
	}
	if len(tokens.revoked) != 0 {
		t.Fatalf("状态查询失败不应撤销令牌: %v", tokens.revoked)
	}
}

func TestActiveUserSkipsCanceledRequest(t *testing.T) {
	users := &fakeActiveUserService{err: fmt.Errorf("按主键查询用户失败: %w", context.Canceled)}
	tokens := &fakeTokenRevoker{}
	recorder := httptest.NewRecorder()
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	req := httptest.NewRequest(http.MethodGet, "/secure", nil).WithContext(ctx)
	newActiveUserEngine(t, users, tokens, true).ServeHTTP(recorder, req)

	if recorder.Code != 499 || recorder.Body.Len() != 0 {
		t.Fatalf("客户端取消不应写错误响应: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	if len(tokens.revoked) != 0 {
		t.Fatalf("客户端取消不应撤销令牌: %v", tokens.revoked)
	}
}

func TestActiveUserSkipsAnonymousRequest(t *testing.T) {
	users := &fakeActiveUserService{err: errs.New("should not be called")}
	recorder := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/secure", nil)
	newActiveUserEngine(t, users, &fakeTokenRevoker{}, false).ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK || recorder.Body.String() != "ok" {
		t.Fatalf("匿名请求应透传: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
}

func TestActiveUserRevokeFailureStillRejects(t *testing.T) {
	users := &fakeActiveUserService{user: &userentity.User{ID: 7, Status: userenums.UserStatusDisabled}}
	tokens := &fakeTokenRevoker{err: errs.New("redis down")}
	recorder := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/secure", nil)
	newActiveUserEngine(t, users, tokens, true).ServeHTTP(recorder, req)

	if code := responseCode(t, recorder); code != "TOKEN_INVALID" {
		t.Fatalf("撤销失败仍应拒绝请求，实际 %s body=%s", code, recorder.Body.String())
	}
}

func responseCode(t *testing.T, recorder *httptest.ResponseRecorder) string {
	t.Helper()
	var body struct {
		Code string `json:"code"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &body); err != nil {
		t.Fatalf("解析响应失败: %v body=%s", err, recorder.Body.String())
	}
	return body.Code
}
