import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAIN_PATH, START_INDEX, cellForProgress, trackIndex } from "./board";
import {
  applyMove,
  applyRoll,
  applyTokenSwap,
  canUseTokenSwap,
  createGame,
  placeOf,
  findCaptureThreats,
  resolveDice,
  settlePendingPass,
} from "./engine";
import { attachBanter } from "./banter";
import {
  applyBlow,
  askBlow,
  finishLuckSpin,
  refuseBlow,
} from "./luck-ritual";
import { scoreLabel } from "./score";
import { hopDurationMs, moveHoldMs, syncTurnClock } from "./turn-clock";
import { PITY_THRESHOLD } from "./types";
import { pathBetween } from "./motion";
import { DEFAULT_RULES, type PlayerState } from "./types";

function player(id: string, color: PlayerState["color"]): PlayerState {
  return {
    id,
    name: id,
    avatarId: "fox",
    color,
    connected: true,
    tokens: [],
  };
}

describe("ludo board", () => {
  it("keeps a 52-square clockwise track", () => {
    assert.equal(MAIN_PATH.length, 52);
    assert.deepEqual(MAIN_PATH[START_INDEX.green], { row: 6, col: 1 });
    assert.deepEqual(MAIN_PATH[START_INDEX.yellow], { row: 1, col: 8 });
    assert.deepEqual(MAIN_PATH[START_INDEX.blue], { row: 8, col: 13 });
    assert.deepEqual(MAIN_PATH[START_INDEX.red], { row: 13, col: 6 });
  });

  it("sends each color into its own home lane after a full lap", () => {
    assert.equal(trackIndex("green", 50), 51);
    assert.deepEqual(cellForProgress("green", 51, 0), { row: 7, col: 1 });
    assert.deepEqual(cellForProgress("yellow", 51, 0), { row: 1, col: 7 });
    assert.deepEqual(cellForProgress("blue", 51, 0), { row: 7, col: 13 });
    assert.deepEqual(cellForProgress("red", 51, 0), { row: 13, col: 7 });
  });
});

