/* =======================================================================
 * sprites.js — all pixel art (16x16 tiles, 16x16 player, monster sprites)
 * Each sprite is an array of equal-length strings; chars index Gfx.PAL.
 * ===================================================================== */
const Art = (() => {

  /* ---------------- overworld tiles (16x16) ----------------------------- */
  const TILES = {
    grass: [
      "2222222222222222","2333233323332333","3333333333333333","3323333333233333",
      "3333333333333333","2333233323332333","3333333333333333","3333332333333233",
      "2222222222222222","2333233323332333","3333333333333333","3323333333233333",
      "3333333333333333","2333233323332333","3333333333333333","3333332333333233"
    ],
    tallgrass: [
      "3333333333333333","3313313313313313","3113113113113113","1311311311311311",
      "1111111111111111","1211211211211211","2112112112112112","1121121121121121",
      "3333333333333333","3313313313313313","3113113113113113","1311311311311311",
      "1111111111111111","1211211211211211","2112112112112112","1121121121121121"
    ],
    path: [
      "nnnnnnnnnnnnnnnn","nyynynyynynyynyn","nynyynynyynynyyn","nyynynyynynyynyn",
      "nnnnnnnnnnnnnnnn","nynyynynyynynyyn","nyynynyynynyynyn","nynyynynyynynyyn",
      "nnnnnnnnnnnnnnnn","nyynynyynynyynyn","nynyynynyynynyyn","nyynynyynynyynyn",
      "nnnnnnnnnnnnnnnn","nynyynynyynynyyn","nyynynyynynyynyn","nynyynynyynynyyn"
    ],
    tree: [
      "0001LLLL11000000","001LLLLLLLl10000","01LLLLLLLLLl1000","1LLlLLLLLLLLL100",
      "1LLLLLlLLLLLLl10","1LLLLLLLLLlLLL10","01LLLLLLLLLLLl10","001LLLLLLLLLl100",
      "0001LLLLLLLl1000","00001LLLLLL10000","0000011NN11.0000","000000NNNN000000",
      "000000NNNN000000","00000NNnnNN00000","0000NNnnnnNN0000","000NNNN00NNNN000"
    ],
    water: [
      "CCCCCCCCCCCCCCCC","CcCCCCcCCCCcCCCC","CCCCCCCCCCCCCCCC","CCCcCCCCCcCCCCCc",
      "CCCCCCCCCCCCCCCC","cCCCCCcCCCCCcCCC","CCCCCCCCCCCCCCCC","CCCcCCCCCcCCCCCc",
      "CCCCCCCCCCCCCCCC","CcCCCCcCCCCcCCCC","CCCCCCCCCCCCCCCC","CCCcCCCCCcCCCCCc",
      "CCCCCCCCCCCCCCCC","cCCCCCcCCCCCcCCC","CCCCCCCCCCCCCCCC","CCCcCCCCCcCCCCCc"
    ],
    flower: [
      "2222222222222222","2333233323332333","3333333R33333333","2333R3RYR333R333",
      "3333R3RRR3RYR333","2333R3333333R333","3333333333333333","23332333R3332333",
      "33333333RYR33333","3323333R3R333P33","333333333333PYP3","2333233323332P33",
      "3333333333333333","2333233323332333","3333333333333333","3333332333333233"
    ],
    sign: [
      "2222222222222222","2333333333333332","3333333333333333","3WWWWWWWWWWWWWW3",
      "3W000000000000W3","3W0WWWWWWWWWW0W3","3W0W00000000W0W3","3W0W0WWWWWW0W0W3",
      "3W0W0W0000W0W0W3","3W0WWWWWWWW0W0W3","3W0000000000W0W3","3WWWWWWWWWWWWW3.",
      "3333NN33NN333333","2333NN33NN332333","3333NN33NN333333","3333NN33NN333333"
    ],
    ledge: [
      "2222222222222222","1111111111111111","NNNNNNNNNNNNNNNN","nNnNnNnNnNnNnNnN",
      "NnNnNnNnNnNnNnNn","NNNNNNNNNNNNNNNN","0000000000000000","0000000000000000",
      "2222222222222222","2333233323332333","3333333333333333","2333233323332333",
      "3333333333333333","2333233323332333","3333333333333333","2333233323332333"
    ],
    fence: [
      "2222222222222222","2333333333333332","NNnNNNNNNNNNNnNN","00N0000000000N00",
      "..N..........N..","NNNNNNNNNNNNNNNN","00N0000000000N00","..N..........N..",
      "..N..........N..","2333233323332333","3333333333333333","2333233323332333",
      "3333333333333333","2333233323332333","3333333333333333","2333233323332333"
    ],
    roof: [
      "RRRRRRRRRRRRRRRR","rRRRRRRRRRRRRRRr","RrRRRRRRRRRRRRrR","RRrRRRRRRRRRRrRR",
      "RRRrRRRRRRRRrRRR","RRRRrRRRRRRrRRRR","RRRRRRRRRRRRRRRR","0000000000000000",
      "WWWWWWWWWWWWWWWW","WGGWGGWGGWGGWGGW","WWWWWWWWWWWWWWWW","WGGWGGWGGWGGWGGW",
      "WWWWWWWWWWWWWWWW","WGGWGGWGGWGGWGGW","WWWWWWWWWWWWWWWW","0000000000000000"
    ],
    wall: [
      "WWWWWWWWWWWWWWWW","WSSSSSSSSSSSSSSW","WSWWWWWWWWWWWWSW","WSWGGWGGWGGWGWSW",
      "WSWGGWGGWGGWGWSW","WSWWWWWWWWWWWWSW","WSSSSSSSSSSSSSSW","WWWWWWWWWWWWWWWW",
      "WSSSSSSSSSSSSSSW","WSWWWWWWWWWWWWSW","WSWGGWGGWGGWGWSW","WSWGGWGGWGGWGWSW",
      "WSWWWWWWWWWWWWSW","WSSSSSSSSSSSSSSW","WWWWWWWWWWWWWWWW","0000000000000000"
    ],
    door: [
      "0000000000000000","0NNNNNNNNNNNNNN0","0NnnnnnnnnnnnnN0","0NnNNNNNNNNNNnN0",
      "0NnNbbbbbbbbNnN0","0NnNbbbbbbbbNnN0","0NnNbbbbbbbbNnN0","0NnNNNNNNNNNNnN0",
      "0NnnnnnnnnnnnnN0","0NnNNNNNNNNNNnN0","0NnNNNNNNNNNNnN0","0NnNNNNNYNNNNnN0",
      "0NnNNNNNNNNNNnN0","0NnnnnnnnnnnnnN0","0NNNNNNNNNNNNNN0","0000000000000000"
    ],
    sand: [
      "oooooooooooooooo","oyoooyooooyoooyo","oooooooooooooooo","ooyoooooyoooooyo",
      "oooooooooooooooo","oyoooyooooyoooyo","oooooooooooooooo","ooyoooooyoooooyo",
      "oooooooooooooooo","oyoooyooooyoooyo","oooooooooooooooo","ooyoooooyoooooyo",
      "oooooooooooooooo","oyoooyooooyoooyo","oooooooooooooooo","ooyoooooyoooooyo"
    ]
  };

  /* ---------------- player (16x16), 4 dirs x 2 frames ------------------- */
  const PLAYER = {
    down: [
      [
        "................","....RRRRRR......","...RRRRRRRR.....","..RRRRRRRRRR....",
        "..0000000000....","..0ssssssss0....","..0s00ss00s0....","..0ssssssss0....",
        "...ssssssss.....","...BBBBBBBB.....","..sBBBBBBBBs....","..sBBBBBBBBs....",
        "...BBBBBBBB.....","...0N0..0N0.....","...00....00.....","................"
      ],
      [
        "................","....RRRRRR......","...RRRRRRRR.....","..RRRRRRRRRR....",
        "..0000000000....","..0ssssssss0....","..0s00ss00s0....","..0ssssssss0....",
        "...ssssssss.....","...BBBBBBBB.....","..sBBBBBBBBs....","..sBBBBBBBBs....",
        "...BBBBBBBB.....","....0N00N0......","....00..00......","................"
      ]
    ],
    up: [
      [
        "................","....RRRRRR......","...RRRRRRRR.....","..RRRRRRRRRR....",
        "..0000000000....","..0NNNNNNNN0....","..0NNNNNNNN0....","..0NNNNNNNN0....",
        "...NNNNNNNN.....","...BBBBBBBB.....","..sBBBBBBBBs....","..sBBBBBBBBs....",
        "...BBBBBBBB.....","...0N0..0N0.....","...00....00.....","................"
      ],
      [
        "................","....RRRRRR......","...RRRRRRRR.....","..RRRRRRRRRR....",
        "..0000000000....","..0NNNNNNNN0....","..0NNNNNNNN0....","..0NNNNNNNN0....",
        "...NNNNNNNN.....","...BBBBBBBB.....","..sBBBBBBBBs....","..sBBBBBBBBs....",
        "...BBBBBBBB.....","....0N00N0......","....00..00......","................"
      ]
    ],
    right: [
      [
        "................",".....RRRRR......","....RRRRRRR.....","...RRRRRRRRR....",
        "...000000000....","...0sssssss0....","...0ss00sss.....","...0sssssss.....",
        "....ssssss......","....BBBBBB......","...sBBBBBBB.....","....BBBBBBs.....",
        "....BBBBBB......","....0NN0........","....000.........","................"
      ],
      [
        "................",".....RRRRR......","....RRRRRRR.....","...RRRRRRRRR....",
        "...000000000....","...0sssssss0....","...0ss00sss.....","...0sssssss.....",
        "....ssssss......","....BBBBBB......","...sBBBBBBB.....","....BBBBBBs.....",
        "....BBBBBB......","......0NN0......","......0.00......","................"
      ]
    ]
  };
  // left = right flipped (handled at draw time)
  PLAYER.left = PLAYER.right;

  /* ---------------- monster sprites ------------------------------------
   * ~16x16 art drawn larger in battle. Original creatures (GBC vibe).
   * ------------------------------------------------------------------- */
  const MON = {
    // Voltail — electric mouse companion (yellow)
    voltail: [
      "....0......0....","....Y0....0Y....","....YY0..0YY....","...0YYY00YYY0...",
      "..0YYYYYYYYYY0..",".0YYYY0YY0YYYY0.",".0YYYYYYYYYYYY0.",".0YY0RR00RR0YY0.",
      ".0YYYYYYYYYYYY0.","..0YYYY00YYYY0..","...0YYRRRRYY0...","..0YYYYYYYYYY0..",
      "..0YY0YYYY0YY0..","..00.0YYYY0.00..","....00YN0NY00...","......00..00...."
    ],
    // Emberpup — fire pup (orange)
    emberpup: [
      ".....0....0.....","....0O0..0O0....","...0OOO00OOO0...","..0OOOOOOOOOO0..",
      "..0OOOOOOOOOO0..",".0OOO0OOOO0OOO0.",".0OOOKOOOOKOOO0.",".0OOOOORROOOOO0.",
      ".0OOOOORROOOOO0.","..0OOOOOOOOOO0..","..0OoOOOOOOoO0..","...0OOOOOOOO0...",
      "...0OO0OO0OO0...","...00.0OO0.00...","......0NN0......","......0..0......"
    ],
    // Aquafin — water fish (blue)
    aquafin: [
      ".......00.......","......0BB0......",".....0BBBB0.....","..00BBBBBBBB00..",
      ".0BBBBBBBBBBBB0.","0BBBWKBBBBKWBB0.","0BBBBBBBBBBBBB0c","0BBBBBBBBBBBB0cc",
      "0BBBBRRRRBBBB0cc",".0BBBBBBBBBB0cc.","..0BBBBBBBB0c...","...0BBBBBB0.....",
      "....0BBBB0......",".....0bb0.......","......00........","................"
    ],
    // Florabud — grass sprout (green)
    florabud: [
      "......LL........",".....LllL.LL....","..LL.LllLLllL...",".LllLLllllllL...",
      "..LllllllllllL..","...LlLLLLLLlL...","..0LLlllllllL0..",".0lLLKllllKLLl0.",
      ".0lLLlllllllLl0.",".0lLlRRllRRlLl0.","..0lllllllllL0..","...0lllLLlllL...",
      "...0ll0ll0ll0...","...00.0ll0.00...","......0NN0......","......0..0......"
    ],
    // Rattail — common rodent (brown)
    rattail: [
      "................","...0......0.....","..0n0....0n0....","..0nn0..0nn0....",
      "..0nnnnnnnnn0...",".0nnnnnnnnnnn0..",".0nn0KnnnK0nn0..",".0nnnnnnnnnnn0nn",
      ".0nnnRRRRRnnn0nn","..0nnnnnnnnn0n..","..0nNnnnnnNn0...","...0nnnnnnn0....",
      "...0nn0nn0n0....","...00.0nn0.0....","......0NN0......","................"
    ],
    // Beepest — bug (purple/yellow)
    beepest: [
      ".....0..0.......","....0P00P0......","...0PPPPPP0.....","..0PPPPPPPP0....",
      "..0PP0KK0PP0....","..0PPPPPPPP0....","..0YYYYYYYY0....","..0PPPPPPPP0....",
      "..0YYYYYYYY0....","..0PPPPPPPP0....","...0PPPPPP0.....","..b.0PPPP0.b....",
      ".bb..0PP0..bb...","......00........","................","................"
    ],
    // Boltrex — final wild boss (electric dragon)
    boltrex: [
      "...0Y......Y0...","...0YY0..0YY0...","..0YYYYYYYYYY0..",".0YYYY0YY0YYYY0.",
      ".0YYOOYYYYOOYY0.",".0YYYYYYYYYYYY0.","0YYY0RRRRRR0YYY0","0YYYYYYYYYYYYYY0",
      "0YOYYYYYYYYYYOY0",".0YYYYYYYYYYYY0.","..0YYOOOOOOYY0..","..0YYYYYYYYYY0..",
      "..0YY0YYYY0YY0..","..00.0YYYY0.00..","....00YNNY00....","......00..00...."
    ]
  };

  /* a flipped "back" rendering for the player's active monster is done by
   * the battle code (flip flag). */

  return { TILES, PLAYER, MON };
})();
