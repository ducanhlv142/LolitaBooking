import React from 'react';

export const RENTAL_FIELD_DEFAULTS = {
    saleEnabled: true, rentEnabled: false,
    rentPricePerDay: '', rentDeposit: '', lateFeePerDay: '', minRentDays: '', maxRentDays: '',
}
export const pickRentalFields = (v) => ({
    saleEnabled: !!v.saleEnabled,
    rentEnabled: !!v.rentEnabled,
    rentPricePerDay: v.rentPricePerDay,
    rentDeposit: v.rentDeposit,
    lateFeePerDay: v.lateFeePerDay,
    minRentDays: v.minRentDays,
    maxRentDays: v.maxRentDays,
})
export const rentalFieldsFromData = (d) => {
    const out = {}
    Object.keys(RENTAL_FIELD_DEFAULTS).forEach(k => {
        if (k === 'saleEnabled') out[k] = !(d[k] === false || d[k] === 0)
        else if (k === 'rentEnabled') out[k] = d[k] === true || d[k] === 1
        else out[k] = d[k] === null || d[k] === undefined ? '' : d[k]
    })
    return out
}

// Khối "Bán / Cho thuê" trong form thêm / sửa loại sản phẩm (admin)
function RentalFields({ values, onChange }) {
    const set = (name, value) => onChange({ target: { name, value } })
    const num = (name, label, placeholder) => (
        <div className="form-group col-md-4">
            <label>{label}</label>
            <input type="number" min="0" className="form-control" name={name} value={values[name]} placeholder={placeholder}
                onChange={(e) => set(name, e.target.value)} />
        </div>
    )
    return (
        <div style={{ border: '1px dashed #ccc', borderRadius: '6px', padding: '10px', marginBottom: '15px' }}>
            <div style={{ display: 'flex', gap: '20px', marginBottom: '8px' }}>
                <label style={{ margin: 0 }}>
                    <input type="checkbox" checked={!!values.saleEnabled} onChange={(e) => set('saleEnabled', e.target.checked)} /> Cho phép bán
                </label>
                <label style={{ margin: 0 }}>
                    <input type="checkbox" checked={!!values.rentEnabled} onChange={(e) => set('rentEnabled', e.target.checked)} /> Cho thuê
                </label>
            </div>
            {values.rentEnabled &&
                <div className="form-row">
                    {num('rentPricePerDay', 'Giá thuê / ngày (đ)')}
                    {num('rentDeposit', 'Tiền cọc / bộ (đ)')}
                    {num('lateFeePerDay', 'Phí trả trễ / ngày (đ)')}
                    {num('minRentDays', 'Thuê tối thiểu (ngày)', '1')}
                    {num('maxRentDays', 'Thuê tối đa (ngày)', '14')}
                    <div className="form-group col-md-4"><small>Số bộ cho thuê của từng size nhập ở phần quản lý size.</small></div>
                </div>
            }
        </div>
    )
}

export default RentalFields;
