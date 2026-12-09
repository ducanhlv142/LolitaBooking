'use strict';
module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.addColumn('OrderProducts', 'paymentRef', {
            type: Sequelize.STRING,
            allowNull: true,
            unique: true,
        });
    },
    down: async (queryInterface, Sequelize) => {
        await queryInterface.removeColumn('OrderProducts', 'paymentRef');
    }
};
