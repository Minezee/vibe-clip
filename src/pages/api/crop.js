import { exec, spawn } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execAsync = promisify(exec);

function getFFmpegPath() {
    try {
        return require('ffmpeg-static');
    } catch (error) {
        return 'ffmpeg';
    }
}

// Function to check if yt-dlp is available
async function checkYtDlp() {
    try {
        await execAsync('yt-dlp --version');
        return true;
    } catch (error) {
        console.error('yt-dlp not available:', error.message);
        return false;
    }
}

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    let finalOutputFile = null;
    const processingStartTime = Date.now();
    let timestamp; // Declare timestamp in outer scope

    try {
        const { url, startTime: start, endTime: end } = req.body;

        if (!url || !start || !end) {
            return res.status(400).json({
                error: "Missing required parameters"
            });
        }

        // Check if yt-dlp is available
        const ytDlpAvailable = await checkYtDlp();
        if (!ytDlpAvailable) {
            return res.status(500).json({
                error: "yt-dlp is not installed or not accessible",
                details: "Please install yt-dlp: pip install yt-dlp"
            });
        }

        // Clean URL - remove timestamp parameter to avoid conflicts
        let cleanUrl = url.trim();
        if (cleanUrl.includes('youtu.be/')) {
            const videoId = cleanUrl.split('youtu.be/')[1].split('?')[0];
            cleanUrl = `https://www.youtube.com/watch?v=${videoId}`;
        } else if (cleanUrl.includes('&t=') || cleanUrl.includes('?t=')) {
            // Remove timestamp from URL to avoid conflicts
            cleanUrl = cleanUrl.replace(/[&?]t=[^&]*/, '');
        }

        const toSeconds = (time) => {
            const parts = time.toString().split(":").map(Number);
            if (parts.length === 2) {
                return parts[0] * 60 + parts[1];
            } else if (parts.length === 3) {
                return parts[0] * 3600 + parts[1] * 60 + parts[2];
            }
            return parseInt(time) || 0;
        };

        // Helper function to format seconds to HH:MM:SS for yt-dlp
        const formatTime = (seconds) => {
            const hours = Math.floor(seconds / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const secs = seconds % 60;
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        };

        const startSeconds = toSeconds(start);
        const endSeconds = toSeconds(end);
        const duration = endSeconds - startSeconds;

        if (duration <= 0) {
            return res.status(400).json({ error: "End time must be greater than start time" });
        }

        if (duration > 600) {
            return res.status(400).json({ error: "Duration too long (max 10 minutes)" });
        }

        // Setup temp files
        const tempDir = process.env.NODE_ENV === 'production' ? '/tmp' : './temp';
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }

        timestamp = Date.now(); // Initialize timestamp here
        const outputFileName = `segment_${timestamp}.mp4`;
        finalOutputFile = path.join(tempDir, outputFileName);

        console.log("Downloading video segment with yt-dlp...");

        // Test yt-dlp with simple command first
        console.log('Testing yt-dlp with simple info command...');
        try {
            const testCommand = `yt-dlp --print title "${cleanUrl}"`;
            const { stdout: testOutput } = await execAsync(testCommand, { timeout: 30000 });
            console.log('Video title:', testOutput.trim());
        } catch (testError) {
            console.error('yt-dlp test failed:', testError.message);
            throw new Error(`Video not accessible or yt-dlp issue: ${testError.message}`);
        }

        // Format time for yt-dlp download-sections
        const startTime = formatTime(startSeconds);
        const endTime = formatTime(endSeconds);
        console.log(`Downloading segment: ${startTime} to ${endTime}`);

        // Method 1: Try yt-dlp with --download-sections (most efficient)
        let downloadSuccess = false;

        try {
            console.log('Attempting method 1: yt-dlp --download-sections');
            await new Promise((resolve, reject) => {
                const ytDlpProcess = spawn('yt-dlp', [
                    '-f', 'bv*+ba/best',
                    '--download-sections', `*${startTime}-${endTime}`, // Download only this section
                    '--force-keyframes-at-cuts', // Ensure clean cuts at keyframes
                    '--merge-output-format', 'mp4',
                    '--output', finalOutputFile,
                    '--no-playlist',
                    '--no-warnings',
                    '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    cleanUrl
                ], {
                    stdio: ['pipe', 'pipe', 'pipe']
                });

                let stdout = '';
                let stderr = '';

                ytDlpProcess.stdout.on('data', (data) => {
                    stdout += data.toString();
                    console.log('yt-dlp stdout:', data.toString().trim());
                });

                ytDlpProcess.stderr.on('data', (data) => {
                    stderr += data.toString();
                    console.log('yt-dlp stderr:', data.toString().trim());
                });

                ytDlpProcess.on('close', (code) => {
                    if (code === 0) {
                        console.log('yt-dlp segment download completed successfully');
                        downloadSuccess = true;
                        resolve();
                    } else {
                        console.error(`yt-dlp method 1 failed with code ${code}`);
                        console.error('stderr:', stderr);
                        reject(new Error(`yt-dlp method 1 failed: ${stderr}`));
                    }
                });

                ytDlpProcess.on('error', (error) => {
                    console.error('yt-dlp process error:', error);
                    reject(error);
                });

                // Set timeout
                setTimeout(() => {
                    ytDlpProcess.kill('SIGTERM');
                    reject(new Error('yt-dlp timeout after 3 minutes'));
                }, 180000);
            });
        } catch (method1Error) {
            console.log('Method 1 failed, trying method 2...', method1Error.message);
        }

        // Method 2: Fallback - Use FFmpeg with direct stream URL (if method 1 fails)
        if (!downloadSuccess) {
            try {
                console.log('Attempting method 2: FFmpeg with stream URL');

                // Get direct stream URLs
                const { stdout: urlOutput } = await execAsync(`yt-dlp -g -f "bv*+ba/best" "${cleanUrl}"`, { timeout: 30000 });
                const streamUrls = urlOutput.trim().split('\n');

                if (streamUrls.length === 0) {
                    throw new Error('No stream URLs found');
                }

                console.log(`Found ${streamUrls.length} stream URL(s)`);

                await new Promise((resolve, reject) => {
                    let ffmpegArgs;

                    if (streamUrls.length === 1) {
                        // Single stream (video+audio combined)
                        ffmpegArgs = [
                            '-ss', startSeconds.toString(),
                            '-i', streamUrls[0],
                            '-t', duration.toString(),
                            '-c', 'copy', // Copy without re-encoding for speed
                            '-avoid_negative_ts', 'make_zero',
                            '-y',
                            finalOutputFile
                        ];
                    } else {
                        // Separate video and audio streams
                        ffmpegArgs = [
                            '-ss', startSeconds.toString(),
                            '-i', streamUrls[0], // Video stream
                            '-ss', startSeconds.toString(),
                            '-i', streamUrls[1], // Audio stream
                            '-t', duration.toString(),
                            '-c', 'copy',
                            '-map', '0:v:0',
                            '-map', '1:a:0',
                            '-avoid_negative_ts', 'make_zero',
                            '-y',
                            finalOutputFile
                        ];
                    }

                    const ffmpegPath = getFFmpegPath();
                    const ffmpegProcess = spawn(ffmpegPath, ffmpegArgs, {
                        stdio: ['pipe', 'pipe', 'pipe']
                    });

                    let stdout = '';
                    let stderr = '';

                    ffmpegProcess.stdout.on('data', (data) => {
                        stdout += data.toString();
                    });

                    ffmpegProcess.stderr.on('data', (data) => {
                        stderr += data.toString();
                        console.log('FFmpeg progress:', data.toString().trim());
                    });

                    ffmpegProcess.on('close', (code) => {
                        if (code === 0) {
                            console.log('FFmpeg stream download completed successfully');
                            downloadSuccess = true;
                            resolve();
                        } else {
                            console.error(`FFmpeg failed with code ${code}`);
                            console.error('stderr:', stderr);
                            reject(new Error(`FFmpeg failed: ${stderr}`));
                        }
                    });

                    ffmpegProcess.on('error', (error) => {
                        console.error('FFmpeg process error:', error);
                        reject(error);
                    });

                    // Set timeout
                    setTimeout(() => {
                        ffmpegProcess.kill('SIGTERM');
                        reject(new Error('FFmpeg timeout after 5 minutes'));
                    }, 300000);
                });

            } catch (method2Error) {
                console.error('Method 2 also failed:', method2Error.message);
                throw new Error(`All download methods failed. Last error: ${method2Error.message}`);
            }
        }

        // Verify output file
        if (!fs.existsSync(finalOutputFile) || fs.statSync(finalOutputFile).size === 0) {
            throw new Error('Output file is empty or failed to create');
        }

        const outputStats = fs.statSync(finalOutputFile);
        console.log(`Processing completed in ${Date.now() - processingStartTime}ms`);
        console.log(`Output file size: ${(outputStats.size / 1024 / 1024).toFixed(2)}MB`);

        // Send file
        const videoBuffer = fs.readFileSync(finalOutputFile);

        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Disposition', `attachment; filename="cropped_video_${startSeconds}-${endSeconds}.mp4"`);
        res.setHeader('Content-Length', videoBuffer.length);

        return res.status(200).send(videoBuffer);

    } catch (error) {
        console.error("Processing error:", error);

        if (error.message.includes('yt-dlp') || error.message.includes('Download failed')) {
            return res.status(400).json({
                error: "Video download failed",
                details: error.message
            });
        }

        if (error.message.includes('FFmpeg')) {
            return res.status(500).json({
                error: "Video processing failed",
                details: error.message
            });
        }

        return res.status(500).json({
            error: "Processing failed",
            details: process.env.NODE_ENV === 'development' ? error.message : 'Internal error'
        });

    } finally {
        // Cleanup temp files
        if (timestamp && finalOutputFile) {
            try {
                const tempDir = process.env.NODE_ENV === 'production' ? '/tmp' : './temp';
                if (fs.existsSync(tempDir)) {
                    const files = fs.readdirSync(tempDir).filter(f => f.includes(timestamp.toString()));

                    files.forEach(file => {
                        const filePath = path.join(tempDir, file);
                        try {
                            fs.unlinkSync(filePath);
                            console.log(`Cleaned up: ${file}`);
                        } catch (e) {
                            console.error(`Cleanup error for ${file}:`, e.message);
                        }
                    });
                }
            } catch (e) {
                console.error('Cleanup error:', e.message);
            }
        }

        console.log(`Total processing time: ${Date.now() - processingStartTime}ms`);
    }
}

export const config = {
    api: {
        responseLimit: false,
        bodyParser: {
            sizeLimit: '1mb',
        },
    },
    maxDuration: 300,
};