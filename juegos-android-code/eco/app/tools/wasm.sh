#!/bin/sh
# Compila el generador para la app. Necesita: apt install clang lld wasi-libc libc++-18-dev-wasm32 libc++abi-18-dev-wasm32 libclang-rt-18-dev-wasm32
set -e
cd "$(dirname "$0")"
clang++ --target=wasm32-wasi -O2 -std=c++17 -w -fno-exceptions -fno-rtti -mexec-model=reactor -Wl,--strip-all -o genera.wasm genera.cpp
(printf '// genera.cpp compilado con tools/wasm.sh\nconst WASM="'; base64 -w0 genera.wasm; echo '";') > ../assets/web/genera.js
