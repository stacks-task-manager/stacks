// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
export enum HOMEBACKGROUNDPATTERN {
    WAVES = "waves",
    TORNADO = "tornado",
    CONSTELLATION = "constellation",
    ROSE = "rose",
    LINES = "lines",
    SPRINKLE = "sprinkle",
    SHINY = "shiny",
}

export interface IHome {
    backgroundColor: string;
    backgroundPattern?: HOMEBACKGROUNDPATTERN;
    widgets: string[];
}

export const defaultHome: IHome = {
    backgroundColor: "#e0dedc",
    backgroundPattern: HOMEBACKGROUNDPATTERN.WAVES,
    widgets: ["myTasks", "todos", "notes", "favoriteProjects", "favoritePeopleCompanies", "pinnedBookmarks"],
};

/**
 * Shape of a single home todo item as persisted.
 * `date` is transported as an ISO string on the wire and stored as a string in the
 * JSONB `todos` column — callers must never pass a `Date` here; serialize before
 * sending (the server persists the string verbatim).
 */
export interface IHomeDashboardTodoItem {
    id: string;
    title: string;
    date?: string;
    completed: boolean;
}

/** Wire shape of the persisted home dashboard. `updated` is an ISO string. */
export interface IHomeDashboard {
    todos: IHomeDashboardTodoItem[];
    todoSorting: string;
    notes: string;
    updated?: string;
}
