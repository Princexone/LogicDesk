Report security issues privately to the repository owner. Do not publish personal circuit files. No remote APIs or accounts are required. Host security headers and browser accessibility require separate deployment review.

## Circuit handling
Version 1 reads circuits from this browser's local storage. It has no file import, share URL or account API. Labels use textContent. The loader accepts at most 262144 UTF-16 code units and 400 parts. Each of up to four pins accepts one source. Feedback detection stops combinational cycles. Flip-flops sample on rising clock edges.

The included security.patch is the exact change from 7315f46fc770068a5af0b5302df7fdbd53ae0985 to the hardened app and tests. It is already applied in this archive. On that earlier revision only, run `git apply --check security.patch`, then `git apply security.patch` and `node --test test.mjs`.
