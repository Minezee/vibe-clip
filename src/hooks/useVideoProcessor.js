import { useState } from 'react';
import { extractVideoId, formatTime } from '@/lib/youtube';

export default function useVideoProcessor() {
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [selectedPreset, setSelectedPreset] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [downloadUrl, setDownloadUrl] = useState('');
    const [videoInfo, setVideoInfo] = useState(null);

    const presets = [
        { name: 'TikTok', duration: 60, aspect: '9:16' },
        { name: 'YouTube Shorts', duration: 60, aspect: '9:16' },
        { name: 'Instagram Reel', duration: 90, aspect: '9:16' },
        { name: 'Twitter', duration: 140, aspect: '16:9' },
        { name: 'Custom', duration: null, aspect: 'custom' }
    ];

    const handlePresetSelect = (preset) => {
        setSelectedPreset(preset.name);
        if (preset.duration) {
            setEndTime(formatTime(preset.duration));
            if (!startTime) setStartTime('00:00');
        }
    };

    const handleUrlChange = (url) => {
        setYoutubeUrl(url);
        const videoId = extractVideoId(url);
        if (videoId) {
            setVideoInfo({
                title: 'Sample YouTube Video',
                duration: '10:30',
                thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
            });
        }
    };

    const handleCrop = () => {
        if (!youtubeUrl || !startTime || !endTime) return;
        setIsProcessing(true);
        setProgress(0);
        const interval = setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) {
                    clearInterval(interval);
                    setIsProcessing(false);
                    setDownloadUrl(`https://example.com/download/cropped-video-${Date.now()}.mp4`);
                    return 100;
                }
                return prev + Math.random() * 15;
            });
        }, 500);
    };

    return {
        youtubeUrl, setYoutubeUrl,
        startTime, setStartTime,
        endTime, setEndTime,
        selectedPreset, handlePresetSelect,
        isProcessing, progress,
        downloadUrl, videoInfo,
        handleUrlChange, handleCrop,
        presets
    };
}
