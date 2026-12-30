import axios from "axios";

import { getStoredAuthSession } from "./authService";

const aiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3001",
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const sendChatMessage = async (message) => {
  const accessToken = getStoredAuthSession()?.accessToken;

  if (!accessToken) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const response = await aiClient.post(
    "/api/v1/ai/chat",
    { message },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  const answer = response?.data?.data?.answer;

  if (response?.data?.success !== true || typeof answer !== "string") {
    throw new Error(
      response?.data?.message || "The assistant returned an unexpected response.",
    );
  }

  return answer;
};

const CONVERSATIONS_URL = "/api/v1/ai/conversations";

// Longer than the backend's 120s Ollama timeout, so its error reaches the UI.
const SEND_TIMEOUT = 130000;

const withAuth = (config = {}) => {
  const accessToken = getStoredAuthSession()?.accessToken;

  if (!accessToken) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  return { ...config, headers: { Authorization: `Bearer ${accessToken}` } };
};

const unwrap = (response) => {
  if (response?.data?.success !== true) {
    throw new Error("The assistant returned an unexpected response.");
  }

  return response.data.data;
};

const conversationUrl = (conversationId) =>
  `${CONVERSATIONS_URL}/${encodeURIComponent(conversationId)}`;

export const createConversation = async (title) =>
  unwrap(await aiClient.post(CONVERSATIONS_URL, { title }, withAuth()));

export const getConversations = async () =>
  unwrap(await aiClient.get(CONVERSATIONS_URL, withAuth({ params: { limit: 100, offset: 0 } })));

// Returns the newest 100 messages, oldest first.
export const getConversationMessages = async (conversationId) =>
  unwrap(
    await aiClient.get(
      `${conversationUrl(conversationId)}/messages`,
      withAuth({ params: { limit: 100, offset: 0 } }),
    ),
  );

// Reusing a requestId on retry stops the backend from saving the turn twice.
export const sendConversationMessage = async (conversationId, message, requestId) =>
  unwrap(
    await aiClient.post(
      `${conversationUrl(conversationId)}/messages`,
      { message, requestId },
      withAuth({ timeout: SEND_TIMEOUT }),
    ),
  );

export const deleteConversation = async (conversationId) => {
  await aiClient.delete(conversationUrl(conversationId), withAuth());
};