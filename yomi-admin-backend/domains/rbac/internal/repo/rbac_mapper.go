package repo

import (
	"database/sql"
	"time"
	"yomi-admin-backend/domains/rbac/pkg/shared/entity"

	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
)

func scanRole(row sqlkit.Scanner) (*entity.Role, error) {
	var role entity.Role
	var created, updated time.Time
	if err := row.Scan(&role.ID, &role.Code, &role.Name, &role.Builtin, &role.Status, &role.Remark, &created, &updated); err != nil {
		return nil, err
	}
	role.CreateTime, role.UpdateTime = created.UnixMilli(), updated.UnixMilli()
	return &role, nil
}

func scanPermissionGroup(row sqlkit.Scanner) (*entity.PermissionGroup, error) {
	var group entity.PermissionGroup
	var created, updated time.Time
	if err := row.Scan(&group.ID, &group.Code, &group.Name, &group.Status, &group.Remark, &created, &updated); err != nil {
		return nil, err
	}
	group.CreateTime, group.UpdateTime = created.UnixMilli(), updated.UnixMilli()
	return &group, nil
}

func scanPermission(row sqlkit.Scanner) (*entity.Permission, error) {
	var p entity.Permission
	var uiPath, method, path sql.NullString
	var created, updated time.Time
	if err := row.Scan(&p.ID, &p.Code, &p.Name, &p.Type, &uiPath, &method, &path, &p.Status, &p.Remark, &created, &updated); err != nil {
		return nil, err
	}
	p.UIPath, p.HTTPMethod, p.HTTPPath = uiPath.String, method.String, path.String
	p.CreateTime, p.UpdateTime = created.UnixMilli(), updated.UnixMilli()
	return &p, nil
}
