-- 可选。适用于包含搜索频繁的 PostgreSQL 库。需要 pg_trgm，逐条执行，不要包在事务中。
-- 可按各表的读写比例选用，GIN 会增加写入和存储开销。
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_t_user_search ON t_user
    USING gin (username gin_trgm_ops, nickname gin_trgm_ops) WHERE delete_time IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_t_http_record_search ON t_http_record
    USING gin (path gin_trgm_ops, route gin_trgm_ops, trace_parent gin_trgm_ops, client_ip gin_trgm_ops) WHERE delete_time IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_t_audit_log_search ON t_audit_log
    USING gin (operator_name gin_trgm_ops, client_ip gin_trgm_ops) WHERE delete_time IS NULL;
ANALYZE t_user, t_http_record, t_audit_log;
