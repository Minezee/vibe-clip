// pages/index.js
import { useState } from 'react';
import Head from 'next/head';
import {
  Play,
  Scissors,
  Download,
  Sparkles,
  Clock,
  Video,
  TrendingUp,
  Zap,
  Film,
  Music
} from 'lucide-react';

export default function Home() {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [videoInfo, setVideoInfo] = useState(null);

  const presets = [
    { name: 'TikTok', duration: 60, aspect: '9:16', icon: Music, color: 'from-pink-500 to-red-500' },
    { name: 'YouTube Shorts', duration: 60, aspect: '9:16', icon: Video, color: 'from-red-500 to-yellow-500' },
    { name: 'Instagram Reel', duration: 90, aspect: '9:16', icon: Film, color: 'from-purple-500 to-pink-500' },
    { name: 'Twitter', duration: 140, aspect: '16:9', icon: Zap, color: 'from-blue-500 to-cyan-500' },
    { name: 'Custom', duration: null, aspect: 'custom', icon: Scissors, color: 'from-gray-500 to-slate-500' }
  ];

  const handlePresetSelect = (preset) => {
    setSelectedPreset(preset.name);
    if (preset.duration) {
      setEndTime(formatTime(preset.duration));
      if (!startTime) setStartTime('00:00');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const extractVideoId = (url) => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const handleUrlChange = (url) => {
    setYoutubeUrl(url);
    const videoId = extractVideoId(url);
    if (videoId) {
      setVideoInfo({
        title: 'Sample YouTube Video - How to Create Viral Content',
        duration: '10:30',
        thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
      });
    }
  };

  const handleCrop = async () => {
    if (!youtubeUrl || !startTime || !endTime) {
      console.log("Missing parameters");
      return;
    }

    setIsProcessing(true);
    setProgress(10);

    try {
      const res = await fetch("/api/crop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: youtubeUrl,
          startTime,
          endTime,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.log(errorData);
      }

      setProgress(70);

      // Check if response is JSON (error) or binary (video file)
      const contentType = res.headers.get("content-type");

      if (contentType && contentType.includes("application/json")) {
        // It's an error response with JSON
        const data = await res.json();
        if (data.downloadUrl) {
          // Alternative flow: API returns download URL instead of direct file
          setDownloadUrl(data.downloadUrl);
        } else {
          throw new Error(data.error || "Unexpected response format");
        }
      } else {
        // It's a binary video file
        setProgress(90);

        const blob = await res.blob();

        if (blob.size === 0) {
          throw new Error("File kosong atau corrupt");
        }

        // Create blob URL for download
        const videoUrl = URL.createObjectURL(blob);
        setDownloadUrl(videoUrl);

        // Optional: Auto download
        const filename = `cropped_video_${Date.now()}.mp4`;
        const a = document.createElement('a');
        a.href = videoUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        // Clean up blob URL after some time
        setTimeout(() => {
          URL.revokeObjectURL(videoUrl);
        }, 60000); // Clean up after 1 minute
      }

      setProgress(100);
      console.log("Video berhasil diproses!");

    } catch (err) {
      console.error("Error:", err);

      // Set error message for UI
      setError(err.message || "Terjadi kesalahan saat memproses video");

      // Optional: Show alert for immediate feedback
      alert(`Error: ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  return (
    <>
      <Head>
        <title>Flow - Bikin Konten Viral dari YouTube dalam Detik! 🔥</title>
        <meta name="description" content="Crop video YouTube jadi konten viral TikTok, Instagram Reels & YouTube Shorts! Gratis, cepat, mudah. Download HD dengan audio. Perfect untuk Gen Z content creators!" />
        <meta name="keywords" content="crop video youtube, tiktok viral, youtube shorts, instagram reels, video editor online, content creator tools, viral content, flow" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />

        <meta property="og:title" content="Flow - Bikin Konten Viral dari YouTube! 🚀" />
        <meta property="og:description" content="Tool gratis untuk crop video YouTube jadi konten TikTok & Instagram Reels yang viral!" />
        <meta property="og:type" content="website" />

        <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet" />
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-yellow-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
          <div className="absolute top-40 left-40 w-60 h-60 bg-green-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse" style={{ animationDelay: '4s' }}></div>
        </div>

        <div className="relative z-10">
          {/* Header */}
          <header className="container mx-auto px-6 py-8">
            <div className="text-center">
              <div className="inline-flex items-center gap-3 bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg px-6 py-3 rounded-full text-white mb-8">
                <Sparkles className="w-5 h-5 text-yellow-400" />
                <span className="text-sm font-semibold tracking-wide">Viral Content Creator Tool</span>
              </div>

              <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-purple-400 to-cyan-400 mb-8 leading-tight">
                Flow
              </h1>

              <p className="text-xl md:text-3xl text-white text-opacity-90 mb-6 max-w-4xl mx-auto leading-relaxed font-light">
                Bikin konten TikTok & Instagram Reels yang viral dari video YouTube
                <span className="font-bold text-pink-400"> dalam hitungan detik! 🚀</span>
              </p>

              <p className="text-lg text-white text-opacity-75 mb-12 max-w-2xl mx-auto">
                Gratis, cepat, dan mudah banget untuk semua content creator!
              </p>

              {/* Feature Badges */}
              <div className="flex flex-wrap justify-center gap-4 mb-12">
                <div className="flex items-center gap-2 bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg px-5 py-3 rounded-full text-white border border-white border-opacity-20">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  <span className="text-sm font-medium">Bikin Konten Viral</span>
                </div>
                <div className="flex items-center gap-2 bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg px-5 py-3 rounded-full text-white border border-white border-opacity-20">
                  <Video className="w-5 h-5 text-blue-400" />
                  <span className="text-sm font-medium">HD Quality + Audio</span>
                </div>
                <div className="flex items-center gap-2 bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg px-5 py-3 rounded-full text-white border border-white border-opacity-20">
                  <Clock className="w-5 h-5 text-yellow-400" />
                  <span className="text-sm font-medium">Proses Super Cepat</span>
                </div>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="container mx-auto px-6 pb-20">
            <div className="max-w-5xl mx-auto">
              {/* Main Card */}
              <div className="bg-white bg-opacity-95 backdrop-filter backdrop-blur-xl rounded-3xl shadow-2xl p-8 md:p-12 border border-white border-opacity-20">

                {/* Step 1: YouTube URL */}
                <div className="mb-10">
                  <label className="flex items-center gap-3 text-xl font-bold text-gray-800 mb-6">
                    <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                      <Play className="w-4 h-4 text-white" />
                    </div>
                    1. Paste URL YouTube Video
                  </label>
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => handleUrlChange(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                    className="w-full px-6 py-5 bg-gray-50 border-2 border-gray-200 rounded-2xl text-gray-800 placeholder-gray-400 focus:border-purple-500 focus:ring-4 focus:ring-purple-500 focus:ring-opacity-20 focus:outline-none transition-all duration-300 text-lg font-medium"
                  />
                  {videoInfo && (
                    <div className="mt-6 p-6 bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl border-2 border-purple-200">
                      <div className="flex items-center gap-6">
                        <img
                          src={videoInfo.thumbnail}
                          alt="Thumbnail"
                          className="w-28 h-16 object-cover rounded-xl shadow-md"
                          onError={(e) => {
                            e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTEyIiBoZWlnaHQ9IjY0IiB2aWV3Qm94PSIwIDAgMTEyIDY0IiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8cmVjdCB3aWR0aD0iMTEyIiBoZWlnaHQ9IjY0IiBmaWxsPSIjRUYzRjNGIi8+CjxwYXRoIGQ9Ik00NiA0NEw2MCAzNkw0NiAyOFY0NFoiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPgo=';
                          }}
                        />
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-800 text-lg mb-1">{videoInfo.title}</h3>
                          <p className="text-gray-600 flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            Duration: {videoInfo.duration}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 2: Preset Selection */}
                <div className="mb-10">
                  <label className="flex items-center gap-3 text-xl font-bold text-gray-800 mb-6">
                    <div className="w-8 h-8 bg-pink-500 rounded-full flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    2. Pilih Format Konten
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {presets.map((preset) => {
                      const IconComponent = preset.icon;
                      return (
                        <button
                          key={preset.name}
                          onClick={() => handlePresetSelect(preset)}
                          className={`group p-6 rounded-2xl border-2 transition-all duration-300 hover:scale-105 hover:shadow-lg ${selectedPreset === preset.name
                            ? `border-purple-500 bg-gradient-to-br ${preset.color} text-white shadow-xl`
                            : 'border-gray-200 bg-white text-gray-700 hover:border-purple-300 hover:bg-gray-50'
                            }`}
                        >
                          <div className="mb-4">
                            <IconComponent className={`w-8 h-8 mx-auto ${selectedPreset === preset.name ? 'text-white' : 'text-gray-600 group-hover:text-purple-500'}`} />
                          </div>
                          <div className="font-bold text-sm mb-1">{preset.name}</div>
                          {preset.duration && (
                            <div className={`text-xs ${selectedPreset === preset.name ? 'text-white text-opacity-80' : 'text-gray-500'}`}>
                              {preset.duration}s • {preset.aspect}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 3: Time Selection */}
                <div className="mb-10">
                  <label className="flex items-center gap-3 text-xl font-bold text-gray-800 mb-6">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                      <Scissors className="w-4 h-4 text-white" />
                    </div>
                    3. Tentukan Waktu Crop
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-600 mb-3">Waktu Mulai</label>
                      <input
                        type="text"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        placeholder="00:00"
                        className="w-full px-5 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-800 font-mono text-lg focus:border-blue-500 focus:ring-4 focus:ring-blue-500 focus:ring-opacity-20 focus:outline-none transition-all duration-300"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-600 mb-3">Waktu Selesai</label>
                      <input
                        type="text"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        placeholder="01:00"
                        className="w-full px-5 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-800 font-mono text-lg focus:border-blue-500 focus:ring-4 focus:ring-blue-500 focus:ring-opacity-20 focus:outline-none transition-all duration-300"
                      />
                    </div>
                  </div>
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                    <p className="text-sm text-blue-700 flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Format waktu: MM:SS (contoh: 01:30 untuk 1 menit 30 detik)
                    </p>
                  </div>
                </div>

                {/* Process Button */}
                <button
                  onClick={handleCrop}
                  disabled={isProcessing || !youtubeUrl || !startTime || !endTime}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold py-6 px-8 rounded-2xl hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-105 hover:shadow-xl text-xl flex items-center justify-center gap-4"
                >
                  {isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
                      Processing Magic... {Math.round(progress)}%
                    </>
                  ) : (
                    <>
                      <Scissors className="w-6 h-6" />
                      Crop Video Sekarang! 🚀
                    </>
                  )}
                </button>

                {/* Progress Bar */}
                {isProcessing && (
                  <div className="mt-8">
                    <div className="bg-gray-200 rounded-full h-4 overflow-hidden shadow-inner">
                      <div
                        className="bg-gradient-to-r from-purple-600 to-pink-600 h-full rounded-full transition-all duration-500 shadow-sm"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                    <p className="text-center text-gray-600 mt-3 font-medium">
                      Sedang memproses video viral kamu... ✨
                    </p>
                  </div>
                )}

                {/* Download Section */}
                {downloadUrl && (
                  <div className="mt-10 p-8 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl border-2 border-green-200">
                    <div className="text-center">
                      <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full mb-6 shadow-lg">
                        <Download className="w-10 h-10 text-white" />
                      </div>
                      <h3 className="text-2xl font-bold text-gray-800 mb-3">Video Siap Didownload! 🎉</h3>
                      <p className="text-gray-600 mb-6 text-lg">
                        Video sudah di-crop dengan perfect dan siap untuk diupload ke platform favoritmu!
                      </p>
                      <button
                        onClick={() => window.open(downloadUrl, '_blank')}
                        className="bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold py-4 px-8 rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 hover:scale-105 hover:shadow-lg flex items-center gap-3 mx-auto text-lg"
                      >
                        <Download className="w-5 h-5" />
                        Download Video HD + Audio
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Features Grid */}
              <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg rounded-2xl p-8 text-white border border-white border-opacity-20 hover:bg-opacity-15 transition-all duration-300">
                  <div className="w-16 h-16 bg-gradient-to-br from-pink-500 to-red-500 rounded-2xl flex items-center justify-center mb-6">
                    <Music className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold mb-4">Perfect untuk TikTok</h3>
                  <p className="text-white text-opacity-80 leading-relaxed">
                    Crop video dengan rasio 9:16 yang perfect untuk TikTok, Instagram Reels, dan YouTube Shorts. Bikin kontenmu viral dan trending! 🔥
                  </p>
                </div>

                <div className="bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg rounded-2xl p-8 text-white border border-white border-opacity-20 hover:bg-opacity-15 transition-all duration-300">
                  <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center mb-6">
                    <Zap className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold mb-4">Proses Super Cepat</h3>
                  <p className="text-white text-opacity-80 leading-relaxed">
                    Teknologi terdepan untuk memproses video dalam hitungan detik. Hemat waktu, hasilnya maksimal, konten langsung ready! ⚡
                  </p>
                </div>

                <div className="bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg rounded-2xl p-8 text-white border border-white border-opacity-20 hover:bg-opacity-15 transition-all duration-300">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mb-6">
                    <Film className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold mb-4">HD Quality + Audio</h3>
                  <p className="text-white text-opacity-80 leading-relaxed">
                    Download video berkualitas HD dengan audio yang jernih dan clear. Siap upload tanpa kompromi kualitas! 🎬
                  </p>
                </div>
              </div>
            </div>
          </main>

          {/* Footer */}
          <footer className="border-t border-white border-opacity-10 bg-black bg-opacity-20 backdrop-filter backdrop-blur-lg">
            <div className="container mx-auto px-6 py-10">
              <div className="text-center text-white text-opacity-80">
                <div className="mb-4">
                  <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-400">
                    Flow
                  </h2>
                </div>
                <p className="mb-2 text-lg">Tool Gratis untuk Content Creator masa kini</p>
                <p className="text-sm">© 2024 Flow. Bikin konten viral dengan mudah! 🚀</p>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}