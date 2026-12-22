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

describe("chat keyboard layout", () => {
  async function openChat() {
    const viewport = Object.assign(new EventTarget(), {
      height: window.innerHeight, offsetTop: 0, scale: 1,
    });
    vi.stubGlobal("visualViewport", viewport);
    const chatbot = mount();
    chatbot.open = true;
    await chatbot.updateComplete;
    chatbot.shadowRoot!.querySelector("textarea")!.focus();
    return { chatbot, viewport };
  }

  it("follows the visible viewport as the keyboard opens, pans and closes", async () => {
    const { chatbot, viewport } = await openChat();
    viewport.height -= 320;
    viewport.dispatchEvent(new Event("resize"));
    expect(chatbot.hasAttribute("keyboard-open")).toBe(true);
    expect(chatbot.style.getPropertyValue("--chat-visible-height")).toBe(`${viewport.height}px`);
    viewport.offsetTop = 45;
    viewport.dispatchEvent(new Event("scroll"));
    expect(chatbot.style.getPropertyValue("--chat-visible-top")).toBe("45px");
    viewport.height = window.innerHeight;
    viewport.dispatchEvent(new Event("resize"));
    expect(chatbot.hasAttribute("keyboard-open")).toBe(false);
    expect(chatbot.style.getPropertyValue("--chat-visible-height")).toBe("");
  });

  it("keeps the sent message visible through keyboard dismissal before the first token", async () => {
    const { chatbot, viewport } = await openChat();
    const root = chatbot.shadowRoot!;
    const log = root.querySelector<HTMLElement>(".log")!;
    const input = root.querySelector("textarea")!;
    let respond!: (response: Response) => void;
    const response = new Promise<Response>((resolve) => { respond = resolve; });
    vi.stubGlobal("fetch", () => response);

    // Model the last keyboard animation frame, when the compact panel
    // is taller than the restored dialog. Clamp scrollTop like a browser.
    let top = 0;
    Object.defineProperties(log, {
      scrollHeight: { value: 1000 },
      clientHeight: { get: () => chatbot.hasAttribute("keyboard-open") ? 600 : 400 },
      scrollTop: {
        get: () => top,
        set: (value: number) => { top = Math.min(value, log.scrollHeight - log.clientHeight); },
      },
    });
    viewport.height -= 150;
    viewport.dispatchEvent(new Event("resize"));
    input.value = "Tell me about Samsung";
    input.dispatchEvent(new Event("input"));
    await chatbot.updateComplete;
    root.querySelector<HTMLButtonElement>(".send")!.click();
    await chatbot.updateComplete;
    expect(log.querySelector(".row--user")?.textContent).toContain("Tell me about Samsung");
    expect(log.scrollTop).toBe(400);

    viewport.height += 150;
    viewport.dispatchEvent(new Event("resize"));
    expect(log.querySelector(".typing")).not.toBeNull();
    expect(log.scrollTop).toBe(600);

    // A reader who scrolled up during the wait should stay in place.
    viewport.height -= 150;
    viewport.dispatchEvent(new Event("resize"));
    log.scrollTop = 120;
    viewport.height += 150;
    viewport.dispatchEvent(new Event("resize"));
    expect(log.scrollTop).toBe(120);
    respond(new Response("Here is the reply."));
    await vi.waitFor(() => expect(log.querySelector(".typing")).toBeNull());
  });

  it("ignores browser chrome, pinch zoom and an unfocused composer", async () => {
    const { chatbot, viewport } = await openChat();
    viewport.height -= 60;
    viewport.dispatchEvent(new Event("resize"));
    expect(chatbot.hasAttribute("keyboard-open")).toBe(false);
    viewport.height -= 240;
    viewport.scale = 2;
    viewport.dispatchEvent(new Event("resize"));
    expect(chatbot.hasAttribute("keyboard-open")).toBe(false);
    chatbot.shadowRoot!.querySelector("textarea")!.blur();
    viewport.scale = 1;
    viewport.dispatchEvent(new Event("resize"));
    expect(chatbot.hasAttribute("keyboard-open")).toBe(false);
  });

  it("cleans up viewport listeners on close and disconnect", async () => {
    const { chatbot, viewport } = await openChat();
    const remove = vi.spyOn(viewport, "removeEventListener");
    viewport.height -= 300;
    viewport.dispatchEvent(new Event("resize"));
    chatbot.open = false;
    await chatbot.updateComplete;
    expect(chatbot.hasAttribute("keyboard-open")).toBe(false);
    expect(remove).toHaveBeenCalledTimes(2);
    chatbot.open = true;
    await chatbot.updateComplete;
    chatbot.remove();
    expect(remove).toHaveBeenCalledTimes(4);
  });
});
