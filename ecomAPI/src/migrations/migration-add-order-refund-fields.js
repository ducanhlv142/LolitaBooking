'use strict';
module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.addColumn('OrderProducts', 'refundStatus', { type: Sequelize.STRING });
        await queryInterface.addColumn('OrderProducts', 'refundAmount', { type: Sequelize.BIGINT });
        await queryInterface.addColumn('OrderProducts', 'refundedAt', { type: Sequelize.DATEONLY });
        await queryInterface.addColumn('OrderProducts', 'refundNote', { type: Sequelize.STRING });
    },
    down: async (queryInterface) => {
        for (const c of ['refundStatus', 'refundAmount', 'refundedAt', 'refundNote']) {
            await queryInterface.removeColumn('OrderProducts', c);
        }
    }
};
