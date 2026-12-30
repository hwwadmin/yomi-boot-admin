package test

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"testing"
	"time"
	"yomi-admin-backend/apps/server/internal/bootstrap"

	"github.com/hwwadmin/yomi-boot/app"
)

// 第二个实例使用独立端口与 worker ID，通过仍在运行的服务查询同一数据库。
func TestLoginImmediatelyBeforeShutdown(t *testing.T) {
	path := os.Getenv("YOMI_TEST_SHUTDOWN_CONFIG")
	if path == "" {
		t.Skip("未提供独立的停机测试配置")
	}
	address := os.Getenv("YOMI_TEST_SHUTDOWN_URL")
	if address == "" || address == baseURL {
		t.Fatal("停机测试需要独立的 YOMI_TEST_SHUTDOWN_URL")
	}
	token := login(t, adminUsername, adminPassword)
	t.Chdir(t.TempDir())
	r, err := bootstrap.New(path)
	if err != nil {
		t.Fatal(err)
	}
	result := make(chan error, 1)
	go func() { result <- r.Run(t.Context()) }()
	defer r.RequestStop(nil)
	deadline := time.Now().Add(30 * time.Second)
	for r.Snapshot().State != app.Running {
		select {
		case err := <-result:
			t.Fatal("启动失败", err)
		case <-time.After(10 * time.Millisecond):
		}
		if time.Now().After(deadline) {
			t.Fatal("启动超时")
		}
	}

	name := fmt.Sprintf("exit_%d", time.Now().UnixNano())
	payload := fmt.Sprintf(`{"username":%q,"password":"wrong-password"}`, name)
	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Post(address+"/api/auth/login", "application/json", strings.NewReader(payload))
	if err != nil {
		t.Fatal(err)
	}
	body, err := io.ReadAll(resp.Body)
	_ = resp.Body.Close()
	r.RequestStop(nil)
	if err != nil {
		t.Fatal(err)
	}
	assertFailure(t, string(body))
	select {
	case err := <-result:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(12 * time.Second):
		t.Fatal("停机超时")
	}
	snapshot := r.Snapshot()
	for _, id := range []string{"http.listen", "admin.audit", "httprecord", "db", "redis", "logger", "admin.rbac-refresh"} {
		if snapshot.Resources[id] != app.Released {
			t.Fatal(id, snapshot)
		}
	}
	logs := findAuditLogs(t, token, auditLogFilter{EventCode: "auth.login", Keyword: name, StartTime: auditStartTime()})
	start, finish := takeAuditPair(t, logs)
	if start.Result != "PENDING" || finish.Result != "FAILURE" {
		t.Fatal(start, finish)
	}

	trace := resp.Header.Get("traceparent")
	query := fmt.Sprintf("/system/http-record?page=1&pageSize=100&startTime=%s&endTime=%d", auditStartTime(), time.Now().Add(time.Minute).UnixMilli())
	page, ok := Get(API(query), token)
	if !ok || trace == "" {
		t.Fatal("无法核对访问记录", trace)
	}
	for _, item := range parsePage[httpRecordItem](t, page).Items {
		if item.TraceParent == trace && item.Path == "/api/auth/login" {
			return
		}
	}
	t.Fatalf("停机后未找到本次登录访问记录 %s", trace)
}
