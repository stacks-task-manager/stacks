import type { Browser, BrowserContext, Page } from "@playwright/test";
import type { IHomeDashboardTodoItem } from "@stacks/types";
import { test, expect } from "../../fixtures";
import { bootstrapContext } from "../../fixtures/bootstrapContext";
import Home from "../../pages/home";
import Bookmarks from "../../pages/bookmarks";
import Project from "../../pages/project";
import People from "../../pages/people";
import { closeDb, getDb } from "../../fixtures/db";
import Auth from "../../pages/auth";

/**
 * Home favorites, pinned bookmarks and private notes at `/app/home` against the real API.
 *
 * Every record and the signed-in user are scenario-owned (`TOKEN`), so existing bookmarks cannot
 * affect the empty-state assertions. The
 * three Home widgets are app-owned, so rows, avatars and empty states are read through the testids
 * in `packages/app/src/app/views/Home/Home.tsx` (`home-bookmark-<id>`, `home-avatar-<id>`,
 * `home-empty-*`). Favorite projects and favorite companies render through third-party Blueprint
 * `MenuItem`s with no testid, so those assertions read the unique scenario title text inside the
 * `home-view` subtree only — the sidebar also renders document titles, and the scoped locator
 * excludes it.
 *
 * Persistence is asserted where the server actually stores it (pinned bookmarks through
 * `POST /api/bookmarks`, private notes and todos through `GET /api/home`) and its absence is
 * asserted where it does not: favorite projects (`store/actions/projects.ts:306` writes browser
 * localStorage), favorite people and companies (`store/actions/people.ts`).
 *
 * Reproduce: `yarn test:e2e:headed playwright/tests/home/home.spec.ts --retries=0 --project=chrome --no-deps`
 */
const TOKEN = `e2e-home-${Date.now()}`;
const PINNED_TITLE = `Home pinned bookmark ${TOKEN}`;
const PINNED_URL = `https://example.com/${TOKEN}-pinned`;
const UNPINNED_TITLE = `Home unpinned bookmark ${TOKEN}`;
const UNPINNED_URL = `https://example.com/${TOKEN}-unpinned`;
const FAVORITE_PROJECT_TITLE = `Home favorite project ${TOKEN}`;
const ORDINARY_PROJECT_TITLE = `Home ordinary project ${TOKEN}`;
const FAVORITE_PERSON_FIRST = "Homefavs";
const FAVORITE_PERSON_LAST = `Person ${TOKEN}`;
const FAVORITE_PERSON_EMAIL = `home-favs-${TOKEN}@example.com`;
const FAVORITE_COMPANY_TITLE = `Home favorite company ${TOKEN}`;
const NOTES_TEXT = `Home private notes ${TOKEN}`;
const USER_EMAIL = `${TOKEN}@example.com`;
// Server reads are the source of truth; allow the debounced saves to land.
const SERVER_POLL_TIMEOUT = 15_000;

