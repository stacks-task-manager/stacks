// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { Position, OverlayToaster, Spinner } from "@blueprintjs/core";
import "app/utils/prototypes";
import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./index.scss";
import { setTranslations } from "@stacks/translations";
import { UpdatePoller } from "app/utils/polling";
import { APP_BASENAME, normalizeLegacyHashRoute } from "app/hooks/router";
import { PreferencesActions } from "app/store/actions/preferences";
import { BootAPI } from "app/api";
import { AiChatActions } from "app/store/actions/aiChat";
import { CalendarActions } from "app/store/actions/calendar";
import { LicenseActions, ProjectFiltersActions, ProjectsStatusActions } from "app/store/actions";
import { getBrowserLocale } from "app/utils/browser";
import { setStorageTenant } from "app/utils/storage";
import { PeopleStore } from "app/store/people";
import { loadOpenedFolders } from "app/store/sidebar";

const App = React.lazy(() => import("./app/App"));

function AppLoading() {
    return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
            <Spinner />
        </div>
    );
}

const initToast = async () => {
    window.toaster = await OverlayToaster.create({
        position: Position.BOTTOM_RIGHT,
    });
};

initToast();
normalizeLegacyHashRoute();

window.updatePoller = new UpdatePoller();
window.addEventListener("beforeunload", () => {
    if (window.updatePoller) {
        window.updatePoller.disconnect();
    }
});

void (async () => {
    const { session, translations, license, preferences, aiChat, integrations } = await BootAPI.load();
    setStorageTenant(session.tenantId);
    ProjectsStatusActions.loadSaved();
    loadOpenedFolders();
    PeopleStore.set(state => ({ ...state, me: session.userId }));
    setTranslations(translations, { locale: getBrowserLocale() });
    LicenseActions.setLicense(license);
    PreferencesActions.set(preferences);
    ProjectFiltersActions.loadSaved();
    AiChatActions.loadSaved();
    AiChatActions.setServerEnabled(Boolean(aiChat?.enabled));
    await CalendarActions.hydrateFromBoot(integrations);

    if (preferences.forceWeekMonday) {
        // moment.updateLocale(savedDateLocale, { week: { dow: 1 } });
    }

    const container = document.getElementById("root");
    const root = createRoot(container!);

    root.render(
        <Suspense fallback={<AppLoading />}>
            <BrowserRouter basename={APP_BASENAME}>
                <App />
            </BrowserRouter>
        </Suspense>
    );
})();
