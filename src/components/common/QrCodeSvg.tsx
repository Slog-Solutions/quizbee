import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  label?: string;
  fgColor?: string;
  bgColor?: string;
  className?: string;
}

/**
 * Generates an ISO/IEC 18004 scannable QR code SVG directly from `value` using `qrcode`.
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  label,
  fgColor = '#21151E',
  bgColor = '#FFFFFF',
  className = 'w-48 h-48',
}) => {
  const qr = useMemo(() => {
    const clean = (value || '').trim();
    if (!clean) return null;
    try {
      const symbol = QRCode.create(clean, { errorCorrectionLevel: 'M' });
      const { size } = symbol.modules;
      const margin = 2;
      const commands: string[] = [];

      for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
          if (symbol.modules.get(row, col)) {
            commands.push(`M${col + margin},${row + margin}h1v1h-1z`);
          }
        }
      }

      return {
        viewBoxSize: size + margin * 2,
        pathData: commands.join(''),
      };
    } catch {
      return null;
    }
  }, [value]);

  if (!qr) {
    return (
      <div
        role="img"
        aria-label={label || 'QR code unavailable'}
        className={`flex items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-500 ${className}`}
      >
        QR unavailable
      </div>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label || `QR code for ${value}`}
      className={className}
    >
      <rect width={qr.viewBoxSize} height={qr.viewBoxSize} fill={bgColor} />
      <path d={qr.pathData} fill={fgColor} />
    </svg>
  );
};

/**
 * Downloads a high-resolution PNG QR code image for the given text/URL.
 */
export const downloadQrPng = async (value: string, filename = 'quizbee-join-qr.png') => {
  const clean = (value || '').trim();
  if (!clean) return;
  const dataUrl = await QRCode.toDataURL(clean, {
    width: 640,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#21151E',
      light: '#FFFFFF',
    },
  });
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
