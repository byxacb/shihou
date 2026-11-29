import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const FILE = path.join(process.cwd(), "data", "orders.json");
let queue = Promise.resolve();

async function load() {
  try {
    const raw = await readFile(FILE, "utf8");
    const data = JSON.parse(raw);
    return Array.isArray(data?.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

async function save(orders) {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify({ orders }, null, 1), "utf8");
}

function serial(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export async function createOrder({ ref, ext, pid, amount }) {
  return serial(async () => {
    const orders = await load();
    const order = {
      id: "o-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ref: ref || "",
      ext,
      pid,
      amount,
      status: "pending",
      transactionId: "",
      fulfilled: false,
      at: Date.now(),
      checkedAt: 0,
    };
    orders.unshift(order);
    await save(orders.slice(0, 500));
    return order;
  });
}

export async function updateOrder(pid, patch) {
  return serial(async () => {
    const orders = await load();
    const i = orders.findIndex((o) => o.pid === pid);
    if (i < 0) return null;
    orders[i] = { ...orders[i], ...patch, checkedAt: Date.now() };
    await save(orders);
    return orders[i];
  });
}

export async function pendingOrders(olderThanMs = 60_000) {
  const orders = await load();
  const now = Date.now();
  return orders.filter((o) => !o.fulfilled && o.status === "pending" && now - o.at > olderThanMs);
}

export async function findOrder(pid) {
  const orders = await load();
  return orders.find((o) => o.pid === pid) || null;
}
