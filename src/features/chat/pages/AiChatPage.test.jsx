import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "../../../services/aiChatService";
import AiChatPage from "./AiChatPage";

vi.mock("../../../services/aiChatService");

const conversation = (id, title, updatedAt) => ({ id, title, updatedAt, createdAt: updatedAt });
const message = (id, role, content) => ({ id, role, content, createdAt: "2026-05-01T10:00:00.000Z" });
const turn = (question, answer, firstId = 100) => ({
  userMessage: message(String(firstId), "user", question),
  assistantMessage: message(String(firstId + 1), "assistant", answer),
});

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const apiError = (status, text) =>
  Object.assign(new Error("Request failed"), {
    response: { status, data: { error: { message: text } } },
  });

const history = () => within(screen.getByRole("navigation", { name: "Conversation history" }));
const chat = () => within(screen.getByRole("log"));
const input = () => screen.getByRole("textbox", { name: "Your message" });
const open = (user, title) => user.click(history().getByRole("button", { name: new RegExp(`^${title}`) }));

const renderPage = async () => {
  const user = userEvent.setup();
  render(<AiChatPage />);
  await history().findByText("Alpha");
  return user;
};

beforeEach(() => {
  vi.resetAllMocks();
  api.getConversations.mockResolvedValue([
    conversation("1", "Alpha", "2026-01-01T10:00:00.000Z"),
    conversation("2", "Beta", "2026-02-01T10:00:00.000Z"),
  ]);
  api.getConversationMessages.mockImplementation(async (id) => [
    message(`${id}0`, "user", `question ${id}`),
    message(`${id}1`, "assistant", `answer ${id}`),
  ]);
  api.createConversation.mockResolvedValue(conversation("3", "Hello there", "2026-03-01T10:00:00.000Z"));
  api.sendConversationMessage.mockResolvedValue(turn("Hello there", "Hi!"));
  api.deleteConversation.mockResolvedValue();
});

