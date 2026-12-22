// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArkChatbot, defineArkChatbot } from "../ark-chatbot";

defineArkChatbot();

let mounted: ArkChatbot[] = [];

function mount(): ArkChatbot {
  const chatbot = document.createElement("ark-chatbot") as ArkChatbot;
  document.body.append(chatbot);
  mounted.push(chatbot);
  return chatbot;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  mounted.forEach((chatbot) => chatbot.remove());
  mounted = [];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ArkChatbot sketchbook variant", () => {
  it("keeps the default variant and existing content by default", async () => {
    const chatbot = mount();
    chatbot.greeting = "A custom welcome.";
    chatbot.suggestions = ["First prompt", "Second prompt"];
    await chatbot.updateComplete;

    const root = chatbot.shadowRoot!;
    expect(chatbot.variant).toBe("default");
    expect(chatbot.hasAttribute("variant")).toBe(false);
    expect(root.querySelector(".bubble--assistant")?.textContent).toBe(
      "A custom welcome.",
    );
    expect(
      Array.from(root.querySelectorAll<HTMLButtonElement>(".suggestion")).map(
        (button) => button.textContent?.trim(),
      ),
    ).toEqual(["First prompt", "Second prompt"]);
    expect(root.querySelector(".launcher")).not.toBeNull();
    expect(root.querySelector(".panel[role='dialog']")).not.toBeNull();
  });

  it("reflects the variant attribute and renders custom greeting and suggestions", async () => {
    const chatbot = mount();
    chatbot.variant = "sketchbook";
    chatbot.greeting = "Hello there!\nWhat can I help with?";
    chatbot.suggestions = ["Show me projects", "How can I get in touch?"];
    await chatbot.updateComplete;

    const root = chatbot.shadowRoot!;
    const greeting = root.querySelector(".bubble--assistant")!;
    const suggestions = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".suggestion"),
    );

    expect(chatbot.getAttribute("variant")).toBe("sketchbook");
    expect(greeting.textContent).toBe("Hello there!What can I help with?");
    expect(greeting.querySelector(".salutation")?.textContent).toBe(
      "Hello there!",
    );
    expect(suggestions.map((button) => button.querySelector(".question-text")?.textContent)).toEqual([
      "Show me projects",
      "How can I get in touch?",
    ]);
    expect(suggestions.map((button) =>
      button.querySelector('.question-number[aria-hidden="true"]')?.textContent,
    )).toEqual(["01", "02"]);
    expect(root.querySelector(".launcher .avatar")?.textContent).toBe("Æ");
    expect(root.querySelector(".send")?.textContent?.trim()).toBe("Send");
    expect(root.querySelector(".suggestion svg, .avatar svg, .send svg")).toBeNull();

    chatbot.removeAttribute("variant");
    await chatbot.updateComplete;
    expect(chatbot.variant).toBe("default");
  });

  it("keeps accessible controls and sends a selected suggestion", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("Here is the reply."));
    vi.stubGlobal("fetch", fetchMock);

    const chatbot = mount();
    chatbot.variant = "sketchbook";
    chatbot.heading = "Ask Arkhe";
    chatbot.placeholder = "Write a question";
    chatbot.suggestions = ["Tell me about Treely"];
    await chatbot.updateComplete;

    const root = chatbot.shadowRoot!;
    expect(root.querySelector(".panel")?.getAttribute("aria-label")).toBe(
      "Ask Arkhe",
    );
    expect(root.querySelector(".log")?.getAttribute("aria-live")).toBe("polite");
    expect(root.querySelector("textarea")?.getAttribute("aria-label")).toBe(
      "Write a question",
    );
    expect(root.querySelector(".send")?.getAttribute("aria-label")).toBe(
      "Send message",
    );

    root.querySelector<HTMLButtonElement>(".suggestion")!.click();

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const [, request] = fetchMock.mock.calls[0]!;
    expect(JSON.parse(request?.body as string)).toEqual({
      messages: [{ role: "user", content: "Tell me about Treely" }],
    });
    await vi.waitFor(() =>
      expect(root.querySelector(".log")?.textContent).toContain(
        "Here is the reply.",
      ),
    );
  });
});
