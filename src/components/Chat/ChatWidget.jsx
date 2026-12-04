// frontend/src/components/Chat/ChatWidget.jsx
// COMPLETE REAL CHAT — WhatsApp/Messenger-style

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Modal } from 'antd';
import {
  MessageSquare, X, Send, Users, User, RefreshCw, ChevronLeft,
  Plus, Search, UserPlus, Loader, Trash2, Pencil, Check, CheckCheck,
  Paperclip, Image as ImageIcon, Smile, MoreVertical, ArrowDown, ArrowRight,
  Maximize2, Minimize2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getAllPages } from '../../api/api';

// ---------- small helpers ----------
const sameDay = (a, b) => {
  const da = new Date(a), db = new Date(b);
  return da.getFullYear() === db.getFullYear()
    && da.getMonth() === db.getMonth()
    && da.getDate() === db.getDate();
};

const dayLabel = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (sameDay(d, now)) return 'Today';
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return 'Yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatRelative = (iso) => {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return 'Just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return new Date(iso).toLocaleDateString();
};

const presenceLabel = (presence) => {
  if (!presence) return 'Offline';
  if (presence.status === 'ONLINE') return 'Online';
  if (presence.status === 'AWAY') return 'Away';
  if (presence.status === 'BUSY') return 'Busy';
  if (!presence.last_seen) return 'Offline';

  const elapsed = Math.max(0, Date.now() - new Date(presence.last_seen).getTime());
  if (elapsed <= 3 * 24 * 60 * 60 * 1000) return 'Last seen recently';
  if (elapsed <= 7 * 24 * 60 * 60 * 1000) return 'Last seen within a week';
  if (elapsed <= 30 * 24 * 60 * 60 * 1000) return 'Last seen within a month';
  return 'Last seen a long time ago';
};

const apiErrorMessage = (error, fallback) => {
  const data = error.response?.data;
  if (typeof data?.error === 'string') return data.error;
  if (typeof data?.detail === 'string') return data.detail;
  if (data && typeof data === 'object') {
    const messages = Object.values(data).flat().filter((value) => typeof value === 'string');
    if (messages.length) return messages.join(' ');
  }
  return error.message || fallback;
};

const contactIdOf = (contact) => contact?.user?.id ?? contact?.user ?? contact?.id;

