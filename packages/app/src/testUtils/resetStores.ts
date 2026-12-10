// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { resetAll } from "app/hooks/store";

/**
 * Resets every registered entity to its initial value and clears localStorage.
 * Call in beforeEach in specs that use the real (non-mocked) stores.
 */
export function resetStores() {
    window.localStorage.clear();
    resetAll();
}
