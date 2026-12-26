import "server-only";
import { createRequire } from "node:module";
import { join } from "node:path";
import { Worker } from "node:worker_threads";

/** In milliseconds. A busy server needs more time than a laptop. */
const maxTime = 6000;
/** Some commands can't be interrupted. Then the whole thread is stopped. */
const lastResort = maxTime + 3000;

/** Runs in its own thread, so a slow program doesn't keep other visitors waiting. */
const thread = `
const { parentPort, workerData } = require("node:worker_threads");
const { newQuickJSWASMModule, shouldInterruptAfterDeadline } = require(workerData.quickjs);
(async () => {
  // A new sandbox each time, so a crash can't reach another program.
  const runtime = (await newQuickJSWASMModule()).newRuntime();
  runtime.setMemoryLimit(64 * 1024 * 1024);
  runtime.setMaxStackSize(512 * 1024);
  runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + workerData.maxTime));
  const context = runtime.newContext();
  const result = context.evalCode(workerData.program);
  if (result.error) {
    const error = context.dump(result.error);
    throw new Error(error?.message ?? error);
  }
  return String(context.dump(result.value));
})().then(
  (value) => parentPort.postMessage({ value }),
  (error) => parentPort.postMessage({ error: String(error?.message ?? error).slice(0, 500) }),
);`;

/**
 * Runs a program that we don't trust and returns its text. It runs in QuickJS:
 * no files, no network, no keys, and it is stopped when it takes too long.
 */
export async function runInSandbox(program: string) {
  // The thread has no folder of its own, so it needs the full path.
  const find = createRequire(join(process.cwd(), "package.json"));
  const worker = new Worker(thread, {
    eval: true,
    env: {},
    workerData: { program, maxTime, quickjs: find.resolve("quickjs-emscripten") },
  });
  let timer: NodeJS.Timeout | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const stop = (message: string) => reject(new Error(`The program failed: ${message}`));
      timer = setTimeout(() => stop("it takes too long"), lastResort);
      worker.once("message", ({ value, error }: { value?: string; error?: string }) =>
        value === undefined ? stop(error ?? "no answer") : resolve(value),
      );
      worker.once("error", (error) => stop(String(error.message).slice(0, 500)));
      worker.once("exit", () => stop("it stopped"));
    });
  } finally {
    clearTimeout(timer);
    void worker.terminate();
  }
}
