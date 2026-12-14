// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, act, waitFor } from "@testing-library/react";
import { PermissionsDialog } from "app/components/common/Permissions/PermissionsDialog/PermissionsDialog";
import { showPermissions, hidePermissions } from "app/store/global";
import { PeopleStore } from "app/store/people";
import { resetStores } from "testUtils/resetStores";

describe("PermissionsDialog (real store)", () => {
    beforeEach(() => resetStores());
    afterEach(() => hidePermissions());

    it("is closed until showPermissions is called", () => {
        render(<PermissionsDialog />);
        expect(screen.queryByTestId("permissions-dialog")).not.toBeInTheDocument();
    });

    it("opens when the store receives permissions via showPermissions", async () => {
        render(<PermissionsDialog />);
        act(() =>
            PeopleStore.set({
                ...PeopleStore.get(),
                me: "me-1",
                people: [{ id: "me-1", title: "Me", name: "Me", role: "owner" } as any],
            })
        );
        act(() =>
            showPermissions({ isPublic: false, owner: "p1", visibleUsers: [], visibleRoles: [] } as any, () =>
                Promise.resolve()
            )
        );
        // useEffect flushes async; query with retry
        await screen.findByTestId("permissions-dialog", {}, { timeout: 2000 });
        expect(screen.getByText("PERMISSIONS VISIBILITY")).toBeInTheDocument();
    });

    it("closes when the store permissions are hidden again", async () => {
        render(<PermissionsDialog />);
        act(() =>
            PeopleStore.set({
                ...PeopleStore.get(),
                me: "me-1",
                people: [{ id: "me-1", title: "Me", name: "Me", role: "owner" } as any],
            })
        );
        act(() =>
            showPermissions({ isPublic: false, owner: "p1", visibleUsers: [], visibleRoles: [] } as any, () =>
                Promise.resolve()
            )
        );
        await screen.findByTestId("permissions-dialog", {}, { timeout: 2000 });
        act(() => hidePermissions());
        await waitFor(() => expect(screen.queryByTestId("permissions-dialog")).not.toBeInTheDocument());
    });
});
