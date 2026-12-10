import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import { getMyRentalsService, cancelRentalService } from '../../services/userService';
import CommonUtils from '../../utils/CommonUtils';
import { RENTAL_STATUS_LABEL, RENTAL_STATUS_COLOR, formatDate } from '../../component/Rental/rentalStatus';

const money = (v) => CommonUtils.formatter.format(Number(v) || 0)

// Trang "Đơn thuê" của khách
function RentalUser() {
    const [data, setData] = useState([])
    const [filter, setFilter] = useState('ALL')

    let load = async () => {
        let res = await getMyRentalsService()
        if (res && res.errCode === 0) setData(res.data || [])
    }
    useEffect(() => { load() }, [])

    let handleCancel = async (item) => {
        if (!window.confirm(`Huỷ đơn thuê ${item.code}?`)) return
        let res = await cancelRentalService({ id: item.id })
        if (res && res.errCode === 0) {
            toast.success(res.refundNote || 'Đã huỷ đơn thuê')
            load()
        } else {
            toast.error(res && res.errMessage ? res.errMessage : 'Huỷ thất bại')
        }
    }

    const rows = filter === 'ALL' ? data : data.filter(x => x.statusId === filter)
    return (
        <div className="col-md-9" style={{ background: '#fff', padding: '16px' }}>
            <h4>Đơn thuê váy</h4>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
                {['ALL', 'B1', 'B2', 'B3', 'B4', 'B5'].map(k => (
                    <button key={k} type="button" onClick={() => setFilter(k)}
                        className={'btn btn-sm ' + (filter === k ? 'btn-dark' : 'btn-outline-secondary')}>
                        {k === 'ALL' ? 'Tất cả' : RENTAL_STATUS_LABEL[k]}
                    </button>
                ))}
            </div>
            {rows.length === 0 && <p>Chưa có đơn thuê nào.</p>}
            {rows.map(item => (
                <div key={item.id} style={{ border: '1px solid #eee', borderRadius: '6px', padding: '12px', marginBottom: '10px', display: 'flex', gap: '12px' }}>
                    {item.image && <img src={item.image} alt="" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '4px' }} />}
                    <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <b>{item.productId ? <Link to={`/detail-product/${item.productId}`}>{item.productName}</Link> : item.productName}</b>
                            <span style={{ color: RENTAL_STATUS_COLOR[item.statusId], fontWeight: 600 }}>{RENTAL_STATUS_LABEL[item.statusId]}</span>
                        </div>
                        <div>Mã đơn: {item.code} · Size {item.sizeLabel} · {item.quantity} bộ</div>
                        <div>Nhận {formatDate(item.startDate)} → trả {formatDate(item.endDate)} ({item.days} ngày)</div>
                        <div>
                            Thuê {money(item.rentTotal)} + cọc {money(item.deposit)}{Number(item.shipFee) > 0 ? ` + ship ${money(item.shipFee)}` : ''} = <b>{money(item.total)}</b>
                            {item.isPaymentOnline ? ' (đã thanh toán online)' : ' (trả khi nhận đồ)'}
                        </div>
                        {item.statusId === 'B4' &&
                            <div style={{ marginTop: '4px' }}>
                                Trả ngày {formatDate(item.returnedAt)}
                                {item.lateDays > 0 ? ` · trễ ${item.lateDays} ngày (${money(item.lateFee)})` : ''}
                                {Number(item.damageFee) > 0 ? ` · phí hư hỏng ${money(item.damageFee)}` : ''}
                                {' · '}hoàn cọc <b>{money(item.depositRefund)}</b>
                                {Number(item.extraCharge) > 0 ? <span style={{ color: '#c62828' }}> · cần trả thêm {money(item.extraCharge)}</span> : ''}
                            </div>
                        }
                        {item.refundStatus === 'PENDING' &&
                            <div style={{ color: '#e67e22' }}>Shop đang hoàn {money(item.refundAmount)} cho bạn</div>}
                        {item.refundStatus === 'DONE' &&
                            <div style={{ color: '#27ae60' }}>✔ Đã hoàn {money(item.refundAmount)} ngày {formatDate(item.refundedAt)}{item.refundNote ? ` (${item.refundNote})` : ''}</div>}
                        {item.adminNote && <div><i>Shop ghi chú: {item.adminNote}</i></div>}
                        {item.statusId === 'B1' &&
                            <button type="button" className="btn btn-sm btn-outline-danger" style={{ marginTop: '6px' }} onClick={() => handleCancel(item)}>Huỷ đơn</button>}
                    </div>
                </div>
            ))}
        </div>
    )
}

export default RentalUser;
