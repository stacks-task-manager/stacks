// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";
import { enableStore } from "app/hooks/store";

// Track all entities so specs can reset them via the testUtils resetStores() helper.
enableStore();

Object.assign(globalThis, { TextDecoder, TextEncoder });
