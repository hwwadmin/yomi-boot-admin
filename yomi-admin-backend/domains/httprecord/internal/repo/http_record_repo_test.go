package repo

import (
	"database/sql"
	"testing"
	"time"
	"yomi-admin-backend/domains/httprecord/internal/repo_contract"
	"yomi-admin-backend/domains/httprecord/pkg/shared/entity"

	"github.com/hwwadmin/yomi-boot-infra/database/dbtest"
)

const (
	traceParent1 = "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
	traceParent2 = "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b8-01"
)

var testSchema = dbtest.SchemaFiles{
	MySQL:    "../../../../script/sql/schema_mysql.sql",
	Postgres: "../../../../script/sql/schema_pgsql.sql",
}

func TestRecordRepoCreateAndPage(t *testing.T) {
	dbtest.Run(t, testSchema, func(t *testing.T, db *sql.DB) {
		repo := NewRecordRepo(db)
		ctx := t.Context()
		base := time.Now().UTC().Truncate(time.Millisecond)

		first := &entity.Record{
			ID:                    1,
			ServiceType:           "yomi-admin-backend",
			ServiceVersion:        "v1",
			TraceParent:           traceParent1,
			RequestAt:             base.UnixMilli(),
			DurationMS:            12,
			Method:                "GET",
			Path:                  "/api/system/user",
			Route:                 "/api/system/:resource",
			Query:                 "page=1",
			UserAgent:             "agent",
			RequestHeaders:        "headers",
			RequestBody:           "request",
			ResponseBody:          "response",
			RequestBodyTruncated:  true,
			ResponseBodyTruncated: false,
			ClientIP:              "127.0.0.1",
			UserID:                100,
			StatusCode:            200,
			BizCode:               "OK",
			ClientType:            "web",
			BizMsg:                "success",
		}
		if err := repo.Create(ctx, first); err != nil {
			t.Fatalf("Create() error = %v", err)
		}

		found, ok, err := repo.FindByID(ctx, first.ID)
		if err != nil || !ok {
			t.Fatalf("FindByID() ok=%v err=%v", ok, err)
		}
		if found.TraceParent != traceParent1 || found.Method != "GET" || found.UserID != 100 {
			t.Fatalf("found = %+v", found)
		}
		if found.Query != first.Query || found.UserAgent != first.UserAgent || found.RequestHeaders != first.RequestHeaders ||
			found.RequestBody != first.RequestBody || found.ResponseBody != first.ResponseBody ||
			!found.RequestBodyTruncated || found.ResponseBodyTruncated {
			t.Fatalf("详情快照丢失: %+v", found)
		}
		if found.CreateTime == 0 {
			t.Fatal("CreateTime 未回填")
		}

		// 同一 trace_parent + request_at 重复投递应被忽略
		duplicate := *first
		duplicate.ID = 2
		duplicate.StatusCode = 503
		if err := repo.Create(ctx, &duplicate); err != nil {
			t.Fatalf("重复 Create() error = %v", err)
		}

		stored, ok, err := repo.FindByID(ctx, first.ID)
		if err != nil || !ok || stored.StatusCode != first.StatusCode || stored.RequestAt != first.RequestAt {
			t.Fatalf("重投后首次记录应保持不变: %+v ok=%v err=%v", stored, ok, err)
		}

		second := &entity.Record{
			ID:          3,
			TraceParent: traceParent2,
			RequestAt:   base.Add(time.Second).UnixMilli(),
			Method:      "POST",
			Path:        "/api/auth/login",
			ClientIP:    "10.0.0.1",
			UserID:      200,
			StatusCode:  500,
		}
		if err := repo.Create(ctx, second); err != nil {
			t.Fatalf("Create() error = %v", err)
		}

		tests := []struct {
			name   string
			filter repo_contract.RecordFilter
			want   int64
		}{
			{name: "全部", filter: repo_contract.RecordFilter{Page: 1, PageSize: 10}, want: 2},
			{name: "关键字命中路径", filter: repo_contract.RecordFilter{Keyword: "user", Page: 1, PageSize: 10}, want: 1},
			{name: "关键字命中 traceparent", filter: repo_contract.RecordFilter{Keyword: "00f067aa0ba902b8", Page: 1, PageSize: 10}, want: 1},
			{name: "完整链路", filter: repo_contract.RecordFilter{TraceParent: " " + traceParent2 + " "}, want: 1},
			{name: "链路片段不精确匹配", filter: repo_contract.RecordFilter{TraceParent: "00f067aa0ba902b8"}, want: 0},
			{name: "链路与关键字取交集", filter: repo_contract.RecordFilter{TraceParent: traceParent2, Keyword: "user"}, want: 0},
			{name: "方法", filter: repo_contract.RecordFilter{Method: "POST", Page: 1, PageSize: 10}, want: 1},
			{name: "状态分段", filter: repo_contract.RecordFilter{StatusClass: "5xx", Page: 1, PageSize: 10}, want: 1},
			{name: "用户", filter: repo_contract.RecordFilter{UserID: 100, Page: 1, PageSize: 10}, want: 1},
			{name: "时间区间", filter: repo_contract.RecordFilter{StartTime: base.Add(500 * time.Millisecond).UnixMilli(), Page: 1, PageSize: 10}, want: 1},
		}
		for _, tt := range tests {
			tt := tt
			t.Run(tt.name, func(t *testing.T) {
				items, total, err := repo.Page(ctx, &tt.filter)
				if err != nil {
					t.Fatalf("Page() error = %v", err)
				}
				if total != tt.want || int64(len(items)) != tt.want {
					t.Fatalf("total=%d items=%d, want %d", total, len(items), tt.want)
				}
			})
		}

		items, _, err := repo.Page(ctx, &repo_contract.RecordFilter{Page: 1, PageSize: 10})
		if err != nil {
			t.Fatalf("Page() error = %v", err)
		}
		if len(items) != 2 || items[0].TraceParent != traceParent2 {
			t.Fatalf("按请求时间倒序失败: %+v", items)
		}
		summary := items[1]
		if summary.Query != "" || summary.RequestHeaders != "" || summary.UserAgent != "" || summary.RequestBody != "" ||
			summary.ResponseBody != "" || summary.RequestBodyTruncated || summary.ResponseBodyTruncated || summary.CreateTime != 0 {
			t.Fatal("列表读取了详情字段")
		}
		if summary.UserID != first.UserID || summary.Path != first.Path || summary.BizCode != first.BizCode || summary.RequestAt != first.RequestAt ||
			summary.Route != first.Route || summary.ClientType != first.ClientType || summary.ClientIP != first.ClientIP ||
			summary.BizMsg != first.BizMsg || summary.ServiceVersion != first.ServiceVersion || summary.DurationMS != first.DurationMS {
			t.Fatalf("列表字段映射错误: %+v", summary)
		}
		third := *first
		third.ID, third.TraceParent = 4, "same-ms"
		if err := repo.Create(ctx, &third); err != nil {
			t.Fatal(err)
		}
		// 时间相同按 ID 倒序，先过滤掉 POST，再定位第二页。
		for page, id := range []int64{4, 1} {
			items, total, err := repo.Page(ctx, &repo_contract.RecordFilter{
				Page: page + 1, PageSize: 1, Method: "GET", StartTime: first.RequestAt, EndTime: first.RequestAt,
			})
			if err != nil || total != 2 || len(items) != 1 || items[0].ID != id {
				t.Fatalf("同毫秒分页错误 page=%d items=%v total=%d err=%v", page+1, items, total, err)
			}
		}
	})
}

func TestRecordRepoPageEmpty(t *testing.T) {
	dbtest.Run(t, testSchema, func(t *testing.T, db *sql.DB) {
		items, total, err := NewRecordRepo(db).Page(t.Context(), &repo_contract.RecordFilter{Page: 1, PageSize: 10})
		if err != nil {
			t.Fatalf("Page() error = %v", err)
		}
		if total != 0 || len(items) != 0 {
			t.Fatalf("total=%d items=%d, want 0", total, len(items))
		}
	})
}
