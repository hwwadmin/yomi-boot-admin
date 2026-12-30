package config

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"github.com/hwwadmin/yomi-boot-infra/standard"
	coreconfig "github.com/hwwadmin/yomi-boot/config"
)

// 按框架实际的 YAML 标量展开和切片解码规则验证代理列表。
func TestDeployConfigTrustedProxies(t *testing.T) {
	const envName = "YOMI_ADMIN_HTTP_TRUSTED_PROXIES"
	for _, name := range []string{"dev.yml", "prod.yml"} {
		t.Run(name, func(t *testing.T) {
			check := func(want []string) {
				t.Helper()
				var infra standard.Config
				var biz BootConfig
				if err := coreconfig.Load(filepath.Join("..", "..", "config", name), append(infra.Sections(), coreconfig.Bind(SectionKey, &biz))...); err != nil {
					t.Fatal(err)
				}
				got := infra.Web.HTTP.TrustedProxies
				if !slices.Equal(got, want) {
					t.Fatalf("trusted_proxies = %q, want %q", got, want)
				}
			}
			t.Setenv(envName, "")
			if err := os.Unsetenv(envName); err != nil {
				t.Fatal(err)
			}
			check([]string{"127.0.0.1", "::1"})
			t.Setenv(envName, "192.0.2.0/24,::1")
			check([]string{"192.0.2.0/24", "::1"})
		})
	}
}
