import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
    getRentalAvailabilityService, quoteRentalService, createRentalService, createRentalVnpayService,
    getAllAddressUserByUserIdService, getAllTypeShip
} from '../../services/userService';
import CommonUtils from '../../utils/CommonUtils';
import './RentalBox.scss';

const money = (v) => CommonUtils.formatter.format(Number(v) || 0)
const addDays = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)
const todayVN = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)

// Khung "Thuê váy" ở trang sản phẩm.
// props: detail (ProductDetail đang chọn), size (ProductDetailSize đang chọn), userId
function RentalBox({ detail, size, userId }) {
    const [calendar, setCalendar] = useState(null)
    const [form, setForm] = useState({ startDate: '', endDate: '', quantity: 1, delivery: 'pickup', addressUserId: '', typeShipId: '', payment: 'cod', note: '' })
    const [quote, setQuote] = useState(null)
    const [quoteError, setQuoteError] = useState('')
    const [addresses, setAddresses] = useState([])
    const [typeShips, setTypeShips] = useState([])
    const [loading, setLoading] = useState(false)

    const sizeId = size && size.id
    const rentable = detail && detail.rentEnabled && size && Number(size.rentQuantity) > 0

    useEffect(() => {
        setCalendar(null)
        setQuote(null)
        if (!rentable) return
        getRentalAvailabilityService(sizeId, 60).then(res => {
            if (res && res.errCode === 0) setCalendar(res.data)
        })
    }, [sizeId, rentable])

    useEffect(() => {
        if (!userId) return
        getAllAddressUserByUserIdService(userId).then(res => {
            if (res && res.errCode === 0) setAddresses(res.data || [])
        })
        getAllTypeShip({ limit: '', offset: '', keyword: '' }).then(res => {
            if (res && res.errCode === 0) setTypeShips(res.data || [])
        })
    }, [userId])

    const payload = useMemo(() => ({
        productDetailSizeId: sizeId,
        quantity: form.quantity,
        startDate: form.startDate,
        endDate: form.endDate,
        addressUserId: form.delivery === 'ship' ? form.addressUserId : null,
        typeShipId: form.delivery === 'ship' ? form.typeShipId : null,
        note: form.note,
    }), [sizeId, form])

    // Báo giá do server tính mỗi khi đổi ngày / số lượng / cách nhận đồ
    useEffect(() => {
        setQuote(null)
        setQuoteError('')
        if (!rentable || !userId || !form.startDate || !form.endDate) return
        if (form.delivery === 'ship' && (!form.addressUserId || !form.typeShipId)) return
        let cancelled = false
        quoteRentalService(payload).then(res => {
            if (cancelled) return
            if (res && res.errCode === 0) setQuote(res.data)
            else setQuoteError(res && res.errMessage ? res.errMessage : 'Không báo giá được')
        })
        return () => { cancelled = true }
    }, [payload, rentable, userId, form.startDate, form.endDate, form.delivery, form.addressUserId, form.typeShipId])

    if (!detail || !detail.rentEnabled) return null
    if (!rentable) {
        return <div className="rental-box"><b>Thuê váy</b><p>Size này hiện không có đồ cho thuê, hãy chọn size khác.</p></div>
    }

    const onChange = (e) => {
        const { name, value } = e.target
        let next = { ...form, [name]: value }
        if (name === 'startDate' && next.endDate && next.endDate < value) next.endDate = ''
        setForm(next)
    }

    const pickDate = (date, available) => {
        if (!available) return
        if (!form.startDate || (form.startDate && form.endDate) || date < form.startDate) {
            setForm({ ...form, startDate: date, endDate: '' })
        } else {
            setForm({ ...form, endDate: date })
        }
    }

    const inRange = (date) => form.startDate && form.endDate && date >= form.startDate && date <= form.endDate

    const submit = async () => {
        if (!userId) return toast.error('Đăng nhập để đặt thuê')
        if (!quote) return toast.error(quoteError || 'Chọn ngày nhận và ngày trả')
        setLoading(true)
        try {
            if (form.payment === 'vnpay') {
                const res = await createRentalVnpayService({ ...payload, language: 'vn' })
                if (res && res.errCode === 200 && res.link) {
                    localStorage.setItem('orderData', JSON.stringify({ kind: 'rental', checkoutToken: res.checkoutToken }))
                    window.location.href = res.link
                    return
                }
                toast.error(res && res.errMessage ? res.errMessage : 'Không tạo được thanh toán VNPay')
            } else {
                const res = await createRentalService(payload)
                if (res && res.errCode === 0) {
                    toast.success(`Đặt thuê thành công. Mã đơn ${res.code}`)
                    setTimeout(() => { window.location.href = '/user/rental/' + userId }, 1500)
                    return
                }
                toast.error(res && res.errMessage ? res.errMessage : 'Đặt thuê thất bại')
            }
        } finally {
            setLoading(false)
        }
    }

    const today = todayVN()
    return (
        <div className="rental-box">
            <div className="rental-head">
                <b>Thuê váy</b>
                <span>{money(detail.rentPricePerDay)} / ngày</span>
            </div>
            <small>
                Cọc {money(detail.rentDeposit)} / bộ (hoàn lại khi trả đồ){Number(detail.lateFeePerDay) > 0 ? `, trả trễ ${money(detail.lateFeePerDay)} / ngày` : ''}.
                {calendar ? ` Thuê ${calendar.minRentDays}–${calendar.maxRentDays} ngày.` : ''}
            </small>

            {calendar &&
                <div className="rental-calendar" title="Bấm ngày nhận rồi bấm ngày trả">
                    {calendar.days.slice(0, 42).map(d => (
                        <div key={d.date}
                            className={'rc-day' + (d.available > 0 ? '' : ' full') + (inRange(d.date) || d.date === form.startDate ? ' picked' : '')}
                            onClick={() => pickDate(d.date, d.available > 0)}>
                            <span>{d.date.slice(8, 10)}/{d.date.slice(5, 7)}</span>
                            <small>{d.available > 0 ? `còn ${d.available}` : 'kín'}</small>
                        </div>
                    ))}
                </div>
            }

            <div className="rental-row">
                <label>Ngày nhận
                    <input type="date" className="form-control" name="startDate" min={today} value={form.startDate} onChange={onChange} />
                </label>
                <label>Ngày trả
                    <input type="date" className="form-control" name="endDate" min={form.startDate || today} value={form.endDate} onChange={onChange} />
                </label>
                <label>Số bộ
                    <input type="number" className="form-control" name="quantity" min="1" max={size.rentQuantity} value={form.quantity} onChange={onChange} />
                </label>
            </div>

            <div className="rental-row">
                <label>Nhận đồ
                    <select className="form-control" name="delivery" value={form.delivery} onChange={onChange}>
                        <option value="pickup">Nhận tại shop</option>
                        <option value="ship">Giao tận nơi</option>
                    </select>
                </label>
                {form.delivery === 'ship' && <>
                    <label>Địa chỉ
                        <select className="form-control" name="addressUserId" value={form.addressUserId} onChange={onChange}>
                            <option value="">-- chọn --</option>
                            {addresses.map(a => <option key={a.id} value={a.id}>{a.shipName} - {a.shipAdress}</option>)}
                        </select>
                    </label>
                    <label>Vận chuyển
                        <select className="form-control" name="typeShipId" value={form.typeShipId} onChange={onChange}>
                            <option value="">-- chọn --</option>
                            {typeShips.map(t => <option key={t.id} value={t.id}>{t.type} ({money(t.price)})</option>)}
                        </select>
                    </label>
                </>}
                <label>Thanh toán
                    <select className="form-control" name="payment" value={form.payment} onChange={onChange}>
                        <option value="cod">Trả khi nhận đồ</option>
                        <option value="vnpay">VNPay</option>
                    </select>
                </label>
            </div>
            <input className="form-control" name="note" placeholder="Ghi chú (dịp mặc, giờ nhận đồ...)" value={form.note} onChange={onChange} />

            {!userId && <p className="rental-warn">Đăng nhập để xem giá và đặt thuê.</p>}
            {quoteError && <p className="rental-warn">{quoteError}</p>}
            {quote &&
                <div className="rental-quote">
                    <div><span>Tiền thuê ({quote.days} ngày × {quote.quantity} bộ)</span><b>{money(quote.rentTotal)}</b></div>
                    <div><span>Tiền cọc (hoàn lại)</span><b>{money(quote.deposit)}</b></div>
                    {quote.shipFee > 0 && <div><span>Phí vận chuyển</span><b>{money(quote.shipFee)}</b></div>}
                    {quote.freeShip && <div><span>Phí vận chuyển</span><b style={{ color: '#27ae60' }}>Miễn phí ♡</b></div>}
                    <div className="total"><span>Tổng trả trước</span><b>{money(quote.total)}</b></div>
                </div>
            }
            <button type="button" className="main_btn" disabled={loading || !quote} onClick={submit}>
                {loading ? 'Đang xử lý...' : 'Đặt thuê'}
            </button>
        </div>
    )
}

export default RentalBox;
