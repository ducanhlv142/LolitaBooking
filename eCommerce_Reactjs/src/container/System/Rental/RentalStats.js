import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { getRentalStatsService } from '../../../services/userService';
import CommonUtils from '../../../utils/CommonUtils';
import { RENTAL_STATUS_LABEL, RENTAL_STATUS_COLOR } from '../../../component/Rental/rentalStatus';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);
const money = (v) => CommonUtils.formatter.format(Number(v) || 0)

// Thống kê cho thuê: doanh thu theo tháng, cọc đang giữ, chờ hoàn, top mẫu
function RentalStats() {
    const [months, setMonths] = useState(6)
    const [data, setData] = useState(null)

    useEffect(() => {
        getRentalStatsService(months).then(res => {
            if (res && res.errCode === 0) setData(res.data)
        })
    }, [months])

    if (!data) return <div className="container-fluid px-4"><h1 className="mt-4">Thống kê cho thuê</h1><p>Đang tải…</p></div>

    const labels = data.months.map(m => m.month.split('-').reverse().join('/'))
    const chartData = {
        labels,
        datasets: [
            { label: 'Tiền thuê', data: data.months.map(m => m.rentRevenue), backgroundColor: 'rgba(232, 93, 154, 0.75)', borderRadius: 8 },
            { label: 'Phí trễ + hư hỏng', data: data.months.map(m => m.fees), backgroundColor: 'rgba(183, 156, 232, 0.85)', borderRadius: 8 },
        ],
    }
    const cards = [
        { label: `Doanh thu thuê (${months} tháng)`, value: money(data.totals.rentRevenue), color: '#e85d9a' },
        { label: 'Phí trễ + hư hỏng', value: money(data.totals.fees), color: '#8e6cd1' },
        { label: 'Cọc đang giữ', value: money(data.depositHeld), color: '#2980b9' },
        { label: 'Chờ hoàn cho khách', value: money(data.pendingRefund), color: '#e67e22', link: '/admin/list-rental' },
    ]

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Thống kê cho thuê</h1>
            <div className="row mt-3">
                {cards.map(c => (
                    <div className="col-xl-3 col-md-6 mb-3" key={c.label}>
                        <div className="card shadow-sm" style={{ borderLeft: `5px solid ${c.color}`, borderRadius: '12px' }}>
                            <div className="card-body">
                                <div style={{ color: '#8a6b7b', fontSize: '13px' }}>{c.label}</div>
                                <div style={{ fontSize: '22px', fontWeight: 800, color: c.color }}>{c.value}</div>
                                {c.link && <Link to={c.link} style={{ fontSize: '12px' }}>Xem đơn →</Link>}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            {data.overdue > 0 &&
                <div className="alert alert-warning">Có <b>{data.overdue}</b> đơn đang thuê đã quá hạn trả. <Link to="/admin/list-rental">Xem ngay</Link></div>}

            <div className="row">
                <div className="col-xl-8 mb-4">
                    <div className="card">
                        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span><i className="fas fa-chart-bar me-1" /> Doanh thu cho thuê theo tháng (theo ngày nhận đồ)</span>
                            <select className="form-control" style={{ width: '140px' }} value={months} onChange={e => setMonths(+e.target.value)}>
                                <option value={3}>3 tháng</option>
                                <option value={6}>6 tháng</option>
                                <option value={12}>12 tháng</option>
                            </select>
                        </div>
                        <div className="card-body">
                            <Bar data={chartData} options={{
                                responsive: true,
                                plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${money(ctx.parsed.y)}` } } },
                                scales: { x: { stacked: true }, y: { stacked: true, ticks: { callback: (v) => new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(v) } } },
                            }} />
                        </div>
                    </div>
                </div>
                <div className="col-xl-4 mb-4">
                    <div className="card mb-4">
                        <div className="card-header">Đơn theo trạng thái</div>
                        <ul className="list-group list-group-flush">
                            {Object.keys(RENTAL_STATUS_LABEL).map(k => (
                                <li key={k} className="list-group-item d-flex justify-content-between">
                                    <span style={{ color: RENTAL_STATUS_COLOR[k], fontWeight: 600 }}>{RENTAL_STATUS_LABEL[k]}</span>
                                    <b>{data.byStatus[k] || 0}</b>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="card">
                        <div className="card-header">Mẫu được thuê nhiều nhất</div>
                        <ul className="list-group list-group-flush">
                            {data.top.length === 0 && <li className="list-group-item">Chưa có dữ liệu</li>}
                            {data.top.map((t, i) => (
                                <li key={t.productDetailId} className="list-group-item">
                                    <b>{i + 1}.</b> {t.name}
                                    <div style={{ fontSize: '12px', color: '#8a6b7b' }}>{t.count} lượt · {money(t.revenue)}</div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
            <p style={{ fontSize: '12px', color: '#8a6b7b' }}>
                Tháng {labels[0]} – {labels[labels.length - 1]}: {data.totals.bookings} đơn, {data.totals.cancelled} đơn huỷ.
            </p>
        </div>
    )
}

export default RentalStats;
