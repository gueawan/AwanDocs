import { useEffect, useState } from 'react';
import packageJson from '../../package.json';
import type { UiLanguage } from '../i18n/types';

export const GITHUB_REPO_OWNER = 'gueawan';
export const GITHUB_REPO_NAME = 'AwanDocs';
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`;
export const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases`;
export const GITHUB_NEW_ISSUE_URL = `${GITHUB_REPO_URL}/issues/new`;
export const GITHUB_LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;

export const RELEASE_CACHE_STORAGE_KEY = 'awandocs_github_release_cache_v1';
export const BETA_DISMISSED_STORAGE_KEY = 'awandocs_beta_notice_dismissed_v1';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export const LOCAL_PACKAGE_VERSION: string = packageJson.version || '3.0.0';

export function formatVersionTag(raw: string | undefined | null): string {
  const clean = (raw || '').trim();
  if (!clean) return `v${LOCAL_PACKAGE_VERSION}`;
  return clean.startsWith('v') || clean.startsWith('V') ? clean : `v${clean}`;
}

export interface GitHubReleaseInfo {
  tagName: string;
  name: string;
  body: string;
  publishedAt: string | null;
  htmlUrl: string;
  source: 'github' | 'fallback';
}

const FALLBACK_HIGHLIGHTS_ID = [
  'Galeri Desain MS Word: 12 Tema Dokumen, 10 Set Gaya, 18 Palet Warna + Kustomisasi Warna, dan 15 Efek Visual',
  'Format Gambar 4 Tab (Garis, Efek, Ukuran/Posisi, Koreksi/Crop), geser bebas 1:1 di semua zoom, & ekspor DrawingML',
  '12 Palet Tema UI 3-Tone + Color Picker standar MS Word seragam di seluruh editor',
  'Mode Bahasa Otomatis (ikuti browser) dengan dukungan penuh ID / EN',
  'Preservasi OOXML (.docx) universal: tab stops & leaders, footnote kaya format, bookmark internal, dan floating images',
];

const FALLBACK_HIGHLIGHTS_EN = [
  'MS Word Design Galleries: 12 Document Themes, 10 Style Sets, 18 Color Palettes + Custom Colors, and 15 Visual Effects',
  '4-Tab Format Picture Sidebar (Border, Effects, Size/Position, Corrections/Crop), zoom-exact free drag, & DrawingML export',
  '12 3-Tone UI Theme Palettes + unified MS Word Color Picker across all color menus',
  'Auto (Browser) display language detection with full ID / EN localization',
  'Universal OOXML (.docx) fidelity: tab stops & leaders, rich footnotes, internal bookmarks, and floating images',
];

export function getFallbackReleaseHighlights(lang: UiLanguage): string[] {
  return lang === 'en' ? FALLBACK_HIGHLIGHTS_EN : FALLBACK_HIGHLIGHTS_ID;
}

export function buildFallbackReleaseInfo(): GitHubReleaseInfo {
  const tagName = formatVersionTag(LOCAL_PACKAGE_VERSION);
  return {
    tagName,
    name: `AwanDocs ${tagName}`,
    body: '',
    publishedAt: null,
    htmlUrl: GITHUB_RELEASES_URL,
    source: 'fallback',
  };
}

interface CachedReleasePayload {
  fetchedAt: number;
  data: GitHubReleaseInfo;
}

let memoryReleaseCache: CachedReleasePayload | null = null;
let inflightReleasePromise: Promise<GitHubReleaseInfo> | null = null;

function readSessionCache(): GitHubReleaseInfo | null {
  if (memoryReleaseCache && Date.now() - memoryReleaseCache.fetchedAt < CACHE_TTL_MS) {
    return memoryReleaseCache.data;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(RELEASE_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedReleasePayload;
    if (
      parsed &&
      typeof parsed.fetchedAt === 'number' &&
      Date.now() - parsed.fetchedAt < CACHE_TTL_MS &&
      parsed.data?.tagName
    ) {
      memoryReleaseCache = parsed;
      return parsed.data;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeSessionCache(data: GitHubReleaseInfo): void {
  const payload: CachedReleasePayload = { fetchedAt: Date.now(), data };
  memoryReleaseCache = payload;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(RELEASE_CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchLatestGitHubRelease(): Promise<GitHubReleaseInfo> {
  const cached = readSessionCache();
  if (cached) return cached;

  if (inflightReleasePromise) return inflightReleasePromise;

  inflightReleasePromise = (async () => {
    const fallback = buildFallbackReleaseInfo();
    if (typeof fetch === 'undefined') return fallback;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 4500) : null;
    try {
      const res = await fetch(GITHUB_LATEST_RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller?.signal,
      });
      if (!res.ok) {
        writeSessionCache(fallback);
        return fallback;
      }
      const json = (await res.json()) as {
        tag_name?: string;
        name?: string;
        body?: string;
        published_at?: string;
        html_url?: string;
      };
      if (!json.tag_name) {
        writeSessionCache(fallback);
        return fallback;
      }
      const info: GitHubReleaseInfo = {
        tagName: formatVersionTag(json.tag_name),
        name: (json.name || json.tag_name).trim(),
        body: (json.body || '').trim(),
        publishedAt: json.published_at || null,
        htmlUrl: json.html_url || GITHUB_RELEASES_URL,
        source: 'github',
      };
      writeSessionCache(info);
      return info;
    } catch {
      return fallback;
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
      inflightReleasePromise = null;
    }
  })();

  return inflightReleasePromise;
}

export function isBetaNoticeDismissed(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(BETA_DISMISSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setBetaNoticeDismissed(dismissed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (dismissed) {
      window.localStorage.setItem(BETA_DISMISSED_STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(BETA_DISMISSED_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function useGitHubRelease(): {
  release: GitHubReleaseInfo;
  versionTag: string;
  loading: boolean;
} {
  const [release, setRelease] = useState<GitHubReleaseInfo>(
    () => readSessionCache() || buildFallbackReleaseInfo()
  );
  const [loading, setLoading] = useState<boolean>(() => !readSessionCache());

  useEffect(() => {
    let active = true;
    const cached = readSessionCache();
    if (cached) {
      setRelease(cached);
      setLoading(false);
      return;
    }
    fetchLatestGitHubRelease().then((info) => {
      if (!active) return;
      setRelease(info);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    release,
    versionTag: release.tagName,
    loading,
  };
}
