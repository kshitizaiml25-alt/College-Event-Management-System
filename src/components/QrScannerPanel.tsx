"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, Upload, QrCode, Smartphone, Info } from "lucide-react";

interface QrScannerPanelProps {
  onScan: (decodedRaw: string) => void;
}

export default function QrScannerPanel({ onScan }: QrScannerPanelProps) {
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [imageError, setImageError] = useState("");
  const [insecureOrigin, setInsecureOrigin] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);

  function stopCamera() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOn(false);
  }

  useEffect(() => {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setInsecureOrigin(true);
    }
    return () => stopCamera();
  }, []);

  async function startCamera() {
    setCameraError("");
    setImageError("");
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setCameraError(
        "Live webcam stream requires HTTPS on mobile/LAN IPs. Tap 'Take QR Photo (Phone Camera)' right next to it, or start with `npm run dev:https`."
      );
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Camera API is unavailable in this browser. Use 'Take QR Photo' or upload a QR image below.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraOn(true);

      // Attach stream after render
      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});

        timerRef.current = window.setInterval(() => {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (!video || !canvas || video.readyState < 2) return;

          const w = video.videoWidth;
          const h = video.videoHeight;
          if (!w || !h) return;

          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) return;

          ctx.drawImage(video, 0, 0, w, h);
          const imageData = ctx.getImageData(0, 0, w, h);
          const decoded = jsQR(imageData.data, w, h, { inversionAttempts: "dontInvert" });

          if (decoded && decoded.data) {
            stopCamera();
            onScan(decoded.data);
          }
        }, 220);
      }, 60);
    } catch {
      setCameraError("Camera permission denied or no webcam found. You can scan a downloaded QR PNG image instead.");
      stopCamera();
    }
  }

  function handleQrImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setImageError("");
    setCameraError("");
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          setImageError("Unable to read image canvas.");
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const decoded = jsQR(imgData.data, w, h, { inversionAttempts: "attemptBoth" });
        if (decoded && decoded.data) {
          onScan(decoded.data);
        } else {
          setImageError("No valid QR Code found in that image. Make sure the QR code is clear and uncropped.");
        }
      };
      img.onerror = () => setImageError("Failed to load image file.");
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualInput.trim()) return;
    onScan(manualInput.trim());
    setManualInput("");
  }

  return (
    <div
      style={{
        padding: "16px",
        borderRadius: "14px",
        background: "var(--surface-alt)",
        border: "1px solid var(--border-subtle)",
        marginBottom: "16px",
      }}
    >
      {/* Action Controls Row */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center", marginBottom: "12px" }}>
        {!cameraOn ? (
          <button
            type="button"
            onClick={startCamera}
            className="primary-btn"
            style={{ padding: "9px 16px", fontSize: "13px" }}
          >
            <Camera size={15} /> Scan with Camera
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 16px",
              borderRadius: "10px",
              border: "none",
              background: "#ef4444",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            <CameraOff size={15} /> Stop Camera
          </button>
        )}

        <button
          type="button"
          onClick={() => mobileCameraInputRef.current?.click()}
          className="outline-btn"
          style={{ padding: "9px 15px", fontSize: "13px" }}
          title="Works on phone cameras even over local HTTP Wi-Fi"
        >
          <Smartphone size={14} /> Take QR Photo (Phone Camera)
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="outline-btn"
          style={{ padding: "9px 15px", fontSize: "13px" }}
        >
          <Upload size={14} /> Scan QR Image File (.png / .jpg)
        </button>

        <input
          ref={mobileCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleQrImageUpload}
          style={{ display: "none" }}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleQrImageUpload}
          style={{ display: "none" }}
        />
      </div>

      {insecureOrigin && (
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
            padding: "9px 12px",
            marginBottom: "12px",
            borderRadius: "10px",
            background: "rgba(14, 165, 233, 0.1)",
            border: "1px solid rgba(14, 165, 233, 0.3)",
            color: "#0284c7",
            fontSize: "12px",
          }}
        >
          <Info size={14} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>
            Viewing over non-HTTPS LAN URL: browsers block live video streams without HTTPS. Use{" "}
            <strong>Take QR Photo (Phone Camera)</strong> above, or run <code>npm run dev:https</code> / HTTPS tunnel for live stream.
          </span>
        </div>
      )}

      {/* Live Camera Viewfinder */}
      {cameraOn && (
        <div
          style={{
            marginBottom: "12px",
            borderRadius: "12px",
            overflow: "hidden",
            border: "2px solid var(--primary)",
            background: "#000",
            maxWidth: "360px",
            position: "relative",
          }}
        >
          <video ref={videoRef} playsInline muted style={{ width: "100%", display: "block" }} />
          <canvas ref={canvasRef} style={{ display: "none" }} />
          <div
            style={{
              position: "absolute",
              bottom: "8px",
              left: "8px",
              right: "8px",
              background: "rgba(15, 23, 42, 0.78)",
              color: "#fff",
              fontSize: "11px",
              fontWeight: 700,
              padding: "5px 10px",
              borderRadius: "8px",
              textAlign: "center",
            }}
          >
            Point student&apos;s QR Code at camera to verify automatically…
          </div>
        </div>
      )}

      {cameraError && (
        <p style={{ margin: "0 0 10px", fontSize: "12px", color: "#d97706", fontWeight: 600 }}>{cameraError}</p>
      )}
      {imageError && (
        <p style={{ margin: "0 0 10px", fontSize: "12px", color: "#ef4444", fontWeight: 600 }}>{imageError}</p>
      )}

      {/* Hardware Scanner / Code Entry */}
      <form onSubmit={handleManualSubmit} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: "230px" }}>
          <QrCode size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--primary)" }} />
          <input
            className="input-field mono"
            placeholder="Hardware scanner / paste scanned QR data or code (CMRIT26-...)"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            style={{ paddingLeft: "38px" }}
          />
        </div>
        <button type="submit" className="primary-btn" style={{ padding: "10px 18px", fontSize: "13px" }}>
          Verify Scanned QR
        </button>
      </form>
    </div>
  );
}
