import { describe, expect, it } from "vitest";

import { normalizeServerBase } from "./server-config";

/**
 * 地址归一化是移动端唯一的「用户输入解析」入口：填错只会有一次超时，填对才连得上。
 * 这里覆盖常见的粘贴形态，避免手机键盘自动补全、带路径、带尾斜杠等把地址拼坏。
 */
describe("normalizeServerBase", () => {
  it("省略协议时补 http://", () => {
    expect(normalizeServerBase("192.168.1.10:57890")).toBe("http://192.168.1.10:57890");
  });

  it("保留已有的 http / https", () => {
    expect(normalizeServerBase("http://192.168.1.10:57890")).toBe("http://192.168.1.10:57890");
    expect(normalizeServerBase("https://switch.local")).toBe("https://switch.local");
  });

  it("去掉末尾斜杠与多余路径，只保留 origin", () => {
    expect(normalizeServerBase("http://192.168.1.10:57890/")).toBe("http://192.168.1.10:57890");
    expect(normalizeServerBase("http://192.168.1.10:57890/api/status")).toBe(
      "http://192.168.1.10:57890",
    );
  });

  it("忽略首尾空白", () => {
    expect(normalizeServerBase("  10.0.0.2:57890  ")).toBe("http://10.0.0.2:57890");
  });

  it("空输入或非法输入返回空串", () => {
    expect(normalizeServerBase("   ")).toBe("");
    expect(normalizeServerBase("http://")).toBe("");
  });
});
