import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Tooltip,
  Typography,
} from "@mui/material";
import { AddRounded, DeleteOutlineRounded } from "@mui/icons-material";

import { formatTimestamp } from "../utils/chatUtils";

function ConversationSidebar({
  conversations,
  selectedId,
  loading,
  error,
  onReload,
  onSelect,
  onNewChat,
  onDelete,
}) {
  return (
    <Box
      component="nav"
      aria-label="Conversation history"
      sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}
    >
      <Box sx={{ p: 1.5, borderBottom: "1px solid #EEF1F6" }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={<AddRounded />}
          onClick={onNewChat}
          sx={{ bgcolor: "#002D72", fontWeight: 700, "&:hover": { bgcolor: "#001E4D" } }}
        >
          New Chat
        </Button>
      </Box>

      <Box sx={{ flex: 1, overflowY: "auto", p: 1 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {error}
            <Button size="small" color="inherit" onClick={onReload} sx={{ display: "block", px: 0 }}>
              Reload history
            </Button>
          </Alert>
        )}

        {loading && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
            <CircularProgress size={22} aria-label="Loading conversations" />
          </Box>
        )}

        {!loading && !error && conversations.length === 0 && (
          <Typography variant="body2" sx={{ color: "#64748B", textAlign: "center", py: 2 }}>
            No conversations yet.
          </Typography>
        )}

        <List disablePadding>
          {conversations.map((conversation) => {
            const title = conversation.title || "New conversation";
            const selected = conversation.id === selectedId;

            return (
              <ListItem
                key={conversation.id}
                disablePadding
                sx={{ mb: 0.5 }}
                secondaryAction={
                  <Tooltip title="Delete conversation">
                    <IconButton
                      edge="end"
                      size="small"
                      aria-label={`Delete conversation: ${title}`}
                      onClick={() => onDelete(conversation)}
                      sx={{ color: "#64748B" }}
                    >
                      <DeleteOutlineRounded fontSize="small" />
                    </IconButton>
                  </Tooltip>
                }
              >
                <ListItemButton
                  selected={selected}
                  aria-current={selected ? "true" : undefined}
                  onClick={() => onSelect(conversation.id)}
                  sx={{
                    borderRadius: 2,
                    borderLeft: "3px solid",
                    borderLeftColor: selected ? "#002D72" : "transparent",
                  }}
                >
                  <ListItemText
                    primary={title}
                    secondary={`Updated ${formatTimestamp(conversation.updatedAt)}`}
                    slotProps={{
                      primary: {
                        noWrap: true,
                        sx: { color: "#172033", fontSize: "0.88rem", fontWeight: selected ? 800 : 600 },
                      },
                      secondary: { noWrap: true, sx: { color: "#64748B", fontSize: "0.75rem" } },
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>
    </Box>
  );
}

export default ConversationSidebar;
