import type { JsonObject } from "swagger-ui-express";

export const swaggerDocument: JsonObject = {
  openapi: "3.0.3",
  info: {
    title: "Medication Inventory API",
    version: "1.0.0",
    description:
      "API for managing controlled substance medications and transactions",
  },
  servers: [{ url: "http://localhost:5000/api" }],
  paths: {
    "/users": {
      get: {
        tags: ["Users"],
        summary: "List all users",
        responses: {
          "200": {
            description: "List of users",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "string", format: "uuid" },
                          name: { type: "string", example: "Bob Nurse" },
                          email: {
                            type: "string",
                            example: "nurse@example.com",
                          },
                          role: {
                            type: "string",
                            enum: ["NURSE", "WITNESS", "ADMIN"],
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        responses: {
          "200": {
            description: "Server is running",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { status: { type: "string", example: "ok" } },
                },
              },
            },
          },
        },
      },
    },
    "/medications": {
      get: {
        tags: ["Medications"],
        summary: "List all medications",
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1, minimum: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 20, minimum: 1, maximum: 100 },
          },
          {
            name: "schedule",
            in: "query",
            schema: { type: "string", enum: ["II", "III", "IV", "V"] },
          },
          {
            name: "search",
            in: "query",
            schema: { type: "string" },
            description: "Filter by medication name (case-insensitive)",
          },
          {
            name: "sortBy",
            in: "query",
            schema: {
              type: "string",
              enum: ["name", "schedule", "stockQty", "createdAt"],
              default: "createdAt",
            },
          },
          {
            name: "order",
            in: "query",
            schema: { type: "string", enum: ["asc", "desc"], default: "desc" },
          },
        ],
        responses: {
          "200": {
            description: "Paginated list of medications",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Medication" },
                    },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          "400": {
            description: "Invalid query parameters",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
    },
    "/medications/{id}": {
      get: {
        tags: ["Medications"],
        summary: "Get a medication with transaction history",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          "200": {
            description: "Medication with transactions",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      $ref: "#/components/schemas/MedicationWithTransactions",
                    },
                  },
                },
              },
            },
          },
          "404": {
            description: "Medication not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/transactions": {
      get: {
        tags: ["Transactions"],
        summary: "List transactions",
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1, minimum: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 20, minimum: 1, maximum: 100 },
          },
          {
            name: "type",
            in: "query",
            schema: {
              type: "string",
              enum: ["CHECKOUT", "RETURN", "WASTE"],
            },
            description: "Filter by transaction type",
          },
          {
            name: "medicationId",
            in: "query",
            schema: { type: "string", format: "uuid" },
            description: "Filter by medication ID",
          },
        ],
        responses: {
          "200": {
            description: "Paginated list of transactions",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        $ref: "#/components/schemas/TransactionWithRelations",
                      },
                    },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          "400": {
            description: "Invalid query parameters",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Transactions"],
        summary: "Create a transaction (checkout, return, or waste)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateTransaction" },
            },
          },
        },
        responses: {
          "201": {
            description: "Transaction created",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      $ref: "#/components/schemas/TransactionWithRelations",
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validation error or insufficient stock",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
          "404": {
            description: "Medication not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/audit-log": {
      get: {
        tags: ["Audit Log"],
        summary: "List audit log entries",
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1, minimum: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 20, minimum: 1, maximum: 100 },
          },
          {
            name: "entityType",
            in: "query",
            schema: { type: "string" },
            description: "Filter by entity type (e.g. Transaction)",
          },
        ],
        responses: {
          "200": {
            description: "Paginated list of audit log entries",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/AuditLog" },
                    },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          "400": {
            description: "Invalid query parameters",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Medication: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          name: { type: "string", example: "Morphine Sulfate" },
          schedule: { type: "string", enum: ["II", "III", "IV", "V"] },
          unit: { type: "string", enum: ["mg", "ml", "mcg"] },
          stockQty: { type: "integer", example: 100 },
        },
      },
      MedicationWithTransactions: {
        allOf: [
          { $ref: "#/components/schemas/Medication" },
          {
            type: "object",
            properties: {
              transactions: {
                type: "array",
                items: {
                  $ref: "#/components/schemas/TransactionWithRelations",
                },
              },
            },
          },
        ],
      },
      TransactionWithRelations: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          type: { type: "string", enum: ["CHECKOUT", "RETURN", "WASTE"] },
          quantity: { type: "integer", example: 5 },
          notes: { type: "string", nullable: true },
          medicationId: { type: "string", format: "uuid" },
          nurseId: { type: "string", format: "uuid" },
          witnessId: { type: "string", format: "uuid" },
          medication: { $ref: "#/components/schemas/Medication" },
          nurse: { $ref: "#/components/schemas/UserSummary" },
          witness: { $ref: "#/components/schemas/UserSummary" },
        },
      },
      CreateTransaction: {
        type: "object",
        required: ["type", "quantity", "medicationId", "nurseId", "witnessId"],
        properties: {
          type: { type: "string", enum: ["CHECKOUT", "RETURN", "WASTE"] },
          quantity: { type: "integer", minimum: 1, example: 5 },
          notes: { type: "string" },
          medicationId: { type: "string", format: "uuid" },
          nurseId: { type: "string", format: "uuid" },
          witnessId: { type: "string", format: "uuid" },
        },
      },
      UserSummary: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", example: "Bob Nurse" },
        },
      },
      PaginationMeta: {
        type: "object",
        properties: {
          page: { type: "integer" },
          limit: { type: "integer" },
          total: { type: "integer" },
          totalPages: { type: "integer" },
        },
      },
      AuditLog: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          action: { type: "string", example: "CHECKOUT" },
          entityType: { type: "string", example: "Transaction" },
          entityId: { type: "string", format: "uuid" },
          details: { type: "object", nullable: true },
          performedById: { type: "string", format: "uuid" },
          performedBy: { $ref: "#/components/schemas/UserSummary" },
        },
      },
      Error: {
        type: "object",
        properties: {
          error: { type: "string" },
        },
      },
      ValidationError: {
        type: "object",
        properties: {
          errors: {
            type: "object",
            additionalProperties: { type: "array", items: { type: "string" } },
          },
        },
      },
    },
  },
};
