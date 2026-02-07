import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { prisma } from "../__mocks__/prisma.js";

vi.mock("../lib/prisma.js", () => ({ prisma }));

import app from "../app.js";

const VALID_UUID_1 = "00000000-0000-4000-8000-000000000001";
const VALID_UUID_2 = "00000000-0000-4000-8000-000000000002";
const VALID_UUID_3 = "00000000-0000-4000-8000-000000000003";

const mockMedication = {
  id: VALID_UUID_1,
  name: "Morphine",
  stockQty: 10,
};

const mockNurse = {
  id: VALID_UUID_2,
  name: "Jane Doe",
  role: "NURSE",
};

const mockWitness = {
  id: VALID_UUID_3,
  name: "John Smith",
  role: "WITNESS",
};

const validBody = {
  type: "CHECKOUT",
  quantity: 2,
  medicationId: VALID_UUID_1,
  nurseId: VALID_UUID_2,
  witnessId: VALID_UUID_3,
};

function setupLookups(overrides?: {
  medication?: unknown;
  nurse?: unknown;
  witness?: unknown;
}) {
  prisma.medication.findUnique.mockResolvedValue(
    overrides?.medication !== undefined ? overrides.medication : mockMedication,
  );
  prisma.user.findUnique.mockImplementation(({ where }: any) => {
    if (where.id === VALID_UUID_2)
      return Promise.resolve(
        overrides?.nurse !== undefined ? overrides.nurse : mockNurse,
      );
    if (where.id === VALID_UUID_3)
      return Promise.resolve(
        overrides?.witness !== undefined ? overrides.witness : mockWitness,
      );
    return Promise.resolve(null);
  });
}

const createdTransaction = {
  id: "00000000-0000-4000-8000-000000000099",
  ...validBody,
  notes: null,
  createdAt: new Date().toISOString(),
  medication: mockMedication,
  nurse: { id: mockNurse.id, name: mockNurse.name },
  witness: { id: mockWitness.id, name: mockWitness.name },
};

beforeEach(() => {
  prisma.$transaction.mockImplementation(async (cb: Function) => {
    const tx = {
      transaction: { create: vi.fn().mockResolvedValue(createdTransaction) },
      medication: { update: vi.fn().mockResolvedValue(mockMedication) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    return cb(tx);
  });
});

describe("POST /api/transactions success", () => {
  it("creates a CHECKOUT transaction with valid data 201", async () => {
    setupLookups();

    const res = await request(app).post("/api/transactions").send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      type: "CHECKOUT",
      quantity: 2,
    });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it("creates a WASTE transaction without quantity 201", async () => {
    setupLookups();
    const { quantity, ...noQty } = validBody;

    const res = await request(app)
      .post("/api/transactions")
      .send({ ...noQty, type: "WASTE", notes: "Spilled" });

    expect(res.status).toBe(201);
    expect(prisma.$transaction).toHaveBeenCalled();
  });
});

describe("POST /api/transactions failure cases", () => {
  it("missing required fields 400", async () => {
    const res = await request(app).post("/api/transactions").send({});

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it("invalid type enum 400", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .send({ ...validBody, type: "INVALID" });

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it("non-existent medication 404", async () => {
    setupLookups({ medication: null });

    const res = await request(app).post("/api/transactions").send(validBody);

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/medication/i);
  });

  it("non-existent nurse 404", async () => {
    setupLookups({ nurse: null });

    const res = await request(app).post("/api/transactions").send(validBody);

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/nurse/i);
  });

  it("nurse and witness same person 400", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .send({ ...validBody, witnessId: VALID_UUID_2 });

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it("nurseId has wrong role 400", async () => {
    setupLookups({ nurse: { ...mockNurse, role: "WITNESS" } });

    const res = await request(app).post("/api/transactions").send(validBody);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/nurseId/i);
  });

  it("witnessId has wrong role 400", async () => {
    setupLookups({ witness: { ...mockWitness, role: "NURSE" } });

    const res = await request(app).post("/api/transactions").send(validBody);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/witnessId/i);
  });

  it("insufficient stock on CHECKOUT 400", async () => {
    setupLookups({ medication: { ...mockMedication, stockQty: 1 } });

    const res = await request(app)
      .post("/api/transactions")
      .send({ ...validBody, quantity: 5 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/stock/i);
  });

  it("WASTE without notes 400", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .send({ ...validBody, type: "WASTE", quantity: undefined });

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it("CHECKOUT without quantity 400", async () => {
    const { quantity, ...noQty } = validBody;
    const res = await request(app).post("/api/transactions").send(noQty);

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it("RETURN without quantity 400", async () => {
    const { quantity, ...noQty } = validBody;
    const res = await request(app)
      .post("/api/transactions")
      .send({ ...noQty, type: "RETURN" });

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });
});

describe("Stock calculation", () => {
  it("CHECKOUT decreases stock (increment: -quantity)", async () => {
    setupLookups();
    let capturedTxUpdate: any;
    prisma.$transaction.mockImplementation(async (cb: Function) => {
      const tx = {
        transaction: { create: vi.fn().mockResolvedValue(createdTransaction) },
        medication: {
          update: vi.fn().mockResolvedValue(mockMedication),
        },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      };
      const result = await cb(tx);
      capturedTxUpdate = tx.medication.update;
      return result;
    });

    await request(app).post("/api/transactions").send(validBody);

    expect(capturedTxUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { stockQty: { increment: -2 } },
      }),
    );
  });

  it("RETURN increases stock (increment: quantity)", async () => {
    setupLookups();
    let capturedTxUpdate: any;
    prisma.$transaction.mockImplementation(async (cb: Function) => {
      const tx = {
        transaction: { create: vi.fn().mockResolvedValue(createdTransaction) },
        medication: {
          update: vi.fn().mockResolvedValue(mockMedication),
        },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      };
      const result = await cb(tx);
      capturedTxUpdate = tx.medication.update;
      return result;
    });

    await request(app)
      .post("/api/transactions")
      .send({ ...validBody, type: "RETURN" });

    expect(capturedTxUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { stockQty: { increment: 2 } },
      }),
    );
  });

  it("WASTE leaves stock unchanged (medication.update not called)", async () => {
    setupLookups();
    let capturedTxUpdate: any;
    prisma.$transaction.mockImplementation(async (cb: Function) => {
      const tx = {
        transaction: { create: vi.fn().mockResolvedValue(createdTransaction) },
        medication: {
          update: vi.fn().mockResolvedValue(mockMedication),
        },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      };
      const result = await cb(tx);
      capturedTxUpdate = tx.medication.update;
      return result;
    });

    const { quantity, ...noQty } = validBody;
    await request(app)
      .post("/api/transactions")
      .send({ ...noQty, type: "WASTE", notes: "Spilled" });

    expect(capturedTxUpdate).not.toHaveBeenCalled();
  });
});

describe("Input validation", () => {
  it("missing fields returns field-level errors", async () => {
    const res = await request(app).post("/api/transactions").send({});

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
    expect(Object.keys(res.body.errors).length).toBeGreaterThan(0);
  });

  it("invalid UUID format 400", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .send({ ...validBody, medicationId: "not-a-uuid" });

    expect(res.status).toBe(400);
  });

  it("quantity < 1 400", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .send({ ...validBody, quantity: 0 });

    expect(res.status).toBe(400);
  });

  it("invalid transaction type 400", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .send({ ...validBody, type: "SELL" });

    expect(res.status).toBe(400);
  });
});
