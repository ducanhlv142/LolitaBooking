'use strict';

const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductDetailSize extends Model {
        static associate(models) {
            ProductDetailSize.belongsTo(models.Allcode, { foreignKey: 'sizeId', targetKey: 'code', as: 'sizeData' })
        }
    };
    ProductDetailSize.init({
        productdetailId: DataTypes.INTEGER,
        width: DataTypes.STRING,
        height: DataTypes.STRING,
        weight: DataTypes.STRING,
        sizeId: DataTypes.STRING,
        // Số bộ của size này dành cho thuê (tách riêng với hàng bán)
        rentQuantity: { type: DataTypes.INTEGER, defaultValue: 0 },
        // Số đo người mặc vừa size này (cm / kg). Dùng cho gợi ý size.
        bustMin: DataTypes.INTEGER,
        bustMax: DataTypes.INTEGER,
        waistMin: DataTypes.INTEGER,
        waistMax: DataTypes.INTEGER,
        fitHeightMin: DataTypes.INTEGER,
        fitHeightMax: DataTypes.INTEGER,
        fitWeightMin: DataTypes.INTEGER,
        fitWeightMax: DataTypes.INTEGER,
    }, {
        sequelize,
        modelName: 'ProductDetailSize',
    });
    return ProductDetailSize;
};