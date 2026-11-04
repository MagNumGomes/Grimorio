import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, Text, Image, AppState } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import type { Attachment } from '../../domain/entities/capture';
import { attachmentUri, importAttachmentUri, openAttachment, pickAttachments } from '../../infrastructure/attachments/attachmentStorage';
import { validateAttachments } from '../../domain/services/attachmentValidation';
import { Action } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';

export function AttachmentFields({ attachments, onChange, onBusyChange }: { attachments: Attachment[]; onChange: (attachments: Attachment[]) => void; onBusyChange?: (busy: boolean) => void }) {
  const c = useColors(); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY); const state = useAudioRecorderState(recorder);
  const mounted = useRef(true), stopping = useRef(false), latest = useRef(attachments); latest.current = attachments;
  useEffect(() => { onBusyChange?.(busy || state.isRecording); }, [busy, state.isRecording, onBusyChange]);
  const add = (items: Attachment[]) => { const next = [...latest.current, ...items]; const error = validateAttachments(next); if (error) throw new Error(error); onChange(next); };
  const stop = async () => {
    if (stopping.current || !recorder.isRecording) return;
    stopping.current = true; setBusy(true);
    try {
      const duration = Math.max(0.1, recorder.getStatus().durationMillis / 1000); await recorder.stop();
      if (recorder.uri && mounted.current) {
        const web = recorder.uri.startsWith('blob:');
        const mimeType = web ? (await fetch(recorder.uri)).headers.get('content-type')?.split(';')[0] ?? 'audio/webm' : 'audio/mp4';
        const extension = mimeType === 'audio/mp4' ? 'm4a' : mimeType === 'audio/ogg' ? 'ogg' : 'webm';
        try {
          const attachment = await importAttachmentUri(recorder.uri, `Nota de voz ${new Date().toISOString().replace(/[:.]/g, '-')}.${extension}`, mimeType, duration);
          if (mounted.current) add([attachment]);
        } finally { if (web) URL.revokeObjectURL(recorder.uri); }
      }
    } catch (e) { if (mounted.current) setMessage(e instanceof Error ? e.message : 'Falha ao gravar áudio.'); }
    finally { await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined); stopping.current = false; if (mounted.current) setBusy(false); }
  };
  // Stop before useAudioRecorder's passive cleanup releases the native shared object.
  useLayoutEffect(() => { mounted.current = true; return () => { mounted.current = false; if (recorder.isRecording && !stopping.current) void recorder.stop().catch(() => undefined); void setAudioModeAsync({ allowsRecording: false }).catch(() => undefined); }; }, [recorder]);
  useEffect(() => { if (state.isRecording && state.durationMillis >= 120000) void stop(); }, [state.durationMillis]);
  useEffect(() => { const subscription = AppState.addEventListener('change', status => { if (status !== 'active' && recorder.isRecording) void stop(); }); return () => subscription.remove(); }, [recorder]);
  const run = async (operation: () => Promise<void>) => { setBusy(true); setMessage(''); try { await operation(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Não foi possível anexar.'); } finally { if (mounted.current) setBusy(false); } };
  return <View style={{ marginVertical: 16 }}>
    <Text style={{ color: c.ink, fontWeight: '700', fontSize: 17, marginBottom: 8 }}>Anexos e notas de voz</Text>
    <Text style={{ color: c.muted, marginBottom: 8 }}>Imagens, PDF, planilhas e áudio · até 5 MB por arquivo. Gravação limitada a 2 minutos.</Text>
    <Action label="Anexar arquivos" disabled={busy || state.isRecording} onPress={() => void run(async () => { const items = await pickAttachments(); if (mounted.current) add(items); })} />
    <Action label={state.isRecording ? `Parar e anexar gravação · ${Math.floor(state.durationMillis / 1000)}s` : 'Gravar nota de voz'} disabled={busy} onPress={() => state.isRecording ? void stop() : void run(async () => {
      if (!(await AudioModule.requestRecordingPermissionsAsync()).granted) throw new Error('Permita o acesso ao microfone para gravar.');
      if (!mounted.current) return;
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true }); await recorder.prepareToRecordAsync();
      if (mounted.current) recorder.record();
    })} />
    {!!message && <Text accessibilityRole="alert" style={{ color: c.crimson }}>{message}</Text>}
    {attachments.map(a => <View key={a.id} style={{ marginVertical: 6 }}><AttachmentItem attachment={a} /><Action label={`Remover ${a.name}`} disabled={busy || state.isRecording} onPress={() => onChange(attachments.filter(item => item.id !== a.id))} /></View>)}
  </View>;
}
export function AttachmentItem({ attachment }: { attachment: Attachment }) {
  const c = useColors(); const [source, setSource] = useState<string>(); const [error, setError] = useState(''); const [preview, setPreview] = useState(false);
  useEffect(() => { if (!preview) return; let active = true; let release: (() => void) | undefined;
    void attachmentUri(attachment).then(result => { if (!active) result.release(); else { release = result.release; setSource(result.uri); } }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; release?.(); setSource(undefined); };
  }, [attachment.id, preview]);
  return <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 8, padding: 10 }}>
    <Text style={{ color: c.ink }}>{attachment.name} · {(attachment.size / 1024).toFixed(0)} KB{attachment.durationSeconds ? ` · ${Math.round(attachment.durationSeconds)}s` : ''}</Text>
    {(attachment.kind === 'image' || attachment.kind === 'audio') && <Action label={preview ? 'Fechar prévia' : 'Visualizar / ouvir'} onPress={() => { setError(''); setPreview(!preview); }} />}
    {source && attachment.kind === 'image' && <Image accessibilityLabel={attachment.name} source={{ uri: source }} resizeMode="contain" style={{ width: '100%', height: 200 }} />}
    {source && attachment.kind === 'audio' && <VoicePlayback uri={source} />}
    <Action label="Abrir / baixar arquivo" onPress={() => { setError(''); void openAttachment(attachment).catch(e => setError(e.message)); }} />
    {!!error && <Text accessibilityRole="alert" style={{ color: c.crimson }}>{error}</Text>}
  </View>;
}
function VoicePlayback({ uri }: { uri: string }) { const player = useAudioPlayer(uri); const status = useAudioPlayerStatus(player);
  return <Action label={status.playing ? 'Pausar áudio' : 'Reproduzir áudio'} onPress={() => { if (status.playing) player.pause(); else void (async () => { if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration)) await player.seekTo(0); player.play(); })(); }} />;
}