describe("conversation history", () => {
  it("lists conversations with the most recently updated first", async () => {
    await renderPage();

    const titles = history()
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(titles[0]).toContain("Beta");
    expect(titles[1]).toContain("Alpha");
    expect(titles[0]).toContain("Updated");
  });

  it("loads a selected conversation in order and marks it", async () => {
    const user = await renderPage();
    await open(user, "Alpha");

    const question = await chat().findByText("question 1");
    const answer = chat().getByText("answer 1");
    expect(question.compareDocumentPosition(answer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(history().getByRole("button", { name: /^Alpha/ }).getAttribute("aria-current")).toBe("true");
  });

  it("clears the view on New Chat and keeps earlier conversations", async () => {
    const user = await renderPage();
    await open(user, "Alpha");
    await chat().findByText("answer 1");

    await user.click(history().getByRole("button", { name: "New Chat" }));

    expect(chat().queryByText("answer 1")).toBeNull();
    expect(history().getByText("Alpha")).toBeTruthy();
    expect(api.createConversation).not.toHaveBeenCalled();
  });
});

describe("sending messages", () => {
  it("creates a conversation on the first message and adds it to the sidebar", async () => {
    const user = await renderPage();
    await user.type(input(), "Hello there{Enter}");

    expect(await chat().findByText("Hi!")).toBeTruthy();
    expect(api.createConversation).toHaveBeenCalledWith("Hello there");
    expect(api.sendConversationMessage).toHaveBeenCalledWith("3", "Hello there", expect.any(String));
    expect(history().getAllByRole("listitem")[0].textContent).toContain("Hello there");
  });

  it("continues the selected conversation and moves it to the top", async () => {
    api.sendConversationMessage.mockResolvedValue({
      userMessage: message("100", "user", "more"),
      assistantMessage: { ...message("101", "assistant", "sure"), createdAt: "2026-04-01T10:00:00.000Z" },
    });
    const user = await renderPage();
    await open(user, "Alpha");
    await chat().findByText("answer 1");

    await user.type(input(), "more{Enter}");

    expect(await chat().findByText("sure")).toBeTruthy();
    expect(api.createConversation).not.toHaveBeenCalled();
    expect(api.sendConversationMessage).toHaveBeenCalledWith("1", "more", expect.any(String));
    expect(history().getAllByRole("listitem")[0].textContent).toContain("Alpha");
  });

  it("shows a loading indicator and blocks duplicate submissions", async () => {
    const reply = deferred();
    api.sendConversationMessage.mockReturnValue(reply.promise);
    const user = await renderPage();

    await user.type(input(), "Hello there{Enter}");

    expect(chat().getByText("Working on your answer…")).toBeTruthy();
    expect(input().disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Send message" }).disabled).toBe(true);
    expect(api.sendConversationMessage).toHaveBeenCalledTimes(1);

    reply.resolve(turn("Hello there", "Hi!"));
    expect(await chat().findByText("Hi!")).toBeTruthy();
    expect(input().disabled).toBe(false);
  });

  it("shows the backend error and retries with the same requestId", async () => {
    api.sendConversationMessage.mockRejectedValueOnce(apiError(503, "The AI assistant is currently unavailable"));
    const user = await renderPage();

    await user.type(input(), "Hello there{Enter}");
    expect(await chat().findByText("The AI assistant is currently unavailable")).toBeTruthy();

    await user.click(chat().getByRole("button", { name: "Try again" }));

    expect(await chat().findByText("Hi!")).toBeTruthy();
    const [first, second] = api.sendConversationMessage.mock.calls;
    expect(second).toEqual(first);
    expect(api.createConversation).toHaveBeenCalledTimes(1);
    expect(chat().getAllByText("Hello there")).toHaveLength(1);
  });
});

describe("switching conversations during requests", () => {
  it("ignores a slow history response for a conversation that is no longer open", async () => {
    const slow = deferred();
    api.getConversationMessages.mockImplementation((id) =>
      id === "1" ? slow.promise : Promise.resolve([message("20", "assistant", "answer 2")]),
    );
    const user = await renderPage();

    await open(user, "Alpha");
    expect(screen.getByText("Loading conversation…")).toBeTruthy();
    await open(user, "Beta");
    await chat().findByText("answer 2");

    slow.resolve([message("10", "assistant", "answer 1")]);
    await slow.promise;

    expect(chat().queryByText("answer 1")).toBeNull();
    expect(chat().getByText("answer 2")).toBeTruthy();
  });

  it("keeps a late reply in the conversation it was sent from", async () => {
    const reply = deferred();
    api.sendConversationMessage.mockReturnValue(reply.promise);
    const user = await renderPage();
    await open(user, "Alpha");
    await chat().findByText("answer 1");
    await user.type(input(), "slow one{Enter}");

    await open(user, "Beta");
    await chat().findByText("answer 2");
    expect(input().disabled).toBe(false);

    reply.resolve(turn("slow one", "late reply"));
    await waitFor(() => expect(history().getAllByRole("listitem")[0].textContent).toContain("Alpha"));
    expect(chat().queryByText("late reply")).toBeNull();
    expect(chat().getByText("answer 2")).toBeTruthy();
  });

  it("still shows the pending message when returning to it", async () => {
    api.sendConversationMessage.mockReturnValue(deferred().promise);
    const user = await renderPage();
    await user.type(input(), "Hello there{Enter}");
    await history().findByText("Hello there");

    await open(user, "Beta");
    await chat().findByText("answer 2");
    await open(user, "Hello there");

    expect(chat().getByText("Hello there")).toBeTruthy();
    expect(chat().getByText("Working on your answer…")).toBeTruthy();
    expect(api.getConversationMessages).not.toHaveBeenCalledWith("3");
  });
});

describe("deleting conversations", () => {
  const confirmDelete = async (user) => {
    await user.click(history().getByRole("button", { name: "Delete conversation: Alpha" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  };

  it("does nothing when cancelled", async () => {
    const user = await renderPage();
    await user.click(history().getByRole("button", { name: "Delete conversation: Alpha" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.deleteConversation).not.toHaveBeenCalled();
  });

  it("removes the active conversation and clears the chat", async () => {
    const user = await renderPage();
    await open(user, "Alpha");
    await chat().findByText("answer 1");

    await confirmDelete(user);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.deleteConversation).toHaveBeenCalledWith("1");
    expect(history().queryByText("Alpha")).toBeNull();
    expect(chat().queryByText("answer 1")).toBeNull();
  });

  it("keeps the conversation and shows the error when deletion fails", async () => {
    api.deleteConversation.mockRejectedValue(apiError(500, "Internal server error"));
    const user = await renderPage();

    await confirmDelete(user);

    expect(await within(screen.getByRole("dialog")).findByText("Internal server error")).toBeTruthy();
    // The open dialog hides the rest of the page from the accessibility tree.
    expect(screen.getByText("Alpha")).toBeTruthy();
  });
});

describe("API failures while loading", () => {
  it("offers to reload the history list", async () => {
    api.getConversations.mockRejectedValueOnce(apiError(500, "Internal server error"));
    const user = userEvent.setup();
    render(<AiChatPage />);

    await user.click(await history().findByRole("button", { name: "Reload history" }));

    expect(await history().findByText("Alpha")).toBeTruthy();
  });

  it("blocks sending until a failed conversation loads", async () => {
    api.getConversationMessages.mockRejectedValueOnce(apiError(500, "Internal server error"));
    const user = await renderPage();
    await open(user, "Alpha");

    expect(await chat().findByText("Internal server error")).toBeTruthy();
    expect(input().disabled).toBe(true);

    await user.click(chat().getByRole("button", { name: "Retry" }));

    expect(await chat().findByText("answer 1")).toBeTruthy();
    expect(input().disabled).toBe(false);
  });
});
