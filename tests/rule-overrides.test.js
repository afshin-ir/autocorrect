"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const { join } = require("node:path");

const backgroundSource = readFileSync(join(__dirname, "..", "background.js"), "utf8");

function createBackground(dictionary, storageData) {
  let onMessage;
  const browser = {
    runtime: {
      getURL: (path) => path,
      onMessage: {
        addListener(listener) {
          onMessage = listener;
        }
      }
    },
    storage: {
      local: {
        async get(keys) {
          if (Array.isArray(keys)) {
            return Object.fromEntries(keys.filter((key) => key in storageData)
              .map((key) => [key, storageData[key]]));
          }
          if (typeof keys === "string") {
            return { [keys]: storageData[keys] };
          }
          return { ...keys, ...storageData };
        },
        async set(values) {
          Object.assign(storageData, values);
        },
        async remove(keys) {
          for (const key of Array.isArray(keys) ? keys : [keys]) delete storageData[key];
        }
      }
    }
  };

  vm.runInNewContext(backgroundSource, {
    browser,
    fetch: async () => ({
      ok: true,
      json: async () => dictionary
    }),
    URL,
    Map,
    Set,
    Promise,
    Object,
    Array,
    Number,
    String,
    JSON,
    Error
  });

  return {
    sendMessage(message) {
      return onMessage(message, {});
    }
  };
}

test("deleting a default rule remains effective when its replacement changes in a later release", async () => {
  const storage = {};
  const firstVersion = createBackground(
    { rules: [{ trigger: "واژه", replace: "صورت نخست" }] },
    storage
  );

  const initialRules = await firstVersion.sendMessage({ type: "autocorrect:get-rules" });
  assert.deepEqual(
    initialRules.map(({ trigger, replace }) => ({ trigger, replace })),
    [{ trigger: "واژه", replace: "صورت نخست" }]
  );

  const afterDeletion = await firstVersion.sendMessage({
    type: "autocorrect:set-rules",
    rules: []
  });
  assert.equal(afterDeletion.length, 0);

  const secondVersion = createBackground(
    { rules: [{ trigger: "واژه", replace: "صورت تازه" }] },
    storage
  );
  const updatedRules = await secondVersion.sendMessage({ type: "autocorrect:get-rules" });

  assert.equal(updatedRules.some((rule) => rule.trigger === "واژه"), false);
});
