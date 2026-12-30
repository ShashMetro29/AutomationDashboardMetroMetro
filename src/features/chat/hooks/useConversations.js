import { useCallback, useEffect, useRef, useState } from "react";

import {
  createConversation,
  deleteConversation,
  getConversationMessages,
  getConversations,
  sendConversationMessage,
} from "../../../services/aiChatService";
import { getErrorMessage } from "../utils/chatUtils";

const TITLE_LENGTH = 80;

const createThread = (id = null) => ({
  id,
  messages: [], // saved on the server
  loading: false,
  loadError: null,
  pending: null, // the message being sent, or the one that failed
});

const appendUnique = (messages, additions) => {
  const ids = new Set(additions.map((message) => message.id));
  return [...messages.filter((message) => !ids.has(message.id)), ...additions];
};

/*
 * Every conversation has its own thread, and each request writes only to the
 * thread it started from. A slow response can therefore never appear in
 * whichever conversation happens to be open when it arrives.
 */
export default function useConversations() {
  const [conversations, setConversations] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [threads, setThreads] = useState(() => ({ "new-0": createThread() }));
  const [activeKey, setActiveKey] = useState("new-0");
  const draftCount = useRef(0);
  const sendingKeys = useRef(new Set());
  const latestLoad = useRef({});
  const deletedIds = useRef(new Set());

  const thread = threads[activeKey];

  const updateThread = (key, update) =>
    setThreads((current) =>
      current[key] ? { ...current, [key]: { ...current[key], ...update(current[key]) } } : current,
    );

  // A conversation created in this session keeps its "new-N" thread key.
  const findKey = (id) => Object.keys(threads).find((key) => threads[key].id === id) ?? id;

  const reloadList = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const items = await getConversations();
      setConversations((current) => {
        const ids = new Set(items.map((item) => item.id));
        return [...items, ...current.filter((item) => !ids.has(item.id))].filter(
          (item) => !deletedIds.current.has(item.id),
        );
      });
    } catch (error) {
      setListError(getErrorMessage(error));
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadList();
  }, [reloadList]);

  const loadMessages = async (key, id) => {
    const load = (latestLoad.current[key] ?? 0) + 1;
    latestLoad.current[key] = load;
    updateThread(key, () => ({ loading: true, loadError: null }));

    try {
      const messages = await getConversationMessages(id);
      if (latestLoad.current[key] !== load) return;
      updateThread(key, () => ({ messages, loading: false }));
    } catch (error) {
      if (latestLoad.current[key] !== load) return;
      updateThread(key, () => ({ loading: false, loadError: getErrorMessage(error) }));
    }
  };

  const selectConversation = (id) => {
    const key = findKey(id);
    setActiveKey(key);
    // Keep the optimistic message on screen while a reply is still on its way.
    if (sendingKeys.current.has(key)) return;
    setThreads((current) => (current[key] ? current : { ...current, [key]: createThread(id) }));
    loadMessages(key, id);
  };

  const startNewChat = () => {
    draftCount.current += 1;
    const key = `new-${draftCount.current}`;
    setThreads((current) => ({ ...current, [key]: createThread() }));
    setActiveKey(key);
  };

  const sendMessage = async (text, requestId = crypto.randomUUID()) => {
    const key = activeKey;
    const content = text.trim();
    if (!content || thread.loading || thread.loadError || sendingKeys.current.has(key)) return;

    sendingKeys.current.add(key);
    const pending = { requestId, content, createdAt: new Date().toISOString(), error: null };
    updateThread(key, () => ({ pending }));
    let { id } = thread;

    try {
      if (!id) {
        const created = await createConversation(content.slice(0, TITLE_LENGTH));
        id = created.id;
        updateThread(key, () => ({ id: created.id }));
        setConversations((current) => [created, ...current]);
      }

      const { userMessage, assistantMessage } = await sendConversationMessage(id, content, requestId);
      updateThread(key, (current) => ({
        pending: null,
        messages: appendUnique(current.messages, [userMessage, assistantMessage]),
      }));
      setConversations((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                title: item.title || content.slice(0, TITLE_LENGTH),
                updatedAt: assistantMessage.createdAt,
              }
            : item,
        ),
      );
    } catch (error) {
      const status = error?.response?.status;
      updateThread(key, () => ({
        pending: {
          ...pending,
          error: getErrorMessage(error),
          retryable: status !== 400 && status !== 404,
        },
      }));
    } finally {
      sendingKeys.current.delete(key);
    }
  };

  const removeConversation = async (id) => {
    const key = findKey(id);
    try {
      await deleteConversation(id);
    } catch (error) {
      // Already deleted elsewhere: remove it from this view as well.
      if (error?.response?.status !== 404) throw error;
    }

    deletedIds.current.add(id);
    setConversations((current) => current.filter((item) => item.id !== id));
    if (key === activeKey) startNewChat();
    setThreads((current) => {
      const remaining = { ...current };
      delete remaining[key];
      return remaining;
    });
  };

  return {
    conversations: [...conversations].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
    listLoading,
    listError,
    reloadList,
    activeKey,
    thread,
    isSending: Boolean(thread.pending && !thread.pending.error),
    selectConversation,
    reloadMessages: () => loadMessages(activeKey, thread.id),
    startNewChat,
    sendMessage,
    removeConversation,
  };
}
