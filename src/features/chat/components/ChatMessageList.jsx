import { useEffect, useRef } from "react";
import { Alert, Avatar, Box, Button, Chip, CircularProgress, Stack, Typography } from "@mui/material";
import { HelpOutlineRounded, RefreshRounded, SmartToyRounded } from "@mui/icons-material";

import { formatTimestamp } from "../utils/chatUtils";

const welcomeMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Welcome to Metro Health Checkup! I can help with app questions, component status, health monitoring, and troubleshooting. What would you like to know?",
};

function ChatMessage({ message, initials, onRetry }) {
  const isUser = message.role === "user";
  const isError = message.role === "error";
  const time = formatTimestamp(message.createdAt);

  return (
    <Stack
      direction="row"
      spacing={1.25}
      sx={{ justifyContent: isUser ? "flex-end" : "flex-start", alignItems: "flex-start" }}
    >
      {!isUser && (
        <Avatar
          sx={{
            width: 34,
            height: 34,
            bgcolor: isError ? "#FFF1F0" : "#EAF2FF",
            color: isError ? "#C62828" : "#002D72",
          }}
        >
          {isError ? <HelpOutlineRounded fontSize="small" /> : <SmartToyRounded fontSize="small" />}
        </Avatar>
      )}
      <Box sx={{ maxWidth: { xs: "88%", sm: "78%" }, minWidth: 0 }}>
        <Box
          sx={{
            px: 2,
            py: 1.5,
            borderRadius: isUser ? "18px 18px 4px 18px" : "4px 18px 18px 18px",
            bgcolor: isUser ? "#002D72" : isError ? "#FFF7F6" : "#F4F7FB",
            color: isUser ? "#FFFFFF" : isError ? "#8F1D18" : "#263247",
            border: isError ? "1px solid #F4CBC7" : "1px solid transparent",
          }}
        >
          <Typography
            sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.65, fontSize: "0.94rem" }}
          >
            {message.content}
          </Typography>
          {isError && onRetry && (
            <Chip
              size="small"
              icon={<RefreshRounded />}
              label="Try again"
              onClick={onRetry}
              sx={{ mt: 1.25, bgcolor: "#FFFFFF", color: "#002D72", fontWeight: 700 }}
            />
          )}
        </Box>
        {time && (
          <Typography
            variant="caption"
            sx={{ display: "block", color: "#94A3B8", mt: 0.5, textAlign: isUser ? "right" : "left" }}
          >
            {time}
          </Typography>
        )}
      </Box>
      {isUser && (
        <Avatar sx={{ width: 34, height: 34, bgcolor: "#FFE61C", color: "#002D72", fontSize: 12, fontWeight: 900 }}>
          {initials}
        </Avatar>
      )}
    </Stack>
  );
}

function ChatMessageList({ thread, initials, onRetry, onReload }) {
  const bottomRef = useRef(null);
  const { messages, pending, loading, loadError } = thread;
  const isSending = Boolean(pending && !pending.error);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending, loading]);

  const visibleMessages = [welcomeMessage, ...messages];

  if (pending) {
    visibleMessages.push({
      id: pending.requestId,
      role: "user",
      content: pending.content,
      createdAt: pending.createdAt,
    });
  }

  if (pending?.error) {
    visibleMessages.push({ id: `${pending.requestId}-error`, role: "error", content: pending.error });
  }

  return (
    <Box
      role="log"
      aria-live="polite"
      aria-label="Chat conversation"
      sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: { xs: 1.5, sm: 3 }, py: 2.5 }}
    >
      <Stack spacing={2.5}>
        {visibleMessages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            initials={initials}
            onRetry={pending?.retryable ? () => onRetry(pending.content, pending.requestId) : undefined}
          />
        ))}

        {loading && (
          <Stack
            direction="row"
            spacing={1.25}
            role="status"
            sx={{ justifyContent: "center", alignItems: "center" }}
          >
            <CircularProgress size={16} thickness={5} aria-hidden="true" />
            <Typography variant="body2" sx={{ color: "#64748B" }}>
              Loading conversation…
            </Typography>
          </Stack>
        )}

        {loadError && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={onReload}>
                Retry
              </Button>
            }
          >
            {loadError}
          </Alert>
        )}

        {isSending && (
          <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
            <Avatar sx={{ width: 34, height: 34, bgcolor: "#EAF2FF", color: "#002D72" }}>
              <SmartToyRounded fontSize="small" />
            </Avatar>
            <Box sx={{ px: 2, py: 1.5, borderRadius: "4px 18px 18px 18px", bgcolor: "#F4F7FB" }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <CircularProgress size={16} thickness={5} aria-hidden="true" />
                <Typography sx={{ color: "#263247", fontSize: "0.94rem", fontWeight: 700 }}>
                  Working on your answer…
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ display: "block", color: "#64748B", mt: 0.75 }}>
                Responses can take around 20 seconds. You can stay on this page.
              </Typography>
            </Box>
          </Stack>
        )}
        <div ref={bottomRef} />
      </Stack>
    </Box>
  );
}

export default ChatMessageList;
