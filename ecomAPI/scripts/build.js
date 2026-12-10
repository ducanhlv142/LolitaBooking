// Biên dịch src/ (ES module + import) sang dist/ để chạy production bằng `node dist/server.js`
// (không cần babel-node / nodemon trên server). Dùng @babel/core có sẵn trong devDependencies.
const babel = require('@babel/core')
const fs = require('fs')
const path = require('path')

const SRC = path.join(__dirname, '..', 'src')
const OUT = path.join(__dirname, '..', 'dist')

fs.rmSync(OUT, { recursive: true, force: true })
let files = 0
const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
        const from = path.join(dir, name)
        const to = path.join(OUT, path.relative(SRC, from))
        if (fs.statSync(from).isDirectory()) { walk(from); continue }
        fs.mkdirSync(path.dirname(to), { recursive: true })
        if (from.endsWith('.js')) {
            const { code } = babel.transformFileSync(from, { presets: [['@babel/preset-env', { targets: { node: '18' } }]] })
            fs.writeFileSync(to, code)
        } else {
            fs.copyFileSync(from, to)
        }
        files++
    }
}
walk(SRC)
console.log(`Built ${files} files -> dist/`)
