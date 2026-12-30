// Package repo_contract RBAC 域仓储契约
package repo_contract

import "github.com/hwwadmin/yomi-boot/errs"

// ErrDuplicatedKey 表示唯一键冲突
var ErrDuplicatedKey = errs.NewNoStack("REPO_DUPLICATED_KEY")
