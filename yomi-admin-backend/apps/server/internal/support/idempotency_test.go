package support

import (
	"context"
	"testing"

	frameworkidem "github.com/hwwadmin/yomi-boot/component/common/idempotency"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// fakeRunner 在当前协程执行事务闭包并记录调用次数
type fakeRunner struct {
	runs int
}

func (f *fakeRunner) Run(ctx context.Context, fn func(ctx context.Context) error) error {
	f.runs++
	return fn(ctx)
}

func (f *fakeRunner) InTx(context.Context) bool { return false }

func TestIdempotencyKey(t *testing.T) {
	t.Run("缺省返回零值键", func(t *testing.T) {
		key, err := IdempotencyKey("  ", "CREATE_ROLE")
		if err != nil {
			t.Fatalf("缺省幂等键不应报错: %v", err)
		}
		if key.BizID != "" || key.BizSubID != "" || key.OperationType != "" {
			t.Fatalf("缺省幂等键应为零值: %+v", key)
		}
	})

	t.Run("有效键按操作类型落子键", func(t *testing.T) {
		key, err := IdempotencyKey(" 3f2a-uuid ", "CREATE_ROLE")
		if err != nil {
			t.Fatalf("有效幂等键不应报错: %v", err)
		}
		if key.BizID != "3f2a-uuid" {
			t.Fatalf("BizID = %q, want 3f2a-uuid", key.BizID)
		}
		if key.BizSubID != "CREATE_ROLE" || key.OperationType != "CREATE_ROLE" {
			t.Fatalf("子键/操作类型不符合预期: %+v", key)
		}
	})

	t.Run("含冒号的键拒绝", func(t *testing.T) {
		_, err := IdempotencyKey("biz:1", "CREATE_ROLE")
		if !errors.Is(err, ErrIdempotencyKeyInvalid) {
			t.Fatalf("含冒号的幂等键应返回 ErrIdempotencyKeyInvalid, got %v", err)
		}
	})

	t.Run("超长键拒绝", func(t *testing.T) {
		long := make([]byte, maxIdempotencyKeyBytes+1)
		for i := range long {
			long[i] = 'a'
		}
		_, err := IdempotencyKey(string(long), "CREATE_ROLE")
		if !errors.Is(err, ErrIdempotencyKeyInvalid) {
			t.Fatalf("超长幂等键应返回 ErrIdempotencyKeyInvalid, got %v", err)
		}
	})
}

func TestRunIdempotentWithoutKeyRunsOnce(t *testing.T) {
	runner := &fakeRunner{}
	calls := 0

	out, err := RunIdempotent(nil, runner, context.Background(), frameworkidem.Key{}, func(ctx context.Context) (string, error) {
		calls++
		return "ok", nil
	})
	if err != nil {
		t.Fatalf("无幂等键执行失败: %v", err)
	}
	if out != "ok" {
		t.Fatalf("out = %q, want ok", out)
	}
	if runner.runs != 1 || calls != 1 {
		t.Fatalf("runner.runs = %d, calls = %d, want 1/1", runner.runs, calls)
	}
}

type fakeIdempotencyFinder struct {
	row *frameworkidem.SysBiz
	err error
	got [2]string
}

func (f *fakeIdempotencyFinder) FindByKey(_ context.Context, bizID, bizSubID string) (*frameworkidem.SysBiz, error) {
	f.got = [2]string{bizID, bizSubID}
	return f.row, f.err
}

func TestIdempotencyReplayChecker(t *testing.T) {
	key := frameworkidem.Key{BizID: "biz", BizSubID: "op"}

	cases := []struct {
		name string
		row  *frameworkidem.SysBiz
		want bool
	}{
		{name: "无记录", row: nil, want: false},
		{name: "处理中", row: &frameworkidem.SysBiz{Status: frameworkidem.StatusProcessing}, want: false},
		{name: "已完成", row: &frameworkidem.SysBiz{Status: frameworkidem.StatusCompleted}, want: true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			finder := &fakeIdempotencyFinder{row: tc.row}
			checker := NewIdempotencyReplayChecker(finder)
			got, err := checker.Completed(context.Background(), key)
			if err != nil {
				t.Fatalf("Completed 失败: %v", err)
			}
			if got != tc.want {
				t.Fatalf("Completed = %v, want %v", got, tc.want)
			}
			if finder.got != [2]string{"biz", "op"} {
				t.Fatalf("查询入参不符: %v", finder.got)
			}
		})
	}

	t.Run("空键直接返回 false", func(t *testing.T) {
		finder := &fakeIdempotencyFinder{row: &frameworkidem.SysBiz{Status: frameworkidem.StatusCompleted}}
		got, err := NewIdempotencyReplayChecker(finder).Completed(context.Background(), frameworkidem.Key{})
		if err != nil || got {
			t.Fatalf("空键应为 false/nil，实际 got=%v err=%v", got, err)
		}
		if finder.got != [2]string{} {
			t.Fatalf("空键不应查库: %v", finder.got)
		}
	})

	t.Run("查询错误向上返回", func(t *testing.T) {
		boom := errors.New("db down")
		finder := &fakeIdempotencyFinder{err: boom}
		if _, err := NewIdempotencyReplayChecker(finder).Completed(context.Background(), key); !errors.Is(err, boom) {
			t.Fatalf("期望查询错误，实际 %v", err)
		}
	})
}
