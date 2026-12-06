import { getProvider } from "@/lib/llm/provider";
import { requireUser } from "@/lib/auth/guards";
import { AppShell } from "./app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <AppShell user={user}>
      {getProvider().name === "mock" && (
        <p className="border-b border-[#d6b39b] bg-[#fff8ef] px-5 py-3 text-sm text-[#7a4a32] md:px-8">
          当前使用模拟模型。请用虚构资料测试流程，解析和改写结果仅供演示。重要内容请另行保存。
        </p>
      )}
      {children}
    </AppShell>
  );
}
