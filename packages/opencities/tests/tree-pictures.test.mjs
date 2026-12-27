import assert from "node:assert/strict";
import test from "node:test";
import * as broadleaf from "../src/engine/trees/broadleaf.ts";
import * as broadleafLarge from "../src/engine/trees/broadleaf-large.ts";
import * as broadleafSmall from "../src/engine/trees/broadleaf-small.ts";
import * as conifers from "../src/engine/trees/conifers.ts";
import * as conifersLarge from "../src/engine/trees/conifers-large.ts";
import * as conifersSmall from "../src/engine/trees/conifers-small.ts";
import * as woods from "../src/engine/trees/woods.ts";
import * as woodsLarge from "../src/engine/trees/woods-large.ts";
import * as woodsSmall from "../src/engine/trees/woods-small.ts";

const GRID = 16 ** 3 * 4;
for (const [family, { SHAPES, BYTES, BOUGHS, BARK }, large, small] of [["broadleaf", broadleaf, broadleafLarge, broadleafSmall], ["conifers", conifers, conifersLarge, conifersSmall], ["woods", woods, woodsLarge, woodsSmall]]) {
  test(`${family}: the shapes hold exactly the leaves, branches and light they name`, () => {
    const bytes = Buffer.from(BYTES, "base64");
    let from = 0;
    for (const { name, cards, corners, index } of SHAPES) {
      from += cards * 12 + corners * 9;
      for (let i = 0; i < index; i++, from += 2) assert.ok(bytes.readUInt16LE(from) < corners, `${name} points at a corner that isn't there`);
      from += GRID;
    }
    assert.equal(from, bytes.length);
  });

  test(`${family}: trees stay light enough for a phone`, () => {
    // 220 of them stand close at most, and everything together is loaded once.
    for (const { name, cards, index } of SHAPES) assert.ok(cards * 2 + index / 3 <= 3000, `${name} has too many triangles`);
    const near = BYTES.length + BOUGHS.length + BARK.length, size = (p) => (near + p.COLOR.length + p.LIGHT.length) * 0.75;
    assert.ok(size(small) < 1.5 * 1024 * 1024);
    assert.ok(size(large) < 2.3 * 1024 * 1024);
  });

  test(`${family}: a picture of a tree shows all of it`, () => {
    for (const { name, wide } of SHAPES) assert.ok(wide > 0.1 && wide <= 0.56, `${name} is cut off or tiny`);
  });
}
