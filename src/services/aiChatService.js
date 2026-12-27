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