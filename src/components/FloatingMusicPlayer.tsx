import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Disc3,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { TimerTheme } from '../types/rubik';
import { getThemeClasses } from '../utils/themeTokens';

interface Props {
  theme: TimerTheme;
  isZen: boolean;
}

type TrackSource = 'youtube' | 'youtube-playlist' | 'audio';

export interface MusicTrack {
  id: string;
  source: TrackSource;
  title: string;
  author: string;
  url: string;
  videoId?: string;
  playlistId?: string;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: (e: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  setVolume: (v: number) => void;
  loadVideoById: (id: string) => void;
  loadPlaylist: (opts: { list: string; listType: string; index?: number }) => void;
  destroy: () => void;
  getVideoData?: () => { title?: string; author?: string; video_id?: string };
}

const STORAGE_KEY = 'komorebi_cube_music_v1';

const GHIBLI_PRESETS: MusicTrack[] = [
  {
    id: 'preset-ghibli-jazz',
    source: 'youtube',
    title: 'Ghibli Jazz & Bossa Nova — Relaxing Cover',
    author: 'Cafe Music BGM channel',
    url: 'https://www.youtube.com/watch?v=3jWRrafhO7M',
    videoId: '3jWRrafhO7M',
  },
  {
    id: 'preset-study-piano',
    source: 'youtube',
    title: '2 Hour Beautiful Piano Music for Studying',
    author: 'The Soul of Wind',
    url: 'https://www.youtube.com/watch?v=HSOtku1j600',
    videoId: 'HSOtku1j600',
  },
  {
    id: 'preset-chillhop-1',
    source: 'youtube',
    title: 'Lofi Hip Hop Radio — Beats to Study/Relax',
    author: 'Chillhop Music',
    url: 'https://www.youtube.com/watch?v=7NOSDKb0HlU',
    videoId: '7NOSDKb0HlU',
  },
  {
    id: 'preset-chillhop-2',
    source: 'youtube',
    title: 'Chillhop Radio — Jazzy & Lofi Beats',
    author: 'Chillhop Music',
    url: 'https://www.youtube.com/watch?v=5yx6BWlEVcY',
    videoId: '5yx6BWlEVcY',
  },
];

function parseMusicUrl(rawUrl: string): {
  source: TrackSource;
  videoId?: string;
  playlistId?: string;
  url: string;
} | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const vid = u.pathname.slice(1).split('/')[0];
      const list = u.searchParams.get('list') || undefined;
      if (vid) return { source: 'youtube', videoId: vid, playlistId: list, url: u.toString() };
    }

    if (host.includes('youtube.com')) {
      const v = u.searchParams.get('v') || undefined;
      const list = u.searchParams.get('list') || undefined;

      if (v) return { source: 'youtube', videoId: v, playlistId: list, url: u.toString() };

      const shortsMatch = u.pathname.match(/\/(shorts|embed|live)\/([^/?]+)/);
      if (shortsMatch) {
        return { source: 'youtube', videoId: shortsMatch[2], playlistId: list, url: u.toString() };
      }

      if (list) {
        return { source: 'youtube-playlist', playlistId: list, url: u.toString() };
      }
    }

    return { source: 'audio', url: u.toString() };
  } catch {
    // Allow pasting a raw 11-char YouTube video ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return {
        source: 'youtube',
        videoId: trimmed,
        url: `https://www.youtube.com/watch?v=${trimmed}`,
      };
    }
    return null;
  }
}

async function fetchYoutubeMetadata(url: string): Promise<{ title: string; author: string } | null> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    if (data.title) {
      return { title: data.title, author: data.author_name || 'YouTube' };
    }
  } catch {
    // ignore oEmbed failure
  }
  return null;
}

let ytApiPromise: Promise<void> | null = null;
function ensureYouTubeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prev) prev();
      resolve();
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    document.head.appendChild(script);
  });

  return ytApiPromise;
}

