// Package main 管理后台编排层入口
package main

import (
	"log"
	"yomi-admin-backend/apps/server/internal/bootstrap"

	"github.com/hwwadmin/yomi-boot/boot"
	"github.com/hwwadmin/yomi-boot/boot/app"
)

func main() {
	b, err := bootstrap.New(app.Options{})
	if err != nil {
		log.Fatal(err)
	}
	if err := boot.Serve(b); err != nil {
		log.Fatal(err)
	}
}
