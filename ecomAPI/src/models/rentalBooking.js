'use strict';
const { Model } = require('sequelize');
// Đơn thuê váy. Trạng thái:
// B1 Chờ xác nhận, B2 Đã xác nhận, B3 Đang thuê (đã giao đồ), B4 Đã trả (đã tất toán cọc), B5 Đã huỷ
module.exports = (sequelize, DataTypes) => {
    class RentalBooking extends Model {
        static associate(models) {
            RentalBooking.belongsTo(models.ProductDetailSize, { foreignKey: 'productDetailSizeId', targetKey: 'id', as: 'sizeItemData' })
        }
    };
    RentalBooking.init({
        code: DataTypes.STRING,
        userId: DataTypes.INTEGER,
        addressUserId: DataTypes.INTEGER,
        typeShipId: DataTypes.INTEGER,
        productDetailSizeId: DataTypes.INTEGER,
        quantity: DataTypes.INTEGER,
        startDate: DataTypes.DATEONLY,   // ngày nhận đồ
        endDate: DataTypes.DATEONLY,     // ngày phải trả đồ
        days: DataTypes.INTEGER,
        pricePerDay: DataTypes.BIGINT,
        rentTotal: DataTypes.BIGINT,
        deposit: DataTypes.BIGINT,
        shipFee: DataTypes.BIGINT,
        total: DataTypes.BIGINT,         // = rentTotal + deposit + shipFee (số tiền khách trả trước)
        lateFeePerDay: DataTypes.BIGINT,
        statusId: DataTypes.STRING,
        isPaymentOnline: DataTypes.INTEGER,
        paymentRef: DataTypes.STRING,
        returnedAt: DataTypes.DATEONLY,
        lateDays: DataTypes.INTEGER,
        lateFee: DataTypes.BIGINT,
        damageFee: DataTypes.BIGINT,
        depositRefund: DataTypes.BIGINT, // cọc hoàn lại cho khách
        extraCharge: DataTypes.BIGINT,   // khách phải trả thêm nếu phí > cọc
        note: DataTypes.STRING,
        adminNote: DataTypes.STRING,
        dueReminderSentAt: DataTypes.DATEONLY,  // đã gửi mail nhắc "mai trả đồ"
        overdueNotifiedOn: DataTypes.DATEONLY,  // ngày gần nhất đã gửi mail quá hạn (mỗi ngày tối đa 1 mail)
        // Hoàn tiền: NONE (không cần hoàn) | PENDING (chờ shop hoàn) | DONE (đã hoàn)
        refundStatus: DataTypes.STRING,
        refundAmount: DataTypes.BIGINT,
        refundedAt: DataTypes.DATEONLY,
        refundNote: DataTypes.STRING,
    }, {
        sequelize,
        modelName: 'RentalBooking',
    });
    return RentalBooking;
};
