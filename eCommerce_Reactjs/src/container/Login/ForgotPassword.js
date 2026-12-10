import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { sendForgotPasswordEmailService, resetPasswordService } from '../../services/userService';
import Mascot from '../../component/Lolita/Mascot';
import './ForgotPassword.scss';

// /forgot-password: nhập email để nhận link
// /verify-forgotpassword?token=…&userId=…: đặt mật khẩu mới (link trong email, hết hạn sau 30 phút)
function ForgotPassword() {
    const location = useLocation()
    const params = new URLSearchParams(location.search)
    const token = params.get('token')
    const userId = params.get('userId')
    const isReset = location.pathname.startsWith('/verify-forgotpassword')

    const [email, setEmail] = useState('')
    const [sent, setSent] = useState(false)
    const [password, setPassword] = useState('')
    const [confirm, setConfirm] = useState('')
    const [done, setDone] = useState(false)
    const [loading, setLoading] = useState(false)

    const send = async (e) => {
        e.preventDefault()
        if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error('Email chưa đúng định dạng')
        setLoading(true)
        const res = await sendForgotPasswordEmailService(email.trim())
        setLoading(false)
        if (res && res.errCode === 0) setSent(true)
        else toast.error(res && res.errMessage ? res.errMessage : 'Gửi email thất bại')
    }

    const reset = async (e) => {
        e.preventDefault()
        if (password.length < 6) return toast.error('Mật khẩu mới cần ít nhất 6 ký tự')
        if (password !== confirm) return toast.error('Hai mật khẩu chưa khớp')
        setLoading(true)
        const res = await resetPasswordService({ id: userId, token, password })
        setLoading(false)
        if (res && res.errCode === 0) { setDone(true); toast.success('Đổi mật khẩu thành công') }
        else toast.error(res && res.errMessage ? res.errMessage : 'Đổi mật khẩu thất bại')
    }

    return (
        <div className="lo-forgot">
            <div className="lo-forgot-card">
                <Mascot className="lo-forgot-mascot" />
                {!isReset && !sent && <form onSubmit={send}>
                    <h2>Quên mật khẩu?</h2>
                    <p>Nhập email đã đăng ký, tụi mình gửi link đặt lại mật khẩu (dùng được trong 30 phút).</p>
                    <input className="form-control" type="email" placeholder="email@vidu.com" value={email} onChange={e => setEmail(e.target.value)} required />
                    <button className="main_btn" type="submit" disabled={loading}>{loading ? 'Đang gửi…' : 'Gửi link'}</button>
                </form>}
                {!isReset && sent && <>
                    <h2>Kiểm tra hộp thư nhé ✉</h2>
                    <p>Nếu <b>{email}</b> đã đăng ký, email đặt lại mật khẩu sẽ tới trong vài phút (xem cả mục Spam).</p>
                </>}
                {isReset && !done && <form onSubmit={reset}>
                    <h2>Đặt mật khẩu mới</h2>
                    {!token || !userId
                        ? <p className="lo-forgot-err">Link không hợp lệ. Hãy <Link to="/forgot-password">yêu cầu link mới</Link>.</p>
                        : <>
                            <input className="form-control" type="password" placeholder="Mật khẩu mới (ít nhất 6 ký tự)" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
                            <input className="form-control" type="password" placeholder="Nhập lại mật khẩu mới" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" />
                            <button className="main_btn" type="submit" disabled={loading}>{loading ? 'Đang lưu…' : 'Đổi mật khẩu'}</button>
                        </>}
                </form>}
                {isReset && done && <>
                    <h2>Xong rồi ♡</h2>
                    <p>Mật khẩu đã được đổi. Đăng nhập lại bằng mật khẩu mới nhé.</p>
                </>}
                <p className="lo-forgot-back"><Link to="/login">← Về trang đăng nhập</Link></p>
            </div>
        </div>
    )
}

export default ForgotPassword;
