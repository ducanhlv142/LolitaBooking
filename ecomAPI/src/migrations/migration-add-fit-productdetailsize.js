'use strict';
const FIELDS = ['bustMin', 'bustMax', 'waistMin', 'waistMax', 'fitHeightMin', 'fitHeightMax', 'fitWeightMin', 'fitWeightMax'];
module.exports = {
    up: async (queryInterface, Sequelize) => {
        for (const f of FIELDS) {
            await queryInterface.addColumn('ProductDetailSizes', f, { type: Sequelize.INTEGER, allowNull: true });
        }
    },
    down: async (queryInterface) => {
        for (const f of FIELDS) {
            await queryInterface.removeColumn('ProductDetailSizes', f);
        }
    }
};
