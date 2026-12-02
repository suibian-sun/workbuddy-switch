# Android 客户端

把 workbuddy-switch 打包成 Android APK，用手机远程操作电脑上的账号与统计。

## 为什么是「远程控制台」而不是本地版

桌面版的所有能力都建立在**本机产物**上：`workbuddy-desktop.info` 认证文件、WorkBuddy 的
SQLite 会话库、可关闭/拉起的客户端进程、Electron Safe Storage 里的加密凭据。Android 上
既没有这些文件，也没有对应客户端进程，即使把 Rust 核心编成 `.so` 也无从下手。

所以移动端换了一个方向：**电脑继续当执行端，手机只当界面**。

```
┌─────────────┐   HTTP (局域网)   ┌──────────────────────────┐
│  Android    │ ───────────────→ │  电脑：workbuddy-switch   │
│  WebView    │ ←─────────────── │  serve --host 0.0.0.0    │
│ (Capacitor) │    /api/*        │  ↓ 读写认证文件/会话库    │
└─────────────┘                  └──────────────────────────┘
```

好处是零重复实现：手机上的每个按钮，走的都是桌面 webui 用的同一套 `/api/*`，
桌面端修一次，手机端同步生效。

## 目录

| 路径 | 说明 |
| --- | --- |
| `capacitor.config.ts` | Capacitor 配置（appId `cn.workbuddy.switch`，WebView 来源 `http://localhost`） |
| `src/lib/server-config.ts` | 服务器地址的存取、归一化与连通性探测 |
| `src/components/connect-screen.tsx` | 首屏「连接桌面端」与底栏「服务器」入口 |
| `android/` | Capacitor 生成的 Android 工程（Gradle + 原生壳） |

前端改动都挂在 `VITE_MOBILE=1` 下：桌面构建与 webui 构建的代码路径完全没有变化。

## 构建

```bash
npm install
npm run build:mobile          # tsc + VITE_MOBILE=1 vite build → dist/
npx cap sync android          # 把 dist 同步进 android/app/src/main/assets/public
cd android && ./gradlew assembleDebug
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`

发布版需要自己的签名：

```bash
keytool -genkey -v -keystore wb-switch.jks -alias wb-switch -keyalg RSA -keysize 2048 -validity 10000
cd android && ./gradlew assembleRelease    # 需在 app/build.gradle 配 signingConfigs
```

## 首次连接

1. 电脑与手机连同一个 Wi-Fi
2. 电脑运行：

   ```bash
   workbuddy-switch serve --host 0.0.0.0
   # 手机端: http://192.168.1.10:57890  （Android App 首页填写这个地址）
   ```

3. 打开 App，填地址，点「连接」。地址可省略 `http://`，也可以直接粘贴带 `/api/...` 的完整链接
4. 之后要换机器：底栏最右侧「服务器」→ 重新填写

## 安全边界

- **服务没有鉴权**。`--host 0.0.0.0` 会把账号读写能力开放给局域网内任何设备，
  只在可信网络使用；公共 Wi-Fi 下请保持默认的 `127.0.0.1`。
- 手机端不落任何凭据：账号、token、会话都留在电脑的 `~/.wb-switch/` 与客户端数据目录里。
- APK 只申请 `INTERNET` 权限，并允许明文 HTTP（局域网服务没有 TLS）。
- CORS 白名单只放行 `http://localhost` / `https://localhost` / `capacitor://localhost`
  这三个本机 WebView 来源，普通网页的 Origin 不会命中。

## 移动端适配

- 侧栏改为底部标签栏（≤768px）：账号管理 / 关联会话 / Token 统计 / 积分统计 / 设置 / 服务器
- 输入框固定 16px，避免 Chrome 聚焦时自动放大页面
- 首页在未配置地址时直接进入连接页，不加载任何账号数据