describe("ludo engine", () => {
  it("needs a six to leave home", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    const afterFive = applyRoll(game, "a", 5, DEFAULT_RULES);
    assert.equal(afterFive.currentPlayerId, "a");
    assert.equal(afterFive.dice, 5);
    assert.equal(afterFive.pendingPass, true);
    assert.equal(settlePendingPass(afterFive).currentPlayerId, "b");
    assert.equal(afterFive.players[0].tokens[0].progress, -1);

    const ready = applyRoll(game, "a", 6, DEFAULT_RULES);
    assert.equal(ready.awaitingMove, true);
    const moved = applyMove(ready, "a", 0, DEFAULT_RULES);
    assert.equal(moved.players[0].tokens[0].progress, 0);
    assert.equal(moved.currentPlayerId, "a");
  });

  it("requires an exact roll to finish", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 54;
    const tooFar = applyRoll(game, "a", 3, DEFAULT_RULES);
    assert.equal(tooFar.currentPlayerId, "a");
    assert.equal(tooFar.pendingPass, true);
    assert.equal(settlePendingPass(tooFar).currentPlayerId, "b");

    const exact = applyRoll(game, "a", 2, DEFAULT_RULES);
    const finished = applyMove(exact, "a", 0, DEFAULT_RULES);
    assert.equal(finished.players[0].tokens[0].progress, 56);
  });

  it("ends a 2 player match when one player finishes all four tokens", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens = game.players[0].tokens.map((token, index) => ({
      ...token,
      progress: index === 0 ? 54 : 56,
    }));
    const exact = applyRoll(game, "a", 2, DEFAULT_RULES);
    const done = applyMove(exact, "a", 0, DEFAULT_RULES);
    assert.equal(done.winnerId, "a");
    assert.deepEqual(done.placements, ["a", "b"]);
  });

  it("keeps a 3 player match going after the first finish", () => {
    const game = createGame([
      player("a", "green"),
      player("b", "yellow"),
      player("c", "blue"),
    ]);
    game.players[0].tokens = game.players[0].tokens.map((token, index) => ({
      ...token,
      progress: index === 0 ? 54 : 56,
    }));
    const rolled = applyRoll(game, "a", 2, DEFAULT_RULES);
    const placed = applyMove(rolled, "a", 0, DEFAULT_RULES);
    assert.equal(placed.winnerId, null);
    assert.deepEqual(placed.placements, ["a"]);
    assert.equal(placeOf(placed, "a"), 1);
    assert.equal(placed.currentPlayerId, "b");

    placed.players[1].tokens = placed.players[1].tokens.map((token, index) => ({
      ...token,
      progress: index === 0 ? 54 : 56,
    }));
    const secondRoll = applyRoll(placed, "b", 2, DEFAULT_RULES);
    const done = applyMove(secondRoll, "b", 0, DEFAULT_RULES);
    assert.equal(done.winnerId, "a");
    assert.deepEqual(done.placements, ["a", "b", "c"]);
  });

  it("keeps a 4 player match going until the last two remain", () => {
    const game = createGame([
      player("a", "green"),
      player("b", "yellow"),
      player("c", "blue"),
      player("d", "red"),
    ]);
    const finish = (state: typeof game, playerId: string) => {
      const seat = state.players.find((entry) => entry.id === playerId)!;
      seat.tokens = seat.tokens.map((token, index) => ({
        ...token,
        progress: index === 0 ? 54 : 56,
      }));
      const rolled = applyRoll(state, playerId, 2, DEFAULT_RULES);
      return applyMove(rolled, playerId, 0, DEFAULT_RULES);
    };

    const first = finish(game, "a");
    assert.equal(first.winnerId, null);
    assert.deepEqual(first.placements, ["a"]);
    assert.equal(first.currentPlayerId, "b");

    const second = finish(first, "b");
    assert.equal(second.winnerId, null);
    assert.deepEqual(second.placements, ["a", "b"]);
    assert.equal(second.currentPlayerId, "c");

    const done = finish(second, "c");
    assert.equal(done.winnerId, "a");
    assert.deepEqual(done.placements, ["a", "b", "c", "d"]);
  });

  it("skips a finished player when passing the turn", () => {
    const game = createGame([
      player("a", "green"),
      player("b", "yellow"),
      player("c", "blue"),
    ]);
    game.placements = ["b"];
    game.players[0].tokens[0].progress = 4;
    const rolled = applyRoll(game, "a", 1, DEFAULT_RULES);
    const moved = applyMove(rolled, "a", 0, DEFAULT_RULES);
    assert.equal(moved.currentPlayerId, "c");
  });

  it("captures a rival on a normal square", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 3;
    game.players[1].tokens[0].progress = 0;
    // green progress 4 lands on yellow start index 5? let's place blue on green's landing
    const landing = trackIndex("green", 4);
    const blueProgress = [...Array(51).keys()].find(
      (progress) => trackIndex("blue", progress) === landing,
    );
    assert.ok(blueProgress != null);
    game.players[1].tokens[0].progress = blueProgress!;

    const rolled = applyRoll(game, "a", 1, DEFAULT_RULES);
    const moved = applyMove(rolled, "a", 0, DEFAULT_RULES);
    assert.equal(moved.players[1].tokens[0].progress, -1);
  });

  it("arms pity after five yard rolls without a six", () => {
    let game = createGame([player("a", "green"), player("b", "blue")]);

    for (let i = 0; i < PITY_THRESHOLD; i += 1) {
      game = settlePendingPass(applyRoll(game, "a", 2, DEFAULT_RULES));
      assert.equal(game.currentPlayerId, "b");
      game = settlePendingPass(applyRoll(game, "b", 3, DEFAULT_RULES));
      assert.equal(game.currentPlayerId, "a");
    }

    assert.equal(game.luck.a.rollsWithoutSix, PITY_THRESHOLD);
    assert.equal(game.luck.a.pityArmed, true);
    assert.equal(game.luck.b.pityArmed, true);
    assert.equal(resolveDice(game, "a", () => 0), 6);
  });

  it("does not force a six once a token is already on the board", () => {
    let game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 4;
    game.luck.a = { rollsWithoutSix: PITY_THRESHOLD, pityArmed: true };

    assert.equal(resolveDice(game, "a", () => 0), 1);
    game = settlePendingPass(applyRoll(game, "a", 2, DEFAULT_RULES));
    assert.equal(game.luck.a.pityArmed, false);
    assert.equal(game.luck.a.rollsWithoutSix, 0);
  });

  it("resets pity after the guaranteed six is used", () => {
    let game = createGame([player("a", "green"), player("b", "blue")]);
    game.luck.a = { rollsWithoutSix: PITY_THRESHOLD, pityArmed: true };
    const dice = resolveDice(game, "a", () => 0);
    game = applyRoll(game, "a", dice, DEFAULT_RULES);
    assert.equal(dice, 6);
    assert.equal(game.lastRoll?.pityUsed, true);
    assert.equal(game.luck.a.pityArmed, false);
    assert.equal(game.awaitingMove, true);
  });

  it("detects a capture opportunity before the roll", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 3;
    const landing = trackIndex("green", 4);
    const blueProgress = [...Array(51).keys()].find(
      (progress) => trackIndex("blue", progress) === landing,
    );
    assert.ok(blueProgress != null);
    game.players[1].tokens[0].progress = blueProgress!;

    const threats = findCaptureThreats(game, "a", DEFAULT_RULES);
    assert.equal(threats.some((threat) => threat.dice === 1), true);
  });

  it("can attach a capture banter from a seeded roll", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 3;
    const landing = trackIndex("green", 4);
    const blueProgress = [...Array(51).keys()].find(
      (progress) => trackIndex("blue", progress) === landing,
    );
    game.players[1].tokens[0].progress = blueProgress!;

    const withBanter = attachBanter(game, DEFAULT_RULES, () => 0, 1);
    assert.equal(withBanter.banter?.kind, "capture");
    assert.ok(withBanter.banter?.text);
  });

  it("shows finished tokens as a 1 a 0 score", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 54;
    const exact = applyRoll(game, "a", 2, DEFAULT_RULES);
    const finished = applyMove(exact, "a", 0, DEFAULT_RULES);
    assert.equal(scoreLabel(finished.players), "1 a 0");
  });

  it("blocks asking to blow while every token is still at home", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    assert.throws(() => askBlow(game, "a", 6, ["b"], 10, () => 0));
  });

  it("starts the luck dice only after every rival blows", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 0;
    game.blowOffered = true;
    const asked = askBlow(game, "a", 6, ["b"], 10, () => 0);
    assert.equal(asked.luckRitual?.status, "waiting");
    const blown = applyBlow(asked, "b", ["b"], () => 0.9, 20);
    assert.equal(blown.luckRitual?.status, "spinning");
    assert.equal(blown.luckRitual?.shownDice, 6);
  });

  it("applies the blown dice as the real roll", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 0;
    game.blowOffered = true;
    const asked = askBlow(game, "a", 1, ["b"], 10, () => 0);
    const blown = applyBlow(asked, "b", ["b"], () => 0, 20);
    assert.equal(blown.luckRitual?.shownDice, 1);
    const rolled = finishLuckSpin(blown, blown.luckRitual!.id, DEFAULT_RULES);
    assert.equal(rolled.luckRitual, null);
    assert.equal(rolled.dice, 1);
    assert.equal(rolled.awaitingMove, true);
    assert.equal(rolled.currentPlayerId, "a");
  });

  it("cancels the blow request when a rival refuses", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 0;
    game.blowOffered = true;
    const asked = askBlow(game, "a", 4, ["b"], 10, () => 0);
    const refused = refuseBlow(asked, "b", ["b"]);
    assert.equal(refused.luckRitual, null);
    assert.equal(refused.dice, null);
    assert.equal(refused.currentPlayerId, "a");
  });

  it("starts a 15s roll clock and only sometimes offers a blow", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    const armed = syncTurnClock(game, 1000, () => 0.1);
    assert.equal(armed.rollDeadline, 16_000);
    assert.equal(armed.blowOffered, false);

    armed.players[0].tokens[0].progress = 0;
    armed.rollDeadline = null;
    const offered = syncTurnClock(armed, 2000, () => 0.1);
    assert.equal(offered.blowOffered, true);
    const skipped = syncTurnClock(
      { ...armed, rollDeadline: null, blowOffered: false },
      2000,
      () => 0.9,
    );
    assert.equal(skipped.blowOffered, false);
  });

  it("records the hop path square by square", () => {
    const path = pathBetween("green", 0, 0, 5);
    assert.equal(path.length, 6);
    assert.deepEqual(path[0], cellForProgress("green", 0, 0));
    assert.deepEqual(path[5], cellForProgress("green", 5, 0));
  });

  it("keeps the token swap off unless the table enables it", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 8;
    assert.equal(canUseTokenSwap(game, "a", DEFAULT_RULES), false);
    assert.throws(() => applyTokenSwap(game, "a", DEFAULT_RULES, "target", "b"));
  });

  it("swaps progress with a rival when a token starts the turn on a star", () => {
    const rules = { ...DEFAULT_RULES, tokenSwap: true };
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 8;
    game.players[1].tokens[0].progress = 40;
    game.players[1].tokens[1].progress = 12;

    assert.equal(canUseTokenSwap(game, "a", rules), true);
    const swapped = applyTokenSwap(game, "a", rules, "target", "b");
    assert.equal(swapped.players[0].tokens[0].progress, 40);
    assert.equal(swapped.players[0].tokens[1].progress, 12);
    assert.equal(swapped.players[1].tokens[0].progress, 8);
    assert.equal(swapped.swapUsed.a, true);
    assert.equal(swapped.currentPlayerId, "b");
    assert.equal(canUseTokenSwap(swapped, "a", rules), false);
  });

  it("rotates every seat to the right and spends the only swap", () => {
    const rules = { ...DEFAULT_RULES, tokenSwap: true };
    const game = createGame([
      player("a", "green"),
      player("b", "yellow"),
      player("c", "blue"),
    ]);
    game.players[0].tokens[0].progress = 8;
    game.players[1].tokens[0].progress = 10;
    game.players[2].tokens[0].progress = 20;

    const rotated = applyTokenSwap(game, "a", rules, "rotate");
    assert.equal(rotated.players[0].tokens[0].progress, 20);
    assert.equal(rotated.players[1].tokens[0].progress, 8);
    assert.equal(rotated.players[2].tokens[0].progress, 10);
    assert.equal(rotated.currentPlayerId, "b");
    assert.throws(() => applyTokenSwap(rotated, "a", rules, "rotate"));
  });

  it("blocks the token swap when nobody is standing on a star", () => {
    const rules = { ...DEFAULT_RULES, tokenSwap: true };
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.players[0].tokens[0].progress = 4;
    assert.equal(canUseTokenSwap(game, "a", rules), false);
    assert.throws(() => applyTokenSwap(game, "a", rules, "rotate"));
  });

  it("makes fast hops shorter than the normal pace", () => {
    const game = createGame([player("a", "green"), player("b", "blue")]);
    game.lastMove = {
      id: 1,
      playerId: "a",
      tokenId: 0,
      from: 0,
      to: 4,
      captured: [],
    };
    assert.equal(hopDurationMs("normal"), 280);
    assert.equal(hopDurationMs("fast"), 180);
    assert.ok(moveHoldMs(game, "fast") < moveHoldMs(game, "normal"));
  });
});
