import React, { useEffect, useRef, useState } from 'react';
import { getPoseLandmarker } from '../../utils/poseLoader';
import { checkPose, measureFrame, combineMeasurements } from '../../utils/bodyMeasure';
import './BodyScanModal.scss';

// Nối các khớp để vẽ khung xương lên video
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]]
const FRAMES_NEEDED = 36
const STABLE_FRAMES = 20

/**
 * Đo số đo cơ thể bằng webcam. Toàn bộ xử lý chạy trên máy người dùng,
 * không gửi hình ảnh đi đâu. Kết quả trả về qua onResult({ bust, waist, hip, height }).
 */
function BodyScanModal({ open, onClose, onResult, initialHeight }) {
    const videoRef = useRef(null)
    const canvasRef = useRef(null)
    const streamRef = useRef(null)
    const rafRef = useRef(null)
    const stateRef = useRef({ stable: 0, samples: [] })
    const [step, setStep] = useState('intro') // intro | loading | scanning | result | error
    const [heightCm, setHeightCm] = useState(initialHeight || '')
    const [hint, setHint] = useState('')
    const [progress, setProgress] = useState(0)
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')

    const stop = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current)
        rafRef.current = null
        if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
        streamRef.current = null
    }

    useEffect(() => {
        if (!open) { stop(); setStep('intro'); setProgress(0); setResult(null) }
        return stop
    }, [open])

    useEffect(() => { if (initialHeight) setHeightCm(initialHeight) }, [initialHeight])

    const start = async () => {
        const h = Number(heightCm)
        if (!(h >= 120 && h <= 210)) { setError('Nhập chiều cao từ 120 đến 210 cm'); return }
        setError('')
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setStep('error'); setError('Trình duyệt không hỗ trợ camera (cần mở web bằng https hoặc localhost).'); return
        }
        setStep('loading')
        try {
            const [landmarker, stream] = await Promise.all([
                getPoseLandmarker(),
                navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }),
            ])
            streamRef.current = stream
            const video = videoRef.current
            video.srcObject = stream
            await video.play()
            stateRef.current = { stable: 0, samples: [] }
            setProgress(0)
            setStep('scanning')
            loop(landmarker, h)
        } catch (e) {
            stop()
            setStep('error')
            const messages = {
                NotAllowedError: 'Bạn chưa cho phép dùng camera. Bấm biểu tượng camera trên thanh địa chỉ để cho phép rồi thử lại.',
                NotFoundError: 'Không tìm thấy camera trên máy này.',
                NotReadableError: 'Camera đang được ứng dụng khác dùng (Zoom, Meet…). Tắt ứng dụng đó rồi thử lại.',
                OverconstrainedError: 'Camera không hỗ trợ độ phân giải yêu cầu.',
            }
            setError((e && messages[e.name]) || (e && e.message) || 'Không mở được camera')
        }
    }

    const loop = (landmarker, h) => {
        const video = videoRef.current
        const canvas = canvasRef.current
        if (!video || !canvas) return
        const tick = () => {
            if (!streamRef.current) return
            if (video.readyState >= 2) {
                const w = video.videoWidth, vh = video.videoHeight
                if (canvas.width !== w) { canvas.width = w; canvas.height = vh }
                const res = landmarker.detectForVideo(video, performance.now())
                const lm = res && res.landmarks && res.landmarks[0]
                draw(canvas, lm)
                const check = checkPose(lm)
                const st = stateRef.current
                if (!check.ok) {
                    st.stable = 0
                    setHint(check.reason)
                } else {
                    st.stable += 1
                    if (st.stable < STABLE_FRAMES) {
                        setHint('Giữ yên nhé… chuẩn bị đo')
                    } else {
                        st.samples.push(measureFrame(lm, w, vh, h))
                        setHint('Đang đo, đứng yên thêm chút')
                        setProgress(Math.min(100, Math.round(st.samples.length / FRAMES_NEEDED * 100)))
                        if (st.samples.length >= FRAMES_NEEDED) {
                            const r = combineMeasurements(st.samples)
                            stop()
                            setResult(r ? { ...r, height: h } : null)
                            setStep(r ? 'result' : 'error')
                            if (!r) setError('Không đo được, thử đứng ở chỗ sáng hơn')
                            return
                        }
                    }
                }
            }
            rafRef.current = requestAnimationFrame(tick)
        }
        rafRef.current = requestAnimationFrame(tick)
    }

    const draw = (canvas, lm) => {
        const ctx = canvas.getContext('2d')
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        if (!lm) return
        const W = canvas.width, H = canvas.height
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(232, 93, 154, 0.85)'
        BONES.forEach(([a, b]) => {
            if (!lm[a] || !lm[b]) return
            ctx.beginPath()
            ctx.moveTo(lm[a].x * W, lm[a].y * H)
            ctx.lineTo(lm[b].x * W, lm[b].y * H)
            ctx.stroke()
        })
        ctx.fillStyle = '#fff'
        ;[0, 11, 12, 23, 24, 27, 28].forEach(i => {
            if (!lm[i]) return
            ctx.beginPath()
            ctx.arc(lm[i].x * W, lm[i].y * H, 7, 0, Math.PI * 2)
            ctx.fill()
        })
    }

    if (!open) return null
    return (
        <div className="lo-scan-backdrop" role="dialog" aria-modal="true" aria-label="Đo số đo bằng camera">
            <div className="lo-scan">
                <button type="button" className="lo-scan-close" aria-label="Đóng" onClick={() => { stop(); onClose() }}>×</button>
                <h3>Đo số đo bằng camera ✦</h3>

                {step === 'intro' && <>
                    <ol className="lo-scan-steps">
                        <li>Đặt điện thoại / laptop ngang tầm bụng, cách 2–3 m.</li>
                        <li>Mặc đồ ôm sát (không mặc váy xoè, áo khoác), đứng chỗ đủ sáng.</li>
                        <li>Đứng thẳng chính diện, hai tay hơi dang ra khỏi người, thấy cả bàn chân.</li>
                    </ol>
                    <label className="lo-scan-height">Chiều cao của bạn (cm)
                        <input type="number" className="form-control" min="120" max="210" value={heightCm} onChange={e => setHeightCm(e.target.value)} />
                    </label>
                    {error && <p className="lo-scan-error">{error}</p>}
                    <p className="lo-scan-privacy">🔒 Hình ảnh chỉ xử lý ngay trên máy bạn, không gửi lên server và không lưu lại.</p>
                    <button type="button" className="main_btn" onClick={start}>Bật camera</button>
                </>}

                <div className={'lo-scan-stage' + (step === 'scanning' || step === 'loading' ? ' on' : '')}>
                    <video ref={videoRef} playsInline muted />
                    <canvas ref={canvasRef} />
                    {step === 'loading' && <div className="lo-scan-overlay">Đang tải mô hình nhận dạng dáng người…</div>}
                    {step === 'scanning' && <>
                        <div className="lo-scan-hint">{hint}</div>
                        <div className="lo-scan-progress"><span style={{ width: progress + '%' }} /></div>
                    </>}
                </div>

                {step === 'result' && result && <>
                    <p>Số đo ước lượng (có thể lệch vài cm, sửa lại nếu bạn biết số đo thật):</p>
                    <div className="lo-scan-result">
                        {[['bust', 'Vòng ngực'], ['waist', 'Vòng eo'], ['hip', 'Vòng hông']].map(([k, label]) => (
                            <label key={k}>{label} (cm)
                                <input type="number" className="form-control" value={result[k]} onChange={e => setResult({ ...result, [k]: e.target.value })} />
                            </label>
                        ))}
                    </div>
                    {result.spread > 8 && <p className="lo-scan-error">Các lần đo chênh nhau khá nhiều ({result.spread} cm), nên đo lại cho chắc.</p>}
                    <div className="lo-scan-actions">
                        <button type="button" className="main_btn" onClick={() => { onResult(result); onClose() }}>Dùng số đo này</button>
                        <button type="button" className="lo-btn-ghost" onClick={() => setStep('intro')}>Đo lại</button>
                    </div>
                </>}

                {step === 'error' && <>
                    <p className="lo-scan-error">{error}</p>
                    <button type="button" className="lo-btn-ghost" onClick={() => setStep('intro')}>Thử lại</button>
                </>}
            </div>
        </div>
    )
}

export default BodyScanModal;
