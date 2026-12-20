package config

import (
	"os"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"testing"

	coreconfig "github.com/hwwadmin/yomi-boot/component/core/config"
	routerplugin "github.com/hwwadmin/yomi-boot/plugin/builtin/router"

	"github.com/spf13/viper"
)

// TestDeployConfigTrustedProxies 校验部署配置为反向代理场景配置了可信代理。
func TestDeployConfigTrustedProxies(t *testing.T) {
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("获取测试文件路径失败")
	}
	configDir := filepath.Join(filepath.Dir(file), "..", "..", "config")

	const envName = "YOMI_ADMIN_HTTP_TRUSTED_PROXIES"
	original, existed := os.LookupEnv(envName)
	if err := os.Unsetenv(envName); err != nil {
		t.Fatalf("取消环境变量失败: %v", err)
	}
	t.Cleanup(func() {
		if existed {
			_ = os.Setenv(envName, original)
			return
		}
		_ = os.Unsetenv(envName)
	})

	for _, name := range []string{"dev.yml", "prod.yml"} {
		t.Run(name, func(t *testing.T) {
			raw, err := os.ReadFile(filepath.Join(configDir, name))
			if err != nil {
				t.Fatalf("读取配置失败: %v", err)
			}
			expanded, err := coreconfig.ExpandEnvDefaults(string(raw))
			if err != nil {
				t.Fatalf("展开配置占位符失败: %v", err)
			}

			v := viper.New()
			v.SetConfigType("yml")
			if err := v.ReadConfig(strings.NewReader(expanded)); err != nil {
				t.Fatalf("解析配置失败: %v", err)
			}
			var httpCfg routerplugin.BootConfig
			if err := v.UnmarshalKey(routerplugin.SectionKey, &httpCfg); err != nil {
				t.Fatalf("解析 http 配置段失败: %v", err)
			}
			if !slices.Contains(httpCfg.TrustedProxies, "127.0.0.1") {
				t.Fatalf("trusted_proxies 缺少默认代理地址: %v", httpCfg.TrustedProxies)
			}
		})
	}
}
