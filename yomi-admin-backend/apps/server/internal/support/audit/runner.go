package audit

import (
	"context"

	"github.com/hwwadmin/yomi-boot/component/common/token"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// OperatorFromContext 从令牌会话读取操作者快照；取不到时返回零值
func OperatorFromContext(ctx context.Context) Operator {
	id, _ := token.OperatorID(ctx)
	name := ""
	if value, ok := token.TokenContextValueFromContext(ctx, "username"); ok {
		name, _ = value.(string)
	}
	return Operator{ID: id, Name: name}
}

// Run 在业务前写 STARTED、业务后写 FINISHED；审计失败不影响业务
func Run[T any](
	ctx context.Context,
	recorder Recorder,
	start Spec,
	finish func(out T, err error) Spec,
	fn func(ctx context.Context) (T, error),
) (T, error) {
	if recorder == nil {
		return fn(ctx)
	}

	ref := recorder.Start(ctx, start)
	var out T
	var err error

	defer func() {
		if rec := recover(); rec != nil {
			panicErr := errors.New("panic")
			recorder.Finish(ctx, ref, finish(out, panicErr), OutcomeFromError(panicErr))
			panic(rec)
		}
		recorder.Finish(ctx, ref, finish(out, err), OutcomeFromError(err))
	}()

	out, err = fn(ctx)
	return out, err
}

// RunVoid 是 Run 的无返回值版本
func RunVoid(
	ctx context.Context,
	recorder Recorder,
	start Spec,
	finish func(err error) Spec,
	fn func(ctx context.Context) error,
) error {
	_, err := Run(ctx, recorder, start, func(_ struct{}, err error) Spec {
		return finish(err)
	}, func(ctx context.Context) (struct{}, error) {
		return struct{}{}, fn(ctx)
	})
	return err
}
