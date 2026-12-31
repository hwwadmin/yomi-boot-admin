package architecture

import (
	"bytes"
	"encoding/json"
	"fmt"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

// 不用 go list 枚举源码。漏登记的域、其他平台文件及带构建标签的代码也要检查。
func TestArchitecture(t *testing.T) {
	root := filepath.Join("..", "..", "..", "..")
	modules := map[string]bool{"apps/server": true}
	files := os.DirFS(root)
	domains, err := fs.ReadDir(files, "domains")
	if err != nil {
		t.Fatal(err)
	}
	for _, d := range domains {
		if d.IsDir() && !strings.HasPrefix(d.Name(), ".") {
			modules["domains/"+d.Name()] = true
		}
	}
	checkWorkspace(t, root, modules)

	var count, tests int
	err = fs.WalkDir(files, ".", func(name string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if entry.IsDir() {
			if name != "." && (strings.HasPrefix(entry.Name(), ".") || entry.Name() == "vendor" || entry.Name() == "testdata") {
				return fs.SkipDir
			}
			return nil
		}
		if entry.Name() == "go.mod" && !modules[path.Dir(name)] {
			t.Errorf("%s 未归入工作区模块，禁止嵌套模块绕开检查", name)
		}
		if !strings.HasSuffix(name, ".go") {
			return nil
		}
		src, err := fs.ReadFile(files, name)
		if err != nil {
			return err
		}
		if strings.HasSuffix(name, "_test.go") {
			tests++
		} else {
			count++
		}
		for _, issue := range checkSource(name, src) {
			t.Error(issue)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if count == 0 {
		t.Fatal("未发现生产代码")
	}
	t.Logf("检查了 %d 个模块、%d 个普通 Go 文件、%d 个测试文件", len(modules), count, tests)
}

// 按物理行计数，空行和注释也计入。末尾的换行符不额外增加一行。
func checkSource(name string, src []byte) []string {
	isTest := strings.HasSuffix(name, "_test.go")
	limit := maxGoLines
	if isTest {
		limit = maxGoTestLines
	}
	lines := bytes.Count(src, []byte{'\n'})
	if len(src) > 0 && src[len(src)-1] != '\n' {
		lines++
	}
	var issues []string
	if lines > limit {
		issues = append(issues, fmt.Sprintf("%s 共 %d 行，上限 %d 行，请按职责在同包内拆分", name, lines, limit))
	}
	if !isTest {
		issues = append(issues, checkImports(name, src)...)
	}
	return issues
}

func checkImports(name string, src []byte) []string {
	from := classify(path.Dir(name))
	if from.name == "" {
		return []string{name + " 未归入架构层，请使用既有目录或先评审新增层"}
	}
	fset := token.NewFileSet()
	file, err := parser.ParseFile(fset, name, src, parser.ImportsOnly)
	if err != nil {
		return []string{err.Error()}
	}
	var issues []string
	for _, spec := range file.Imports {
		pkg, err := strconv.Unquote(spec.Path.Value)
		if err != nil {
			issues = append(issues, fmt.Sprintf("%s %v", fset.PositionFor(spec.Pos(), false), err))
			continue
		}
		if reason := violation(from, pkg); reason != "" {
			issues = append(issues, fmt.Sprintf("%s import %q — %s", fset.PositionFor(spec.Pos(), false), pkg, reason))
		}
	}
	return issues
}

// 用 Go 自身解析工作区和模块，不依赖缩进、注释或 require 的写法。
func readGoJSON(t *testing.T, root string, target any, args ...string) {
	t.Helper()
	cmd := exec.Command("go", args...)
	cmd.Dir = root
	out, err := cmd.Output()
	if err != nil {
		if e, ok := err.(*exec.ExitError); ok {
			t.Fatalf("go %v: %s", args, e.Stderr)
		}
		t.Fatal(err)
	}
	if err := json.Unmarshal(out, target); err != nil {
		t.Fatal(err)
	}
}

// 只有应用模块依赖本地业务域，各域仅依赖外部模块。
func allowedModuleDependency(from, target string, modules map[string]bool) bool {
	return from == "apps/server" && modules[target] && under(target, "domains")
}

func checkWorkspace(t *testing.T, root string, modules map[string]bool) {
	t.Helper()
	var work struct{ Use []struct{ DiskPath string } }
	readGoJSON(t, root, &work, "work", "edit", "-json", "go.work")
	used := make(map[string]bool)
	for _, u := range work.Use {
		dir := path.Clean(filepath.ToSlash(u.DiskPath))
		if !modules[dir] || used[dir] {
			t.Errorf("go.work 中的模块 %s 不存在、重复或未归入架构", dir)
		}
		used[dir] = true
	}
	type moduleID struct{ Path string }
	for dir := range modules {
		if !used[dir] {
			t.Errorf("%s 未登记，请执行 go work use ./%s", dir, dir)
		}
		var mod struct {
			Module  moduleID
			Require []moduleID
			Replace []struct{ Old, New moduleID }
		}
		readGoJSON(t, root, &mod, "mod", "edit", "-json", dir+"/go.mod")
		if mod.Module.Path != modulePrefix+dir {
			t.Errorf("%s/go.mod 模块名应为 %s%s", dir, modulePrefix, dir)
		}
		requires := make(map[string]bool)
		for _, dep := range mod.Require {
			if under(dep.Path, "gorm.io") {
				t.Errorf("%s/go.mod 包含 %s，请使用 database/sql 并清理依赖", dir, dep.Path)
			}
			if local, ok := strings.CutPrefix(dep.Path, modulePrefix); ok {
				if !allowedModuleDependency(dir, local, modules) {
					t.Errorf("%s/go.mod 禁止依赖 %s，跨域调用放到 usecase", dir, dep.Path)
				}
				requires[local] = true
			}
		}
		replaces := make(map[string]string)
		for _, r := range mod.Replace {
			if local, ok := strings.CutPrefix(r.Old.Path, modulePrefix); ok {
				if !allowedModuleDependency(dir, local, modules) {
					t.Errorf("%s/go.mod 禁止替换 %s", dir, r.Old.Path)
				}
				replaces[local] = path.Join(dir, filepath.ToSlash(r.New.Path))
			}
		}
		for target := range modules {
			if !allowedModuleDependency(dir, target, modules) {
				continue
			}
			if !requires[target] || replaces[target] != target {
				t.Errorf("%s/go.mod 需声明 %s%s 的 require 和指向该目录的 replace", dir, modulePrefix, target)
			}
		}
	}
}
