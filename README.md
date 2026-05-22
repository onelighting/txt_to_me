# 云记事本

一个简单好用的本地记事本项目，支持：

- 新建记事
- 编辑标题和内容
- 搜索记事
- 删除、清空和置顶
- 自动保存到浏览器本地存储

## 直接打开

这个项目是纯静态页面，双击 `index.html` 就能打开。

## 本地预览

如果你想用本地服务器打开，可以在项目目录运行：

```powershell
python -m http.server 8000
```

然后访问：`http://localhost:8000`

## 推送到 GitHub

### 1. 初始化 Git 仓库

在项目目录执行：

```powershell
git init
git add .
git commit -m "init: 云记事本项目"
```

### 2. 在 GitHub 新建仓库

去 GitHub 新建一个空仓库，比如命名为 `yunjishiben`。

### 3. 关联远程仓库

把下面地址换成你自己的仓库地址：

```powershell
git branch -M main
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

### 4. 后续更新

以后修改完代码后，重复：

```powershell
git add .
git commit -m "update: 描述你的修改"
git push
```

## 如果要部署到 GitHub Pages

这个项目是静态页面，推上去之后可以在仓库设置里开启 GitHub Pages，选择 `main` 分支和根目录即可。
