// Package handler 入口适配层：HTTP 路由
package handler

import (
	"embed"
	"fmt"
	"net/http"
	"strings"
	"yomi-admin-backend/apps/server/api"
)

//go:embed swaggerui/swagger-ui-bundle.js swaggerui/swagger-ui.css
var swaggerUI embed.FS

const (
	apiDocPagePath   = "/api/system/api-doc"
	apiDocSchemaPath = apiDocPagePath + "/schema"
	apiDocCSSPath    = apiDocPagePath + "/swagger-ui.css"
	apiDocJSPath     = apiDocPagePath + "/swagger-ui-bundle.js"
)

// apiDocPageTemplate 是 Swagger UI 页面模板；三个 %s 依次为 css/js/schema 绝对地址
const apiDocPageTemplate = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8"/>
  <title>yomi-admin API 文档</title>
  <!-- data:, 声明空图标，避免浏览器请求 /favicon.ico 落进鉴权中间件产生 ERROR 日志 -->
  <link rel="icon" href="data:,"/>
  <link rel="stylesheet" href="%s"/>
</head>
<body>
<div id="swagger-ui"></div>
<script src="%s"></script>
<script>
  window.onload = function () {
    window.ui = SwaggerUIBundle({
      url: '%s',
      dom_id: '#swagger-ui',
      persistAuthorization: true,
      validatorUrl: null
    });
  };
</script>
</body>
</html>
`

// ApiDocHandler API 文档路由（Swagger UI + 内嵌 OpenAPI 3.1 schema）
type ApiDocHandler struct {
	pageHTML []byte
	cssData  []byte
	jsData   []byte
}

// NewApiDocHandler 创建 API 文档 Handler
func NewApiDocHandler(prefix string) *ApiDocHandler {
	// go:embed 保证文件存在，读取不会失败
	css, _ := swaggerUI.ReadFile("swaggerui/swagger-ui.css")
	js, _ := swaggerUI.ReadFile("swaggerui/swagger-ui-bundle.js")
	base := strings.TrimSuffix(prefix, "/")
	page := fmt.Sprintf(apiDocPageTemplate, base+apiDocCSSPath, base+apiDocJSPath, base+apiDocSchemaPath)
	return &ApiDocHandler{pageHTML: []byte(page), cssData: css, jsData: js}
}

func (h *ApiDocHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET "+apiDocPagePath, h.page)
	register("GET "+apiDocSchemaPath, h.schema)
	register("GET "+apiDocCSSPath, h.css)
	register("GET "+apiDocJSPath, h.js)
}

func (h *ApiDocHandler) page(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_, _ = w.Write(h.pageHTML)
}

func (h *ApiDocHandler) schema(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "application/yaml; charset=utf-8")
	_, _ = w.Write(api.Spec)
}

func (h *ApiDocHandler) css(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "public, max-age=86400")
	w.Header().Set("Content-Type", "text/css; charset=utf-8")
	_, _ = w.Write(h.cssData)
}

func (h *ApiDocHandler) js(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "public, max-age=86400")
	w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
	_, _ = w.Write(h.jsData)
}
