-- 仅供按旧 schema_mysql.sql 创建的 MySQL 8 存量库执行一次。
-- 新索引的左前缀保留原索引的查找能力。每张表的替换在同一次 ALTER 中完成。
ALTER TABLE t_user
    ADD INDEX idx_user_active_list (delete_time, id, username, nickname, status),
    DROP INDEX idx_delete_time;
ALTER TABLE t_rbac_user_role_rel
    ADD INDEX idx_role_active_users (role_id, delete_time, user_id),
    DROP INDEX idx_role_id;
ALTER TABLE t_http_record
    ADD INDEX idx_http_active_time (delete_time, request_at, id),
    DROP INDEX idx_delete_time;
ALTER TABLE t_audit_log
    ADD INDEX idx_audit_active_time (delete_time, create_time, id);
ANALYZE TABLE t_user, t_rbac_user_role_rel, t_http_record, t_audit_log;
