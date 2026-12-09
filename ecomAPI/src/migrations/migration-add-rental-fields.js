'use strict';
module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.addColumn('ProductDetails', 'saleEnabled', { type: Sequelize.BOOLEAN, defaultValue: true });
        await queryInterface.addColumn('ProductDetails', 'rentEnabled', { type: Sequelize.BOOLEAN, defaultValue: false });
        await queryInterface.addColumn('ProductDetails', 'rentPricePerDay', { type: Sequelize.BIGINT });
        await queryInterface.addColumn('ProductDetails', 'rentDeposit', { type: Sequelize.BIGINT });
        await queryInterface.addColumn('ProductDetails', 'lateFeePerDay', { type: Sequelize.BIGINT });
        await queryInterface.addColumn('ProductDetails', 'minRentDays', { type: Sequelize.INTEGER });
        await queryInterface.addColumn('ProductDetails', 'maxRentDays', { type: Sequelize.INTEGER });
        await queryInterface.addColumn('ProductDetailSizes', 'rentQuantity', { type: Sequelize.INTEGER, defaultValue: 0 });
    },
    down: async (queryInterface) => {
        for (const c of ['saleEnabled', 'rentEnabled', 'rentPricePerDay', 'rentDeposit', 'lateFeePerDay', 'minRentDays', 'maxRentDays']) {
            await queryInterface.removeColumn('ProductDetails', c);
        }
        await queryInterface.removeColumn('ProductDetailSizes', 'rentQuantity');
    }
};
