"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            await queryInterface.createTable(
                "home_dashboards",
                {
                    id: {
                        type: Sequelize.UUID,
                        defaultValue: Sequelize.UUIDV4,
                        primaryKey: true,
                        allowNull: false,
                    },
                    tenant: { type: Sequelize.UUID, allowNull: false },
                    user: { type: Sequelize.UUID, allowNull: false },
                    todos: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
                    todoSorting: { type: Sequelize.STRING, allowNull: false, defaultValue: "manual" },
                    notes: { type: Sequelize.TEXT, allowNull: false, defaultValue: "" },
                    createdBy: { type: Sequelize.UUID, allowNull: false },
                    updatedBy: { type: Sequelize.UUID, allowNull: false },
                    deletedBy: { type: Sequelize.UUID, allowNull: true },
                    created: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
                    updated: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
                    deleted: { type: Sequelize.DATE, allowNull: true },
                },
                { transaction }
            );
            await queryInterface.addIndex("home_dashboards", ["tenant", "user"], {
                unique: true,
                where: { deleted: null },
                name: "home_dashboards_one_per_user",
                transaction,
            });
            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    },

    async down(queryInterface) {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            await queryInterface.removeIndex("home_dashboards", "home_dashboards_one_per_user", {
                transaction,
            });
            await queryInterface.dropTable("home_dashboards", { transaction });
            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    },
};
