import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getAllRentalsService, updateRentalStatusService, markRentalRefundedService } from '../../../services/userService';
import CommonUtils from '../../../utils/CommonUtils';
import { RENTAL_STATUS_LABEL, RENTAL_STATUS_COLOR, formatDate } from '../../../component/Rental/rentalStatus';

const money = (v) => CommonUtils.formatter.format(Number(v) || 0)
const todayVN = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)

// Hành động admin được làm ở mỗi trạng thái (khớp ADMIN_TRANSITIONS ở backend)
const ACTIONS = {
    B1: [{ to: 'B2', label: 'Xác nhận' }, { to: 'B5', label: 'Huỷ', danger: true }],
    B2: [{ to: 'B3', label: 'Đã giao đồ' }, { to: 'B5', label: 'Huỷ', danger: true }],
    B3: [{ to: 'B4', label: 'Nhận lại đồ + tất toán' }],
}

function ManageRental() {
    const [data, setData] = useState([])
    const [statusId, setStatusId] = useState('ALL')
    const [date, setDate] = useState('')
    const [refundOnly, setRefundOnly] = useState(false)
    const [returning, setReturning] = useState(null) // đơn đang nhập thông tin trả đồ
    const [returnForm, setReturnForm] = useState({ returnedAt: todayVN(), damageFee: 0, adminNote: '' })

    let load = async () => {
        let res = await getAllRentalsService({ statusId, date, refund: refundOnly ? 'PENDING' : '' })
        if (res && res.errCode === 0) setData(res.data || [])
        else toast.error(res && res.errMessage ? res.errMessage : 'Không tải được đơn thuê')
    }
    useEffect(() => { load() }, [statusId, date, refundOnly])

    // Xác nhận đã hoàn tiền / hoàn cọc (cho sửa số tiền và ghi chú mã giao dịch)
    let markRefunded = async (item) => {
        const amountStr = window.prompt(`Số tiền đã hoàn cho đơn ${item.code} (đ):`, String(item.refundAmount || 0))
        if (amountStr === null) return
        const note = window.prompt('Ghi chú (mã giao dịch, hình thức hoàn…):', '') || ''
        let res = await markRentalRefundedService({ id: item.id, amount: amountStr.replace(/[^0-9]/g, ''), note })
        if (res && res.errCode === 0) { toast.success('Đã ghi nhận hoàn tiền, khách sẽ nhận email'); load() }
        else toast.error(res && res.errMessage ? res.errMessage : 'Cập nhật thất bại')
    }

    let changeStatus = async (item, to, extra = {}) => {
        if (to === 'B5' && !window.confirm(`Huỷ đơn ${item.code}?`)) return
        let res = await updateRentalStatusService({ id: item.id, statusId: to, ...extra })
        if (res && res.errCode === 0) {
            if (to === 'B4' && res.data) {
                const d = res.data
                toast.success(`Đã tất toán: hoàn cọc ${money(d.depositRefund)}${Number(d.extraCharge) > 0 ? `, khách trả thêm ${money(d.extraCharge)}` : ''}`)
            } else {
                toast.success('Cập nhật thành công')
            }
            setReturning(null)
            load()
        } else {
            toast.error(res && res.errMessage ? res.errMessage : 'Cập nhật thất bại')
        }
    }

    let onAction = (item, a) => {
        if (a.to === 'B4') {
            setReturning(item)
            setReturnForm({ returnedAt: todayVN(), damageFee: 0, adminNote: '' })
        } else {
            changeStatus(item, a.to)
        }
    }

    // Xem trước phí trễ / hoàn cọc trước khi bấm xác nhận
    const preview = (() => {
        if (!returning) return null
        const late = Math.max(0, Math.round((Date.parse(returnForm.returnedAt) - Date.parse(returning.endDate)) / 86400000))
        const lateFee = late * (Number(returning.lateFeePerDay) || 0) * (Number(returning.quantity) || 1)
        const charges = lateFee + (Number(returnForm.damageFee) || 0)
        const deposit = Number(returning.deposit) || 0
        return { late, lateFee, refund: Math.max(0, deposit - charges), extra: Math.max(0, charges - deposit) }
    })()

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý đơn thuê</h1>
            <div className="card mb-4">
                <div className="card-header" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select className="form-control" style={{ width: '200px' }} value={statusId} onChange={e => setStatusId(e.target.value)}>
                        <option value="ALL">Tất cả trạng thái</option>
                        {Object.keys(RENTAL_STATUS_LABEL).map(k => <option key={k} value={k}>{RENTAL_STATUS_LABEL[k]}</option>)}
                    </select>
                    <label style={{ margin: 0 }}>Nhận / trả trong ngày:
                        <input type="date" className="form-control" style={{ display: 'inline-block', width: '170px', marginLeft: '6px' }} value={date} onChange={e => setDate(e.target.value)} />
                    </label>
                    {date && <button className="btn btn-sm btn-outline-secondary" onClick={() => setDate('')}>Bỏ lọc ngày</button>}
                    <label style={{ margin: 0 }}>
                        <input type="checkbox" checked={refundOnly} onChange={e => setRefundOnly(e.target.checked)} /> Chỉ đơn chờ hoàn tiền
                    </label>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered" style={{ border: '1' }} width="100%" cellSpacing="0">
                            <thead>
                                <tr>
                                    <th>Mã</th>
                                    <th>Khách</th>
                                    <th>Sản phẩm</th>
                                    <th>Ngày thuê</th>
                                    <th>Tiền</th>
                                    <th>Trạng thái</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.map(item => (
                                    <tr key={item.id}>
                                        <td>{item.code}<br /><small>{item.isPaymentOnline ? 'Đã TT online' : 'Trả khi nhận'}</small></td>
                                        <td>
                                            {item.userData ? `${item.userData.firstName || ''} ${item.userData.lastName || ''}` : ''}<br />
                                            <small>{item.userData ? item.userData.phonenumber || item.userData.email : ''}</small>
                                            {item.addressUser && <><br /><small>Giao: {item.addressUser.shipAdress}</small></>}
                                        </td>
                                        <td>{item.productName}<br /><small>Size {item.sizeLabel} × {item.quantity}</small></td>
                                        <td>{formatDate(item.startDate)} → {formatDate(item.endDate)}<br /><small>{item.days} ngày</small></td>
                                        <td>
                                            Thuê {money(item.rentTotal)}<br />Cọc {money(item.deposit)}
                                            {Number(item.shipFee) > 0 && <><br />Ship {money(item.shipFee)}</>}
                                            {item.statusId === 'B4' && <><br /><b>Hoàn cọc {money(item.depositRefund)}</b>
                                                {Number(item.extraCharge) > 0 && <><br /><b style={{ color: '#c62828' }}>Thu thêm {money(item.extraCharge)}</b></>}</>}
                                        </td>
                                        <td style={{ color: RENTAL_STATUS_COLOR[item.statusId], fontWeight: 600 }}>{RENTAL_STATUS_LABEL[item.statusId]}</td>
                                        <td>
                                            {(ACTIONS[item.statusId] || []).map(a => (
                                                <button key={a.to} type="button" className={'btn btn-sm ' + (a.danger ? 'btn-outline-danger' : 'btn-primary')}
                                                    style={{ margin: '2px' }} onClick={() => onAction(item, a)}>{a.label}</button>
                                            ))}
                                            {item.refundStatus === 'PENDING' &&
                                                <button type="button" className="btn btn-sm btn-warning" style={{ margin: '2px' }} onClick={() => markRefunded(item)}>
                                                    Đã hoàn {money(item.refundAmount)}
                                                </button>}
                                            {item.refundStatus === 'DONE' &&
                                                <div><small style={{ color: '#27ae60' }}>✔ Đã hoàn {money(item.refundAmount)} ({formatDate(item.refundedAt)})</small></div>}
                                            {item.note && <div><small>Khách: {item.note}</small></div>}
                                        </td>
                                    </tr>
                                ))}
                                {data.length === 0 && <tr><td colSpan="7">Không có đơn thuê</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {returning &&
                <div className="card mb-4" style={{ borderColor: '#8e44ad' }}>
                    <div className="card-header"><b>Nhận lại đồ: {returning.code}</b> (hạn trả {formatDate(returning.endDate)}, cọc {money(returning.deposit)})</div>
                    <div className="card-body">
                        <div className="row">
                            <div className="col-md-3 form-group">
                                <label>Ngày khách trả</label>
                                <input type="date" className="form-control" value={returnForm.returnedAt} min={returning.startDate}
                                    onChange={e => setReturnForm({ ...returnForm, returnedAt: e.target.value })} />
                            </div>
                            <div className="col-md-3 form-group">
                                <label>Phí hư hỏng / mất phụ kiện</label>
                                <input type="number" min="0" className="form-control" value={returnForm.damageFee}
                                    onChange={e => setReturnForm({ ...returnForm, damageFee: e.target.value })} />
                            </div>
                            <div className="col-md-6 form-group">
                                <label>Ghi chú cho khách</label>
                                <input className="form-control" value={returnForm.adminNote}
                                    onChange={e => setReturnForm({ ...returnForm, adminNote: e.target.value })} />
                            </div>
                        </div>
                        {preview &&
                            <p>
                                Trễ {preview.late} ngày ({money(preview.lateFee)}) · Hoàn cọc <b>{money(preview.refund)}</b>
                                {preview.extra > 0 && <> · <b style={{ color: '#c62828' }}>Khách trả thêm {money(preview.extra)}</b></>}
                                <br /><small>Số cuối cùng do server tính lại khi xác nhận.</small>
                            </p>
                        }
                        <button className="btn btn-success" onClick={() => changeStatus(returning, 'B4', returnForm)}>Xác nhận đã nhận đồ</button>
                        <button className="btn btn-outline-secondary" style={{ marginLeft: '8px' }} onClick={() => setReturning(null)}>Đóng</button>
                    </div>
                </div>
            }
        </div>
    )
}

export default ManageRental;
