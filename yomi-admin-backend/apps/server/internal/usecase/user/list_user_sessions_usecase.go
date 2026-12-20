package user

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
	sharederr "github.com/hwwadmin/yomi-boot/component/core/shared/error"
)

// ListUserSessionsUsecase 查询指定用户的在线会话
type ListUserSessionsUsecase struct {
	tokens SessionTokens
}

// NewListUserSessionsUsecase 创建用户会话列表用例
func NewListUserSessionsUsecase(tokens SessionTokens) *ListUserSessionsUsecase {
	return &ListUserSessionsUsecase{tokens: tokens}
}

// Execute 返回指定用户当前有效的会话；没有会话时返回空切片而不是 nil
func (uc *ListUserSessionsUsecase) Execute(ctx context.Context, userID int64) ([]view.UserSessionItem, error) {
	if userID <= 0 {
		return nil, errors.Sentinel(sharederr.ErrInvalidInput)
	}

	sessions, err := uc.tokens.ListByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}
	return view.ToUserSessionItems(sessions, currentTokenHash(ctx)), nil
}
