import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AutoAwesomeRounded,
  HealthAndSafetyRounded,
  HelpOutlineRounded,
  RefreshRounded,
  SendRounded,
  SmartToyRounded,
  TipsAndUpdatesRounded,
} from "@mui/icons-material";

import { sendChatMessage } from "../../../services/aiChatService";
import { getAuthUser, getUserDisplayName, getUserInitials } from "../../../services/authService";

const suggestions = [
  "How do I check an application’s health?",
  "What does a degraded status mean?",
  "Help me troubleshoot an app",
];

const initialMessages = [
  {
    id: "welcome",
    role: "assistant",
    text: "Welcome to Metro Health Checkup! I can help with app questions, component status, health monitoring, and troubleshooting. What would you like to know?",
  },
];

const getErrorMessage = (error) => {
  if (error?.response?.status === 401 || error?.response?.status === 403) {
    return "Your session may have expired or is not authorized for AI chat. Please sign in again, then retry.";
  }

  if (error?.code === "ECONNABORTED") {
    return "The response took longer than expected. Please try again.";
  }

  return error?.response?.data?.message || error?.message || "Something went wrong. Please try again.";
};

function AiChatPage() {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const user = getAuthUser();
  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  const handleSend = async (message = draft, retryId = null) => {
    const content = message.trim();
    if (!content || isLoading) return;

    setDraft("");
    setIsLoading(true);
    if (retryId) {
      setMessages((current) => current.filter((item) => item.id !== retryId));
    } else {
      setMessages((current) => [
        ...current,
        { id: `${Date.now()}-user`, role: "user", text: content },
      ]);
    }

    try {
      const answer = await sendChatMessage(content);
      setMessages((current) => [
        ...current,
        { id: `${Date.now()}-assistant`, role: "assistant", text: answer },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-error`,
          role: "error",
          text: getErrorMessage(error),
          retryPrompt: content,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    handleSend();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <Box sx={{ maxWidth: 1240, mx: "auto", p: { xs: 2, sm: 3, lg: 4 } }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between"
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.75 }}>
            <AutoAwesomeRounded sx={{ color: "#DB7200", fontSize: 20 }} />
            <Typography
              variant="overline"
              sx={{ color: "#64748B", fontWeight: 800, letterSpacing: "0.12em" }}
            >
              METRO AI ASSISTANT
            </Typography>
          </Stack>
          <Typography
            variant="h4"
            sx={{ color: "#172033", fontWeight: 900, letterSpacing: "-0.035em" }}
          >
            How can I help, {displayName.split(" ")[0]}?
          </Typography>
          <Typography sx={{ color: "#64748B", mt: 0.5 }}>
            Ask about application health, component status, or troubleshooting.
          </Typography>
        </Box>
        <Chip
          icon={<HealthAndSafetyRounded />}
          label="Secure, authenticated chat"
          sx={{
            bgcolor: "#EAF2FF",
            color: "#002D72",
            fontWeight: 700,
            "& .MuiChip-icon": { color: "#168A45" },
          }}
        />
      </Stack>

      <Paper
        elevation={0}
        sx={{
          display: "flex",
          flexDirection: "column",
          height: { xs: "calc(100dvh - 245px)", sm: "calc(100dvh - 235px)" },
          minHeight: 490,
          maxHeight: 860,
          overflow: "hidden",
          border: "1px solid #DEE5EF",
          borderRadius: 3,
          bgcolor: "#FFFFFF",
          boxShadow: "0 18px 50px rgba(15, 35, 70, 0.07)",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ px: { xs: 2, sm: 2.5 }, py: 1.75, borderBottom: "1px solid #EEF1F6" }}
        >
          <Avatar sx={{ width: 40, height: 40, bgcolor: "#002D72" }}>
            <SmartToyRounded />
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography sx={{ color: "#172033", fontWeight: 800, lineHeight: 1.3 }}>
              Metro Assistant
            </Typography>
            <Stack direction="row" alignItems="center" spacing={0.75}>
              <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#16A34A" }} />
              <Typography variant="caption" sx={{ color: "#64748B" }}>
                Ready to help
              </Typography>
            </Stack>
          </Box>
          <Tooltip title="Start a new conversation">
            <span>
              <IconButton
                aria-label="Start a new conversation"
                disabled={isLoading}
                onClick={() => setMessages(initialMessages)}
                sx={{ color: "#64748B" }}
              >
                <RefreshRounded />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>

        <Box
          role="log"
          aria-live="polite"
          aria-label="Chat conversation"
          sx={{ flex: 1, overflowY: "auto", px: { xs: 1.5, sm: 3 }, py: 2.5 }}
        >
          <Stack spacing={2.5}>
            {messages.map((message) => {
              const isUser = message.role === "user";
              const isError = message.role === "error";

              return (
                <Stack
                  key={message.id}
                  direction="row"
                  justifyContent={isUser ? "flex-end" : "flex-start"}
                  alignItems="flex-start"
                  spacing={1.25}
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
                  <Box
                    sx={{
                      maxWidth: { xs: "88%", sm: "78%" },
                      px: 2,
                      py: 1.5,
                      borderRadius: isUser ? "18px 18px 4px 18px" : "4px 18px 18px 18px",
                      bgcolor: isUser ? "#002D72" : isError ? "#FFF7F6" : "#F4F7FB",
                      color: isUser ? "#FFFFFF" : isError ? "#8F1D18" : "#263247",
                      border: isError ? "1px solid #F4CBC7" : "1px solid transparent",
                    }}
                  >
                    <Typography sx={{ whiteSpace: "pre-wrap", lineHeight: 1.65, fontSize: "0.94rem" }}>
                      {message.text}
                    </Typography>
                    {isError && (
                      <Chip
                        size="small"
                        icon={<RefreshRounded />}
                        label="Try again"
                        onClick={() => handleSend(message.retryPrompt, message.id)}
                        sx={{ mt: 1.25, bgcolor: "#FFFFFF", color: "#002D72", fontWeight: 700 }}
                      />
                    )}
                  </Box>
                  {isUser && (
                    <Avatar sx={{ width: 34, height: 34, bgcolor: "#FFE61C", color: "#002D72", fontSize: 12, fontWeight: 900 }}>
                      {initials}
                    </Avatar>
                  )}
                </Stack>
              );
            })}

            {isLoading && (
              <Stack direction="row" alignItems="flex-start" spacing={1.25}>
                <Avatar sx={{ width: 34, height: 34, bgcolor: "#EAF2FF", color: "#002D72" }}>
                  <SmartToyRounded fontSize="small" />
                </Avatar>
                <Box sx={{ px: 2, py: 1.5, borderRadius: "4px 18px 18px 18px", bgcolor: "#F4F7FB" }}>
                  <Stack direction="row" alignItems="center" spacing={1.25}>
                    <CircularProgress size={16} thickness={5} />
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

        {messages.length === 1 && !isLoading && (
          <Box sx={{ px: { xs: 2, sm: 3 }, pb: 2 }}>
            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 1.25 }}>
              <TipsAndUpdatesRounded sx={{ color: "#DB7200", fontSize: 18 }} />
              <Typography variant="caption" sx={{ color: "#64748B", fontWeight: 800 }}>
                TRY ASKING
              </Typography>
            </Stack>
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {suggestions.map((suggestion) => (
                <Chip
                  key={suggestion}
                  label={suggestion}
                  onClick={() => handleSend(suggestion)}
                  variant="outlined"
                  sx={{
                    maxWidth: "100%",
                    borderColor: "#DEE5EF",
                    color: "#334155",
                    bgcolor: "#FFFFFF",
                    "&:hover": { borderColor: "#002D72", bgcolor: "#F4F8FF" },
                  }}
                />
              ))}
            </Stack>
          </Box>
        )}

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ p: { xs: 1.5, sm: 2 }, borderTop: "1px solid #EEF1F6", bgcolor: "#FFFFFF" }}
        >
          <Stack direction="row" alignItems="flex-end" spacing={1}>
            <TextField
              inputRef={inputRef}
              fullWidth
              multiline
              maxRows={5}
              placeholder="Ask about app health or troubleshooting…"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              inputProps={{ "aria-label": "Your message" }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2.5,
                  bgcolor: "#F8FAFC",
                  fontSize: "0.95rem",
                  "& fieldset": { borderColor: "#DEE5EF" },
                  "&:hover fieldset": { borderColor: "#9AAAC0" },
                  "&.Mui-focused fieldset": { borderColor: "#002D72" },
                },
              }}
            />
            <Tooltip title="Send message">
              <span>
                <IconButton
                  type="submit"
                  disabled={!draft.trim() || isLoading}
                  aria-label="Send message"
                  sx={{
                    width: 50,
                    height: 50,
                    mb: 0.1,
                    color: "#FFFFFF",
                    bgcolor: "#002D72",
                    borderRadius: 2.25,
                    "&:hover": { bgcolor: "#001E4D" },
                    "&.Mui-disabled": { color: "#FFFFFF", bgcolor: "#A8B6CC" },
                  }}
                >
                  <SendRounded />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
          <Typography variant="caption" sx={{ display: "block", color: "#94A3B8", mt: 1, textAlign: "center" }}>
            Press Enter to send · Shift + Enter for a new line
          </Typography>
        </Box>
      </Paper>

      <Alert
        icon={<HealthAndSafetyRounded fontSize="inherit" />}
        severity="info"
        sx={{ mt: 2, py: 0, color: "#38577E", bgcolor: "#EDF5FF", "& .MuiAlert-message": { fontSize: "0.8rem" } }}
      >
        AI responses are for app support and operational guidance. Do not share passwords or sensitive personal information.
      </Alert>
    </Box>
  );
}

export default AiChatPage;