// =========================================================
//  CHAT WIDGET
// =========================================================
const ChatWidget = () => {
  const { user, isAuthenticated } = useSelector((s) => s.auth || {});

  // ------- state -------
  const [isOpen, setIsOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showChatActions, setShowChatActions] = useState(false);
  const [myStatus, setMyStatus] = useState('OFFLINE');
  const [updatingMyStatus, setUpdatingMyStatus] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [sending, setSending] = useState(false);
  const [users, setUsers] = useState([]);
  const [showUserList, setShowUserList] = useState(false);
  const [startingUserId, setStartingUserId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [conversationSearch, setConversationSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [statuses, setStatuses] = useState({});
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [initialUsersLoaded, setInitialUsersLoaded] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [editingMessage, setEditingMessage] = useState(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const typingTimeoutRef = useRef(null);

  // ------- refs -------
  const messagesEndRef = useRef(null);
  const messagesScrollRef = useRef(null);
  const inputRef = useRef(null);
  const selectedRoomIdRef = useRef(null);
  const pollingRef = useRef(null);
  const lastMessageIdRef = useRef(null);
  const messagesPageRef = useRef(1);
  const loadingOlderMessagesRef = useRef(false);
  const roomsLoadedRef = useRef(false);

  // keep selected room id in a ref for polling
  useEffect(() => {
    selectedRoomIdRef.current = selectedRoom?.id ?? null;
  }, [selectedRoom]);

  // =========================================================
  //  API helpers
  // =========================================================
  const markMessagesAsRead = useCallback(async (roomId) => {
    if (!isAuthenticated || !roomId) return;
    try {
      await api.post(`/chat/rooms/${roomId}/read/`);
      setRooms((prev) =>
        (prev || []).map((r) => (r.id === roomId ? { ...r, unread_count: 0 } : r))
      );
    } catch (e) {
      /* silent */
    }
  }, [isAuthenticated]);

  const fetchMessages = useCallback(async (roomId, { silent = false } = {}) => {
    if (!isAuthenticated || !roomId) return;
    if (!silent) setLoadingMessages(true);
    try {
      const response = await api.get(`/chat/rooms/${roomId}/messages/?page=1`);
      if (selectedRoomIdRef.current !== roomId) return;
      const newMessages = Array.isArray(response.data)
        ? response.data
        : response.data?.results || [];
      // newest first from backend → reverse for top-to-bottom
      const ordered = [...newMessages].reverse();
      if (silent) {
        setMessages((current) => {
          const storedMessages = current.filter((message) => !message._optimistic);
          const optimisticMessages = current.filter((message) => message._optimistic);
          const currentIds = new Set(storedMessages.map((message) => message.id));
          const latestById = new Map(ordered.map((message) => [message.id, message]));
          return [
            ...storedMessages.map((message) => latestById.get(message.id) || message),
            ...ordered.filter((message) => !currentIds.has(message.id)),
            ...optimisticMessages,
          ];
        });
      } else {
        setMessages(ordered);
        messagesPageRef.current = 1;
        setHasMoreMessages(Boolean(response.data?.next));
      }

      const newest = ordered[ordered.length - 1];
      if (newest && newest.id !== lastMessageIdRef.current) {
        lastMessageIdRef.current = newest.id;
        // only auto-scroll if user is near bottom
        const el = messagesScrollRef.current;
        const nearBottom = el
          ? el.scrollHeight - el.scrollTop - el.clientHeight < 150
          : true;
        if (nearBottom || !silent) scrollToBottom();
        markMessagesAsRead(roomId);
      }
    } catch (e) {
      console.error('Failed to fetch conversation history:', e);
      if (!silent) toast.error('Could not load conversation history.');
    } finally {
      if (!silent && selectedRoomIdRef.current === roomId) setLoadingMessages(false);
    }
  }, [isAuthenticated, markMessagesAsRead]);

  const fetchOlderMessages = useCallback(async (roomId) => {
    if (!isAuthenticated || !roomId || !hasMoreMessages || loadingOlderMessagesRef.current) return;
    const scrollElement = messagesScrollRef.current;
    const previousHeight = scrollElement?.scrollHeight || 0;
    const previousTop = scrollElement?.scrollTop || 0;
    const nextPage = messagesPageRef.current + 1;
    loadingOlderMessagesRef.current = true;
    setLoadingOlderMessages(true);
    try {
      const response = await api.get(`/chat/rooms/${roomId}/messages/?page=${nextPage}`);
      if (selectedRoomIdRef.current !== roomId) return;
      const pageMessages = Array.isArray(response.data)
        ? response.data
        : response.data?.results || [];
      const olderMessages = [...pageMessages].reverse();
      const olderIds = new Set(olderMessages.map((message) => message.id));
      setMessages((current) => [
        ...olderMessages,
        ...current.filter((message) => !olderIds.has(message.id)),
      ]);
      messagesPageRef.current = nextPage;
      setHasMoreMessages(Boolean(response.data?.next));
      requestAnimationFrame(() => {
        if (scrollElement) {
          scrollElement.scrollTop = scrollElement.scrollHeight - previousHeight + previousTop;
        }
      });
    } catch (error) {
      console.error('Failed to load older messages:', error);
      toast.error('Could not load older messages.');
    } finally {
      loadingOlderMessagesRef.current = false;
      setLoadingOlderMessages(false);
    }
  }, [hasMoreMessages, isAuthenticated]);

  const fetchRooms = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    if (!roomsLoadedRef.current) setLoadingRooms(true);
    try {
      const list = await getAllPages('/chat/rooms/');
      setRooms(list);
      const total = list.reduce((t, r) => t + (r.unread_count || 0), 0);
      setUnreadCount(total);
      roomsLoadedRef.current = true;
    } catch (e) {
      console.error("Failed to fetch rooms", e);
      if (!roomsLoadedRef.current) {
        setRooms([]);
        setUnreadCount(0);
      }
    } finally {
      setLoadingRooms(false);
    }
  }, [isAuthenticated, user]);

  const fetchUsers = useCallback(async ({ force = false } = {}) => {
    if (!isAuthenticated || !user || (initialUsersLoaded && !force)) return;
    setIsLoadingUsers(true);
    try {
      let data = [];
      try {
        const res = await api.get('/chat/status/all/');
        data = Array.isArray(res.data) ? res.data : [];
      } catch {
        const res = await api.get('/auth/users/');
        data = Array.isArray(res.data) ? res.data : (res.data?.results || []);
      }
      const currentEmail = (user.email || '').trim().toLowerCase();
      const filtered = data.filter((contact) => {
        const contactId = contactIdOf(contact);
        const contactEmail = (contact.email || contact.user?.email || '').trim().toLowerCase();
        return String(contactId) !== String(user.id)
          && (!currentEmail || contactEmail !== currentEmail);
      });
      setUsers(filtered);
      setInitialUsersLoaded(true);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingUsers(false);
    }
  }, [isAuthenticated, user, initialUsersLoaded]);

  const fetchStatuses = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/chat/status/all/');
      const map = {};
      (Array.isArray(res.data) ? res.data : []).forEach((s) => {
        map[s.user] = s;
      });
      setStatuses(map);
    } catch {
      // silent
    }
  }, [isAuthenticated]);

  const fetchMyStatus = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await api.get('/chat/status/');
      setMyStatus(data.status || 'OFFLINE');
    } catch (error) {
      console.error('Could not load your chat presence:', error);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchMyStatus();
  }, [fetchMyStatus]);

  // =========================================================
  //  Actions
  // =========================================================
  const updateMyStatus = async (nextStatus) => {
    if (updatingMyStatus || nextStatus === myStatus) return;
    setUpdatingMyStatus(true);
    try {
      const { data } = await api.post('/chat/status/', { status: nextStatus });
      setMyStatus(data.status);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Could not update your chat status.');
    } finally {
      setUpdatingMyStatus(false);
    }
  };

  const scrollToBottom = useCallback((smooth = true) => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({
        behavior: smooth ? 'smooth' : 'auto',
        block: 'end',
      });
    });
  }, []);

  const clearChatHistory = useCallback(() => {
    if (!selectedRoom) return;
    const roomId = selectedRoom.id;
    Modal.confirm({
      title: 'Clear this chat?',
      content: 'This removes the current message history from your view only. Other participants keep their messages.',
      okText: 'Clear chat',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await api.post(`/chat/rooms/${roomId}/clear/`);
          if (selectedRoomIdRef.current === roomId) {
            setMessages([]);
            lastMessageIdRef.current = null;
            messagesPageRef.current = 1;
            setHasMoreMessages(false);
          }
          setShowChatActions(false);
          await fetchRooms();
          toast.success('Chat history cleared for you');
        } catch (error) {
          toast.error(error.response?.data?.error || 'Could not clear this chat.');
          throw error;
        }
      },
    });
  }, [fetchRooms, selectedRoom]);

  const deleteChat = useCallback(() => {
    if (!selectedRoom) return;
    const roomId = selectedRoom.id;
    Modal.confirm({
      title: 'Delete this chat?',
      content: 'This removes the chat and its history for you only. The other participant keeps their history; a new message can bring the chat back.',
      okText: 'Delete chat',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await api.delete(`/chat/rooms/${roomId}/`);
          setRooms((current) => current.filter((room) => room.id !== roomId));
          if (selectedRoomIdRef.current === roomId) {
            setSelectedRoom(null);
            setMessages([]);
            lastMessageIdRef.current = null;
            messagesPageRef.current = 1;
            setHasMoreMessages(false);
          }
          setShowChatActions(false);
          toast.success('Chat removed from your list');
        } catch (error) {
          toast.error(error.response?.data?.error || 'Could not delete this chat.');
          throw error;
        }
      },
    });
  }, [selectedRoom]);

  const sendMessage = useCallback(async (overrideText) => {
    const text = (overrideText ?? messageInput).trim();
    if (!text || !selectedRoom || sending) return;

    setSending(true);

    // optimistic
    const tempId = `tmp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      sender: user.id,
      sender_name: user.full_name,
      content: text,
      message_type: 'TEXT',
      created_at: new Date().toISOString(),
      is_read: false,
      _optimistic: true,
    };
    setMessages((prev) => [...(prev || []), optimistic]);
    setMessageInput('');
    scrollToBottom();

    try {
      const res = await api.post(`/chat/rooms/${selectedRoom.id}/messages/`, {
        content: text,
        message_type: 'TEXT',
      });
      setMessages((prev) =>
        (prev || []).map((m) => (m.id === tempId ? res.data : m))
      );
      lastMessageIdRef.current = res.data.id;
      // bump room order
      setRooms((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        const updated = list.map((r) =>
          r.id === selectedRoom.id
            ? { ...r, last_message: res.data, updated_at: res.data.created_at }
            : r
        );
        updated.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
        return updated;
      });
      // notify typing off
      api.post(`/chat/rooms/${selectedRoom.id}/typing/`, { is_typing: false }).catch(() => {});
    } catch (err) {
      setMessages((prev) => (prev || []).filter((m) => m.id !== tempId));
      toast.error(err.response?.data?.error || 'Failed to send message');
      setMessageInput(text);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }, [messageInput, selectedRoom, sending, user, scrollToBottom]);

  const deleteMessage = useCallback(async (msg) => {
    if (!msg || msg._optimistic) return;
    Modal.confirm({
      title: 'Delete message?',
      content: 'Delete this message for everyone? This cannot be undone.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await api.delete(`/chat/messages/${msg.id}/`);
          setMessages((prev) => (prev || []).filter((m) => m.id !== msg.id));
          toast.success('Message deleted');
        } catch (err) {
          toast.error(err.response?.data?.error || 'Failed to delete message');
          throw err;
        }
      },
    });
  }, []);

  const saveEdit = useCallback(async (msg, newContent) => {
    const text = newContent.trim();
    if (!text || text === msg.content) {
      setEditingMessage(null);
      return;
    }
    try {
      const res = await api.patch(`/chat/messages/${msg.id}/`, { content: text });
      setMessages((prev) =>
        (prev || []).map((m) => (m.id === msg.id ? res.data : m))
      );
      setEditingMessage(null);
      toast.success('Message updated');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to edit message');
    }
  }, []);

  const sendTyping = useCallback(
    debounceAsync(async (isTyping) => {
      if (!selectedRoom) return;
      try {
        await api.post(`/chat/rooms/${selectedRoom.id}/typing/`, { is_typing: isTyping });
      } catch { /* silent */ }
    }, 400),
    [selectedRoom]
  );

  const createPrivateRoom = useCallback(async (userId) => {
    if (startingUserId !== null) return;
    if (!isAuthenticated || !user) {
      toast.error('Please login to start a chat');
      return;
    }
    setStartingUserId(userId);
    try {
      const res = await api.post('/chat/private-room/', { user_id: userId });
      const room = res.data;
      setRooms((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        return list.some((r) => r.id === room.id) ? list : [room, ...list];
      });
      setMessages([]);
      lastMessageIdRef.current = null;
      messagesPageRef.current = 1;
      setHasMoreMessages(false);
      selectedRoomIdRef.current = room.id;
      setSelectedRoom(room);
      setShowUserList(false);
      setSearchTerm('');
      setShowChatActions(false);
      void fetchMessages(room.id);
      toast.success('Chat opened');
    } catch (err) {
      console.error('Failed to start private chat:', err);
      toast.error(apiErrorMessage(err, 'Could not start this chat.'));
    } finally {
      setStartingUserId(null);
    }
  }, [isAuthenticated, user, fetchMessages, startingUserId]);

  const uploadAttachment = useCallback(async (file) => {
    if (!file || !selectedRoom) return;
    const form = new FormData();
    form.append('content', file.name);
    form.append('message_type', file.type.startsWith('image/') ? 'IMAGE' : 'FILE');
    form.append('file', file);
    setSending(true);
    try {
      const res = await api.post(`/chat/rooms/${selectedRoom.id}/messages/`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessages((prev) => [...(prev || []), res.data]);
      scrollToBottom();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload');
    } finally {
      setSending(false);
    }
  }, [selectedRoom, scrollToBottom]);

  // Keep unread counts fresh while closed; pause network polling in hidden tabs.
  useEffect(() => {
    if (!isAuthenticated || !user) return undefined;
    let active = true;
    let inFlight = false;
    const tick = async () => {
      if (!active || inFlight || document.visibilityState === 'hidden') return;
      inFlight = true;
      try {
        const tasks = [fetchRooms()];
        const roomId = selectedRoomIdRef.current;
        if (isOpen && roomId) tasks.push(fetchMessages(roomId, { silent: true }));
        await Promise.all(tasks);
      } finally {
        inFlight = false;
      }
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void tick();
    };
    void tick();
    pollingRef.current = setInterval(tick, isOpen ? 5000 : 10000);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      active = false;
      if (pollingRef.current) clearInterval(pollingRef.current);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [isOpen, isAuthenticated, user, fetchRooms, fetchMessages]);

  useEffect(() => {
    if (!isOpen || !isAuthenticated) return undefined;
    const refreshStatuses = () => {
      if (document.visibilityState !== 'hidden') fetchStatuses();
    };
    refreshStatuses();
    const intervalId = setInterval(refreshStatuses, 15000);
    return () => clearInterval(intervalId);
  }, [isOpen, isAuthenticated, fetchStatuses]);

  useEffect(() => {
    if (!isAuthenticated || myStatus !== 'ONLINE') return undefined;

    const heartbeat = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        await api.post('/chat/status/', { status: 'ONLINE' });
      } catch (error) {
        console.error('Could not refresh chat presence:', error);
      }
    };

    heartbeat();
    const intervalId = setInterval(heartbeat, 20000);
    document.addEventListener('visibilitychange', heartbeat);
    window.addEventListener('focus', heartbeat);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', heartbeat);
      window.removeEventListener('focus', heartbeat);
    };
  }, [isAuthenticated, myStatus]);

  useEffect(() => {
    if (!isOpen || !isFullScreen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsFullScreen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFullScreen]);

  // track scroll position for "scroll to bottom" button
  const onMessagesScroll = useCallback(() => {
    const el = messagesScrollRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(dist > 250);
    if (el.scrollTop < 50 && selectedRoomIdRef.current) {
      fetchOlderMessages(selectedRoomIdRef.current);
    }
  }, [fetchOlderMessages]);

  useEffect(() => {
    if (!messageSearch.trim() || !selectedRoom || !hasMoreMessages || loadingOlderMessages) {
      return undefined;
    }
    const timeoutId = setTimeout(() => fetchOlderMessages(selectedRoom.id), 250);
    return () => clearTimeout(timeoutId);
  }, [fetchOlderMessages, hasMoreMessages, loadingOlderMessages, messageSearch, selectedRoom]);

  // =========================================================
  //  Derived data
  // =========================================================
  const filteredUsers = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return (users || []).filter((u) => {
      const name = (u.full_name || u.user?.full_name || '').toLowerCase();
      const email = (u.email || u.user?.email || '').toLowerCase();
      return !q || name.includes(q) || email.includes(q);
    });
  }, [users, searchTerm]);

  const filteredMessages = useMemo(() => {
    if (!messageSearch.trim()) return messages;
    const q = messageSearch.toLowerCase();
    return (messages || []).filter((m) => (m.content || '').toLowerCase().includes(q));
  }, [messages, messageSearch]);

  const roomTitle = useCallback((room) => {
    if (!room) return 'Chat';
    const others = (room.participants_info || []).filter(
      (participant) => Number(participant.id) !== Number(user?.id),
    );
    if (room.room_type === 'PRIVATE' && others[0]?.full_name) {
      return others[0].full_name;
    }
    if (room.name) return room.name;
    if (others.length) return others.map((p) => p.full_name).join(', ');
    return room.room_type === 'PRIVATE' ? 'Private Chat' : 'Group Chat';
  }, [user]);

  const roomAvatar = useCallback((room) => {
    const others = (room.participants_info || []).filter(
      (participant) => Number(participant.id) !== Number(user?.id),
    );
    const person = others[0];
    return person?.full_name?.charAt(0)?.toUpperCase() || '#';
  }, [user]);

  const roomProfilePicture = useCallback((room) => {
    const person = (room?.participants_info || []).find(
      (participant) => Number(participant.id) !== Number(user?.id),
    );
    return person?.profile_picture || null;
  }, [user]);

  const statusFor = useCallback((userId) => {
    const s = statuses[userId];
    return s?.status || 'OFFLINE';
  }, [statuses]);
  const statusLabelFor = useCallback((userId) => presenceLabel(statuses[userId]), [statuses]);

  const statusColor = (s) => ({
    ONLINE: '#22c55e',
    AWAY: '#f59e0b',
    BUSY: '#dc2626',
    OFFLINE: '#94a3b8',
  }[s] || '#94a3b8');

  const visibleRooms = useMemo(() => {
    const query = conversationSearch.trim().toLowerCase();
    if (!query) return rooms;
    return rooms.filter((room) => {
      const lastMessage = room.last_message?.content || '';
      return roomTitle(room).toLowerCase().includes(query)
        || lastMessage.toLowerCase().includes(query);
    });
  }, [rooms, conversationSearch, roomTitle]);

  const selectedPeer = selectedRoom?.participants_info?.find(
    (participant) => Number(participant.id) !== Number(user?.id),
  );
  const peerStatus = selectedPeer ? statusFor(selectedPeer.id) : null;
  const typingNames = selectedRoom
    ? (selectedRoom.participants_info || [])
      .filter((participant) => {
        const status = statuses[participant.id];
        return Number(participant.id) !== Number(user?.id)
          && status?.is_typing
          && Number(status.typing_room) === Number(selectedRoom.id);
      })
      .map((participant) => participant.full_name)
    : [];

  const startNewChat = () => {
    setSearchTerm('');
    setShowUserList(true);
    if (!initialUsersLoaded) fetchUsers();
  };

  const renderRoomList = () => {
    if (loadingRooms && rooms.length === 0) {
      return <div className="chat-list-status"><Loader size={22} className="chat-spinner" />Loading chats…</div>;
    }
    if (!visibleRooms.length) {
      return (
        <div className="chat-list-status">
          <MessageSquare size={34} />
          <strong>{conversationSearch ? 'No matching conversations' : 'No conversations yet'}</strong>
          <span>{conversationSearch ? 'Try another name or message.' : 'Start a new chat to connect.'}</span>
        </div>
      );
    }

    return visibleRooms.map((room) => {
      const last = room.last_message;
      const unread = room.unread_count || 0;
      const preview = last
        ? `${Number(last.sender) === Number(user.id) ? 'You: ' : ''}${last.content || 'Attachment'}`
        : 'Start a conversation';

      return (
        <button
          type="button"
          key={room.id}
          className={`chat-room-item ${selectedRoom?.id === room.id ? 'chat-room-item-active' : ''}`}
          onClick={() => {
            selectedRoomIdRef.current = room.id;
            lastMessageIdRef.current = null;
            messagesPageRef.current = 1;
            setSelectedRoom(room);
            setMessages([]);
            setHasMoreMessages(false);
            setShowChatActions(false);
            setShowUserList(false);
            setMessageSearch('');
            setShowMessageSearch(false);
            fetchMessages(room.id);
          }}
        >
          <span className="chat-room-avatar-wrap">
            <Avatar text={roomAvatar(room)} image={roomProfilePicture(room)} />
            {room.room_type === 'PRIVATE' && (
              <span className="chat-status-dot" style={{ background: statusColor(statusFor(
                room.participants_info?.find((person) => Number(person.id) !== Number(user.id))?.id,
              )) }} />
            )}
          </span>
          <span className="chat-room-copy">
            <span className="chat-room-heading">
              <strong>{roomTitle(room)}</strong>
              <time>{formatRelative(last?.created_at || room.updated_at)}</time>
            </span>
            {room.room_type === 'PRIVATE' && (
              <span className="chat-room-presence">
                {statusLabelFor(room.participants_info?.find(
                  (person) => Number(person.id) !== Number(user.id),
                )?.id)}
              </span>
            )}
            <span className="chat-room-preview">
              <span>{preview}</span>
              {unread > 0 && <span className="chat-unread-badge">{unread > 99 ? '99+' : unread}</span>}
            </span>
          </span>
        </button>
      );
    });
  };

  const renderConversationSidebar = () => (
    <aside className="chat-sidebar">
      <div className="chat-sidebar-heading">
        <div>
          <h2>Messages</h2>
          <span>{rooms.length} conversation{rooms.length === 1 ? '' : 's'}</span>
        </div>
        <button type="button" className="chat-new-button" onClick={startNewChat} title="Start a new chat">
          <Plus size={17} />
          <span>New chat</span>
        </button>
      </div>
      <div className="chat-presence-row">
        <span className={`chat-presence-dot ${myStatus === 'ONLINE' ? 'chat-presence-dot-online' : ''}`} />
        <span className="chat-presence-label">{myStatus === 'ONLINE' ? 'You are online' : 'You are offline'}</span>
        <button
          type="button"
          className="chat-presence-toggle"
          onClick={() => updateMyStatus(myStatus === 'ONLINE' ? 'OFFLINE' : 'ONLINE')}
          disabled={updatingMyStatus}
          aria-label={`Set yourself ${myStatus === 'ONLINE' ? 'offline' : 'online'}`}
        >
          {updatingMyStatus ? 'Updating…' : myStatus === 'ONLINE' ? 'Go offline' : 'Go online'}
        </button>
      </div>
      <label className="chat-room-search">
        <Search size={16} />
        <input
          value={conversationSearch}
          onChange={(event) => setConversationSearch(event.target.value)}
          placeholder="Search conversations"
          aria-label="Search conversations"
        />
        {conversationSearch && (
          <button type="button" onClick={() => setConversationSearch('')} aria-label="Clear search">
            <X size={15} />
          </button>
        )}
      </label>
      <div className="chat-room-list">{renderRoomList()}</div>
    </aside>
  );

  // =========================================================
  //  Render
  // =========================================================
  // Floating button (closed state)
  if (!isAuthenticated || !user) return null;

  if (!isOpen) {
    return (
      <>
        <style>{`
          .chat-float-btn {
            position: fixed;
            bottom: 16px;
            right: 16px;
            width: 52px;
            height: 52px;
            border-radius: 50%;
            background: linear-gradient(135deg, #2563eb, #7c3aed);
            color: #fff;
            border: none;
            cursor: pointer;
            z-index: 999;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 8px 20px rgba(37, 99, 235, 0.28);
            transition: transform 0.18s ease, filter 0.18s ease;
          }
          .chat-float-btn:hover {
            filter: brightness(1.15);
            transform: translateY(-2px);
          }
          .chat-float-btn:focus-visible {
            outline: 3px solid #93c5fd;
            outline-offset: 3px;
          }
          @media (prefers-reduced-motion: reduce) {
            .chat-float-btn { transition: none; }
          }
        `}</style>
        <button
          onClick={() => { setIsOpen(true); setIsFullScreen(false); }}
          className="chat-float-btn"
          title={unreadCount > 0 ? `Open chat (${unreadCount} unread)` : 'Open chat'}
          aria-label={unreadCount > 0 ? `Open messages, ${unreadCount} unread` : 'Open messages'}
        >
          <MessageSquare size={23} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute', top: -4, right: -4,
              background: '#dc2626', color: '#fff',
              fontSize: 11, fontWeight: 700,
              minWidth: 20, height: 20, padding: '0 5px',
              borderRadius: 10, display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
            }} aria-live="polite">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </>
    );
  }

  // ------- open panel -------
  return (
    <div className={`chat-window ${isFullScreen ? 'chat-window-fullscreen' : ''}`} style={{
      position: 'fixed',
      ...(isFullScreen
        ? {
          inset: 0,
          width: '100vw',
          height: '100dvh',
          maxWidth: '100vw',
          maxHeight: '100dvh',
          borderRadius: 0,
        }
        : {
          bottom: 16,
          right: 16,
          width: 'min(760px, calc(100vw - 32px))',
          height: 'min(560px, calc(100dvh - 32px))',
        }),
      background: '#fff', borderRadius: 14,
      boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
      border: '1px solid #e2e8f0',
      zIndex: 1000, display: 'flex', flexDirection: 'column',
      overflow: 'hidden', boxSizing: 'border-box',
    }}>

      {/* ============ HEADER ============ */}
      <div className="chat-window-header">
        {selectedRoom && (
          <button
            onClick={() => { setSelectedRoom(null); setMessageSearch(''); setShowMessageSearch(false); }}
            className="chat-header-back"
            title="Back to conversations"
            aria-label="Back to conversations"
          >
            <ChevronLeft size={20} />
          </button>
        )}
        {selectedRoom && (
          <span className="chat-header-avatar">
            <Avatar text={roomAvatar(selectedRoom)} image={selectedPeer?.profile_picture} size={42} />
            {selectedRoom.room_type === 'PRIVATE' && (
              <span className="chat-status-dot" style={{ background: statusColor(peerStatus || 'OFFLINE') }} />
            )}
          </span>
        )}
        <div className="chat-header-copy">
          <div className="chat-header-title">
            {selectedRoom ? roomTitle(selectedRoom) : 'Messages'}
          </div>
          <div className="chat-header-subtitle">
            {selectedRoom
              ? selectedRoom.room_type === 'PRIVATE'
                ? (peerStatus === 'ONLINE'
                  ? 'Online'
                  : peerStatus === 'AWAY' || peerStatus === 'BUSY'
                    ? peerStatus.charAt(0) + peerStatus.slice(1).toLowerCase()
                    : statusLabelFor(selectedPeer?.id))
                : `${selectedRoom.participants?.length || 0} participants`
              : 'Your conversations and contacts'}
          </div>
        </div>

        {selectedRoom && (
          <button
            onClick={() => setShowMessageSearch((v) => !v)}
            className="chat-header-action"
            title="Search in conversation"
            aria-label="Search in conversation"
          >
            <Search size={18} />
          </button>
        )}
        {selectedRoom && (
          <div className="chat-actions-wrap">
            <button
              type="button"
              onClick={() => setShowChatActions((shown) => !shown)}
              className="chat-header-action"
              title="Chat options"
              aria-label="Chat options"
              aria-expanded={showChatActions}
            >
              <MoreVertical size={18} />
            </button>
            {showChatActions && (
              <div className="chat-actions-menu">
                <button type="button" onClick={clearChatHistory}>
                  <Trash2 size={15} /> Clear chat history
                </button>
                <button type="button" className="chat-delete-action" onClick={deleteChat}>
                  <X size={15} /> Delete chat
                </button>
              </div>
            )}
          </div>
        )}
        <button
          onClick={() => setIsFullScreen((fullScreen) => !fullScreen)}
          className="chat-header-action"
          title={isFullScreen ? 'Exit full screen (Esc)' : 'Full screen'}
          aria-label={isFullScreen ? 'Exit full screen (Escape)' : 'Enter full screen'}
          aria-pressed={isFullScreen}
        >
          {isFullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
        <button
          onClick={() => { setIsOpen(false); setIsFullScreen(false); }}
          className="chat-header-action"
          title="Close"
          aria-label="Close chat"
        >
          <X size={20} />
        </button>
      </div>

      {/* ============ MESSAGE SEARCH BAR ============ */}
      {selectedRoom && showMessageSearch && (
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
          <input
            autoFocus
            value={messageSearch}
            onChange={(e) => setMessageSearch(e.target.value)}
            placeholder="Search messages..."
            style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, outline: 'none' }}
          />
        </div>
      )}

      <Modal
        open={showUserList}
        onCancel={() => setShowUserList(false)}
        title="Start a new chat"
        footer={null}
        width={480}
        destroyOnHidden
      >
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <label style={{
            display: 'flex', flex: 1, alignItems: 'center', gap: 8,
            padding: '9px 11px', border: '1px solid #e2e8f0',
            borderRadius: 10, color: '#64748b',
          }}>
            <Search size={16} />
            <input
              autoFocus
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by name or email"
              aria-label="Search users"
              style={{ width: '100%', minWidth: 0, border: 0, outline: 0 }}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              fetchUsers({ force: true });
              fetchStatuses();
            }}
            className="chat-contact-refresh"
            title="Refresh users"
            aria-label="Refresh users"
          >
            <RefreshCw size={16} />
          </button>
        </div>
        <div className="chat-contact-list">
          {isLoadingUsers ? (
            <div className="chat-contact-empty"><Loader size={20} className="chat-spinner" /> Loading people…</div>
          ) : filteredUsers.length === 0 ? (
            <div className="chat-contact-empty">
              <UserPlus size={24} />
              <span>{searchTerm ? 'No people match your search.' : 'No users are available to chat with.'}</span>
            </div>
          ) : filteredUsers.map((contact) => {
            const contactId = contactIdOf(contact);
            const name = contact.full_name || contact.user?.full_name || 'Unknown user';
            const email = contact.email || contact.user?.email || '';
            const presence = statusFor(contactId);
            return (
              <button
                type="button"
                key={contactId}
                className="chat-contact-item"
                onClick={() => createPrivateRoom(contactId)}
                disabled={startingUserId !== null}
                aria-label={`Start chat with ${name}`}
              >
                <span className="chat-contact-avatar">
                  <Avatar text={name.charAt(0)} image={contact.profile_picture} />
                  <span className="chat-contact-dot" style={{ background: statusColor(presence) }} />
                </span>
                <span className="chat-contact-copy">
                  <strong>{name}</strong>
                  <span className="chat-contact-status">{statusLabelFor(contactId)}</span>
                  {email && <span className="chat-contact-email">{email}</span>}
                </span>
                <span className="chat-contact-open-icon" aria-hidden="true">
                  {String(startingUserId) === String(contactId)
                    ? <Loader size={16} className="chat-spinner" />
                    : <ArrowRight size={16} />}
                </span>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* ============ BODY ============ */}
      <div className={`chat-workspace ${selectedRoom ? 'chat-workspace-selected' : ''}`}>
        {renderConversationSidebar()}
        {selectedRoom ? (
          <div className="chat-thread">
          <div
            ref={messagesScrollRef}
            onScroll={onMessagesScroll}
            style={{
              flex: 1, overflowY: 'auto', padding: '12px 14px',
              background: '#f8fafc', position: 'relative',
              display: 'flex', flexDirection: 'column',
            }}
          >
            {loadingOlderMessages && (
              <div style={{ textAlign: 'center', padding: '8px 0', color: '#64748b', fontSize: 12 }}>
                Loading earlier messages…
              </div>
            )}
            {loadingMessages ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                <Loader size={22} style={{ animation: 'spin 1s linear infinite' }} />
              </div>
            ) : filteredMessages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                <MessageSquare size={36} style={{ opacity: 0.3, marginBottom: 8 }} />
                <div>{messageSearch ? 'No matches' : 'No messages yet — say hi 👋'}</div>
              </div>
            ) : (
              filteredMessages.map((msg, idx) => {
                const prev = filteredMessages[idx - 1];
                const showDay = !prev || !sameDay(prev.created_at, msg.created_at);
                const isMine = msg.sender === user.id;
                const isEditing = editingMessage?.id === msg.id;

                return (
                  <React.Fragment key={msg.id}>
                    {showDay && (
                      <div style={{
                        textAlign: 'center', margin: '10px 0 6px',
                        fontSize: 11, color: '#94a3b8', fontWeight: 600,
                      }}>
                        {dayLabel(msg.created_at)}
                      </div>
                    )}
                    <div style={{
                      display: 'flex',
                      justifyContent: isMine ? 'flex-end' : 'flex-start',
                      marginBottom: 6,
                    }}>
                      <div style={{
                        maxWidth: '84%', display: 'flex', flexDirection: 'column',
                        alignItems: isMine ? 'flex-end' : 'flex-start',
                      }}>
                        {!isMine && (
                          <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2, paddingLeft: 4 }}>
                            {msg.sender_name}
                          </div>
                        )}
                        <div style={{
                          position: 'relative',
                          background: isMine
                            ? 'linear-gradient(135deg, #2563eb, #7c3aed)'
                            : '#fff',
                          color: isMine ? '#fff' : '#0f172a',
                          padding: '7px 10px',
                          borderRadius: 14,
                          borderTopRightRadius: isMine ? 4 : 14,
                          borderTopLeftRadius: isMine ? 14 : 4,
                          border: isMine ? 'none' : '1px solid #e2e8f0',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                          fontSize: 13, lineHeight: 1.35,
                          wordBreak: 'break-word',
                          opacity: msg._optimistic ? 0.7 : 1,
                        }}>
                          {isEditing ? (
                            <EditBox
                              initial={msg.content}
                              onCancel={() => setEditingMessage(null)}
                              onSave={(t) => saveEdit(msg, t)}
                            />
                          ) : (
                            <>
                              {msg.message_type === 'IMAGE' && msg.file && (
                                <img
                                  src={msg.file}
                                  alt="attachment"
                                  loading="lazy"
                                  decoding="async"
                                  style={{ maxWidth: '100%', borderRadius: 8, marginBottom: 4 }}
                                />
                              )}
                              {msg.message_type === 'FILE' && msg.file && (
                                <a
                                  href={msg.file}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ color: 'inherit', textDecoration: 'underline' }}
                                >
                                  📎 {msg.content}
                                </a>
                              )}
                              {msg.message_type === 'TEXT' && <span>{msg.content}</span>}
                              <div style={{
                                display: 'flex', alignItems: 'center',
                                justifyContent: 'flex-end', gap: 4,
                                fontSize: 10, marginTop: 3,
                                opacity: isMine ? 0.85 : 0.6,
                              }}>
                                <span>{formatTime(msg.created_at)}</span>
                                {isMine && (
                                  <>
                                    {msg.is_read
                                      ? <CheckCheck size={12} />
                                      : <Check size={12} />}
                                  </>
                                )}
                              </div>
                            </>
                          )}
                        </div>

                        {isMine && !msg._optimistic && !isEditing && (
                          <div style={{
                            display: 'flex', gap: 6, marginTop: 2,
                            fontSize: 10, opacity: 0.7,
                          }}>
                            <button
                              onClick={() => setEditingMessage(msg)}
                              style={smallLinkBtn}
                              title="Edit"
                            >
                              <Pencil size={11} /> Edit
                            </button>
                            <button
                              onClick={() => deleteMessage(msg)}
                              style={{ ...smallLinkBtn, color: '#dc2626' }}
                              title="Delete"
                            >
                              <Trash2 size={11} /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* typing indicator */}
          {typingNames.length > 0 && (
            <div style={{ padding: '4px 16px', background: '#f8fafc', fontSize: 11, color: '#64748b', fontStyle: 'italic' }}>
              {typingNames.join(', ')} {typingNames.length === 1 ? 'is' : 'are'} typing…
            </div>
          )}

          {/* scroll-down button */}
          {showScrollDown && (
            <button
              onClick={() => scrollToBottom()}
              style={{
                position: 'absolute', bottom: 78, right: 24,
                width: 34, height: 34, borderRadius: '50%',
                background: '#fff', border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                cursor: 'pointer', zIndex: 10,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
              title="Scroll to bottom"
            >
              <ArrowDown size={16} />
            </button>
          )}

          {/* input */}
          <div style={{
            padding: 10, borderTop: '1px solid #e2e8f0',
            display: 'flex', gap: 6, alignItems: 'center',
            background: '#fff', flexShrink: 0,
          }}>
            <label style={{ ...iconBtnStyle('#64748b'), cursor: 'pointer' }} title="Attach">
              <Paperclip size={18} />
              <input
                type="file"
                hidden
                accept="image/*,.pdf,.doc,.docx,.zip"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadAttachment(f);
                  e.target.value = '';
                }}
              />
            </label>

            <input
              ref={inputRef}
              type="text"
              value={messageInput}
              onChange={(e) => {
                setMessageInput(e.target.value);
                sendTyping(true);
                clearTimeout(typingTimeoutRef.current);
                typingTimeoutRef.current = setTimeout(() => sendTyping(false), 1200);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Type a message..."
              style={{
                flex: 1,                 padding: '8px 10px',
                border: '1px solid #e2e8f0', borderRadius: 20,
                fontSize: 13, outline: 'none', background: '#f8fafc',
              }}
            />

            <button
              onClick={() => sendMessage()}
              disabled={sending || !messageInput.trim()}
              style={{
                width: 36, height: 36, borderRadius: '50%', border: 'none',
                background: sending || !messageInput.trim()
                  ? '#cbd5e1'
                  : 'linear-gradient(135deg, #2563eb, #7c3aed)',
                color: '#fff',
                cursor: sending || !messageInput.trim() ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
              title="Send"
            >
              <Send size={16} />
            </button>
          </div>
          </div>
        ) : (
          <div className="chat-empty-state">
            <div className="chat-empty-icon"><MessageSquare size={28} /></div>
            <h2>Your messages</h2>
            <p>Select a conversation to continue or start a new chat.</p>
            <button type="button" className="chat-empty-action" onClick={startNewChat}>
              <Plus size={16} /> New chat
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .chat-window-header {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 74px;
          padding: 12px 18px;
          color: #fff;
          background: linear-gradient(115deg, #172554, #1d4ed8 58%, #6d28d9);
          flex-shrink: 0;
        }
        .chat-header-back, .chat-header-action {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border: 1px solid rgba(255,255,255,.2);
          border-radius: 11px;
          background: rgba(255,255,255,.12);
          color: #fff;
          cursor: pointer;
          flex-shrink: 0;
        }
        .chat-header-copy { min-width: 0; flex: 1; }
        .chat-header-title { font-size: 16px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .chat-header-subtitle { margin-top: 3px; color: rgba(255,255,255,.75); font-size: 12px; }
        .chat-header-avatar, .chat-room-avatar-wrap { position: relative; display: inline-flex; flex-shrink: 0; }
        .chat-actions-wrap { position: relative; flex-shrink: 0; }
        .chat-actions-menu {
          position: absolute;
          z-index: 20;
          top: calc(100% + 8px);
          right: 0;
          width: 190px;
          padding: 5px;
          border: 1px solid #e2e8f0;
          border-radius: 11px;
          background: #fff;
          box-shadow: 0 12px 28px rgba(15, 23, 42, .18);
        }
        .chat-actions-menu button {
          display: flex;
          width: 100%;
          align-items: center;
          gap: 9px;
          padding: 9px 10px;
          border: 0;
          border-radius: 7px;
          color: #334155;
          background: transparent;
          text-align: left;
          font-size: 12px;
          cursor: pointer;
        }
        .chat-actions-menu button:hover { background: #f1f5f9; }
        .chat-actions-menu .chat-delete-action { color: #dc2626; }
        .chat-status-dot {
          position: absolute;
          right: 0;
          bottom: 1px;
          width: 11px;
          height: 11px;
          border: 2px solid #fff;
          border-radius: 50%;
        }
        .chat-workspace { display: flex; flex: 1; min-height: 0; background: #fff; }
        .chat-sidebar {
          display: flex;
          flex: 0 0 320px;
          flex-direction: column;
          min-height: 0;
          border-right: 1px solid #e8edf5;
          background: #fbfcff;
        }
        .chat-sidebar-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 16px 14px 12px; }
        .chat-sidebar-heading h2 { margin: 0; color: #172554; font-size: 17px; }
        .chat-sidebar-heading span { color: #718096; font-size: 11px; }
        .chat-presence-row { display: flex; align-items: center; gap: 7px; padding: 0 14px 12px; }
        .chat-presence-dot { width: 8px; height: 8px; flex-shrink: 0; border-radius: 50%; background: #94a3b8; }
        .chat-presence-dot-online { background: #22c55e; box-shadow: 0 0 0 3px #dcfce7; }
        .chat-presence-label { flex: 1; color: #64748b; font-size: 11px; }
        .chat-presence-toggle { padding: 4px 8px; border: 1px solid #dbeafe; border-radius: 7px; color: #2563eb; background: #eff6ff; font-size: 10px; font-weight: 700; cursor: pointer; }
        .chat-presence-toggle:disabled { opacity: .6; cursor: wait; }
        .chat-new-button, .chat-empty-action {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 8px 10px;
          border: 0;
          border-radius: 9px;
          color: #fff;
          background: #2563eb;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
        }
        .chat-room-search { display: flex; align-items: center; gap: 8px; margin: 0 12px 10px; padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 10px; color: #64748b; background: #fff; }
        .chat-room-search input { width: 100%; min-width: 0; border: 0; outline: 0; color: #1e293b; background: transparent; font-size: 12px; }
        .chat-room-search button { display: flex; border: 0; background: transparent; color: #64748b; cursor: pointer; }
        .chat-room-list { flex: 1; overflow-y: auto; padding: 0 8px 10px; }
        .chat-room-item { display: flex; width: 100%; align-items: center; gap: 10px; padding: 10px; border: 0; border-radius: 11px; text-align: left; background: transparent; cursor: pointer; }
        .chat-room-item:hover, .chat-room-item-active { background: #eef4ff; }
        .chat-room-copy { min-width: 0; flex: 1; }
        .chat-room-heading, .chat-room-preview { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .chat-room-heading strong { overflow: hidden; color: #172554; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
        .chat-room-heading time { flex-shrink: 0; color: #94a3b8; font-size: 10px; }
        .chat-room-presence, .chat-contact-status { color: #64748b; font-size: 10px; }
        .chat-room-presence { margin-top: 2px; }
        .chat-contact-refresh {
          display: grid;
          width: 40px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid #dbeafe;
          border-radius: 10px;
          color: #2563eb;
          background: #eff6ff;
          cursor: pointer;
        }
        .chat-contact-list { max-height: min(55vh, 480px); overflow-y: auto; }
        .chat-contact-item {
          display: flex;
          width: 100%;
          align-items: center;
          gap: 11px;
          padding: 10px;
          border: 0;
          border-bottom: 1px solid #f1f5f9;
          border-radius: 10px;
          background: #fff;
          text-align: left;
          cursor: pointer;
        }
        .chat-contact-item:hover:not(:disabled) { background: #f8fafc; }
        .chat-contact-item:disabled { cursor: wait; opacity: .7; }
        .chat-contact-avatar { position: relative; flex-shrink: 0; }
        .chat-contact-dot {
          position: absolute;
          right: 0;
          bottom: 1px;
          width: 10px;
          height: 10px;
          border: 2px solid #fff;
          border-radius: 50%;
        }
        .chat-contact-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 2px; }
        .chat-contact-copy strong { overflow: hidden; color: #172554; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
        .chat-contact-email { overflow: hidden; color: #94a3b8; font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
        .chat-contact-open-icon { display: grid; width: 30px; height: 30px; flex-shrink: 0; place-items: center; border-radius: 50%; color: #2563eb; background: #eff6ff; }
        .chat-contact-empty { display: flex; min-height: 120px; align-items: center; justify-content: center; gap: 8px; color: #94a3b8; font-size: 12px; }
        .chat-room-preview { margin-top: 4px; color: #64748b; font-size: 11px; }
        .chat-room-preview > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .chat-unread-badge { flex-shrink: 0; padding: 2px 6px; border-radius: 10px; color: #fff; background: #2563eb; font-size: 10px; font-weight: 700; }
        .chat-list-status { display: flex; min-height: 180px; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 18px; color: #94a3b8; text-align: center; font-size: 12px; }
        .chat-list-status strong { color: #475569; font-size: 13px; }
        .chat-thread { position: relative; display: flex; min-width: 0; flex: 1; flex-direction: column; }
        .chat-empty-state { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; padding: 28px; color: #64748b; text-align: center; }
        .chat-empty-icon { display: grid; width: 64px; height: 64px; place-items: center; border-radius: 22px; color: #2563eb; background: #eff6ff; }
        .chat-empty-state h2 { margin: 16px 0 6px; color: #172554; font-size: 20px; }
        .chat-empty-state p { margin: 0 0 16px; font-size: 13px; }
        .chat-spinner { animation: spin 1s linear infinite; }
        .chat-window-fullscreen {
          inset: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          height: 100dvh !important;
          max-width: none !important;
          border-radius: 0 !important;
        }
        @supports not (height: 100dvh) {
          .chat-window-fullscreen { height: 100vh !important; }
        }
        @media (max-width: 680px) {
          .chat-window { right: 8px !important; bottom: 8px !important; width: min(440px, calc(100vw - 16px)) !important; height: min(560px, calc(100dvh - 16px)) !important; border-radius: 14px !important; }
          .chat-window-fullscreen { inset: 0 !important; width: 100vw !important; height: 100vh !important; height: 100dvh !important; border-radius: 0 !important; }
          .chat-sidebar { flex-basis: 100%; border-right: 0; }
          .chat-workspace-selected .chat-sidebar { display: none; }
          .chat-window-header { min-height: 64px; padding: 10px 12px; }
        }
      `}</style>
    </div>
  );
};

