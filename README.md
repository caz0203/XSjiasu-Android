# 文件下载助手 · Android

[![Platform](https://img.shields.io/badge/Android-7.0%2B-3DDC84)](https://developer.android.com)
[![Version](https://img.shields.io/badge/version-3.8.1%20(29)-4C8DFF)](#)
[![Package](https://img.shields.io/badge/package-com.shilian.linkharvest-8A6BFF)](#)

粘贴一个链接，剩下的交给它。

这是 [XSjiasu](https://github.com/caz0203/XSjiasu)（iOS / Objective-C）的 **Android 实现**，解析规则与交互设计参考 [文析助手 AsterLink](https://github.com/z7786/wenxi)。

| 项 | 值 |
|---|---|
| 应用名 | 文件下载助手 |
| 包名 | `com.shilian.linkharvest` |
| 版本 | 3.8.1 (versionCode 29) |
| 最低系统 | Android 5.0（API 21），targetSdk 34 |
| 作者 | 小帅 · 57844458@qq.com |
| 体积 | 约 140 KB |

---

## 一、功能

- **网盘分享解析**：夸克、UC、阿里云盘、123 云盘、百度网盘、天翼云盘
- **目录浏览**：多层文件夹进入 / 返回，面包屑导航，自动翻页（最多 100 页 / 20000 条）
- **直链下载**：交给系统 DownloadManager，带通知栏进度
- **GitHub**：仓库文件浏览、源码 ZIP、Releases 附件、raw 直链
- **短视频**：抖音、快手、小红书、微博、B 站、西瓜、梨视频的无水印地址提取
- **页面嗅探**：任意网页里的 mp4 / m3u8 / mp3 地址自动抓取
- **磁力 / BT**：识别后交给外部客户端
- **分享进入**：其他 App 分享文本或链接可直接拉起并解析

## 二、界面

深色玻璃质感，三段式底部导航（解析 / GitHub / 更多）：

- 顶部 sticky 渐变模糊头部
- 粘贴卡片：多行输入 + 清除按钮 + 格式快捷 chip（点一下直接解析）
- 结果卡片：骨架屏加载 → 列表淡入，文件夹与文件区分图标
- 传输卡片：进度条实时刷新
- 关于面板：底部抽屉上滑

## 三、工程结构

```
XSAndroid/
├── AndroidManifest.xml          # 单 Activity + LAUNCHER / SEND / VIEW
├── apktool.yml
├── build.sh                     # 编译 → 链接 → 组装 → 对齐 → 签名
├── res/
│   ├── values/strings.xml       # app_name / author
│   ├── values/styles.xml        # AppTheme（#0B0E13 深色）
│   └── mipmap-*/ic_launcher.png # 5 个密度，取自 iOS 源码 AppIcon
├── smali/com/shilian/linkharvest/
│   ├── MainActivity.smali       # WebView 宿主、返回键、Insets、进度条
│   ├── MainActivity$Client.smali    # URL 拦截：外链交给系统
│   ├── MainActivity$Chrome.smali    # 进度条 + console
│   ├── MainActivity$Insets.smali    # edge-to-edge padding
│   ├── MainActivity$BackCb.smali    # JS 返回键回调
│   ├── Bridge.smali             # @JavascriptInterface：下载 / 剪贴板 / 分享 / 信息
│   ├── Net.smali                # 后台线程 HTTP，结果回调到 JS
│   └── Ui.smali                 # 主线程投递（toast / evaluateJavascript）
└── assets/
    ├── index.html               # 单页界面
    └── app/
        ├── app.js               # 全部解析与交互逻辑（约 1500 行）
        ├── style.css            # 深色设计系统
        ├── icon.png             # 源码图标
        └── launch.png
```

### 为什么用 smali + WebView

iOS 版是纯 Objective-C + 系统框架，零第三方二进制。Android 侧沿用同样思路：不引入 Gradle / AndroidX / Flutter，直接写 smali，界面用系统 WebView 渲染本地 HTML，网络请求走原生 `HttpURLConnection` 后台线程，避免 WebView 的 CORS 与 UA 限制。

## 四、编译

需要 `smali`、`aapt2`、`zipalign`、`apksigner`（Termux / Melon Code 内置即可，无需安装 JDK/Gradle）：

```bash
cd XSAndroid
sh build.sh
```

脚本做六件事：

1. `smali assemble smali -o classes.dex`
2. `aapt2 compile --dir res -o flat`
3. `aapt2 link ... -A assets flat/*.flat -o base.apk`
4. 把 `classes.dex` 写进 `base.apk`
5. `zipalign -f -p 4`
6. `apksigner sign --key certs/key.pk8 --cert certs/cert.pem`

> 本机 `smali` 在内存紧张时偶发 OOM 被杀（exit 137），重跑一次即可。
> 默认用 AOSP testkey 签名，正式分发请换成自己的密钥。

## 五、原生桥 API

WebView 注入 `window.XS`，全部方法带 `@JavascriptInterface`：

| 方法 | 说明 |
|---|---|
| `XS.net(id, method, url, headers, body, timeout)` | 后台 HTTP，完成后回调 `window.XS_NET(id, {code, body, headers, url})` |
| `XS.download(url, name, headers)` | 加入系统下载，返回 `{ok, id}` |
| `XS.downloadStatus(id)` | 返回 `{status, so_far, total}` |
| `XS.clipboard()` / `XS.setClipboard(t)` | 剪贴板 |
| `XS.openUrl(u)` / `XS.share(t)` | 外部打开 / 系统分享 |
| `XS.takeShared()` | 取出通过 SEND / VIEW 传进来的文本 |
| `XS.info()` | `{sdk, model, brand, release}` |

反向调用：`window.XS_BACK()` 处理返回键，`window.XS_PULL()` 拉取新分享。

## 六、已知限制

- 夸克 / UC 的新版接口已关闭免登录直链，匿名请求通常返回空 `download_url`；有登录 Cookie 时可走「转存 → 取直链」，本实现未内置账号体系，失败时会提示复制链接到官方客户端。
- 百度网盘需要登录 Cookie，无 Cookie 时只能拿到分享标题。
- 天翼 / 移动云盘部分分享需要访问码，链接里带 `?pwd=` 或正文写「提取码 XXXX」都能识别。
- 短视频平台风控频繁变更，正则失效时会退回通用嗅探。

## 七、致谢

- [caz0203/XSjiasu](https://github.com/caz0203/XSjiasu) — 原始 iOS 实现、解析规则、界面语言
- [z7786/wenxi](https://github.com/z7786/wenxi) — 多网盘 API 接口与工程参考

## 八、许可

解析规则与界面文案来自上述开源项目，遵循其原始许可。使用本工具产生的一切后果由使用者自行承担。
