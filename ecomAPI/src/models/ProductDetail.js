'use strict';

const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductDetail extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate(models) {
            ProductDetail.belongsTo(models.Product, { foreignKey: 'productId', targetKey: 'id', as: 'productDetailData' })
            ProductDetail.hasMany(models.ProductImage, { foreignKey: 'productdetailId', as: 'productImageData' })
        }
    };
    ProductDetail.init({
        productId: DataTypes.INTEGER,
        nameDetail: DataTypes.STRING,
        originalPrice: DataTypes.BIGINT,
        discountPrice: DataTypes.BIGINT,
        description: DataTypes.TEXT('long'),
        // Bán / cho thuê: một mẫu có thể vừa bán vừa cho thuê
        saleEnabled: { type: DataTypes.BOOLEAN, defaultValue: true },
        rentEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
        rentPricePerDay: DataTypes.BIGINT,  // giá thuê / ngày
        rentDeposit: DataTypes.BIGINT,      // tiền cọc / bộ
        lateFeePerDay: DataTypes.BIGINT,    // phí trả trễ / ngày / bộ
        minRentDays: DataTypes.INTEGER,
        maxRentDays: DataTypes.INTEGER,
    }, {
        sequelize,
        modelName: 'ProductDetail',
    });
    return ProductDetail;
};