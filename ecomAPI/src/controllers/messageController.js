import messageService from '../services/messageService'

let createNewRoom = async (req, res) => {
    try {
        let data = await messageService.createNewRoom(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let sendMessage = async (req, res) => {
    try {
        if (!(await messageService.canAccessRoom(req.user, req.body.roomId))) {
            return res.status(403).json({ errCode: 403, errMessage: 'Bạn không có quyền với phòng chat này' })
        }
        let data = await messageService.sendMessage({ ...req.body, userId: req.user.id });
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let loadMessage = async (req, res) => {
    try {
        if (!(await messageService.canAccessRoom(req.user, req.query.roomId))) {
            return res.status(403).json({ errCode: 403, errMessage: 'Bạn không có quyền với phòng chat này' })
        }
        let data = await messageService.loadMessage({ ...req.query, userId: req.user.id });
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let listRoomOfUser = async (req, res) => {
    try {
        let data = await messageService.listRoomOfUser(req.query.userId);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let listRoomOfAdmin = async (req, res) => {
    try {
        let data = await messageService.listRoomOfAdmin();
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
module.exports = {
    createNewRoom: createNewRoom,
    sendMessage:sendMessage,
    loadMessage:loadMessage,
    listRoomOfUser:listRoomOfUser,
    listRoomOfAdmin:listRoomOfAdmin
   
}