test.describe("Home - Favorites, pinned bookmarks and private notes", () => {
    let browser: Browser;
    let context: BrowserContext;
    let page: Page;
    let home: Home;
    let bookmarks: Bookmarks;
    let project: Project;
    let people: People;
    const bookmarkIds: string[] = [];
    const projectIds: string[] = [];
    const personIds = new Set<string>();
    const companyIds = new Set<string>();
    let userRoleTitle: string | undefined;

    test.beforeAll(async () => {
        const password = "HomeFavorites123!";
        userRoleTitle = await getDb().createActiveUserWithAccess(USER_EMAIL, password, {
            people: { read: true, write: true },
            companies: { read: true, write: true },
            roles: { read: true },
            calendar: { read: true },
            project_settings: { read: true, write: true },
        });
        ({ browser, context, page } = await bootstrapContext({ ignoreAuth: true }));
        await new Auth(page).loginAndWaitForAuthenticatedRequest(USER_EMAIL, password);

        home = new Home(page);
        bookmarks = new Bookmarks(page);
        project = new Project(page);
        people = new People(page);
    });

    test.beforeEach(({ attachVideoContext }: any) => {
        attachVideoContext(context);
    });

    test.afterAll(async () => {
        const cleanupErrors: string[] = [];
        const attempt = async (label: string, action: () => Promise<unknown>) => {
            try {
                await action();
            } catch (error) {
                cleanupErrors.push(`${label}: ${error}`);
            }
        };

        for (const bookmarkId of bookmarkIds) {
            await attempt(`delete bookmark ${bookmarkId}`, async () => {
                const response = await bookmarks.deleteViaApiRaw(bookmarkId);
                if (![200, 204, 404].includes(response.status())) {
                    throw new Error(`bookmark ${bookmarkId} cleanup returned HTTP ${response.status()}`);
                }
            });
        }
        await attempt("verify bookmarks removed", async () => {
            const leaked = (await bookmarks.listViaApi()).filter((record: any) =>
                bookmarkIds.includes(record.id)
            );
            if (leaked.length) {
                throw new Error(`bookmarks still present after cleanup: ${leaked.map(r => r.id)}`);
            }
        });

        for (const projectId of projectIds) {
            await attempt(`delete project ${projectId}`, () => project.deleteById(projectId));
        }

        for (const personId of personIds) {
            await attempt(`delete person ${personId}`, () => getDb().cleanupPerson(personId));
        }
        for (const companyId of companyIds) {
            await attempt(`delete company ${companyId}`, () => getDb().cleanupCompany(companyId));
        }
        await attempt("delete scenario home dashboard", () => getDb().cleanupHomeDashboard(USER_EMAIL));
        if (userRoleTitle) {
            await attempt("delete scenario user", () => getDb().cleanupUser(USER_EMAIL));
            await attempt("delete scenario role", () => getDb().cleanupRole(userRoleTitle!));
        }
        await attempt("close db", () => closeDb());

        if (page) await attempt("close page", () => page.close());
        if (context) await attempt("close context", () => context.close());
        if (browser) await attempt("close browser", () => browser.close());
        if (cleanupErrors.length) throw new AggregateError(cleanupErrors, "Home cleanup failed");
    });

    test("Should render the favorite, pin and notes empty states for a new user", async () => {
        await home.open();
        await expect(home.emptyState("favorite-projects")).toBeVisible();
        await expect(home.emptyState("pinned-bookmarks")).toBeVisible();
        await expect(home.emptyState("favorite-people")).toBeVisible();
        expect(await home.notesText(), "a fresh context has no private notes").toBe("");
    });

    test("Should show only pinned bookmarks on Home, keep the pin after a reload, and empty after deleting it", async () => {
        const pinnedId = await bookmarks.createViaApi({
            title: PINNED_TITLE,
            url: PINNED_URL,
            type: "url",
            pinned: true,
        });
        bookmarkIds.push(pinnedId);
        const unpinnedId = await bookmarks.createViaApi({
            title: UNPINNED_TITLE,
            url: UNPINNED_URL,
            type: "url",
            pinned: false,
        });
        bookmarkIds.push(unpinnedId);

        await home.open();
        await home.reload();
        await home.expectBookmarkRow(pinnedId, PINNED_TITLE);
        await home.expectBookmarkRowHidden(unpinnedId);
        await expect(home.emptyState("pinned-bookmarks")).toBeHidden();

        await home.reload();
        await home.expectBookmarkRow(pinnedId, PINNED_TITLE);
        await home.expectBookmarkRowHidden(unpinnedId);

        const removed = await bookmarks.deleteViaApiRaw(pinnedId);
        expect(removed.status(), `removing pinned bookmark ${pinnedId} failed`).toBeLessThan(400);

        await home.reload();
        await home.expectBookmarkRowHidden(pinnedId);
        await home.expectBookmarkRowHidden(unpinnedId);
        await expect(home.emptyState("pinned-bookmarks")).toBeVisible();
    });

    test("Should list a favorited project on Home and drop it when un-favorited", async () => {
        const favoriteId = await project.addNew({ name: FAVORITE_PROJECT_TITLE });
        if (!favoriteId) throw new Error(`project ${FAVORITE_PROJECT_TITLE} was not created`);
        projectIds.push(favoriteId);
        const ordinaryId = await project.addNew({ name: ORDINARY_PROJECT_TITLE });
        if (!ordinaryId) throw new Error(`project ${ORDINARY_PROJECT_TITLE} was not created`);
        projectIds.push(ordinaryId);

        await project.goto(`/app/project/${favoriteId}`);
        await project.toggleFavorite();

        await home.open();
        await expect(home.view().getByText(FAVORITE_PROJECT_TITLE, { exact: true })).toBeVisible();
        await expect(home.view().getByText(ORDINARY_PROJECT_TITLE, { exact: true })).toBeHidden();
        await expect(home.emptyState("favorite-projects")).toBeHidden();

        await project.goto(`/app/project/${favoriteId}`);
        await project.toggleFavorite();

        await home.open();
        await expect(home.emptyState("favorite-projects")).toBeVisible();
        await expect(home.view().getByText(FAVORITE_PROJECT_TITLE, { exact: true })).toBeHidden();
    });

    test("Should show a favorited person and company on Home and empty once both are un-favorited", async () => {
        await people.open();
        const personId = await people.addPerson(
            FAVORITE_PERSON_FIRST,
            FAVORITE_PERSON_LAST,
            FAVORITE_PERSON_EMAIL
        );
        if (!personId) throw new Error("scenario person was not created");
        personIds.add(personId);
        await people.goto("/app/people");
        const companyId = await people.addCompany(FAVORITE_COMPANY_TITLE);
        if (!companyId) throw new Error("scenario company was not created");
        companyIds.add(companyId);

        await people.openPersonProfile(personId);
        await people.toggleFavoritePerson();
        await people.openCompanyProfile(companyId);
        await people.toggleFavoriteCompany();

        await home.open();
        await home.expectAvatar(personId);
        await expect(home.view().getByText(FAVORITE_COMPANY_TITLE, { exact: true })).toBeVisible();
        await expect(home.emptyState("favorite-people")).toBeHidden();

        await people.openPersonProfile(personId);
        await people.toggleFavoritePerson();
        await people.openCompanyProfile(companyId);
        await people.toggleFavoriteCompany();

        await home.open();
        await home.expectAvatarHidden(personId);
        await expect(home.view().getByText(FAVORITE_COMPANY_TITLE, { exact: true })).toBeHidden();
        await expect(home.emptyState("favorite-people")).toBeVisible();
    });

    test("Should persist private notes across a reload", async () => {
        await home.open();
        await home.typeNotes(NOTES_TEXT);
        // The debounced save lands after 500 ms; the server read is the source of truth.
        await expect
            .poll(async () => (await home.notesViaApi()).includes(NOTES_TEXT), {
                timeout: SERVER_POLL_TIMEOUT,
            })
            .toBe(true);

        await home.reload();
        await expect(home.view()).toBeVisible();
        await expect
            .poll(async () => (await home.notesViaApi()).includes(NOTES_TEXT), {
                timeout: SERVER_POLL_TIMEOUT,
            })
            .toBe(true);
        await expect.poll(async () => (await home.notesText()).includes(NOTES_TEXT)).toBe(true);
    });

    test("Should add, toggle, clear and remove todos and keep them across a reload", async () => {
        const TODO_TEXT = `Home todo ${TOKEN}`;
        const REMOVED_TEXT = `Home todo remove ${TOKEN}`;
        const SURVIVAL_TEXT = `Home todo survive ${TOKEN}`;

        const todoByTitle = async (title: string) =>
            (await home.todosViaApi()).find(todo => todo.title === title);

        const waitForTodo = async (title: string): Promise<IHomeDashboardTodoItem> => {
            await expect
                .poll(async () => (await todoByTitle(title)) !== undefined, {
                    timeout: SERVER_POLL_TIMEOUT,
                })
                .toBe(true);
            return (await todoByTitle(title))!;
        };

        const waitForRemoval = async (title: string) =>
            expect
                .poll(async () => (await todoByTitle(title)) === undefined, {
                    timeout: SERVER_POLL_TIMEOUT,
                })
                .toBe(true);

        await home.open();
        await home.addTodo(TODO_TEXT);
        const todo = await waitForTodo(TODO_TEXT);
        expect(await home.renderedTodoIds(), "the todo should render as a row").toContain(todo.id);

        // Toggle completes the todo, then "Clear" removes the completed row.
        await home.toggleTodo(todo.id);
        await expect
            .poll(async () => (await todoByTitle(TODO_TEXT))?.completed === true, {
                timeout: SERVER_POLL_TIMEOUT,
            })
            .toBe(true);
        await home.clearCompletedTodos();
        await waitForRemoval(TODO_TEXT);

        // Removal of a still-open todo.
        await home.addTodo(REMOVED_TEXT);
        const removed = await waitForTodo(REMOVED_TEXT);
        await home.removeTodo(removed.id);
        await waitForRemoval(REMOVED_TEXT);

        // Reload-safe persistence: the surviving todo comes back from the server.
        await home.addTodo(SURVIVAL_TEXT);
        const surviving = await waitForTodo(SURVIVAL_TEXT);
        await home.reload();
        await expect(home.view()).toBeVisible();
        await expect
            .poll(async () => (await todoByTitle(SURVIVAL_TEXT)) !== undefined, {
                timeout: SERVER_POLL_TIMEOUT,
            })
            .toBe(true);
        expect(await home.renderedTodoIds()).toContain(surviving.id);
    });
});
