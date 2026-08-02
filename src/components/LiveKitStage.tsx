import { useEffect, useRef, useState } from "react";
import {
  Room,
  RoomEvent,
  Track,
  createLocalTracks,
  type RemoteTrack,
  type LocalTrack,
} from "livekit-client";
import { Loader2, VideoOff, Users } from "lucide-react";
import { getLiveKitToken } from "../lib/livekit";

// مرحلة فيديو LiveKit حقيقية:
//  - role='host'   : ينشر كاميرا/صوت المستخدم إلى الغرفة
//  - role='viewer' : يشترك ويعرض فيديو المضيف القادم من جهاز آخر
export default function LiveKitStage({
  room,
  identity,
  name,
  role,
  className = "",
  onParticipants,
}: {
  room: string;
  identity: string;
  name?: string;
  role: "host" | "viewer";
  className?: string;
  onParticipants?: (count: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const roomRef = useRef<Room | null>(null);
  const [status, setStatus] = useState<"connecting" | "live" | "waiting" | "error">(
    "connecting"
  );
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    const lkRoom = new Room({ adaptiveStream: true, dynacast: true });
    roomRef.current = lkRoom;

    function attachVideo(track: RemoteTrack | LocalTrack) {
      if (track.kind === Track.Kind.Video && videoRef.current) {
        track.attach(videoRef.current);
        if (!cancelled) setStatus("live");
      }
      if (track.kind === Track.Kind.Audio && audioRef.current) {
        track.attach(audioRef.current);
      }
    }

    lkRoom
      .on(RoomEvent.TrackSubscribed, (track) => attachVideo(track))
      .on(RoomEvent.TrackUnsubscribed, (track) => track.detach())
      .on(RoomEvent.ParticipantConnected, () =>
        onParticipants?.(lkRoom.numParticipants)
      )
      .on(RoomEvent.ParticipantDisconnected, () =>
        onParticipants?.(lkRoom.numParticipants)
      )
      .on(RoomEvent.Disconnected, () => {
        if (!cancelled) setStatus("waiting");
      });

    (async () => {
      try {
        const { token, url } = await getLiveKitToken({ room, identity, name, role });
        if (cancelled) return;
        await lkRoom.connect(url, token);
        onParticipants?.(lkRoom.numParticipants);

        if (role === "host") {
          // نشر الكاميرا والميكروفون الحقيقيين
          const tracks = await createLocalTracks({ audio: true, video: true });
          for (const t of tracks) {
            await lkRoom.localParticipant.publishTrack(t);
            if (t.kind === Track.Kind.Video && videoRef.current) {
              t.attach(videoRef.current);
            }
          }
          if (!cancelled) setStatus("live");
        } else {
          // مشاهد: إن لم يوجد فيديو بعد، ننتظر ظهور المضيف
          if (!cancelled) setStatus("waiting");
          // إرفاق أي مسارات منشورة مسبقاً
          lkRoom.remoteParticipants.forEach((p) => {
            p.trackPublications.forEach((pub) => {
              if (pub.track) attachVideo(pub.track);
            });
          });
        }
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "خطأ في الاتصال");
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      lkRoom.disconnect();
      roomRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, identity, role]);

  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={role === "host"}
        className="h-full w-full object-cover"
      />
      <audio ref={audioRef} autoPlay />

      {status === "connecting" && (
        <Overlay>
          <Loader2 className="animate-spin text-rose" size={30} />
          <span>جارٍ الاتصال بالبث الحقيقي…</span>
        </Overlay>
      )}
      {status === "waiting" && role === "viewer" && (
        <Overlay>
          <Users className="text-cyan" size={30} />
          <span>بانتظار بدء المضيف للكاميرا…</span>
        </Overlay>
      )}
      {status === "error" && (
        <Overlay>
          <VideoOff className="text-rose2" size={30} />
          <span>{error}</span>
        </Overlay>
      )}
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-ink2/80 to-ink/90 px-6 text-center text-sm font-bold text-white/80">
      {children}
    </div>
  );
}
