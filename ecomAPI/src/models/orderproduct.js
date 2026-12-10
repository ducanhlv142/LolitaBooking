'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class OrderProduct extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate(models) {
            OrderProduct.belongsTo(models.TypeShip, { foreignKey: 'typeShipId', targetKey: 'id', as: 'typeShipData' })
            OrderProduct.belongsTo(models.Voucher, { foreignKey: 'voucherId', targetKey: 'id', as: 'voucherData' })
            OrderProduct.belongsTo(models.Allcode, { foreignKey: 'statusId', targetKey: 'code', as: 'statusOrderData' })
        }
    };
    OrderProduct.init({

        addressUserId: DataTypes.INTEGER,
        statusId: DataTypes.STRING,
        typeShipId: DataTypes.INTEGER,
        voucherId: DataTypes.INTEGER,
        note: DataTypes.STRING,
        isPaymentOnlien: DataTypes.INTEGER,
        shipperId: DataTypes.INTEGER,
        image: DataTypes.BLOB('long'),
        // Mã giao dịch cổng thanh toán (VNPay TxnRef / PayPal paymentId). UNIQUE để chống tạo đơn 2 lần từ 1 giao dịch
        paymentRef: DataTypes.STRING,
        // Hoàn tiền khi huỷ đơn đã thanh toán online: NONE | PENDING | DONE
        refundStatus: DataTypes.STRING,
        refundAmount: DataTypes.BIGINT,
        refundedAt: DataTypes.DATEONLY,
        refundNote: DataTypes.STRING
    }, {
        sequelize,
        modelName: 'OrderProduct',
    });
    return OrderProduct;
};