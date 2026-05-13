// =========================================================================
// CẤU HÌNH HỆ THỐNG
// =========================================================================

const isLocal = location.hostname === "localhost" || 
                location.hostname === "127.0.0.1" || 
                location.hostname.startsWith("192.168.") || 
                location.hostname.startsWith("10.") || 
                /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(location.hostname);

const RENDER_BACKEND = "https://midnightmusic-n3ks.onrender.com";

window.CONFIG = {
  // Backend URL for APIs and Sockets
  BACKEND_URL: isLocal ? `${location.protocol}//${location.host}` : RENDER_BACKEND,
  
  // Socket.io URL
  SOCKET_URL: isLocal ? `${location.protocol}//${location.host}` : RENDER_BACKEND,

  // Đường dẫn Backend Proxy gọi SoundCloud API
  SOUNDCLOUD_PROXY_URL: isLocal
    ? `${location.protocol}//${location.host}/api/search`
    : `${RENDER_BACKEND}/api/search`,

  // YouTube search API
  YT_SEARCH_URL: isLocal
    ? `${location.protocol}//${location.host}/api/yt-search`
    : `${RENDER_BACKEND}/api/yt-search`
};

window.STORAGE_KEYS = {
  TODOS: 'todos',
  STICKY_NOTES: 'sticky-notes-v2',
  MOOD_PREF: 'midnight_mood_pref',
  MUSIC_HISTORY: 'midnight_history',
};
