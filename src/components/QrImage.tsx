"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrImageProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
  onGenerated?: (dataUrl: string) => void;
}

export function QrImage({
  value,
  size = 240,
  className = "",
  alt = "QR Code",
  onGenerated,
}: QrImageProps) {
  const [src, setSrc] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: { dark: "#111827", light: "#ffffff" },
    })
      .then((url) => {
        if (!active) return;
        setSrc(url);
        onGenerated?.(url);
      })
      .catch(() => {
        if (active) setSrc("");
      });
    return () => {
      active = false;
    };
  }, [value, size, onGenerated]);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl bg-stone-100 text-xs text-stone-400 ${className}`}
        style={{ width: size, height: size }}
      >
        Generating QR...
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={`rounded-xl bg-white ${className}`}
    />
  );
}
