import { useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Chip,
  Drawer,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  AutoAwesomeRounded,
  HealthAndSafetyRounded,
  HistoryRounded,
  RefreshRounded,
  SendRounded,
  SmartToyRounded,
  TipsAndUpdatesRounded,
} from "@mui/icons-material";

import ChatMessageList from "../components/ChatMessageList";
import ConversationSidebar from "../components/ConversationSidebar";
import DeleteConversationDialog from "../components/DeleteConversationDialog";
import useConversations from "../hooks/useConversations";
import { getAuthUser, getUserDisplayName, getUserInitials } from "../../../services/authService";

const suggestions = [
  "How do I check an application’s health?",
  "What does a degraded status mean?",
  "Help me troubleshoot an app",
];

function AiChatPage() {
  const {
    conversations,
    listLoading,
    listError,
    reloadList,
    activeKey,
    thread,
    isSending,
    selectConversation,
    reloadMessages,
    startNewChat,
    sendMessage,
    removeConversation,
  } = useConversations();
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState(null);
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up("lg"), { noSsr: true });
  const user = getAuthUser();
  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);
  const composerDisabled = isSending || thread.loading || Boolean(thread.loadError);
  const isEmptyChat = !thread.id && !thread.pending;

  const handleSend = (message = draft) => {
    if (!message.trim() || composerDisabled) return;
    setDraft("");
    sendMessage(message);
  };

  const handleSelect = (id) => {
    setDraft("");
    setHistoryOpen(false);
    selectConversation(id);
  };

  const handleNewChat = () => {
    setDraft("");
    setHistoryOpen(false);
    startNewChat();
  };

  const sidebar = (
    <ConversationSidebar
      conversations={conversations}
      selectedId={thread.id}
      loading={listLoading}
      error={listError}
      onReload={reloadList}
      onSelect={handleSelect}
      onNewChat={handleNewChat}
      onDelete={setConversationToDelete}
    />
  );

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
        spacing={2}
        sx={{ mb: 3, alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}
      >
        <Box>
          <Stack direction="row" spacing={1} sx={{ mb: 0.75, alignItems: "center" }}>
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
        {wide && (
          <Box sx={{ width: 270, flexShrink: 0, borderRight: "1px solid #EEF1F6" }}>{sidebar}</Box>
        )}
        <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ px: { xs: 2, sm: 2.5 }, py: 1.75, borderBottom: "1px solid #EEF1F6", alignItems: "center" }}
        >
          {!wide && (
            <Tooltip title="Conversation history">
              <IconButton
                aria-label="Open conversation history"
                onClick={() => setHistoryOpen(true)}
                sx={{ color: "#002D72" }}
              >
                <HistoryRounded />
              </IconButton>
            </Tooltip>
          )}
          <Avatar sx={{ width: 40, height: 40, bgcolor: "#002D72" }}>
            <SmartToyRounded />
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography sx={{ color: "#172033", fontWeight: 800, lineHeight: 1.3 }}>
              Metro Assistant
            </Typography>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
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
                onClick={handleNewChat}
                sx={{ color: "#64748B" }}
              >
                <RefreshRounded />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>

        <ChatMessageList
          key={activeKey}
          thread={thread}
          initials={initials}
          onRetry={sendMessage}
          onReload={reloadMessages}
        />

        {isEmptyChat && (
          <Box sx={{ px: { xs: 2, sm: 3 }, pb: 2 }}>
            <Stack direction="row" spacing={0.75} sx={{ mb: 1.25, alignItems: "center" }}>
              <TipsAndUpdatesRounded sx={{ color: "#DB7200", fontSize: 18 }} />
              <Typography variant="caption" sx={{ color: "#64748B", fontWeight: 800 }}>
                TRY ASKING
              </Typography>
            </Stack>
            <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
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
          <Stack direction="row" spacing={1} sx={{ alignItems: "flex-end" }}>
            <TextField
              fullWidth
              multiline
              maxRows={5}
              placeholder="Ask about app health or troubleshooting…"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={composerDisabled}
              slotProps={{ htmlInput: { "aria-label": "Your message", maxLength: 2000 } }}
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
                  disabled={!draft.trim() || composerDisabled}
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
        </Box>
      </Paper>

      {!wide && (
        <Drawer
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          sx={{ zIndex: theme.zIndex.modal }}
          slotProps={{ paper: { sx: { width: 290, maxWidth: "85vw" } } }}
        >
          {sidebar}
        </Drawer>
      )}

      {conversationToDelete && (
        <DeleteConversationDialog
          conversation={conversationToDelete}
          onConfirm={removeConversation}
          onClose={() => setConversationToDelete(null)}
        />
      )}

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