// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { produce } from "immer";

import { PRIORITY, TASKSORTING, IStack, ITask } from "@stacks/types";
import { StacksAPI } from "app/api";
import { StacksActions } from "app/store/actions";
import { StacksStore } from "app/store/stacks";
import { TasksStore } from "app/store/tasks";

jest.mock("app/api", () => ({
    __esModule: true,
    default: jest.fn(),
    StacksAPI: { update: jest.fn() },
}));

const STACK_ID = "stack-1";
const PROJECT_ID = "project-1";

const makeTask = (id: string, overrides: Partial<ITask> = {}): ITask =>
    ({
        ...({} as ITask),
        id,
        title: id,
        project: PROJECT_ID,
        stack: STACK_ID,
        priority: PRIORITY.NONE,
        ...overrides,
    }) as ITask;

const makeStack = (overrides: Partial<IStack> = {}): IStack =>
    ({
        ...({} as IStack),
        id: STACK_ID,
        title: "Column",
        project: PROJECT_ID,
        sorting: null,
        tasksOrder: [],
        ...overrides,
    }) as IStack;

const seed = (stack: IStack, tasks: ITask[]) => {
    StacksStore.set(
        produce(state => {
            state.stacks = [stack];
        })
    );
    TasksStore.set(
        produce(state => {
            state.tasks = tasks;
        })
    );
};

describe("StacksActions.orderTasks", () => {
    beforeEach(() => {
        (StacksAPI.update as jest.Mock).mockReset();
        (StacksAPI.update as jest.Mock).mockResolvedValue({});
    });

    it("persists the sorted task order together with the sorting preference", () => {
        seed(makeStack({ tasksOrder: ["task-a", "task-b", "task-c"] }), [
            makeTask("task-a", { priority: PRIORITY.HIGH }),
            makeTask("task-b", { priority: PRIORITY.LOW }),
            makeTask("task-c", { priority: PRIORITY.MEDIUM }),
        ]);

        StacksActions.orderTasks(STACK_ID, TASKSORTING.PRIROITYASC);

        expect(StacksAPI.update).toHaveBeenCalledWith(STACK_ID, {
            sorting: TASKSORTING.PRIROITYASC,
            tasksOrder: ["task-b", "task-c", "task-a"],
        });
        expect(StacksStore.get().stacks[0].sorting).toBe(TASKSORTING.PRIROITYASC);
        expect(StacksStore.get().stacks[0].tasksOrder).toEqual(["task-b", "task-c", "task-a"]);
    });

    it("keeps task ids that are not loaded locally at the end of the persisted order", () => {
        seed(makeStack({ tasksOrder: ["task-a", "task-b", "task-c"] }), [
            makeTask("task-b", { priority: PRIORITY.HIGH }),
            makeTask("task-c", { priority: PRIORITY.LOW }),
        ]);

        StacksActions.orderTasks(STACK_ID, TASKSORTING.PRIROITYASC);

        expect(StacksAPI.update).toHaveBeenCalledWith(STACK_ID, {
            sorting: TASKSORTING.PRIROITYASC,
            tasksOrder: ["task-c", "task-b", "task-a"],
        });
    });

    it("falls back to the indexed stack tasks when tasksOrder is empty", () => {
        seed(makeStack({ tasksOrder: [] }), [
            makeTask("task-a", { priority: PRIORITY.CRITICAL }),
            makeTask("task-b", { priority: PRIORITY.NONE }),
        ]);

        StacksActions.orderTasks(STACK_ID, TASKSORTING.PRIROITYASC);

        // The "none" priority maps to the lowest position, so it sorts first.
        expect(StacksAPI.update).toHaveBeenCalledWith(STACK_ID, {
            sorting: TASKSORTING.PRIROITYASC,
            tasksOrder: ["task-b", "task-a"],
        });
    });

    it("clears the preference and keeps the current order when switching back to Manual", () => {
        seed(
            makeStack({
                sorting: TASKSORTING.TITLEASC,
                tasksOrder: ["task-c", "task-b", "task-a"],
            }),
            [makeTask("task-a"), makeTask("task-b"), makeTask("task-c")]
        );

        StacksActions.orderTasks(STACK_ID);

        expect(StacksAPI.update).toHaveBeenCalledWith(STACK_ID, { sorting: null });
        expect(StacksStore.get().stacks[0].sorting).toBeNull();
        expect(StacksStore.get().stacks[0].tasksOrder).toEqual(["task-c", "task-b", "task-a"]);
    });

    it("does nothing when the stack is not in the store", () => {
        seed(makeStack(), []);

        StacksActions.orderTasks("missing-stack", TASKSORTING.TITLEASC);

        expect(StacksAPI.update).not.toHaveBeenCalled();
    });
});