// =========================================================
//  Small sub-components + inline styles
// =========================================================
const Avatar = ({ text = '#', image, size = 38 }) => (
  <div style={{
    width: size, height: size, borderRadius: '50%',
    background: 'linear-gradient(135deg, #dbeafe, #e9d5ff)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#6d28d9', fontWeight: 700, fontSize: 14, flexShrink: 0, overflow: 'hidden',
  }}>
    {image
      ? <img src={image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      : text}
  </div>
);

const EditBox = ({ initial, onSave, onCancel }) => {
  const [val, setVal] = useState(initial);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 180 }}>
      <input
        autoFocus
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSave(val);
          if (e.key === 'Escape') onCancel();
        }}
        style={{
          padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.4)',
          background: 'rgba(255,255,255,0.15)', color: 'inherit',
          fontSize: 14, outline: 'none',
        }}
      />
      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', fontSize: 11 }}>
        <button onClick={onCancel} style={smallLinkBtn}>Cancel</button>
        <button onClick={() => onSave(val)} style={{ ...smallLinkBtn, fontWeight: 700 }}>Save</button>
      </div>
    </div>
  );
};

const iconBtnStyle = (color) => ({
  background: 'rgba(255,255,255,0.15)',
  border: 'none', color, cursor: 'pointer',
  padding: 6, borderRadius: 8,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
});

const smallLinkBtn = {
  background: 'transparent',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  color: 'inherit',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 3,
  fontSize: 11,
};

// debounce helper for typing indicator
function debounceAsync(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    return new Promise((res) => {
      t = setTimeout(() => res(fn(...args)), wait);
    });
  };
}

export default ChatWidget;