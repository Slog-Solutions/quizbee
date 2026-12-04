import React, { useEffect, useState } from 'react';
import { getAuthToken } from '../../utils/api';

interface SecureMediaProps {
  src: string;
  alt?: string;
  className?: string;
  kind?: 'image' | 'audio' | 'video';
}

export const SecureMedia: React.FC<SecureMediaProps> = ({
  src,
  alt = 'Question media',
  className = '',
  kind,
}) => {
  const isProtectedUpload = src.startsWith('/api/uploads/');
  const [resolvedUrl, setResolvedUrl] = useState<string>(isProtectedUpload ? '' : src);

  useEffect(() => {
    if (!isProtectedUpload) {
      setResolvedUrl(src);
      return;
    }
    let objectUrl = '';
    let cancelled = false;
    const token = getAuthToken();
    fetch(src, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!cancelled && blob) {
          objectUrl = URL.createObjectURL(blob);
          setResolvedUrl(objectUrl);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, isProtectedUpload]);

  if (!resolvedUrl) return null;

  const isVideo = kind === 'video' || /\.(mp4|webm)$/i.test(src);
  const isAudio = kind === 'audio' || /\.(mp3|wav|ogg)$/i.test(src);

  if (isVideo) return <video src={resolvedUrl} controls className={className} />;
  if (isAudio) return <audio src={resolvedUrl} controls className={className} />;
  return <img src={resolvedUrl} alt={alt} className={className} />;
};
