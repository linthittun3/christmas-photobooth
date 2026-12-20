"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus =
  | "idle"
  | "requesting"
  | "ready"
  | "denied"
  | "unavailable"
  | "busy"
  | "unsupported"
  | "error";

export interface CameraErrorInfo {
  code: CameraStatus;
  title: string;
  message: string;
}

export interface StartCameraOptions {
  deviceId?: string;
  facingMode?: "user" | "environment";
}

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  error: CameraErrorInfo | null;
  devices: MediaDeviceInfo[];
  activeDeviceId: string | null;
  canSwitch: boolean;
  isMirrored: boolean;
  start: (options?: StartCameraOptions) => Promise<void>;
  stop: () => void;
  retry: () => Promise<void>;
  switchCamera: () => Promise<void>;
  /** Callback ref for the <video> element; attaches the live stream whenever it mounts. */
  attachVideo: (node: HTMLVideoElement | null) => void;
}

function mapCameraError(raw: unknown): CameraErrorInfo {
  const name =
    raw && typeof raw === "object" && "name" in raw ? String((raw as { name?: string }).name ?? "") : "";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return {
        code: "denied",
        title: "The camera is feeling a little shy",
        message:
          "Camera access wasn't allowed. Allow it in your browser's site settings (look for the camera icon near the address bar), then tap “Try again”.",
      };
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return {
        code: "unavailable",
        title: "We couldn't find a camera",
        message:
          "Connect a camera or open this on your phone, then tap “Try again”. Our photobooth needs a camera to work its magic.",
      };
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return {
        code: "busy",
        title: "The camera is busy right now",
        message:
          "Another app or browser tab might be using it. Close that app, then tap “Try again”.",
      };
    default:
      return {
        code: "error",
        title: "The camera lost its sparkle",
        message:
          "Something got in the way of opening the camera. Check your connection and permissions, then give it another try.",
      };
  }
}

function guessFacing(label: string): "user" | "environment" {
  return /back|rear|environment|world/i.test(label) ? "environment" : "user";
}

/**
 * Owns the MediaStream lifecycle for the photobooth: requests permission,
 * attaches the live preview, lists cameras, switches lenses, and always
 * releases every track when the studio closes.
 */
