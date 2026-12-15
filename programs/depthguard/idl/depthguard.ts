/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/depthguard.json`.
 */
export type Depthguard = {
  "address": "6gMmVMju3Gom9tpdBrXBFtSSJuzLTtyYTc1WY3uiF1zc",
  "metadata": {
    "name": "depthguard",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "DepthGuard: non-custodial minimum-output guard for Solana swaps"
  },
  "docs": [
    "DepthGuard is a non-custodial execution guard. It never holds or moves",
    "user funds. `begin_trade` records the user's output-token balance,",
    "external swap instructions run, and `finalize_trade` reverts the whole",
    "transaction unless the balance grew by at least `minimum_output`."
  ],
  "instructions": [
    {
      "name": "beginTrade",
      "discriminator": [
        5,
        41,
        101,
        236,
        176,
        37,
        195,
        107
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "session",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  101,
                  120,
                  101,
                  99,
                  117,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "user"
              },
              {
                "kind": "arg",
                "path": "tradeId"
              }
            ]
          }
        },
        {
          "name": "outputTokenAccount"
        },
        {
          "name": "outputMint"
        },
        {
          "name": "instructionsSysvar",
          "address": "Sysvar1nstructions1111111111111111111111111"
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "tradeId",
          "type": "u64"
        },
        {
          "name": "minimumOutput",
          "type": "u64"
        }
      ]
    },
    {
      "name": "finalizeTrade",
      "discriminator": [
        249,
        179,
        248,
        98,
        91,
        94,
        148,
        86
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true,
          "relations": [
            "session"
          ]
        },
        {
          "name": "session",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  101,
                  120,
                  101,
                  99,
                  117,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "user"
              },
              {
                "kind": "arg",
                "path": "tradeId"
              }
            ]
          }
        },
        {
          "name": "outputTokenAccount",
          "relations": [
            "session"
          ]
        },
        {
          "name": "outputMint",
          "relations": [
            "session"
          ]
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "eventAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  95,
                  95,
                  101,
                  118,
                  101,
                  110,
                  116,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "program"
        }
      ],
      "args": [
        {
          "name": "tradeId",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "executionSession",
      "discriminator": [
        157,
        53,
        205,
        86,
        173,
        240,
        30,
        48
      ]
    }
  ],
  "events": [
    {
      "name": "executionReceipt",
      "discriminator": [
        70,
        134,
        188,
        121,
        115,
        93,
        217,
        128
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "zeroMinimumOutput",
      "msg": "Minimum output must be greater than zero."
    },
    {
      "code": 6001,
      "name": "minimumOutputNotMet",
      "msg": "Output token account balance is below the required minimum output."
    },
    {
      "code": 6002,
      "name": "outputBalanceDecreased",
      "msg": "Output token account balance decreased during the trade."
    },
    {
      "code": 6003,
      "name": "finalizeNotInTransaction",
      "msg": "begin_trade requires a matching finalize_trade later in the same transaction."
    },
    {
      "code": 6004,
      "name": "unauthorizedUser",
      "msg": "Signer is not the user who began this trade."
    },
    {
      "code": 6005,
      "name": "tokenAccountMismatch",
      "msg": "Output token account does not match the account recorded for this trade."
    },
    {
      "code": 6006,
      "name": "mintMismatch",
      "msg": "Output token account mint does not match the expected mint."
    },
    {
      "code": 6007,
      "name": "tokenAccountOwnerMismatch",
      "msg": "Output token account is not owned by the user."
    }
  ],
  "types": [
    {
      "name": "executionReceipt",
      "docs": [
        "Emitted by `finalize_trade` via self-CPI (`emit_cpi!`), so it survives",
        "log truncation in log-heavy swap transactions. All amounts are raw",
        "integer token units of `output_mint`.",
        "",
        "Not included, because the program does not verify them: input mint,",
        "input amount, route and fees. Read those from the transaction's",
        "pre/post token balances."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "tradeId",
            "type": "u64"
          },
          {
            "name": "outputMint",
            "type": "pubkey"
          },
          {
            "name": "outputTokenAccount",
            "type": "pubkey"
          },
          {
            "name": "initialBalance",
            "type": "u64"
          },
          {
            "name": "finalBalance",
            "type": "u64"
          },
          {
            "name": "receivedAmount",
            "type": "u64"
          },
          {
            "name": "minimumOutput",
            "type": "u64"
          },
          {
            "name": "slot",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "executionSession",
      "docs": [
        "Temporary per-trade state. PDA seeds: [\"execution\", user, trade_id (u64 LE)].",
        "",
        "The account only lives inside a single transaction: `begin_trade` creates",
        "it and refuses to run unless a matching `finalize_trade` follows in the same",
        "transaction, which closes it. Its existence is therefore its state (open);",
        "no status field is needed."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "tradeId",
            "type": "u64"
          },
          {
            "name": "outputMint",
            "type": "pubkey"
          },
          {
            "name": "outputTokenAccount",
            "type": "pubkey"
          },
          {
            "name": "initialBalance",
            "type": "u64"
          },
          {
            "name": "minimumOutput",
            "type": "u64"
          },
          {
            "name": "createdSlot",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    }
  ]
};
