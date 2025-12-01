document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    // --- 定数・設定 ---
    const CONFIG = {
        genres: [
            { name: "指定なし (Generic)", type: "generic" },
            { name: "Rock / Pops (Standard)", type: "rock" },
            { name: "J-Pop / Anime (Bright & Fast)", type: "jpop" },
            { name: "EDM / Dance (Punchy)", type: "edm" },
            { name: "Techno / House (Groovy)", type: "techno" },
            { name: "Hip-Hop (Boom Bap)", type: "hiphop" },
            { name: "Trap / Drill (Deep Bass)", type: "trap" },
            { name: "R&B / Soul (Smooth)", type: "rnb" },
            { name: "Jazz / Fusion (Dynamic)", type: "jazz" },
            { name: "Acoustic / Folk (Natural)", type: "acoustic" },
            { name: "Classical / Orchestral", type: "classic" },
            { name: "Metal / Hardcore (Aggressive)", type: "metal" },
            { name: "Live / Concert (Wide)", type: "live" },
            { name: "Game BGM (Loop)", type: "game" },
            { name: "ASMR / Whisper (Detail)", type: "asmr" },
            { name: "Podcast / Narration", type: "voice" }
        ],
        tones: [
            { name: "バランス重視 (Balanced)", type: "balanced" },
            { name: "クリスタル・クリア (Modern High)", type: "crystal" },
            { name: "ウォーム・チューブ (Warm Analog)", type: "warm" },
            { name: "テープ・サチュレーション (Vintage)", type: "tape" },
            { name: "ドンシャリ (V-Shape)", type: "vshape" },
            { name: "音圧最大 (Loudness War)", type: "loud" },
            { name: "スーパー・ベース (Sub Boost)", type: "sub" },
            { name: "ラジオ・フィルター (Lo-Fi)", type: "radio" },
            { name: "ワイド・ステレオ (3D Space)", type: "wide" }
        ],
        formats: [
            { name: "Audio: MP3 (320kbps)", value: "audio/mp3" },
            { name: "Audio: WAV (16bit CD Quality)", value: "audio/wav16" },
            { name: "Audio: WAV (32bit Hi-Res)", value: "audio/wav32" },
            { name: "Video: MP4 (H.264/AAC) *Chrome推奨", value: "video/mp4" },
            { name: "Video: WebM (VP9/Opus) *高画質", value: "video/webm" }
        ]
    };

    // --- UI初期化 ---
    const elGenre = document.getElementById('rms-genre');
    const elTone = document.getElementById('rms-tone');
    const elFormat = document.getElementById('rms-format');
    const elVisual = document.getElementById('rms-visual');
    const elVideoOpts = document.getElementById('rms-video-options');
    const elBgImage = document.getElementById('rms-bg-image');
    
    // セレクトボックス生成
    CONFIG.genres.forEach(g => elGenre.add(new Option(g.name, g.type)));
    CONFIG.tones.forEach(t => elTone.add(new Option(t.name, t.type)));
    CONFIG.formats.forEach(f => elFormat.add(new Option(f.name, f.value)));

    // イベント設定
    elFormat.onchange = () => {
        const isVideo = elFormat.value.startsWith('video');
        elVideoOpts.style.display = isVideo ? 'block' : 'none';
    };

    elVisual.onchange = () => {
        elBgImage.style.display = elVisual.value === 'image' ? 'block' : 'none';
    };

    // ボタン要素
    const processBtn = document.getElementById('rms-process-btn');
    const retryBtn = document.getElementById('rms-retry-btn');
    const statusEl = document.getElementById('rms-status');
    const resultArea = document.getElementById('rms-result-area');
    const playerContainer = document.getElementById('rms-player-container');
    const fileInput = document.getElementById('rms-input');

    // リトライボタン
    retryBtn.onclick = () => {
        resultArea.style.display = 'none';
        playerContainer.innerHTML = '';
        statusEl.innerText = "RESTARTING...";
        
        processBtn.disabled = false;
        processBtn.innerText = "RUN PROCESS";
        
        retryBtn.disabled = true;
        
        // 自動再開 (100ms待機)
        setTimeout(() => processBtn.click(), 100);
    };

    // 処理開始ボタン
    processBtn.onclick = async () => {
        if(!fileInput.files.length) {
            statusEl.innerText = "ERROR: NO INPUT";
            statusEl.style.color = "#ff4444";
            return;
        }

        // スマホ対策: ユーザーアクションでAudioContextをResumeするためのダミー
        const dummyCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (dummyCtx.state === 'suspended') {
            await dummyCtx.resume();
        }
        dummyCtx.close();

        processBtn.disabled = true;
        processBtn.innerText = "PROCESSING...";
        statusEl.innerText = "INITIALIZING...";
        statusEl.style.color = "#00ff00";

        try {
            await runMastering(fileInput.files[0]);
            // 完了後
            retryBtn.disabled = false;
            processBtn.innerText = "FINISHED";
        } catch(e) {
            console.error(e);
            statusEl.innerText = "SYSTEM ERROR";
            statusEl.style.color = "#ff4444";
            processBtn.disabled = false;
            processBtn.innerText = "RUN PROCESS";
        }
    };

    // --- Core Logic ---
    async function runMastering(file) {
        const genre = elGenre.value;
        const tone = elTone.value;
        const format = elFormat.value;
        const visual = elVisual.value;
        const canvas = document.getElementById('rms-canvas');

        const isVideo = format.startsWith('video');
        const isMp3 = format === 'audio/mp3';
        const isOffline = !isVideo;

        statusEl.innerText = "DECODING...";

        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const arrayBuffer = await file.arrayBuffer();
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

        // Video Assets
        let videoEl = null;
        let bgImg = null;
        if(isVideo) {
            if(visual === 'keep' && file.type.startsWith('video')) {
                videoEl = document.createElement('video');
                videoEl.src = URL.createObjectURL(file);
                videoEl.muted = true;
                await videoEl.play().then(() => videoEl.pause());
                videoEl.currentTime = 0;
            } else if(visual === 'image') {
                const imgFile = elBgImage.files[0];
                if(imgFile) {
                    bgImg = new Image();
                    bgImg.src = URL.createObjectURL(imgFile);
                    await new Promise(r => bgImg.onload = r);
                }
            }
        }

        statusEl.innerText = "MIXING...";

        if(isOffline) {
            // Audio Only (Offline Rendering)
            const offlineCtx = new OfflineAudioContext(2, audioBuffer.length, audioBuffer.sampleRate);
            const source = offlineCtx.createBufferSource();
            source.buffer = audioBuffer;
            
            buildDSPChain(offlineCtx, source, offlineCtx.destination, genre, tone);
            source.start(0);
            
            const renderedBuffer = await offlineCtx.startRendering();
            
            statusEl.innerText = "ENCODING...";
            let blob, ext;

            if(isMp3) {
                // Check Lamejs
                if(!window.lamejs) {
                    alert("MP3 Encoder not loaded. Please reload.");
                    return;
                }
                blob = encodeMP3(renderedBuffer);
                ext = 'mp3';
            } else {
                const isFloat = format === 'audio/wav32';
                blob = encodeWAV(renderedBuffer, isFloat);
                ext = 'wav';
            }
            finishProcess(blob, ext, 'audio');

        } else {
            // Video / Realtime
            statusEl.innerText = "RECORDING...";
            const dest = audioCtx.createMediaStreamDestination();
            const source = audioCtx.createBufferSource();
            source.buffer = audioBuffer;
            
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            
            const chainEnd = buildDSPChain(audioCtx, source, dest, genre, tone);
            chainEnd.connect(analyser);
            chainEnd.connect(audioCtx.destination); // Monitor

            const canvasCtx = canvas.getContext('2d');
            const stream = canvas.captureStream(30);
            const combinedStream = new MediaStream([
                ...stream.getVideoTracks(),
                ...dest.stream.getAudioTracks()
            ]);

            let mimeType = 'video/webm; codecs=vp9';
            if(format === 'video/mp4') {
                if(MediaRecorder.isTypeSupported('video/mp4; codecs=avc1')) {
                    mimeType = 'video/mp4; codecs=avc1';
                }
            }

            const recorder = new MediaRecorder(combinedStream, {
                mimeType: mimeType,
                videoBitsPerSecond: 6000000 
            });
            
            const chunks = [];
            recorder.ondataavailable = e => chunks.push(e.data);
            recorder.onstop = () => {
                const blob = new Blob(chunks, { type: mimeType });
                const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
                finishProcess(blob, ext, 'video');
                source.disconnect();
                audioCtx.close();
            };

            recorder.start();
            source.start(0);
            if(videoEl) videoEl.play();

            const startTime = audioCtx.currentTime;
            const duration = audioBuffer.duration;

            const drawLoop = () => {
                if(audioCtx.state === 'closed') return;
                
                if(audioCtx.currentTime - startTime > duration) {
                    recorder.stop();
                    source.stop();
                    return;
                }
                requestAnimationFrame(drawLoop);

                // Draw
                canvasCtx.fillStyle = '#000';
                canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

                if(bgImg) canvasCtx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
                else if(videoEl) canvasCtx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

                if(visual === 'spectrum' || (visual === 'keep' && !videoEl)) {
                     const data = new Uint8Array(analyser.frequencyBinCount);
                     analyser.getByteFrequencyData(data);
                     const barW = canvas.width / data.length;
                     for(let i=0; i<data.length; i++) {
                         const h = data[i] / 255 * canvas.height;
                         canvasCtx.fillStyle = `hsl(${i/data.length*120}, 100%, 50%)`;
                         canvasCtx.fillRect(i*barW, canvas.height - h, barW, h);
                     }
                }
                statusEl.innerText = `REC: ${(audioCtx.currentTime - startTime).toFixed(1)}s / ${duration.toFixed(0)}s`;
            };
            drawLoop();
        }

        function finishProcess(blob, ext, type) {
            statusEl.innerText = "COMPLETE!";
            const url = URL.createObjectURL(blob);
            const dlLink = document.getElementById('rms-dl-link');

            resultArea.style.display = 'block';
            playerContainer.innerHTML = '';

            const player = document.createElement(type === 'video' ? 'video' : 'audio');
            player.controls = true;
            player.src = url;
            playerContainer.appendChild(player);

            dlLink.href = url;
            dlLink.download = `mastered_${Date.now()}.${ext}`;
            dlLink.innerText = `DOWNLOAD .${ext.toUpperCase()}`;
            
            // 結果エリアへスクロール
            resultArea.scrollIntoView({ behavior: 'smooth' });
        }
    }

    // --- DSP Functions (Previously implemented) ---
    function buildDSPChain(ctx, source, destination, genre, tone) {
        const preGain = ctx.createGain(); preGain.gain.value = 0.7; 
        source.connect(preGain); let current = preGain;

        const eqGains = getGenreEQ(genre);
        const eqFreqs = [60, 250, 1000, 4000, 10000];
        eqFreqs.forEach((f, i) => {
            const eq = ctx.createBiquadFilter();
            eq.type = i === 0 ? 'lowshelf' : (i === 4 ? 'highshelf' : 'peaking');
            eq.frequency.value = f; eq.gain.value = eqGains[i];
            current.connect(eq); current = eq;
        });

        if(tone === 'crystal' || tone === 'wide' || genre === 'jpop' || genre === 'edm') {
            const exciter = createExciter(ctx, 0.08);
            const wet = ctx.createGain(); const dry = ctx.createGain();
            current.connect(exciter); exciter.connect(wet); current.connect(dry);
            const merge = ctx.createGain(); wet.connect(merge); dry.connect(merge);
            current = merge;
        }

        const comp = ctx.createDynamicsCompressor();
        const cSet = getGenreComp(genre);
        comp.threshold.value = cSet.thresh; comp.ratio.value = cSet.ratio;
        comp.attack.value = cSet.attack; comp.release.value = cSet.release;
        current.connect(comp); current = comp;

        if(tone === 'radio') {
            const hpf = ctx.createBiquadFilter(); hpf.type='highpass'; hpf.frequency.value=400;
            const lpf = ctx.createBiquadFilter(); lpf.type='lowpass'; lpf.frequency.value=3000;
            current.connect(hpf); hpf.connect(lpf); current = lpf;
        }
        if(tone === 'sub' || genre === 'trap') {
            const sub = ctx.createBiquadFilter(); sub.type='lowshelf'; sub.frequency.value=80; sub.gain.value=4;
            current.connect(sub); current = sub;
        }
        if(tone === 'tape' || tone === 'warm') {
            const shaper = ctx.createWaveShaper();
            shaper.curve = makeDistortionCurve(tone === 'tape' ? 40 : 20);
            current.connect(shaper); current = shaper;
        }

        const postGain = ctx.createGain();
        let boost = 1.1;
        if (tone === 'loud') boost = 1.5;
        if (genre === 'voice' || tone === 'radio') boost = 1.3;
        postGain.gain.value = boost;
        current.connect(postGain); current = postGain;

        const softClipper = ctx.createWaveShaper();
        softClipper.curve = makeSoftClipCurve();
        current.connect(softClipper); current = softClipper;

        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -0.5; limiter.knee.value = 0; limiter.ratio.value = 20;
        limiter.attack.value = 0.001; limiter.release.value = 0.1;

        current.connect(limiter); limiter.connect(destination);
        return limiter;
    }

    function createExciter(ctx, amt) {
        const hpf = ctx.createBiquadFilter(); hpf.type="highpass"; hpf.frequency.value=6000;
        const shaper = ctx.createWaveShaper(); shaper.curve = makeDistortionCurve(20);
        const gain = ctx.createGain(); gain.gain.value = amt;
        hpf.connect(shaper); shaper.connect(gain); return hpf;
    }

    function makeDistortionCurve(k) {
        const n=44100, c=new Float32Array(n);
        for(let i=0;i<n;++i){ let x=i*2/n-1; c[i]=(3+k)*x*20*(Math.PI/180)/(Math.PI+k*Math.abs(x)); }
        return c;
    }

    function makeSoftClipCurve() {
        const n=65536, c=new Float32Array(n);
        for(let i=0;i<n;i++){ let x=(i/n)*2-1; if(x>1)x=1; if(x<-1)x=-1; c[i]=(x-(x*x*x)/3)/0.666*0.98; }
        return c;
    }

    function getGenreEQ(g) {
        const db = {
            'rock': [2, 1, 0, 1, 1], 'jpop': [1, 2, 0, 2, 3], 'edm': [4, 1, -1, 2, 3],
            'techno': [5, 0, 0, 1, 1], 'hiphop': [3, 2, 0, 1, 1], 'trap': [6, 1, -1, 3, 4],
            'rnb': [3, 2, 1, 1, 2], 'jazz': [1, 1, 1, 1, 1], 'acoustic': [0, 1, 1, 2, 2],
            'classic': [0, 0, 0, 1, 1], 'metal': [3, -1, -2, 3, 2], 'live': [1, 0, 0, 1, 1],
            'game': [2, 1, 0, 1, 2], 'asmr': [0, 0, 3, 5, 6], 'voice': [-5, 1, 2, 1, 0],
            'generic': [0,0,0,0,0]
        };
        return db[g] || db.generic;
    }

    function getGenreComp(g) {
        const db = {
            'rock':{t:-20,r:4,a:0.01,rel:0.1}, 'jpop':{t:-22,r:5,a:0.005,rel:0.15},
            'edm':{t:-18,r:6,a:0.003,rel:0.2}, 'techno':{t:-16,r:4,a:0.01,rel:0.1},
            'trap':{t:-15,r:8,a:0.002,rel:0.1}, 'rnb':{t:-20,r:3,a:0.02,rel:0.3},
            'jazz':{t:-24,r:2,a:0.05,rel:0.3}, 'acoustic':{t:-24,r:2,a:0.04,rel:0.3},
            'metal':{t:-18,r:6,a:0.005,rel:0.1}, 'asmr':{t:-30,r:4,a:0.001,rel:0.5},
            'voice':{t:-18,r:4,a:0.005,rel:0.15}, 'generic':{t:-18,r:3,a:0.03,rel:0.25}
        };
        const d = db[g]||db.generic;
        return {thresh:d.t, ratio:d.r, attack:d.a, release:d.rel};
    }

    // --- Encoders ---
    function encodeMP3(ab) {
        const ch=ab.numberOfChannels, sr=ab.sampleRate;
        const mp3=new window.lamejs.Mp3Encoder(ch, sr, 320);
        const l=ab.getChannelData(0), r=ch>1?ab.getChannelData(1):l;
        const lI=new Int16Array(l.length), rI=new Int16Array(r.length);
        for(let i=0;i<l.length;i++){
            lI[i]=Math.max(-1,Math.min(1,l[i]))*32767;
            rI[i]=Math.max(-1,Math.min(1,r[i]))*32767;
        }
        const d=[], bs=1152;
        for(let i=0;i<lI.length;i+=bs) {
            const b=mp3.encodeBuffer(lI.subarray(i,i+bs), rI.subarray(i,i+bs));
            if(b.length>0) d.push(b);
        }
        const end=mp3.flush(); if(end.length>0) d.push(end);
        return new Blob(d, {type:'audio/mp3'});
    }

    function encodeWAV(ab, float) {
        const ch=ab.numberOfChannels, len=ab.length;
        const size=len*ch*(float?4:2)+44;
        const buf=new ArrayBuffer(size), view=new DataView(buf);
        let off=0;
        const u16=(v)=>{view.setUint16(off,v,true);off+=2;}, u32=(v)=>{view.setUint32(off,v,true);off+=4;};
        u32(0x46464952); u32(size-8); u32(0x45564157); u32(0x20746d66);
        u32(16); u16(float?3:1); u16(ch); u32(ab.sampleRate); u32(ab.sampleRate*ch*(float?4:2));
        u16(ch*(float?4:2)); u16(float?32:16); u32(0x61746164); u32(size-off-4);
        const chD=[]; for(let i=0;i<ch;i++) chD.push(ab.getChannelData(i));
        let p=0;
        while(p<len) {
            for(let i=0;i<ch;i++){
                let s=Math.max(-1,Math.min(1,chD[i][p]));
                if(float){view.setFloat32(off,s,true);off+=4;}
                else{view.setInt16(off,(s<0?s*32768:s*32767)|0,true);off+=2;}
            }
            p++;
        }
        return new Blob([buf], {type:'audio/wav'});
    }
});