export const FloatingMusicPlayer: React.FC<Props> = ({ theme, isZen }) => {
  const t = getThemeClasses(theme);

  const [expanded, setExpanded] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [autoSimilar, setAutoSimilar] = useState(true);
  const [volume, setVolume] = useState(65);
  const [isPlaying, setIsPlaying] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'queue' | 'presets'>('queue');

  const [queue, setQueue] = useState<MusicTrack[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { queue?: MusicTrack[] };
        if (Array.isArray(parsed.queue) && parsed.queue.length > 0) return parsed.queue;
      }
    } catch {
      // ignore
    }
    return [GHIBLI_PRESETS[0], GHIBLI_PRESETS[1]];
  });

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [hasActivated, setHasActivated] = useState<boolean>(false);

  const currentTrack = queue[currentIndex] ?? null;

  const ytContainerRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const mixFallbackTriedRef = useRef<boolean>(false);

  // Refs for callbacks inside YT events
  const autoSimilarRef = useRef(autoSimilar);
  const currentIndexRef = useRef(currentIndex);
  const queueRef = useRef(queue);

  useEffect(() => {
    autoSimilarRef.current = autoSimilar;
    currentIndexRef.current = currentIndex;
    queueRef.current = queue;
  }, [autoSimilar, currentIndex, queue]);

  useEffect(() => {
    const tId = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ queue }));
      } catch {
        // ignore
      }
    }, 350);
    return () => window.clearTimeout(tId);
  }, [queue]);

  const playNextTrack = useCallback(() => {
    const q = queueRef.current;
    const idx = currentIndexRef.current;

    // If current track is YouTube Mix (RD...) or YouTube Playlist, try YouTube's built-in nextVideo first
    if (
      ytPlayerRef.current &&
      q[idx] &&
      (q[idx].source === 'youtube-playlist' || (q[idx].source === 'youtube' && autoSimilarRef.current))
    ) {
      try {
        ytPlayerRef.current.nextVideo();
        return;
      } catch {
        // fallback to local queue
      }
    }

    if (idx + 1 < q.length) {
      setCurrentIndex(idx + 1);
      setHasActivated(true);
    } else if (autoSimilarRef.current) {
      // Auto-append a similar Ghibli/Lofi track that isn't currently playing
      const existingIds = new Set(q.map((x) => x.videoId).filter(Boolean));
      const candidate =
        GHIBLI_PRESETS.find((p) => !existingIds.has(p.videoId)) ??
        GHIBLI_PRESETS[(idx + 1) % GHIBLI_PRESETS.length];
      setQueue((prev) => [...prev, { ...candidate, id: `auto-${Date.now()}` }]);
      setCurrentIndex(q.length);
      setHasActivated(true);
    }
  }, []);

  const playPrevTrack = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setHasActivated(true);
    } else if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.previousVideo();
      } catch {
        // ignore
      }
    }
  }, [currentIndex]);

  // Mount & sync YouTube IFrame Player whenever active track is YouTube
  useEffect(() => {
    if (!hasActivated || !currentTrack || currentTrack.source === 'audio') {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    mixFallbackTriedRef.current = false;

    const initPlayer = async () => {
      await ensureYouTubeApi();
      if (cancelled || !ytContainerRef.current || !window.YT?.Player) return;

      // Recreate fresh inner target div for YT.Player
      ytContainerRef.current.innerHTML = '';
      const mountEl = document.createElement('div');
      ytContainerRef.current.appendChild(mountEl);

      const playerVars: Record<string, string | number> = {
        autoplay: 1,
        playsinline: 1,
        rel: 1,
        modestbranding: 1,
      };

      if (window.location.protocol === 'https:' && window.location.hostname !== 'localhost') {
        playerVars.origin = window.location.origin;
      }

      if (currentTrack.source === 'youtube-playlist' && currentTrack.playlistId) {
        playerVars.listType = 'playlist';
        playerVars.list = currentTrack.playlistId;
      } else if (currentTrack.playlistId) {
        playerVars.listType = 'playlist';
        playerVars.list = currentTrack.playlistId;
      } else if (autoSimilarRef.current && currentTrack.videoId) {
        // YouTube Radio Mix (RD<videoId>) plays this song first, then auto-queues similar songs!
        playerVars.listType = 'playlist';
        playerVars.list = `RD${currentTrack.videoId}`;
      }

      ytPlayerRef.current = new window.YT.Player(mountEl, {
        width: '100%',
        height: '100%',
        videoId: currentTrack.videoId,
        playerVars,
        events: {
          onReady: (e) => {
            if (cancelled) return;
            e.target.setVolume(volume);
            e.target.playVideo();
            setIsPlaying(true);
            setStatusNotice(null);
          },
          onStateChange: (e) => {
            if (cancelled) return;
            // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
            if (e.data === 1) {
              setIsPlaying(true);
              // Update track title dynamically if YouTube Mix moved to a new similar song
              const vData = e.target.getVideoData?.();
              if (vData?.title && vData.video_id && vData.video_id !== currentTrack.videoId) {
                setStatusNotice(`Đang tự phát bài tương tự: ${vData.title}`);
              }
            } else if (e.data === 2) {
              setIsPlaying(false);
            } else if (e.data === 0) {
              setIsPlaying(false);
              playNextTrack();
            }
          },
          onError: (e) => {
            if (cancelled) return;
            // If RD Mix isn't available for this video, seamlessly fall back to single video
            if (
              !mixFallbackTriedRef.current &&
              currentTrack.videoId &&
              autoSimilarRef.current &&
              !currentTrack.playlistId
            ) {
              mixFallbackTriedRef.current = true;
              setStatusNotice('Video này chưa hỗ trợ YouTube Mix — sẽ tự nối tiếp bằng danh sách Ghibli/Lofi!');
              e.target.loadVideoById(currentTrack.videoId);
              return;
            }
            setStatusNotice(`Không phát được video (Mã lỗi ${e.data} — chủ kênh có thể tắt nhúng). Đang chuyển bài tiếp...`);
            window.setTimeout(() => {
              if (!cancelled) playNextTrack();
            }, 1500);
          },
        },
      });
    };

    initPlayer();

    return () => {
      cancelled = true;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
      }
    };
    // Intentionally re-init only when track changes or user toggles autoSimilar on a single video
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasActivated, currentTrack?.id, currentTrack?.videoId, currentTrack?.playlistId, autoSimilar]);

  // Sync HTML5 <audio> volume & play state for direct MP3/stream links
  useEffect(() => {
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume(volume);
      } catch {
        // ignore
      }
    }
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    if (!hasActivated || !currentTrack || currentTrack.source !== 'audio' || !audioRef.current) {
      return;
    }
    audioRef.current.src = currentTrack.url;
    audioRef.current.volume = volume / 100;
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true);
        setStatusNotice(null);
      })
      .catch(() => {
        setIsPlaying(false);
        setStatusNotice('Không phát được link audio này (kiểm tra lại link .mp3/.ogg trực tiếp).');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasActivated, currentTrack?.id]);

  const togglePlayPause = () => {
    if (!hasActivated) {
      setHasActivated(true);
      setIsPlaying(true);
      return;
    }
    if (currentTrack?.source === 'audio' && audioRef.current) {
      if (audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    } else if (ytPlayerRef.current) {
      if (isPlaying) {
        ytPlayerRef.current.pauseVideo();
        setIsPlaying(false);
      } else {
        ytPlayerRef.current.playVideo();
        setIsPlaying(true);
      }
    }
  };

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseMusicUrl(urlInput);
    if (!parsed) {
      setStatusNotice('Link chưa hợp lệ — hãy dán link YouTube, Playlist hoặc file .mp3!');
      return;
    }

    setStatusNotice('Đang tải thông tin bài nhạc...');
    let title =
      parsed.source === 'youtube'
        ? `YouTube (${parsed.videoId})`
        : parsed.source === 'youtube-playlist'
        ? `YouTube Playlist`
        : parsed.url.split('/').pop()?.split('?')[0] || 'Audio Stream';
    let author = parsed.source === 'audio' ? 'Audio URL' : 'YouTube';

    if (parsed.source !== 'audio') {
      const meta = await fetchYoutubeMetadata(parsed.url);
      if (meta) {
        title = meta.title;
        author = meta.author;
      }
    }

    const newTrack: MusicTrack = {
      id: `track-${Date.now()}`,
      source: parsed.source,
      title,
      author,
      url: parsed.url,
      videoId: parsed.videoId,
      playlistId: parsed.playlistId,
    };

    // If autoSimilar is ON and queue has only 1 track, also append a couple of Ghibli chill fallback tracks
    setQueue((prev) => {
      const nextQueue = [...prev, newTrack];
      setCurrentIndex(nextQueue.length - 1);
      return nextQueue;
    });
    setHasActivated(true);
    setUrlInput('');
    setStatusNotice(
      autoSimilar && parsed.source === 'youtube'
        ? 'Đang phát & bật chế độ tự nối bài tương tự!'
        : null
    );
  };

  const playPreset = (preset: MusicTrack) => {
    const existingIdx = queue.findIndex((q) => q.videoId === preset.videoId);
    if (existingIdx >= 0) {
      setCurrentIndex(existingIdx);
    } else {
      const newEntry = { ...preset, id: `preset-${Date.now()}` };
      setQueue((prev) => [...prev, newEntry]);
      setCurrentIndex(queue.length);
    }
    setHasActivated(true);
    setStatusNotice(null);
  };

  return (
    <div
      style={{ willChange: 'transform' }}
      className={`fixed bottom-4 right-4 z-40 transition-opacity duration-150 ${
        isZen ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Hidden native audio tag for direct .mp3 / stream URLs */}
      <audio
        ref={audioRef}
        onEnded={() => {
          setIsPlaying(false);
          playNextTrack();
        }}
        className="hidden"
      />

      {/* Minimized Floating Pill */}
      {!expanded && (
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-2xl border shadow-lg ${t.card}`}
        >
          <button
            onClick={() => setExpanded(true)}
            className="flex items-center gap-2 text-xs font-bold cursor-pointer max-w-[180px] sm:max-w-[230px]"
            title="Mở cửa sổ trình nghe nhạc"
          >
            <span className="w-7 h-7 rounded-xl bg-[#6E8F6A] text-white flex items-center justify-center shrink-0">
              <Music className="w-3.5 h-3.5" />
            </span>
            <span className="truncate">
              {hasActivated && currentTrack ? currentTrack.title : 'Nghe nhạc nền'}
            </span>
          </button>

          {hasActivated && currentTrack && (
            <div className="flex items-center gap-1 pl-1 border-l border-black/10 dark:border-white/10">
              <button
                onClick={togglePlayPause}
                className={`p-1.5 rounded-lg border cursor-pointer ${t.pill}`}
                title={isPlaying ? 'Tạm dừng' : 'Phát'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={playNextTrack}
                className={`p-1.5 rounded-lg border cursor-pointer ${t.pill}`}
                title="Bài tiếp theo"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Expanded Floating Window (kept mounted when active, hidden visually when collapsed so playback NEVER stops!) */}
      <div
        className={`${
          expanded
            ? 'w-[calc(100vw-2rem)] sm:w-[390px] rounded-2xl border shadow-2xl overflow-hidden flex flex-col'
            : 'fixed -left-[9999px] -top-[9999px] w-[320px] h-[180px] pointer-events-none opacity-0'
        } ${t.cardSolid}`}
      >
        {/* Window Header */}
        <div
          className={`px-3.5 py-2.5 border-b flex items-center justify-between ${
            t.isNight ? 'border-[#344252] bg-[#1D2530]' : 'border-[#E3D7C3] bg-[#F3ECE0]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Disc3 className={`w-4 h-4 text-[#6E8F6A] ${isPlaying ? 'animate-spin' : ''}`} />
            <span className={`font-display text-xs sm:text-sm font-bold ${t.textPrimary}`}>
              Đài Nhạc Ghibli (Phát nền)
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setExpanded(false)}
              className={`p-1 rounded-lg border text-xs cursor-pointer ${t.pill}`}
              title="Thu nhỏ (nhạc vẫn phát nền)"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Paste URL Form */}
        <form onSubmit={handleAddUrl} className="p-3 space-y-2 border-b border-black/5 dark:border-white/5">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Dán link YouTube, Playlist hoặc .mp3..."
              className={`flex-1 px-2.5 py-1.5 rounded-xl border text-xs outline-none ${t.input}`}
            />
            <button
              type="submit"
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#6E8F6A] text-white text-xs font-bold hover:bg-[#5E7E5A] cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Phát
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
              <input
                type="checkbox"
                checked={autoSimilar}
                onChange={(e) => setAutoSimilar(e.target.checked)}
                className="accent-[#6E8F6A]"
              />
              <span className={t.textMuted}>Tự thêm & phát các bài tương tự (Mix)</span>
            </label>
          </div>

          {statusNotice && (
            <div className="text-[11px] text-[#E09F7D] font-medium leading-snug">
              {statusNotice}
            </div>
          )}
        </form>

        {/* Embedded Player Area */}
        {hasActivated && currentTrack && currentTrack.source !== 'audio' && (
          <div className="w-full h-44 bg-black relative">
            <div ref={ytContainerRef} className="w-full h-full" />
          </div>
        )}

        {hasActivated && currentTrack && currentTrack.source === 'audio' && (
          <div className={`px-3.5 py-3 flex items-center gap-3 ${t.isNight ? 'bg-[#1A222D]' : 'bg-[#F6F1E7]'}`}>
            <div className="w-9 h-9 rounded-xl bg-[#6E8F6A]/20 flex items-center justify-center text-[#6E8F6A]">
              <Radio className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className={`text-xs font-bold truncate ${t.textPrimary}`}>{currentTrack.title}</div>
              <div className={`text-[11px] ${t.textMuted}`}>Audio Stream trực tiếp</div>
            </div>
          </div>
        )}

        {/* Controls Bar */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-black/5 dark:border-white/5">
          <div className="flex items-center gap-1">
            <button
              onClick={playPrevTrack}
              className={`p-1.5 rounded-lg border cursor-pointer ${t.pill}`}
              title="Bài trước"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={togglePlayPause}
              className="px-3 py-1.5 rounded-xl bg-[#6E8F6A] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Dừng' : 'Phát'}
            </button>
            <button
              onClick={playNextTrack}
              className={`p-1.5 rounded-lg border cursor-pointer ${t.pill}`}
              title="Bài tương tự tiếp theo"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <Volume2 className={`w-3.5 h-3.5 ${t.textMuted}`} />
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-16 sm:w-20 accent-[#6E8F6A]"
              title={`Âm lượng: ${volume}%`}
            />
          </div>
        </div>

        {/* Queue / Presets Tabs */}
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex gap-1">
              <button
                onClick={() => setSubTab('queue')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  subTab === 'queue' ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]' : t.pill
                }`}
              >
                <ListMusic className="w-3 h-3" />
                Hàng chờ ({queue.length})
              </button>
              <button
                onClick={() => setSubTab('presets')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  subTab === 'presets' ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]' : t.pill
                }`}
              >
                <Sparkles className="w-3 h-3" />
                Nhạc Ghibli / Lofi
              </button>
            </div>

            {subTab === 'queue' && queue.length > 1 && (
              <button
                onClick={() => {
                  setQueue(currentTrack ? [currentTrack] : []);
                  setCurrentIndex(0);
                }}
                className="text-[11px] text-[#D95F59] font-semibold hover:underline cursor-pointer"
              >
                Dọn hàng chờ
              </button>
            )}
          </div>

          <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
            {subTab === 'queue' ? (
              queue.length === 0 ? (
                <div className={`text-center py-4 text-xs ${t.textMuted}`}>
                  Chưa có bài nào. Dán link hoặc chọn nhạc Ghibli ở tab bên cạnh!
                </div>
              ) : (
                queue.map((item, idx) => {
                  const isCurr = idx === currentIndex;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setCurrentIndex(idx);
                        setHasActivated(true);
                      }}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer ${
                        isCurr
                          ? t.badgeSage
                          : t.isNight
                          ? 'bg-[#1A222D] border-[#344252]'
                          : 'bg-[#FFFDF9] border-[#E3D7C3]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate">{item.title}</div>
                        <div className={`text-[10px] truncate ${t.textMuted}`}>{item.author}</div>
                      </div>
                      {queue.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setQueue((prev) => prev.filter((_, i) => i !== idx));
                            if (idx < currentIndex) setCurrentIndex((i) => Math.max(0, i - 1));
                            else if (idx === currentIndex) setCurrentIndex(0);
                          }}
                          className="p-1 text-[#D95F59] hover:bg-[#D95F59]/10 rounded cursor-pointer"
                          title="Xóa khỏi hàng chờ"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })
              )
            ) : (
              GHIBLI_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => playPreset(p)}
                  className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer ${t.pill}`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{p.title}</div>
                    <div className={`text-[10px] ${t.textMuted}`}>{p.author}</div>
                  </div>
                  <Play className="w-3.5 h-3.5 shrink-0 text-[#6E8F6A]" />
                </button>
              ))
            )}
          </div>

          <div className={`text-[10px] ${t.textMuted} flex items-center justify-between pt-0.5`}>
            <span>Thu nhỏ cửa sổ nhạc vẫn chạy nền kể cả khi giải</span>
            {hasActivated && (
              <button
                onClick={() => {
                  setHasActivated(false);
                  setIsPlaying(false);
                }}
                className="inline-flex items-center gap-0.5 text-[#D95F59] cursor-pointer"
                title="Tắt hẳn trình phát"
              >
                <Trash2 className="w-3 h-3" />
                Tắt phát
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
