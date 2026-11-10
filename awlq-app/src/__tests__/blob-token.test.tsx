// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BlobToken } from "@/components/rich-text/BlobToken";
import { CodeBlock } from "@/components/rich-text/CodeBlock";
import { TooltipProvider } from "@/components/ui/tooltip";

afterEach(() => cleanup());

describe("BlobToken", () => {
  it("resets the copied state after two seconds", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
    render(<TooltipProvider><BlobToken text="a-long-encoded-token-value" /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Copiar token" }));
    expect(await screen.findByText("Token copiado")).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 2100));
    expect(screen.queryByText("Token copiado")).toBeNull();
  });

  it("resets the code copied state after two seconds", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
    render(<TooltipProvider><CodeBlock text="const value = 1;" language="text" /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Copiar bloco" }));
    expect(await screen.findByText("Código copiado")).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 2100));
    expect(screen.queryByText("Código copiado")).toBeNull();
  });
});