export function useCamera(active: boolean): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef(0);
  const activeRef = useRef(active);
  const facingRef = useRef<"user" | "environment">("user");
  const switchingRef = useRef(false);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<CameraErrorInfo | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [isMirrored, setIsMirrored] = useState(true);

  const releaseStream = useCallback(() => {
    const current = streamRef.current;
    if (current) {
      current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Track may already be ended.
        }
      });
    }
    streamRef.current = null;
    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        // Ignore pause errors from detached elements.
      }
      video.srcObject = null;
    }
    setStream(null);
  }, []);

  const start = useCallback(
    async (options?: StartCameraOptions) => {
      const requestId = ++requestIdRef.current;
      const expectedFacing = options?.facingMode ?? facingRef.current;

      releaseStream();
      setError(null);

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setStatus("unsupported");
        setError({
          code: "unsupported",
          title: "This browser can't open the camera",
          message:
            "Try a recent version of Chrome, Safari, Edge or Firefox. The photobooth also needs a secure connection (https or localhost) to use your camera.",
        });
        return;
      }

      setStatus("requesting");

      const buildConstraints = (relaxed: boolean): MediaStreamConstraints => {
        if (relaxed) {
          if (options?.deviceId) {
            return { video: { deviceId: { ideal: options.deviceId } }, audio: false };
          }
          return { video: { facingMode: { ideal: expectedFacing } }, audio: false };
        }
        const video: MediaTrackConstraints = {
          width: { ideal: 1920 },
          height: { ideal: 1440 },
          aspectRatio: { ideal: 4 / 3 },
        };
        if (options?.deviceId) {
          video.deviceId = { exact: options.deviceId };
        } else {
          video.facingMode = { ideal: expectedFacing };
        }
        return { video, audio: false };
      };

      try {
        let mediaStream: MediaStream;
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia(buildConstraints(false));
        } catch (firstError) {
          const name =
            firstError && typeof firstError === "object" && "name" in firstError
              ? String((firstError as { name?: string }).name)
              : "";
          const isConstraintIssue = [
            "OverconstrainedError",
            "ConstraintNotSatisfiedError",
            "NotFoundError",
            "DevicesNotFoundError",
          ].includes(name);
          if (!isConstraintIssue) throw firstError;
          mediaStream = await navigator.mediaDevices.getUserMedia(buildConstraints(true));
        }

        // A newer request started, or the studio was closed while waiting.
        if (requestId !== requestIdRef.current || !activeRef.current) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = mediaStream;
        setStream(mediaStream);

        const track = mediaStream.getVideoTracks()[0];
        const settings = track?.getSettings?.() ?? {};
        const actualFacing =
          settings.facingMode === "environment" || settings.facingMode === "user"
            ? settings.facingMode
            : expectedFacing;
        facingRef.current = actualFacing;
        setIsMirrored(actualFacing !== "environment");

        // Enumerate cameras now that permission has been granted (labels are available).
        try {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          if (requestId === requestIdRef.current) {
            const cameras = allDevices.filter((device) => device.kind === "videoinput");
            setDevices(cameras);
            const currentId =
              settings.deviceId ??
              cameras.find((camera) => camera.label && camera.label === track?.label)?.deviceId ??
              cameras[0]?.deviceId ??
              null;
            setActiveDeviceId(currentId);
          }
        } catch {
          if (requestId === requestIdRef.current) {
            setDevices([]);
            setActiveDeviceId(settings.deviceId ?? null);
          }
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = mediaStream;
          try {
            await video.play();
          } catch {
            // Autoplay may wait for metadata; the `stream` effect retries play().
          }
        }

        if (requestId === requestIdRef.current) {
          setStatus("ready");
        }
      } catch (rawError) {
        if (requestId !== requestIdRef.current) return;
        releaseStream();
        const info = mapCameraError(rawError);
        setError(info);
        setStatus(info.code);
      }
    },
    [releaseStream],
  );

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    releaseStream();
    setStatus("idle");
    setError(null);
  }, [releaseStream]);

  const retry = useCallback(async () => {
    await start({ facingMode: facingRef.current });
  }, [start]);

  const switchCamera = useCallback(async () => {
    if (switchingRef.current) return;
    switchingRef.current = true;
    try {
      if (devices.length > 1) {
        const currentIndex = Math.max(
          0,
          devices.findIndex((device) => device.deviceId === activeDeviceId),
        );
        const next = devices[(currentIndex + 1) % devices.length];
        const facing = guessFacing(next.label);
        await start({ deviceId: next.deviceId || undefined, facingMode: facing });
      } else {
        const nextFacing = facingRef.current === "user" ? "environment" : "user";
        await start({ facingMode: nextFacing });
      }
    } finally {
      switchingRef.current = false;
    }
  }, [activeDeviceId, devices, start]);

  const attachVideo = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (!node) return;
    const current = streamRef.current;
    if (!current) return;
    if (node.srcObject !== current) node.srcObject = current;
    const playPromise = node.play();
    if (playPromise) void playPromise.catch(() => undefined);
  }, []);

  // Attach the stream whenever both the stream and the <video> element exist.
  useEffect(() => {
    if (stream) attachVideo(videoRef.current);
  }, [stream, status, attachVideo]);

  // Start when the studio needs the camera, and clean up when it doesn't.
  useEffect(() => {
    activeRef.current = active;
    if (active) {
      void start();
    } else {
      requestIdRef.current += 1;
      releaseStream();
      setStatus("idle");
      setError(null);
      setDevices([]);
      setActiveDeviceId(null);
    }
    return () => {
      // Only tear down if this effect instance is going away while still active.
      activeRef.current = false;
      requestIdRef.current += 1;
      releaseStream();
    };
  }, [active, releaseStream, start]);

  return {
    videoRef,
    status,
    error,
    devices,
    activeDeviceId,
    canSwitch: devices.length > 1,
    isMirrored,
    start,
    stop,
    retry,
    switchCamera,
    attachVideo,
  };
}
