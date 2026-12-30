package httpx

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
)

func TestQueryPage(t *testing.T) {
	for _, tc := range []struct {
		raw        string
		page, size int
		id         int64
	}{
		{"", dto.DefaultPage, dto.DefaultPageSize, 0},
		{"page=abc&pageSize=large&id=9223372036854775808", dto.DefaultPage, dto.DefaultPageSize, 0},
		{"page=2&pageSize=50&id=1800000000000000001", 2, 50, 1800000000000000001},
		// 非法数值在用例中统一校正，协议层只解析。
		{"page=-1&pageSize=101", -1, 101, 0},
	} {
		query, err := url.ParseQuery(tc.raw)
		if err != nil {
			t.Fatal(err)
		}
		got := QueryPage(query)
		if got.Page != tc.page || got.PageSize != tc.size || QueryInt64(query, "id") != tc.id {
			t.Fatalf("解析 %q 得到 %+v id=%d", tc.raw, got, QueryInt64(query, "id"))
		}
	}
}

func TestBindJSONWithOperator(t *testing.T) {
	for _, tc := range []struct {
		name, body, code string
		session          bool
	}{
		{"请求体优先校验", `{"id":1}{}`, "INVALID_BODY", false},
		{"缺少会话", `{"id":1}`, "TOKEN_INVALID", false},
		{"读取令牌中的操作者", `{"id":1,"operatorId":42}`, "", true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/", strings.NewReader(tc.body))
			if tc.session {
				req = req.WithContext(token.WithSession(req.Context(), &token.TokenSession{UserID: 7}))
			}
			rec := httptest.NewRecorder()
			var in struct {
				ID int64 `json:"id"`
			}
			id, ok := BindJSONWithOperator(rec, req, &in)
			if tc.code == "" {
				if !ok || id != 7 || in.ID != 1 || rec.Body.Len() != 0 {
					t.Fatalf("id=%d ok=%v input=%v body=%s", id, ok, in, rec.Body)
				}
				return
			}
			var resp struct {
				Code string `json:"code"`
			}
			if ok || id != 0 || json.Unmarshal(rec.Body.Bytes(), &resp) != nil || resp.Code != tc.code {
				t.Fatalf("id=%d ok=%v body=%s", id, ok, rec.Body)
			}
		})
	}
}
