package view

import (
	rbacentity "yomi-admin-backend/domains/rbac/pkg/shared/entity"
	rbacenums "yomi-admin-backend/domains/rbac/pkg/shared/enums"
	userentity "yomi-admin-backend/domains/user/pkg/shared/entity"
	userenums "yomi-admin-backend/domains/user/pkg/shared/enums"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
)

// PageUsersInput 用户分页入参
type PageUsersInput struct {
	dto.PageInput
	Keyword  string               `json:"keyword"`
	Username string               `json:"username"`
	RoleID   dto.JSONInt64        `json:"roleId"`
	Status   userenums.UserStatus `json:"status"`
}

// RoleBrief 用户列表中的角色摘要
type RoleBrief struct {
	ID     dto.JSONInt64    `json:"id"`
	Code   string           `json:"code"`
	Name   string           `json:"name"`
	Status rbacenums.Status `json:"status"`
}

// UserItem 用户列表项
type UserItem struct {
	ID        dto.JSONInt64        `json:"id"`
	Username  string               `json:"username"`
	Nickname  string               `json:"nickname"`
	Email     string               `json:"email"`
	Phone     string               `json:"phone"`
	Status    userenums.UserStatus `json:"status"`
	Roles     []RoleBrief          `json:"roles"`
	CreatedAt int64                `json:"createdAt"` // Unix 毫秒时间戳，由前端按客户端时区展示
}

// CreateUserInput 创建用户入参
type CreateUserInput struct {
	Username   string               `json:"username"`
	Password   string               `json:"password"`
	Nickname   string               `json:"nickname"`
	Email      string               `json:"email"`
	Phone      string               `json:"phone"`
	Status     userenums.UserStatus `json:"status"`
	OperatorID int64                `json:"-"`

	// IdempotencyKey 来自请求头 X-Idempotency-Key；为空时不做幂等保护
	IdempotencyKey string `json:"-"`
}

// UpdateUserInput 更新用户入参；用户名不可变
type UpdateUserInput struct {
	ID         dto.JSONInt64        `json:"id"`
	Nickname   string               `json:"nickname"`
	Email      string               `json:"email"`
	Phone      string               `json:"phone"`
	Status     userenums.UserStatus `json:"status"`
	OperatorID int64                `json:"-"`
}

// DeleteUserInput 删除用户入参
type DeleteUserInput struct {
	ID         dto.JSONInt64 `json:"id"`
	OperatorID int64         `json:"-"`
}

// ResetUserPasswordInput 重置他人密码入参
type ResetUserPasswordInput struct {
	ID          dto.JSONInt64 `json:"id"`
	NewPassword string        `json:"newPassword"`
	OperatorID  int64         `json:"-"`
}

// UserSessionItem 用户在线会话列表项
type UserSessionItem struct {
	SessionID  string        `json:"sessionId"`  // SessionID 是令牌的 SHA-256 摘要，不是明文令牌
	UserID     dto.JSONInt64 `json:"userId"`     // UserID 是会话所属用户
	Username   string        `json:"username"`   // Username 是登录时写入的用户名快照
	Nickname   string        `json:"nickname"`   // Nickname 是登录时写入的昵称快照
	ClientType string        `json:"clientType"` // ClientType 是端类型，如 admin
	LoginIP    string        `json:"loginIp"`    // LoginIP 是登录 IP
	UserAgent  string        `json:"userAgent"`  // UserAgent 是登录时的 User-Agent
	LoginAt    int64         `json:"loginAt"`    // LoginAt 是登录时间（Unix 毫秒）
	ExpireAt   int64         `json:"expireAt"`   // ExpireAt 是到期时间（Unix 毫秒）
	Current    bool          `json:"current"`    // Current 表示该会话是否就是调用者当前使用的会话
}

// RevokeUserSessionInput 强制下线单个会话入参
type RevokeUserSessionInput struct {
	UserID     dto.JSONInt64 `json:"userId"`
	SessionID  string        `json:"sessionId"`
	OperatorID int64         `json:"-"`
}

// RevokeUserSessionsInput 强制下线用户全部会话入参
type RevokeUserSessionsInput struct {
	UserID     dto.JSONInt64 `json:"userId"`
	OperatorID int64         `json:"-"`
}

// ToUserItem 将用户实体与角色列表转换为列表项
func ToUserItem(user *userentity.User, roles []*rbacentity.Role) UserItem {
	roleBriefs := make([]RoleBrief, 0, len(roles))
	for _, role := range roles {
		roleBriefs = append(roleBriefs, RoleBrief{
			ID:     dto.JSONInt64(role.ID),
			Code:   role.Code,
			Name:   role.Name,
			Status: role.Status,
		})
	}
	return UserItem{
		ID:        dto.JSONInt64(user.ID),
		Username:  user.Username,
		Nickname:  user.Nickname,
		Email:     user.Email,
		Phone:     user.Phone,
		Status:    user.Status,
		Roles:     roleBriefs,
		CreatedAt: user.CreateTime,
	}
}

// ToUserSessionItems 将会话快照转换为会话列表项
func ToUserSessionItems(sessions []*token.UserTokenSession, currentHash string) []UserSessionItem {
	items := make([]UserSessionItem, 0, len(sessions))
	for _, session := range sessions {
		if session == nil || session.Session == nil {
			continue
		}
		snapshot := session.Session
		items = append(items, UserSessionItem{
			SessionID:  session.TokenHash,
			UserID:     dto.JSONInt64(snapshot.UserID),
			Username:   sessionContextString(snapshot, "username"),
			Nickname:   sessionContextString(snapshot, "nickname"),
			ClientType: snapshot.ClientType,
			LoginIP:    snapshot.LoginIP,
			UserAgent:  sessionContextString(snapshot, "user_agent"),
			LoginAt:    snapshot.IssuedAt.UnixMilli(),
			ExpireAt:   snapshot.ExpireAt.UnixMilli(),
			Current:    currentHash != "" && session.TokenHash == currentHash,
		})
	}
	return items
}

// sessionContextString 读取令牌上下文里的字符串字段；缺失或类型不符时返回空串
func sessionContextString(session *token.TokenSession, key string) string {
	if session == nil {
		return ""
	}
	value, ok := session.ContextValue(key)
	if !ok {
		return ""
	}
	text, _ := value.(string)
	return text
}
