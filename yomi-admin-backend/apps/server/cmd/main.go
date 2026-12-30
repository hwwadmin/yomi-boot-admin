// Package main 管理后台编排层入口
package main

import (
	"log"
	"yomi-admin-backend/apps/server/internal/bootstrap"

	"github.com/hwwadmin/yomi-boot/boot"
)

func main() {
	r, err := bootstrap.New("")
	if err != nil {
		log.Fatal(err)
	}
	if err := boot.Serve(r); err != nil {
		log.Fatal(err)
	}
}
