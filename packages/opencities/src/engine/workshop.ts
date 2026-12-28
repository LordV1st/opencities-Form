import * as THREE from "three";
import { type Jobs, LATER, workshop } from "./jobs.ts";
import { packed } from "./parcel.ts";

// This runs in a worker of its own, beside the page. See helper.ts.
THREE.ColorManagement.enabled = false;
const page = self as unknown as Pick<Worker, "onmessage" | "postMessage">, jobs = workshop() as Record<keyof Jobs, (...args: unknown[]) => unknown>, waiting: [id: number, job: keyof Jobs, args: unknown[]][] = [], bell = new MessageChannel();
/** Does the most urgent job. Between two jobs, new messages can come in. */
bell.port1.onmessage = () => {
  const [[id, job, args]] = waiting.splice(Math.max(0, waiting.findIndex(([, name]) => !LATER.has(name))), 1);
  try {
    const { value, moved } = packed(jobs[job](...args));
    page.postMessage([id, value], [...moved] as Transferable[]);
  } catch (error) {
    console.warn(`The helper couldn't do "${job}", so the page does it.`, error);
    page.postMessage([id, null]);
  }
  if (waiting.length) bell.port2.postMessage(0);
};
page.onmessage = ({ data }: MessageEvent) => { if (waiting.push(data) === 1) bell.port2.postMessage(0); };
// It is ready.
page.postMessage([0]);
