import { useState } from "react";
import { ArrowRight, Loader2, X } from "lucide-react";

import { AppIconMark } from "@/components/product-marks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getServerBase, normalizeServerBase, probeServer, setServerBase } from "@/lib/server-config";

/**
 * 连接桌面端。
 *
 * 手机端不落任何账号数据：认证文件、会话库、进程控制都在电脑上，App 只是这套
 * 服务的远端界面。所以启动第一件事是确定「连哪台机器」，而不是加载本地账号。
 *
 * 两种形态：`overlay` 为设置页里的切换入口（浮层 + 关闭），默认整屏（首次启动）。
 */
export function ConnectScreen({ overlay = false, onCancel }: { overlay?: boolean; onCancel?: () => void }) {
  const [value, setValue] = useState(() => getServerBase().replace(/^https?:\/\//, ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setHint(null);
    const base = normalizeServerBase(value);
    if (!base) {
      setError("地址格式不正确，示例：192.168.1.10:57890");
      return;
    }
    setBusy(true);
    try {
      const status = await probeServer(base);
      setServerBase(base);
      const who = status.current?.nickname || status.current?.email || "未登录账号";
      setHint(`已连接 ${status.version ? `v${status.version}` : ""} · ${who}`);
      // 整页重载：所有页面按新地址重新拉数据，避免残留上一台机器的请求结果。
      window.setTimeout(() => window.location.reload(), 500);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setBusy(false);
    }
  }

  const body = (
    <div className={cn("w-full max-w-[380px] rounded-2xl border border-border bg-card p-6 shadow-lg", overlay && "max-w-[360px]")}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <AppIconMark size={40} />
          <div>
            <div className="text-[15px] font-semibold leading-5">连接桌面端</div>
            <div className="mt-0.5 text-[11.5px] text-muted-foreground">WorkBuddy Switch · 移动控制台</div>
          </div>
        </div>
        {overlay ? (
          <button
            type="button"
            onClick={onCancel}
            aria-label="关闭"
            className="-mr-1 -mt-1 rounded-md p-1 text-muted-foreground hover:bg-foreground/[0.06]"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <p className="mt-5 text-[12.5px] leading-relaxed text-muted-foreground">
        手机上没有 WorkBuddy 客户端，账号、会话与切换都在电脑上完成。请先在电脑运行服务，再填写它打印的地址。
      </p>

      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">服务器地址</span>
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="192.168.1.10:57890"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={busy}
            className="h-10 font-mono text-[13px]"
          />
        </label>

        {error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/[0.06] px-3 py-2 text-[12px] leading-relaxed text-destructive">
            {error}
          </div>
        ) : null}
        {hint ? (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/[0.07] px-3 py-2 text-[12px] text-emerald-700 dark:text-emerald-400">
            {hint}
          </div>
        ) : null}

        <Button type="submit" className="h-10 w-full gap-1.5" disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {busy ? "正在连接…" : "连接"}
          {busy ? null : <ArrowRight className="size-4" />}
        </Button>
      </form>

      <details className="mt-5 rounded-lg bg-muted/50 px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
        <summary className="cursor-pointer select-none font-medium text-foreground/80">电脑上怎么启动服务？</summary>
        <div className="mt-2 space-y-1.5">
          <div>
            桌面版打开 <span className="font-medium">设置 → 移动端</span> 开启局域网访问；或命令行运行：
          </div>
          <code className="block break-all rounded bg-background px-2 py-1.5 font-mono text-[11px] text-foreground/90">
            workbuddy-switch serve --host 0.0.0.0
          </code>
          <div>手机与电脑需在同一 Wi-Fi；服务无鉴权，请勿在公共网络开启。</div>
        </div>
      </details>
    </div>
  );

  if (!overlay) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-5">
        {body}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-sm">
      {body}
    </div>
  );
}
