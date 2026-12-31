#!/bin/sh
set -e
cd "$(dirname "$0")"
blood build floodlight.root -o web/sim.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3

node -e 'const f=require("fs");f.writeFileSync("web/sim.js","// The Blood simulation (../*.blood) compiled to WebAssembly by build.sh.\nconst SIM_WASM=\""+f.readFileSync("web/sim.wasm").toString("base64")+"\";\n")'
node tools/pwa.mjs
