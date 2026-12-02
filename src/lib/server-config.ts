/**
 * 桌面服务地址（Android App 远程模式）。
 *
 * 手机上没有 WorkBuddy 客户端，也没有可写的认证文件与会话库，因此移动端不复制
 * 桌面端的本地能力，而是作为「桌面服务的控制台」：所有操作仍然发到电脑上运行的
 * `workbuddy-switch serve`，手机只负责展示与触发。
 *
 * 地址保存在 localStorage，键名带版本后缀，避免与 webui 的其它本地状态混淆。
 * 非移动构建（桌面 Tauri / 浏览器 webui）一律返回空串，走原来的同源相对路径。
 */

import type { AppStatus } from "./types";

/** 是否移动端构建（`VITE_MOBILE=1`，由 Capacitor 打包进 APK）。 */
export const MOBILE_MODE = import.meta.env.VITE_MOBILE === "1";

const STORAGE_KEY = "wb-switch.server.v1";

/** 当前配置的服务器根地址；未配置或非移动构建返回空串（表示同源）。 */
export function getServerBase(): string {
  if (!MOBILE_MODE) return "";
  try {
    return localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

/**
 * 归一化用户输入：容忍省略协议、末尾斜杠、误带路径。
 * `192.168.1.10:57890` → `http://192.168.1.10:57890`
 */
export function normalizeServerBase(raw: string): string {
  // 先判 scheme 再解析：先 trim 尾斜杠会把 "http://" 削成 "http:"，进而拼出
  // "http://http" 这种看似合法的地址。origin 本身不带尾斜杠，无需预先裁剪。
  const text = raw.trim();
  if (!text) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`;
  // 只保留 origin：用户可能粘贴了带 /api/... 或 /#/ 的地址。
  try {
    const url = new URL(withScheme);
    return url.hostname ? url.origin : "";
  } catch {
    return "";
  }
}

export function setServerBase(raw: string): string {
  const base = normalizeServerBase(raw);
  try {
    if (base) localStorage.setItem(STORAGE_KEY, base);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 隐私模式下不可写：本次会话仍可用，只是重启后需重新填写 */
  }
  return base;
}

export function clearServerBase(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 同上 */
  }
}

/**
 * 探测服务是否可达。带超时：局域网 IP 填错时浏览器会挂很久，必须主动打断。
 * 返回 `/api/status` 的响应体，供调用方展示「连上了哪台机器」。
 */
export async function probeServer(base: string, timeoutMs = 6000): Promise<AppStatus> {
  const target = normalizeServerBase(base);
  if (!target) throw new Error("地址格式不正确，示例：192.168.1.10:57890");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${target}/api/status`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`服务返回 ${res.status}，请确认端口是否正确`);
    const data = (await res.json()) as AppStatus;
    if (!data || typeof data.running !== "boolean") {
      throw new Error("该地址不是 workbuddy-switch 服务");
    }
    return data;
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") {
      throw new Error("连接超时，请检查手机与电脑是否在同一 Wi-Fi");
    }
    if (cause instanceof Error && /服务|地址/.test(cause.message)) throw cause;
    throw new Error("无法连接，请确认电脑已运行 workbuddy-switch serve --host 0.0.0.0");
  } finally {
    clearTimeout(timer);
  }
}
