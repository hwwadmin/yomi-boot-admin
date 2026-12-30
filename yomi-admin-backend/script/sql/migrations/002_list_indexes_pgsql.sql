-- 存量 PostgreSQL 库逐条执行，不要包在事务中。
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_t_rbac_user_role_rel_active_users ON t_rbac_user_role_rel (role_id, user_id) WHERE delete_time IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_t_http_record_active_time ON t_http_record (request_at, id) WHERE delete_time IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_t_audit_log_active_time ON t_audit_log (create_time, id) WHERE delete_time IS NULL;
ANALYZE t_rbac_user_role_rel, t_http_record, t_audit_log;
