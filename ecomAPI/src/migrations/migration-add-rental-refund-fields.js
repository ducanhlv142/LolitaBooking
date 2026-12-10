'use strict';
module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.addColumn('RentalBookings', 'refundStatus', { type: Sequelize.STRING });
        await queryInterface.addColumn('RentalBookings', 'refundAmount', { type: Sequelize.BIGINT });
        await queryInterface.addColumn('RentalBookings', 'refundedAt', { type: Sequelize.DATEONLY });
        await queryInterface.addColumn('RentalBookings', 'refundNote', { type: Sequelize.STRING });
    },
    down: async (queryInterface) => {
        for (const c of ['refundStatus', 'refundAmount', 'refundedAt', 'refundNote']) {
            await queryInterface.removeColumn('RentalBookings', c);
        }
    }
};
