import express from "express";
import bodyParser from "body-parser";
import viewEngine from "./config/viewEngine";
import initwebRoutes from "./route/web";
import connectDB from "./config/connectDB";
import http from 'http'
import { sendMessage, canAccessRoom } from './services/messageService'
import { getUserFromToken, isStaff } from './middlewares/jwtVerify'
import { upgradeSchema } from './config/schemaUpgrade'
import { securityHeaders } from './middlewares/security'
import { startRentalReminderSchedule } from './services/rentalReminderService'
require('dotenv').config();
let app = express();

// Chỉ cho phép frontend đã khai báo trong URL_REACT (có thể nhiều URL, ngăn cách bằng dấu phẩy)
const allowedOrigins = (process.env.URL_REACT || 'http://localhost:5000')
    .split(',').map(s => s.trim()).filter(Boolean);

app.disable('x-powered-by');
if (String(process.env.TRUST_PROXY).toLowerCase() === 'true') app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(function (req, res, next) {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type,Authorization');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

app.use(bodyParser.json({ limit: '50mb' }))
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }))

viewEngine(app);
initwebRoutes(app);

const server = http.createServer(app);

const socketIo = require("socket.io")(server, {
    cors: {
        origin: allowedOrigins,
    }
  }); 
// Socket chat: xác thực bằng JWT (client gửi qua handshake auth.token).
// Bản cũ ai cũng gửi tin dưới tên người khác được, và mọi tin nhắn bị phát cho tất cả client đang kết nối.
socketIo.use(async (socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token
    if (token) {
        const result = await getUserFromToken(String(token).replace(/"/g, ''))
        if (result.user) socket.user = result.user
    }
    next()
})
socketIo.on("connection", (socket) => {
    if (socket.user) {
        socket.join(`user:${socket.user.id}`)
        if (isStaff(socket.user)) socket.join('staff')
    }

    socket.on("sendDataClient", async function (data) {
        try {
            if (!socket.user || !data || !data.text) return
            const room = await canAccessRoom(socket.user, data.roomId)
            if (!room) return
            await sendMessage({ text: String(data.text).slice(0, 2000), roomId: room.id, userId: socket.user.id })
            // Chỉ báo cho người trong phòng + staff; client tự gọi API để tải lại tin
            socketIo.to(`user:${room.userOne}`).to('staff').emit("sendDataServer", { data: { roomId: room.id } });
        } catch (e) {
            console.log(e)
        }
    })
    socket.on("loadRoomClient", function () {
        if (!socket.user) return
        socketIo.to(`user:${socket.user.id}`).to('staff').emit("loadRoomServer", { data: {} });
    })
});
let port = process.env.PORT || 6969;

// Production mà thiếu JWT_SECRET thì không chạy: token sẽ bị ký bằng khoá rỗng
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
    console.error('[security] Thiếu JWT_SECRET (>= 32 ký tự) trong .env, dừng server.')
    process.exit(1)
}

// Nâng cấp DB (thêm cột/bảng mới nếu thiếu) rồi mới mở cổng
upgradeSchema()
    .catch(e => console.error('[schema] Nâng cấp DB lỗi, kiểm tra kết nối MySQL hoặc chạy tay các file trong ecomAPI/sql/:', e.message))
    .finally(() => {
        server.listen(port, () => {
            console.log("Backend Nodejs is running on the port : " + port)
        });
        startRentalReminderSchedule()
    })
