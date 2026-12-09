// Tải MediaPipe Pose Landmarker lúc cần (không đóng gói vào bundle).
// Nạp qua <script type="module"> để webpack 4 của CRA không phải xử lý file ESM mới.
const VERSION = '0.10.14'
const BUNDLE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/vision_bundle.mjs`
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`
const MODEL_URLS = [
    'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
    'https://huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite/resolve/main/pose_landmarker_lite.task',
]

let visionPromise = null
const loadVisionModule = () => {
    if (window.__loliVision) return Promise.resolve(window.__loliVision)
    if (visionPromise) return visionPromise
    visionPromise = new Promise((resolve, reject) => {
        const done = () => window.__loliVision ? resolve(window.__loliVision) : reject(new Error('Không tải được thư viện nhận dạng dáng người'))
        window.addEventListener('loli-vision-ready', done, { once: true })
        const s = document.createElement('script')
        s.type = 'module'
        s.textContent = `import * as v from '${BUNDLE_URL}'; window.__loliVision = v; window.dispatchEvent(new Event('loli-vision-ready'));`
        s.onerror = () => reject(new Error('Không tải được thư viện nhận dạng dáng người'))
        document.head.appendChild(s)
        setTimeout(() => { if (!window.__loliVision) { visionPromise = null; reject(new Error('Tải thư viện quá lâu, kiểm tra mạng rồi thử lại')) } }, 30000)
    })
    return visionPromise
}

let landmarkerPromise = null
export const getPoseLandmarker = () => {
    if (landmarkerPromise) return landmarkerPromise
    landmarkerPromise = (async () => {
        const { FilesetResolver, PoseLandmarker } = await loadVisionModule()
        const fileset = await FilesetResolver.forVisionTasks(WASM_URL)
        let lastErr
        for (const modelAssetPath of MODEL_URLS) {
            for (const delegate of ['GPU', 'CPU']) {
                try {
                    return await PoseLandmarker.createFromOptions(fileset, {
                        baseOptions: { modelAssetPath, delegate },
                        runningMode: 'VIDEO',
                        numPoses: 1,
                    })
                } catch (e) {
                    lastErr = e
                }
            }
        }
        throw lastErr || new Error('Không tải được mô hình')
    })()
    landmarkerPromise.catch(() => { landmarkerPromise = null })
    return landmarkerPromise
}
