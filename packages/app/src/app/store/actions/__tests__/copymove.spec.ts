// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { COPYMOVEACTION } from "@stacks/types";
import { CopyMoveStore } from "../../copymove";
import { CopyMoveActions } from "../copymove";

jest.mock("app/hooks", () => ({ getCurrentProjectId: () => "project-1" }));

describe("CopyMoveActions", () => {
    afterEach(() => {
        CopyMoveStore.init();
    });

    it("clears the selected project when switching to MOVE for the same project", () => {
        CopyMoveActions.setProject("project-1");
        CopyMoveActions.setAction(COPYMOVEACTION.MOVE);

        expect(CopyMoveStore.get().action).toBe(COPYMOVEACTION.MOVE);
        expect(CopyMoveStore.get().project).toBe("");
    });

    it("keeps a different project when switching to MOVE", () => {
        CopyMoveActions.setProject("project-2");
        CopyMoveActions.setAction(COPYMOVEACTION.MOVE);

        expect(CopyMoveStore.get().project).toBe("project-2");
    });

    it("keeps the project when switching to COPY", () => {
        CopyMoveActions.setProject("project-1");
        CopyMoveActions.setAction(COPYMOVEACTION.COPY);

        expect(CopyMoveStore.get().project).toBe("project-1");
    });

    it("resets fields on hide when settings are not kept", () => {
        CopyMoveActions.show({
            action: COPYMOVEACTION.COPY,
            title: "Copy of task",
            project: "project-2",
            cover: true,
            attachments: true,
            timelogs: true,
            subtasks: true,
        });

        CopyMoveActions.hide();

        const state = CopyMoveStore.get();
        expect(state.isVisible).toBe(false);
        expect(state.action).toBeUndefined();
        expect(state.title).toBeUndefined();
        expect(state.project).toBeUndefined();
        expect(state.cover).toBe(false);
        expect(state.attachments).toBe(false);
        expect(state.timelogs).toBe(false);
        expect(state.subtasks).toBe(false);
    });

    it("keeps settings on hide when keepSettings is true", () => {
        CopyMoveActions.setKeepSettings(true);
        CopyMoveActions.show({
            action: COPYMOVEACTION.COPY,
            project: "project-2",
            cover: true,
            attachments: true,
            timelogs: true,
            subtasks: true,
        });

        CopyMoveActions.hide();

        const state = CopyMoveStore.get();
        expect(state.isVisible).toBe(false);
        expect(state.action).toBe(COPYMOVEACTION.COPY);
        expect(state.project).toBe("project-2");
        expect(state.cover).toBe(true);
        expect(state.attachments).toBe(true);
        expect(state.timelogs).toBe(true);
        expect(state.subtasks).toBe(true);
    });
});
