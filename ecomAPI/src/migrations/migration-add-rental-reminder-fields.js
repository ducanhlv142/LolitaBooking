'use strict';
module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.addColumn('RentalBookings', 'dueReminderSentAt', { type: Sequelize.DATEONLY });
        await queryInterface.addColumn('RentalBookings', 'overdueNotifiedOn', { type: Sequelize.DATEONLY });
    },
    down: async (queryInterface) => {
        await queryInterface.removeColumn('RentalBookings', 'dueReminderSentAt');
        await queryInterface.removeColumn('RentalBookings', 'overdueNotifiedOn');
    }
};
