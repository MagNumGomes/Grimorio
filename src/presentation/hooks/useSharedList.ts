import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type { SharedAccess, SharedList } from '../../domain/entities/sharing';
import { cachedSharedList, cacheSharedList, clearSharedCache, readSharedList } from '../../infrastructure/sharing/sharingService';
import { notifyAssignments } from '../../infrastructure/device/assignmentNotifications';

export function useSharedList(access: SharedAccess | null) {
  const [list, setList] = useState<SharedList | null>(null), [error, setError] = useState(''), [online, setOnline] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  useEffect(() => { const listener = AppState.addEventListener('change', state => setForeground(state === 'active')); return () => listener.remove(); }, []);
  const accept = useCallback((next: SharedList) => setList(current => current && current.id === next.id && current.revision > next.revision ? current : next), []);
  useEffect(() => {
    setList(null); setOnline(false); setError('');
  }, [access?.server, access?.shareId, access?.token]);
  useEffect(() => {
    setOnline(false);
    if (!access || !foreground) return;
    let active = true, responded = false, revision: number | undefined; const controller = new AbortController(); let retry: ReturnType<typeof setTimeout> | undefined;
    void cachedSharedList(access).then(cached => { if (active && !responded && cached) accept(cached); }).catch(() => undefined);
    const loop = async () => {
      while (active) {
        try {
          const next = await readSharedList(access, revision, controller.signal); if (!active) return;
          responded = true; revision = next.revision; accept(next); setOnline(true); setError('');
          await cacheSharedList(access, next);
          await notifyAssignments(next);
        } catch (e) {
          if (!active) return;
          setOnline(false); setError(e instanceof Error ? e.message : 'Sem conexão. Os dados exibidos são uma cópia local.');
          if ((e as { status?: number }).status === 403 || (e as { status?: number }).status === 404) { responded = true; setList(null); await clearSharedCache(access).catch(() => undefined); return; }
          await new Promise<void>(resolve => { const finish = () => { if (retry) clearTimeout(retry); controller.signal.removeEventListener('abort', finish); resolve(); }; retry = setTimeout(finish, 3000); controller.signal.addEventListener('abort', finish, { once: true }); });
        }
      }
    };
    void loop(); return () => { active = false; controller.abort(); if (retry) clearTimeout(retry); };
  }, [access?.server, access?.shareId, access?.token, foreground, accept]);
  return { list, accept, error, online };
}
