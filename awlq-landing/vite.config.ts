import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

interface LandingProxyResponse {
  headersSent: boolean;
  writeHead(status: number, headers: Record<string, string>): void;
  end(body: string): void;
}

interface LandingProxyEvents {
  on(
    event: "error",
    listener: (
      error: Error & { code?: string },
      request: unknown,
      response: LandingProxyResponse | object,
    ) => void,
  ): void;
}

export default defineConfig(({ mode }) => {
  const { VITE_DEV_API_TARGET } = loadEnv(mode, ".", "VITE_DEV_API_TARGET");
  return {
    plugins: [react()],
    server: {
      proxy: {
        "^/api/public/(landing|reviews)(\\?.*)?$": {
          target: VITE_DEV_API_TARGET || "http://localhost:3000",
          changeOrigin: true,
          configure(proxy) {
            const events = proxy as unknown as LandingProxyEvents;
            events.on("error", (error, _request, response) => {
              if (!("writeHead" in response) || response.headersSent) return;
              // A falha de rede vira um estado de UI transportado pelo próprio servidor de dev.
              response.writeHead(200, {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
              });
              response.end(JSON.stringify({ upstreamError: error.code || error.message }));
            });
          },
        },
      },
    },
  };
});
