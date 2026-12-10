// Chạy react-scripts, tự thêm --openssl-legacy-provider khi Node >= 17
// (react-scripts 4 dùng webpack 4, Node mới báo lỗi ERR_OSSL_EVP_UNSUPPORTED nếu thiếu cờ này).
// Chạy được trên Windows, macOS, Linux.
const { spawnSync } = require('child_process')

const major = Number(process.versions.node.split('.')[0])
const env = { ...process.env }
if (major >= 17 && !/openssl-legacy-provider/.test(env.NODE_OPTIONS || '')) {
    env.NODE_OPTIONS = `${env.NODE_OPTIONS || ''} --openssl-legacy-provider`.trim()
}

const bin = require.resolve('react-scripts/bin/react-scripts.js')
const result = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { stdio: 'inherit', env })
process.exit(result.status === null ? 1 : result.status)
