/*!
 * Copyright (c) Microsoft Corporation and contributors. All rights reserved.
 * Licensed under the MIT License.
 */

import { strict as assert } from "node:assert";

import { validateUsageError } from "@fluidframework/test-runtime-utils/internal";

import { ComparisonForest } from "../feature-libraries/index.js";
import { ForestTypeExpensiveDebug } from "../shared-tree/index.js";
import {
	configuredSharedTreeAlpha,
	SharedTreeAlpha,
	SharedTreeFactory,
} from "../treeFactory.js";
import type { requireAssignableTo } from "../util/index.js";

import { SummarizeType, TestTreeProvider } from "./utils.js";

describe("treeFactory", () => {
	it("uses the registered factory's forest when creating and loading a tree", async () => {
		const factory = new SharedTreeFactory({ forest: ForestTypeExpensiveDebug });
		const provider = await TestTreeProvider.create(0, SummarizeType.disabled, factory);
		try {
			const created = await provider.createTree();
			const loaded = await provider.createTree();
			assert(created.kernel.checkout.forest instanceof ComparisonForest);
			assert(loaded.kernel.checkout.forest instanceof ComparisonForest);
		} finally {
			try {
				provider.reset();
			} finally {
				provider.driver.dispose?.();
			}
		}
	});

	describe("configuredSharedTreeAlpha", () => {
		for (const [name, options] of [
			["default", {}],
			["non-default", { retainHistory: true }],
		] as const) {
			it(`preserves alpha kind capabilities with ${name} options`, () => {
				// Keep the inferred return type: an annotation or cast could hide the capability loss.
				const configured = configuredSharedTreeAlpha(options);
				type _kind = requireAssignableTo<typeof configured, typeof SharedTreeAlpha>;
				assert.equal(configured.type, SharedTreeAlpha.type);

				const adapted = configured.adapt(configured);
				type _adaptedKind = requireAssignableTo<typeof adapted, typeof SharedTreeAlpha>;
				assert.equal(adapted, configured);

				// Adaptation checks kind identity, not just the common SharedTree type identifier.
				assert.throws(
					() => configured.adapt(SharedTreeAlpha),
					validateUsageError(/Conflicting SharedObjectKinds with same type/),
				);
			});
		}
	});
});
