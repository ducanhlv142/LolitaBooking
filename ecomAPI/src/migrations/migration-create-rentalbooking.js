'use strict';
module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.createTable('RentalBookings', {
            id: { allowNull: false, autoIncrement: true, primaryKey: true, type: Sequelize.INTEGER },
            code: { type: Sequelize.STRING, unique: true },
            userId: { type: Sequelize.INTEGER },
            addressUserId: { type: Sequelize.INTEGER },
            typeShipId: { type: Sequelize.INTEGER },
            productDetailSizeId: { type: Sequelize.INTEGER },
            quantity: { type: Sequelize.INTEGER },
            startDate: { type: Sequelize.DATEONLY },
            endDate: { type: Sequelize.DATEONLY },
            days: { type: Sequelize.INTEGER },
            pricePerDay: { type: Sequelize.BIGINT },
            rentTotal: { type: Sequelize.BIGINT },
            deposit: { type: Sequelize.BIGINT },
            shipFee: { type: Sequelize.BIGINT },
            total: { type: Sequelize.BIGINT },
            lateFeePerDay: { type: Sequelize.BIGINT },
            statusId: { type: Sequelize.STRING },
            isPaymentOnline: { type: Sequelize.INTEGER },
            paymentRef: { type: Sequelize.STRING, unique: true },
            returnedAt: { type: Sequelize.DATEONLY },
            lateDays: { type: Sequelize.INTEGER },
            lateFee: { type: Sequelize.BIGINT },
            damageFee: { type: Sequelize.BIGINT },
            depositRefund: { type: Sequelize.BIGINT },
            extraCharge: { type: Sequelize.BIGINT },
            note: { type: Sequelize.STRING },
            adminNote: { type: Sequelize.STRING },
            createdAt: { allowNull: false, type: Sequelize.DATE },
            updatedAt: { allowNull: false, type: Sequelize.DATE }
        });
        await queryInterface.addIndex('RentalBookings', ['productDetailSizeId', 'startDate', 'endDate']);
    },
    down: async (queryInterface) => {
        await queryInterface.dropTable('RentalBookings');
    }
};
