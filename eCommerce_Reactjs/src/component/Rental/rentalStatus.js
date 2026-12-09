// Trạng thái đơn thuê (khớp với backend rentalService)
export const RENTAL_STATUS_LABEL = {
    B1: 'Chờ xác nhận',
    B2: 'Đã xác nhận',
    B3: 'Đang thuê',
    B4: 'Đã trả',
    B5: 'Đã huỷ',
}
export const RENTAL_STATUS_COLOR = {
    B1: '#f39c12',
    B2: '#2980b9',
    B3: '#8e44ad',
    B4: '#27ae60',
    B5: '#7f8c8d',
}
export const formatDate = (s) => (s ? String(s).slice(0, 10).split('-').reverse().join('/') : '')
