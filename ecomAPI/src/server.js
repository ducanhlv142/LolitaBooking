import express from "express";
import bodyParser from "body-parser";
import viewEngine from "./config/viewEngine";
import initwebRoutes from "./route/web";
import connectDB from "./config/connectDB";
import http from 'http'
import {sendMessage} from './services/messageService'
require('dotenv').config();
let app = express();

// Chỉ cho phép frontend đã khai báo trong URL_REACT (có thể nhiều URL, ngăn cách bằng dấu phẩy)
const allowedOrigins = (process.env.URL_REACT || 'http://localhost:5000')
    .split(',').map(s => s.trim()).filter(Boolean);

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
socketIo.on("connection", (socket) => { 
    console.log("New client connected" + socket.id); 
  
    socket.on("sendDataClient", function(data) { 
      sendMessage(data)
      socketIo.emit("sendDataServer", { data });
    })
    socket.on("loadRoomClient", function(data) { 
    
      socketIo.emit("loadRoomServer", { data });
    })
    socket.on("disconnect", () => {
      console.log("Client disconnected"); 
    });
  });
let port = process.env.PORT || 6969;

server.listen(port, () => {
    console.log("Backend Nodejs is running on the port : " + port)
});
