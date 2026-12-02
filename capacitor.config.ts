import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Android 打包配置。
 *
 * 移动端不复制桌面端的本地能力（没有可写的认证文件、没有会话库、也没有可关停的
 * 客户端进程），WebView 只加载本地打包好的界面，通过 HTTP 调用电脑上的
 * `workbuddy-switch serve`。因此在手机上它是一个「远端控制台」，账号数据始终留在
 * 电脑里。
 *
 * androidScheme 用 http：页面来源是 `http://localhost`，调用局域网内的明文 HTTP
 * 服务不属于混合内容，不会被 WebView 拦下（服务端已放行该来源的 CORS）。
 */
const config: CapacitorConfig = {
  appId: "cn.workbuddy.switcher",
  appName: "WorkBuddy Switch",
  webDir: "dist",
  android: {
    // 局域网服务是明文 http；允许混合内容，避免个别机型把请求判为不安全来源。
    allowMixedContent: true,
  },
  server: {
    androidScheme: "http",
  },
};

export default config;
