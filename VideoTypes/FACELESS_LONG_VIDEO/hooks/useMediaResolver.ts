import React from 'react';
import {
  isValidMediaUrl,
  isVideoMedia as isVideoFile,
  safeResolveMediaSrc,
} from '../../utils/safeMedia';
import { isAudioFile } from '../helpers/mediaResolver';
import {
  resolveCanonicalMediaConfig,
  type FacelessLongVideoProps,
} from '../config/videoConfig';

function resolveValid16x9Src(raw?: string): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean || clean === 'none' || /^\s*blob:/i.test(clean)) return '';
  if (!isValidMediaUrl(clean)) return '';
  return safeResolveMediaSrc(clean, '16:9');
}

export function useMediaResolver(props: FacelessLongVideoProps) {
  const {
    subjectCutoutSrc = '',
    enable3DTextBehindSubject = false,
    customBgUrl = '',
    brollUrls = [],
  } = props;

  const { media: canonicalMedia, backgroundMusic: canonicalMusic } = React.useMemo(
    () => resolveCanonicalMediaConfig(props),
    [
      props.media,
      props.backgroundMusic,
      props.mediaSrc,
      props.mediaUrl,
      props.mediaType,
      props.audioSrc,
      props.audioUrl,
      props.mediaTrimStartSeconds,
      props.sourceDurationSeconds,
      props.hasSourceAudio,
      props.musicUrl,
      props.musicSrc,
      props.bgmUrl,
      props.bgmVolume,
      props.musicVolume,
      (props as any).bgmEnabled,
      (props as any).musicEnabled,
    ]
  );

  const resolvedMedia = React.useMemo(() => {
    const rawVideo =
      canonicalMedia.type === 'video' && canonicalMedia.url && !isAudioFile(canonicalMedia.url)
        ? canonicalMedia.url
        : '';
    const rawAudio =
      canonicalMedia.type === 'audio' && canonicalMedia.url
        ? canonicalMedia.url
        : props.audioSrc || props.audioUrl || '';

    const resolvedMediaSrc = resolveValid16x9Src(rawVideo);
    const resolvedAudioSrc = resolveValid16x9Src(rawAudio);
    const resolvedCutoutSrc = resolveValid16x9Src(subjectCutoutSrc);

    const hasBackgroundVideo = Boolean(resolvedMediaSrc && isVideoFile(rawVideo));
    const hasSubjectCutout = Boolean(
      enable3DTextBehindSubject && resolvedCutoutSrc && isVideoFile(subjectCutoutSrc)
    );

    const resolvedCustomBgUrl = resolveValid16x9Src(customBgUrl);
    const hasCustomBgImage = Boolean(resolvedCustomBgUrl) && !hasBackgroundVideo;

    const isMusicEnabled = canonicalMusic.enabled !== false;
    const resolvedMusicSrc = isMusicEnabled ? resolveValid16x9Src(canonicalMusic.url) : '';

    return {
      resolvedMediaSrc,
      resolvedAudioSrc,
      resolvedCutoutSrc,
      hasBackgroundVideo,
      hasSubjectCutout,
      resolvedCustomBgUrl,
      hasCustomBgImage,
      isMusicEnabled,
      resolvedMusicSrc,
    };
  }, [
    canonicalMedia,
    canonicalMusic,
    props.audioSrc,
    props.audioUrl,
    subjectCutoutSrc,
    enable3DTextBehindSubject,
    customBgUrl,
  ]);

  const allBrollList = React.useMemo(() => {
    if (!brollUrls) return [];
    const list = Array.isArray(brollUrls)
      ? brollUrls
      : typeof brollUrls === 'object'
        ? Object.values(brollUrls)
        : [];
    return list.filter((u): u is string => typeof u === 'string' && isValidMediaUrl(u));
  }, [brollUrls]);

  return {
    canonicalMedia,
    canonicalMusic,
    ...resolvedMedia,
    allBrollList,
  };
}
