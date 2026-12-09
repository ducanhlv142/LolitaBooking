import commentService from '../services/commentService'
import db from '../models/index';
import { isStaff } from '../middlewares/jwtVerify';

// Chỉ người viết hoặc staff được xoá review/comment
let canDeleteComment = async (user, id) => {
    if (!id) return false
    let c = await db.Comment.findOne({ where: { id }, raw: true })
    if (!c) return false
    return isStaff(user) || String(c.userId) === String(user.id)
}

let createNewReview = async (req, res) => {
    try {
        let data = await commentService.createNewReview(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let getAllReviewByProductId = async (req, res) => {
    try {

        let data = await commentService.getAllReviewByProductId(req.query.id);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let ReplyReview = async (req, res) => {
    try {

        let data = await commentService.ReplyReview(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let deleteReview = async (req, res) => {
    try {

        if (!(await canDeleteComment(req.user, req.body.id))) {
            return res.status(403).json({ errCode: 403, errMessage: 'Bạn không có quyền xoá mục này' })
        }
        if (!(await canDeleteComment(req.user, req.body.id))) {
            return res.status(403).json({ errCode: 403, errMessage: 'Bạn không có quyền xoá mục này' })
        }
        let data = await commentService.deleteReview(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let createNewComment = async (req, res) => {
    try {
        let data = await commentService.createNewComment(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let getAllCommentByBlogId = async (req, res) => {
    try {

        let data = await commentService.getAllCommentByBlogId(req.query.id);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let ReplyComment = async (req, res) => {
    try {

        let data = await commentService.ReplyComment(req.body);
        return res.status(200).json(data);
    } catch (error) {
        console.log(error)
        return res.status(200).json({
            errCode: -1,
            errMessage: 'Error from server'
        })
    }
}
let deleteComment = async (req, res) => {
    try {

        if (!(await canDeleteComment(req.user, req.body.id))) {
            return res.status(403).json({ errCode: 403, errMessage: 'Bạn không có quyền xoá mục này' })
        }
        if (!(await canDeleteComment(req.user, req.body.id))) {
            return res.status(403).json({ errCode: 403, errMessage: 'Bạn không có quyền xoá mục này' })
        }
        let data = await commentService.deleteComment(req.body);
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
    createNewReview: createNewReview,
    getAllReviewByProductId: getAllReviewByProductId,
    ReplyReview: ReplyReview,
    deleteReview: deleteReview,
    createNewComment:createNewComment,
    getAllCommentByBlogId:getAllCommentByBlogId,
    deleteComment:deleteComment,
    ReplyComment:ReplyComment

}