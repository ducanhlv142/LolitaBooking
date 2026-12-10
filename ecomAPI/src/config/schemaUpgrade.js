// Tự nâng cấp DB khi server khởi động: thêm cột / bảng mới nếu DB còn là bản cũ.
// Chỉ THÊM (cột thiếu, bảng thiếu, index unique), không xoá hay sửa dữ liệu có sẵn.
// Chạy nhiều lần vẫn an toàn. Tắt bằng AUTO_SCHEMA_UPGRADE=false trong .env.
import db from "../models/index";

const COLUMN_UPGRADES = {
    OrderProduct: ['paymentRef', 'refundStatus', 'refundAmount', 'refundedAt', 'refundNote'],
    ProductDetail: ['saleEnabled', 'rentEnabled', 'rentPricePerDay', 'rentDeposit', 'lateFeePerDay', 'minRentDays', 'maxRentDays'],
    RentalBooking: ['dueReminderSentAt', 'overdueNotifiedOn', 'refundStatus', 'refundAmount', 'refundedAt', 'refundNote'],
    ProductDetailSize: ['rentQuantity', 'bustMin', 'bustMax', 'waistMin', 'waistMax', 'fitHeightMin', 'fitHeightMax', 'fitWeightMin', 'fitWeightMax'],
}

const UNIQUE_INDEXES = [
    { model: 'OrderProduct', field: 'paymentRef', name: 'orderproducts_paymentRef_unique' },
]

let tableNameOf = (model) => {
    const t = model.getTableName()
    return typeof t === 'string' ? t : t.tableName
}

// MySQL trên Windows thường lưu tên bảng chữ thường (orderproducts), Sequelize gọi OrderProducts
let findTable = async (qi, model) => {
    const wanted = tableNameOf(model)
    const tables = (await qi.showAllTables()).map(t => (typeof t === 'string' ? t : t.tableName))
    return tables.find(t => t === wanted) || tables.find(t => t.toLowerCase() === wanted.toLowerCase()) || null
}

let upgradeSchema = async (logger = console) => {
    if (String(process.env.AUTO_SCHEMA_UPGRADE).toLowerCase() === 'false') return { skipped: true }
    const qi = db.sequelize.getQueryInterface()
    const done = []

    for (const [modelName, fields] of Object.entries(COLUMN_UPGRADES)) {
        const model = db[modelName]
        const table = await findTable(qi, model)
        if (!table) continue // bảng chưa có: để sync bên dưới / import SQL lo
        const existing = await qi.describeTable(table)
        const existingLower = Object.keys(existing).map(c => c.toLowerCase())
        for (const field of fields) {
            if (existingLower.includes(field.toLowerCase())) continue
            const attr = model.rawAttributes[field]
            const def = { type: attr.type, allowNull: true }
            if (attr.defaultValue !== undefined) def.defaultValue = attr.defaultValue
            await qi.addColumn(table, field, def)
            done.push(`${table}.${field}`)
        }
    }

    for (const idx of UNIQUE_INDEXES) {
        const table = await findTable(qi, db[idx.model])
        if (!table) continue
        const indexes = await qi.showIndex(table)
        const has = indexes.some(i => i.unique && (i.fields || []).some(f => (f.attribute || f.name) === idx.field))
        if (!has) {
            try {
                await qi.addIndex(table, [idx.field], { unique: true, name: idx.name })
                done.push(`unique ${table}.${idx.field}`)
            } catch (e) {
                logger.warn(`[schema] Không tạo được unique index ${idx.name}: ${e.message}`)
            }
        }
    }

    // Bảng mới (chỉ tạo khi chưa có, không đụng bảng cũ)
    if (!(await findTable(qi, db.RentalBooking))) {
        await db.RentalBooking.sync()
        done.push(tableNameOf(db.RentalBooking))
    }

    if (done.length) logger.log(`[schema] Đã nâng cấp DB: ${done.join(', ')}`)
    return { done }
}

module.exports = { upgradeSchema }
