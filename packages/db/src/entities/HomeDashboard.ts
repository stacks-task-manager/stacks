// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { DataTypes } from "sequelize";
import { sequelize } from "../db.js";
import BaseEntity from "./Base.js";

class HomeDashboardEntity extends BaseEntity {}

HomeDashboardEntity.initialize(
    {
        user: { type: DataTypes.UUID, allowNull: false },
        todos: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
        todoSorting: { type: DataTypes.STRING, allowNull: false, defaultValue: "manual" },
        notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    },
    {
        tableName: "home_dashboards",
        sequelize,
    }
);

export default HomeDashboardEntity;
