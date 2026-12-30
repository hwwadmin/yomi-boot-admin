module yomi-admin-backend/apps/server

go 1.26.0

require (
	github.com/getkin/kin-openapi v0.152.0
	github.com/hwwadmin/yomi-boot v1.0.4-rc.1
	github.com/hwwadmin/yomi-boot-infra/captcha v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/crypto v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/database v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/distlock v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/httprecord v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/idempotency v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/ratelimit v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/redis v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/snowflake v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/standard v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/token v1.0.0-rc.1
	github.com/hwwadmin/yomi-boot-infra/types v1.0.0-rc.1
	yomi-admin-backend/domains/auditlog v0.0.0
	yomi-admin-backend/domains/httprecord v0.0.0
	yomi-admin-backend/domains/rbac v0.0.0
	yomi-admin-backend/domains/sysparam v0.0.0
	yomi-admin-backend/domains/user v0.0.0
	yomi-admin-backend/persist v0.0.0
)

require (
	filippo.io/edwards25519 v1.1.0 // indirect
	github.com/bwmarrin/snowflake v0.3.0 // indirect
	github.com/cespare/xxhash/v2 v2.3.0 // indirect
	github.com/go-openapi/jsonpointer v0.22.5 // indirect
	github.com/go-openapi/swag/jsonname v0.25.5 // indirect
	github.com/go-redsync/redsync/v4 v4.16.0 // indirect
	github.com/go-sql-driver/mysql v1.8.1 // indirect
	github.com/go-viper/mapstructure/v2 v2.4.0 // indirect
	github.com/golang/freetype v0.0.0-20170609003504-e2365dfdc4a0 // indirect
	github.com/google/uuid v1.6.0 // indirect
	github.com/hashicorp/errwrap v1.1.0 // indirect
	github.com/hashicorp/go-multierror v1.1.1 // indirect
	github.com/hwwadmin/yomi-boot-infra/roundrobin v1.0.0-rc.1 // indirect
	github.com/jackc/pgpassfile v1.0.0 // indirect
	github.com/jackc/pgservicefile v0.0.0-20240606120523-5a60cdf6a761 // indirect
	github.com/jackc/pgx/v5 v5.13.0 // indirect
	github.com/jackc/puddle/v2 v2.2.3 // indirect
	github.com/jinzhu/inflection v1.0.0 // indirect
	github.com/jinzhu/now v1.1.5 // indirect
	github.com/klauspost/cpuid/v2 v2.3.0 // indirect
	github.com/mojocn/base64Captcha v1.3.8 // indirect
	github.com/oasdiff/yaml v0.1.1 // indirect
	github.com/oasdiff/yaml3 v0.0.14 // indirect
	github.com/pkg/errors v0.9.1 // indirect
	github.com/redis/go-redis/v9 v9.20.0 // indirect
	github.com/santhosh-tekuri/jsonschema/v6 v6.0.3 // indirect
	go.uber.org/atomic v1.11.0 // indirect
	golang.org/x/crypto v0.57.0 // indirect
	golang.org/x/image v0.23.0 // indirect
	golang.org/x/sync v0.23.0 // indirect
	golang.org/x/text v0.42.0 // indirect
	gopkg.in/yaml.v3 v3.0.1 // indirect
	gorm.io/driver/mysql v1.6.0 // indirect
	gorm.io/driver/postgres v1.6.3 // indirect
	gorm.io/gorm v1.31.2 // indirect
)

replace (
	yomi-admin-backend/domains/auditlog => ../../domains/auditlog
	yomi-admin-backend/domains/httprecord => ../../domains/httprecord
	yomi-admin-backend/domains/rbac => ../../domains/rbac
	yomi-admin-backend/domains/sysparam => ../../domains/sysparam
	yomi-admin-backend/domains/user => ../../domains/user
	yomi-admin-backend/persist => ../../persist
)
