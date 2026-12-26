import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { trackIndex } from "./board";
import { chooseBotMove } from "./bot";
import { applyRoll, createGame } from "./engine";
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

function startedGame() {
  return createGame([player("bot", "blue"), player("human", "green")]);
}

describe("ludo bot", () => {
  it("leaves home when the only useful move is a six", () => {
    const game = applyRoll(startedGame(), "bot", 6, DEFAULT_RULES);
    assert.equal(chooseBotMove(game, DEFAULT_RULES), 0);
  });

  it("prefers capturing a rival over a quiet advance", () => {
    const game = startedGame();
    game.players[0].tokens[0].progress = 3;
    game.players[0].tokens[1].progress = 10;
    const landing = trackIndex("blue", 4);
    const humanProgress = [...Array(51).keys()].find(
      (progress) => trackIndex("green", progress) === landing,
    );
    assert.ok(humanProgress != null);
    game.players[1].tokens[0].progress = humanProgress!;

    const rolled = applyRoll(game, "bot", 1, DEFAULT_RULES);
    assert.equal(rolled.movableTokenIds.includes(0), true);
    assert.equal(rolled.movableTokenIds.includes(1), true);
    assert.equal(chooseBotMove(rolled, DEFAULT_RULES), 0);
  });

  it("finishes a token when the roll is exact", () => {
    const game = startedGame();
    game.players[0].tokens[0].progress = 54;
    game.players[0].tokens[1].progress = 20;
    const rolled = applyRoll(game, "bot", 2, DEFAULT_RULES);
    assert.equal(chooseBotMove(rolled, DEFAULT_RULES), 0);
  });
});
